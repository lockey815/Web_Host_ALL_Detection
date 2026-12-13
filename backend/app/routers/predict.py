
import logging
import math
import os
from datetime import datetime, timedelta, timezone

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Request,
    UploadFile,
)
from sqlalchemy import delete
from sqlalchemy.orm import Session

from ..analysis import aggregate, template_summary
from ..auth import current_user
from ..config import get_settings
from ..database import get_db
from ..gatekeeper import GatekeeperService
from ..models import AnalysisSession, User
from ..schemas import Aggregate, Finding, PredictionOut


router = APIRouter(tags=["predict"])

log = logging.getLogger("leuknet.predict")

ALLOWED_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/bmp",
    "image/tiff",
    "application/pdf",
}

_gatekeeper = None
_gatekeeper_load_attempted = False


def gatekeeper_enabled():
    return os.getenv(
        "GATEKEEPER_ENABLED", "false"
    ).strip().lower() == "true"


def get_gatekeeper():
    """
    Load Gatekeeper once.
    """
    global _gatekeeper, _gatekeeper_load_attempted

    if not gatekeeper_enabled():
        return None

    if _gatekeeper_load_attempted:
        return _gatekeeper

    _gatekeeper_load_attempted = True

    try:
        service = GatekeeperService()
        service.load()

        if service.ready:
            _gatekeeper = service

            log.info(
                "Gatekeeper loaded successfully."
            )
        else:
            log.error(
                "Gatekeeper failed to initialize: %s",
                service.error,
            )

    except Exception:
        _gatekeeper = None
        log.exception(
            "Gatekeeper initialization failed."
        )

    return _gatekeeper


def screen_with_gatekeeper(image, filename):
    """
    Enforce blood-smear screening before LeukNet classification.

    Images above the anomaly threshold are rejected.
    Gatekeeper failures do not silently bypass screening.
    """

    if not gatekeeper_enabled():
        return None

    if image is None:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Could not decode '{filename}'. "
                "Please upload a valid microscope image."
            ),
        )

    gatekeeper = get_gatekeeper()

    if gatekeeper is None:
        raise HTTPException(
            status_code=503,
            detail=(
                "Blood-smear image screening is currently "
                "unavailable. Your image was not classified. "
                "Please try again later."
            ),
        )

    try:
        result = gatekeeper.evaluate(image)

        score = float(result["anomaly_score"])
        threshold = float(result["threshold"])

        if not math.isfinite(score) or not math.isfinite(threshold):
            raise ValueError(
                "Gatekeeper returned an invalid score or threshold."
            )

        log.info(
            "Gatekeeper result | file=%s | score=%.4f | "
            "threshold=%.4f",
            filename,
            score,
            threshold,
        )

        if score > threshold:
            log.warning(
                "Image rejected by Gatekeeper: %s",
                filename,
            )

            raise HTTPException(
                status_code=422,
                detail=(
                    f"'{filename}' does not appear to be "
                    "a blood-smear microscope image. "
                    "Please upload a valid blood-smear image."
                ),
            )

        log.info(
            "Image accepted by Gatekeeper: %s",
            filename,
        )

        return result

    except HTTPException:
        raise

    except Exception as exc:
        log.exception(
            "Gatekeeper screening failed for %s.",
            filename,
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Image screening failed. "
                "The image was not classified. "
                "Please try again later."
            ),
        ) from exc


def get_session_or_404(
    db: Session,
    session_id: str,
    user: User,
) -> AnalysisSession:

    sess = db.get(
        AnalysisSession,
        session_id,
    )

    if sess is None or sess.user_id != user.id:
        raise HTTPException(
            404,
            "Analysis session not found "
            "(it may have expired). Start a new session.",
        )

    return sess


def session_aggregate(
    sess: AnalysisSession,
    with_template: bool = True,
) -> Aggregate:

    s = get_settings()

    agg = aggregate(
        sess.findings,
        s,
    )

    summary = sess.summary or (
        template_summary(agg, s)
        if with_template
        else ""
    )

    return Aggregate(
        **agg,
        summary=summary,
        summary_source=(
            sess.summary_source
            or ("template" if summary else "")
        ),
    )


