
"""Optional ResNet18 PatchCore-style blood-smear gatekeeper."""

import json
import logging
import os
from pathlib import Path

import numpy as np
from PIL import Image
from huggingface_hub import hf_hub_download

log = logging.getLogger("leuknet.gatekeeper")

REPO_ID = os.getenv(
    "GATEKEEPER_HF_REPO",
    "Lockey815/LeukNet-Gatekeeper",
)
MODEL_FILE = "leuknet_gatekeeper_resnet18.pth"
META_FILE = "metadata.json"


class GatekeeperService:

    def __init__(self):
        self.ready = False
        self.error = None
        self.model = None
        self.memory_bank = None
        self.threshold = 43.0863203048706
        self.device = "cpu"
        self.image_size = 224
        self.torch = None

    def load(self):
        try:
            import torch
            import torch.nn as nn
            from torchvision import models

            self.torch = torch
            torch.set_num_threads(
                int(os.getenv("GATEKEEPER_THREADS", "1"))
            )

            self.device = "cpu"

            model_path = hf_hub_download(
                repo_id=REPO_ID,
                filename=MODEL_FILE,
                token=os.getenv("HF_TOKEN") or None,
            )

            metadata_path = hf_hub_download(
                repo_id=REPO_ID,
                filename=META_FILE,
                token=os.getenv("HF_TOKEN") or None,
            )

            metadata = json.loads(
                Path(metadata_path).read_text()
            )

            self.image_size = int(
                metadata.get("image_size", 224)
            )

            checkpoint = torch.load(
                model_path,
                map_location=self.device,
                weights_only=True,
            )

            if not isinstance(checkpoint, dict):
                raise ValueError("Invalid checkpoint format")

            memory = checkpoint.get("memory_bank")
            state = checkpoint.get("feature_extractor_state")

            if state is None:
                state = checkpoint.get("feature_extractor_state_dict")

            if state is None:
                state = checkpoint.get("model_state_dict")

            if memory is None or state is None:
                raise ValueError(
                    "Checkpoint must contain memory_bank and "
                    "feature_extractor_state. Actual keys: "
                    + ", ".join(checkpoint.keys())
                )

            backbone = models.resnet18(weights=None)

            self.model = nn.Sequential(
                *list(backbone.children())[:-2]
            )

            self.model.load_state_dict(state, strict=True)
            self.model.eval()
            self.model.to(self.device)

            self.memory_bank = torch.as_tensor(
                memory,
                dtype=torch.float32,
                device=self.device,
            )

            if self.memory_bank.ndim != 2:
                raise ValueError("Memory bank must be a 2D tensor")

            if self.memory_bank.shape[1] != 512:
                raise ValueError(
                    "Unexpected ResNet18 feature dimension: "
                    f"{self.memory_bank.shape}"
                )

            self.threshold = float(
                checkpoint.get(
                    "threshold",
                    metadata.get(
                        "threshold",
                        self.threshold,
                    ),
                )
            )

            self.ready = True
            self.error = None

            log.info(
                "Gatekeeper loaded: memory=%s threshold=%.4f",
                tuple(self.memory_bank.shape),
                self.threshold,
            )

        except Exception as exc:
            self.ready = False
            self.error = f"{type(exc).__name__}: {exc}"
            log.exception("Gatekeeper initialization failed")

    def evaluate(self, image: Image.Image) -> dict:
        if not self.ready:
            raise RuntimeError(self.error or "Gatekeeper not ready")

        image = image.convert("RGB").resize(
            (self.image_size, self.image_size),
            Image.Resampling.BILINEAR,
        )

        array = np.asarray(
            image,
            dtype=np.float32,
        ) / 255.0

        array = (
            array - np.array([0.485, 0.456, 0.406])
        ) / np.array([0.229, 0.224, 0.225])

        tensor = self.torch.from_numpy(
            array.transpose(2, 0, 1).copy()
        ).unsqueeze(0).to(self.device)

        with self.torch.inference_mode():
            features = self.model(tensor)

            patches = features.permute(
                0, 2, 3, 1
            ).reshape(-1, 512)

            distances = self.torch.cdist(
                patches,
                self.memory_bank,
            )

            nearest = distances.min(dim=1).values

            top_k = max(
                1,
                int(0.05 * len(nearest)),
            )

            score = self.torch.topk(
                nearest,
                top_k,
            ).values.mean().item()

        return {
            "anomaly_score": float(score),
            "threshold": self.threshold,
            "prediction": (
                "anomaly"
                if score > self.threshold
                else "blood_smear"
            ),
        }
