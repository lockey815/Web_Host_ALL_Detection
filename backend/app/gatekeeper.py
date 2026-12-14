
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

MODEL_FILE = "leuknet_gatekeeper_resnet18_compressed_calibrated.pth"
META_FILE = "metadata_calibrated.json"

DEFAULT_THRESHOLD = 42.08971405029297


class GatekeeperService:

    def __init__(self):
        self.ready = False
        self.error = None
        self.model = None
        self.memory_bank = None
        self.threshold = DEFAULT_THRESHOLD
        self.device = "cpu"
        self.image_size = 224
        self.torch = None
        self.bank_chunk_size = int(
            os.getenv("GATEKEEPER_BANK_CHUNK", "256")
        )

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

            token = os.getenv("HF_TOKEN") or None

            model_path = hf_hub_download(
                repo_id=REPO_ID,
                filename=MODEL_FILE,
                token=token,
            )

            metadata_path = hf_hub_download(
                repo_id=REPO_ID,
                filename=META_FILE,
                token=token,
            )

            metadata = json.loads(
                Path(metadata_path).read_text()
            )

            self.image_size = int(
                metadata.get("image_size", 224)
            )

            checkpoint = torch.load(
                model_path,
                map_location="cpu",
                weights_only=True,
            )

            if not isinstance(checkpoint, dict):
                raise ValueError("Invalid checkpoint format")

            memory = checkpoint.get("memory_bank")

            state = checkpoint.get(
                "feature_extractor_state"
            )

            if state is None:
                state = checkpoint.get(
                    "feature_extractor_state_dict"
                )

            if state is None:
                state = checkpoint.get(
                    "model_state_dict"
                )

            if memory is None or state is None:
                raise ValueError(
                    "Checkpoint missing memory_bank or "
                    "feature extractor state. Keys: "
                    + ", ".join(checkpoint.keys())
                )

            backbone = models.resnet18(weights=None)

            self.model = nn.Sequential(
                *list(backbone.children())[:-2]
            )

            self.model.load_state_dict(
                state,
                strict=True,
            )

            self.model.eval()
            self.model.to(self.device)

            # Retain the compact FP16 memory bank.
            self.memory_bank = torch.as_tensor(
                memory,
                dtype=torch.float16,
                device="cpu",
            ).contiguous()

            if self.memory_bank.ndim != 2:
                raise ValueError(
                    "Memory bank must be a 2D tensor"
                )

            if self.memory_bank.shape[1] != 512:
                raise ValueError(
                    "Unexpected feature dimension: "
                    f"{tuple(self.memory_bank.shape)}"
                )

            # Checkpoint threshold takes priority, then metadata.
            threshold = checkpoint.get(
                "threshold",
                metadata.get(
                    "threshold",
                    DEFAULT_THRESHOLD,
                ),
            )

            # Explicit deployment override, if required.
            self.threshold = float(
                os.getenv(
                    "GATEKEEPER_THRESHOLD",
                    str(threshold),
                )
            )

            self.ready = True
            self.error = None

            log.info(
                "Gatekeeper loaded successfully: "
                "memory=%s dtype=%s threshold=%.6f image_size=%d",
                tuple(self.memory_bank.shape),
                self.memory_bank.dtype,
                self.threshold,
                self.image_size,
            )

        except Exception as exc:
            self.ready = False
            self.error = f"{type(exc).__name__}: {exc}"
            log.exception(
                "Gatekeeper initialization failed"
            )

    def evaluate(self, image: Image.Image) -> dict:

        if not self.ready:
            raise RuntimeError(
                self.error or "Gatekeeper not ready"
            )

        image = image.convert("RGB").resize(
            (self.image_size, self.image_size),
            Image.Resampling.BILINEAR,
        )

        array = np.asarray(
            image,
            dtype=np.float32,
        ) / 255.0

        mean = np.array(
            [0.485, 0.456, 0.406],
            dtype=np.float32,
        )

        std = np.array(
            [0.229, 0.224, 0.225],
            dtype=np.float32,
        )

        array = (array - mean) / std

        tensor = self.torch.from_numpy(
            array.transpose(2, 0, 1).copy()
        ).unsqueeze(0)

        with self.torch.inference_mode():

            features = self.model(tensor)

            patches = features.permute(
                0, 2, 3, 1
            ).reshape(-1, 512)

            # Minimum distance from each patch to the memory bank.
            nearest_distances = self.torch.full(
                (patches.shape[0],),
                float("inf"),
                dtype=self.torch.float32,
            )

            # Process memory bank in chunks to limit temporary RAM.
            for start in range(
                0,
                self.memory_bank.shape[0],
                self.bank_chunk_size,
            ):

                end = min(
                    start + self.bank_chunk_size,
                    self.memory_bank.shape[0],
                )

                bank_chunk = self.memory_bank[
                    start:end
                ].to(dtype=self.torch.float32)

                distances = self.torch.cdist(
                    patches,
                    bank_chunk,
                )

                chunk_min = distances.min(dim=1).values

                nearest_distances = self.torch.minimum(
                    nearest_distances,
                    chunk_min,
                )

                del distances, bank_chunk

            top_k = max(
                1,
                int(0.05 * len(nearest_distances)),
            )

            score = self.torch.topk(
                nearest_distances,
                top_k,
            ).values.mean().item()

        prediction = (
            "anomaly"
            if score > self.threshold
            else "blood_smear"
        )

        return {
            "anomaly_score": float(score),
            "threshold": float(self.threshold),
            "prediction": prediction,
        }
