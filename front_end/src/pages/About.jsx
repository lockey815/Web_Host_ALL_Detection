import { Link } from "react-router-dom";

export default function About() {
  return (
    <div className="page-narrow">
      <p><Link to="/">← Back</Link></p>

      <h1>About ALL-Screen</h1>

      <p>
        ALL-Screen is a web-based platform designed to support the review of
        microscopic blood smear images in the context of acute lymphoblastic
        leukemia (ALL). It combines AI-assisted image classification with
        patient records, screening review, printable reports and QR-code
        verification.
      </p>

      <p>
        The current image-classification model identifies suspected blast
        and non-blast regions. It is a preliminary screening component,
        not a validated ALL-specific diagnostic model.
      </p>

      <h2 style={{ marginTop: "1.4rem" }}>How it works</h2>

      <ol className="steps">
        <li>
          <div>
            <strong>Register the patient.</strong><br />
            <span className="muted">
              Enter patient information to associate screening sessions
              and reports with the correct record.
            </span>
          </div>
        </li>

        <li>
          <div>
            <strong>Upload blood smear images.</strong><br />
            <span className="muted">
              Submit supported image files through the Slide Analysis
              section for AI-assisted classification.
            </span>
          </div>
        </li>

        <li>
          <div>
            <strong>Review the analysis.</strong><br />
            <span className="muted">
              Examine the model output and any suspected blast regions.
              Results should be reviewed by qualified laboratory personnel.
            </span>
          </div>
        </li>

        <li>
          <div>
            <strong>Save and generate reports.</strong><br />
            <span className="muted">
              Reviewed screening sessions can be saved and accessed
              through the Screening Reports section.
            </span>
          </div>
        </li>

        <li>
          <div>
            <strong>Verify reports.</strong><br />
            <span className="muted">
              QR-code verification allows users to confirm that a report
              was issued by this platform.
            </span>
          </div>
        </li>
      </ol>

      <h2 style={{ marginTop: "1.4rem" }}>Understanding the results</h2>

      <p>
        <strong>Blast:</strong> The model identifies an image region as
        potentially containing blast-like cells.
      </p>
      <p>
        <strong>Non-blast:</strong> The model classifies the image region
        as non-blast.
      </p>
      <p>
        <strong>Uncertain or unsuitable image:</strong> The submitted image
        may require image-quality review or further assessment.
      </p>

      <h2 style={{ marginTop: "1.4rem" }}>Important limitations</h2>

      <p className="muted">
        ALL-Screen is a screening-support platform, not a diagnostic tool.
        Its current model has not been established as an ALL-specific
        diagnostic system. A blast-like classification does not confirm
        leukemia, and a non-blast classification does not exclude it.
        Results must be interpreted by qualified healthcare professionals
        alongside clinical findings and appropriate laboratory
        investigations, which may include blood counts, expert blood-film
        examination, flow cytometry and other confirmatory tests.
      </p>
    </div>
  );
}