@router.post(
    "/predict",
    response_model=PredictionOut,
)
def predict(
    request: Request,
    files: list[UploadFile] = File(
        ...,
        description=(
            "Blood-smear microscope images "
            "(JPEG/PNG/WEBP/BMP/TIFF) or PDFs"
        ),
    ),
    session_id: str | None = Form(
        None,
        description=(
            "Add these samples to an existing analysis session"
        ),
    ),
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):

    """
    Screen uploads with Gatekeeper before LeukNet classification.
    Store successful analyses in a server-side session.
    """

    log.info(
        "Prediction request received: %d file(s).",
        len(files),
    )

    s = get_settings()
    ml = request.app.state.ml

    if not ml.ready:
        raise HTTPException(
            503,
            f"Model is not loaded: {ml.error}",
        )

    if not files:
        raise HTTPException(
            400,
            "No files uploaded.",
        )

    if len(files) > s.max_files_per_request:
        raise HTTPException(
            413,
            (
                f"A maximum of {s.max_files_per_request} "
                "files is allowed per request."
            ),
        )

    # Initialize Gatekeeper before processing uploads.
    if gatekeeper_enabled():
        if get_gatekeeper() is None:
            raise HTTPException(
                503,
                "Gatekeeper is enabled but unavailable. "
                "No images were classified.",
            )

    # Remove abandoned analysis drafts.
    cutoff = (
        datetime.now(timezone.utc)
        - timedelta(hours=s.session_ttl_hours)
    )

    db.execute(
        delete(AnalysisSession).where(
            AnalysisSession.created_at < cutoff
        )
    )

    db.commit()

    sess = (
        get_session_or_404(
            db,
            session_id,
            user,
        )
        if session_id
        else None
    )

    existing = (
        len(sess.findings)
        if sess
        else 0
    )

    limit = s.max_upload_mb * 1024 * 1024

    analyses = []

    for f in files:

        if f.content_type not in ALLOWED_TYPES:
            raise HTTPException(
                415,
                (
                    f"'{f.filename}': unsupported type "
                    f"{f.content_type}. Use JPEG, PNG, "
                    "WEBP, BMP, TIFF or PDF."
                ),
            )

        raw = f.file.read(limit + 1)

        if len(raw) > limit:
            raise HTTPException(
                413,
                (
                    f"'{f.filename}' exceeds "
                    f"{s.max_upload_mb} MB."
                ),
            )

        expanded_images = ml.expand_upload(
            f.filename or "sample",
            raw,
            f.content_type,
        )

        if not expanded_images:
            raise HTTPException(
                422,
                (
                    f"Could not extract an image from "
                    f"'{f.filename}'."
                ),
            )

        for name, img, err in expanded_images:

            # Screen successfully decoded images first.
            if img is not None:
                screen_with_gatekeeper(
                    img,
                    name,
                )

            elif gatekeeper_enabled() and not err:
                raise HTTPException(
                    422,
                    f"Could not decode image '{name}'.",
                )

            # Only accepted images reach LeukNet.
            analyses.append(
                ml.analyze_image(
                    name,
                    img,
                    err,
                )
            )

    if existing + len(analyses) > s.max_samples_per_session:
        raise HTTPException(
            413,
            (
                f"A session can hold at most "
                f"{s.max_samples_per_session} samples."
            ),
        )

    findings = [
        Finding(**a.__dict__)
        for a in analyses
    ]

    stored = [
        f.model_dump(
            exclude={"original_image"}
        )
        for f in findings
    ]

    if sess is None:

        sess = AnalysisSession(
            user_id=user.id,
            findings=stored,
        )

        db.add(sess)

    else:

        sess.findings = [
            *sess.findings,
            *stored,
        ]

        sess.summary = ""
        sess.summary_source = ""

    db.commit()
    db.refresh(sess)

    log.info(
        "Prediction completed successfully. "
        "Session=%s, samples=%d",
        sess.id,
        len(findings),
    )

    return PredictionOut(
        session_id=sess.id,
        findings=findings,
        aggregate=session_aggregate(sess),
        model_info=ml.info,
    )
