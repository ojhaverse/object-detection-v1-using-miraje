"""Loads the vision model once and runs it on images. Everything here runs on this computer."""
from __future__ import annotations

import io
import os
import threading
import time

# Switch off the package's anonymous usage counters before importing it.
os.environ.setdefault("CACTUS_TELEMETRY", "0")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

import cactus  # noqa: E402
from PIL import Image, ImageOps, UnidentifiedImageError  # noqa: E402

from .tasks import LIVE_TASKS, TASKS  # noqa: E402


class ImageError(ValueError):
    """The uploaded file is not an image we can read."""


class VisionService:
    def __init__(self) -> None:
        self._model: cactus.Mirage | None = None
        self._lock = threading.Lock()
        self.load_error: str | None = None

    @property
    def ready(self) -> bool:
        return self._model is not None

    def load(self) -> None:
        """Download (first run only) and load the weights."""
        try:
            self._model = cactus.Mirage()
            self.load_error = None
        except Exception as exc:  # keep the server up so the UI can show the problem
            self.load_error = f"{type(exc).__name__}: {exc}"

    @staticmethod
    def open_image(data: bytes) -> Image.Image:
        try:
            img = Image.open(io.BytesIO(data))
            img.load()
        except (UnidentifiedImageError, OSError) as exc:
            raise ImageError("This file is not a readable image (try JPG, PNG or WebP).") from exc
        # Respect phone/camera rotation so boxes line up with what the browser shows.
        return ImageOps.exif_transpose(img).convert("RGB")

    def _run(self, image: Image.Image, options: dict) -> tuple[dict, int]:
        if self._model is None:
            raise RuntimeError(self.load_error or "The vision engine is still loading, try again in a moment.")
        start = time.perf_counter()
        with self._lock:
            raw = self._model.describe(image, **options)
        return raw, round((time.perf_counter() - start) * 1000)

    def analyze(self, data: bytes, task: str) -> dict:
        """Photo mode: one full analysis."""
        if task not in TASKS:
            raise KeyError(task)
        image = self.open_image(data)
        options = TASKS[task]["options"]
        raw, ms = self._run(image, options)
        return {
            "task": task,
            "image": {"width": image.width, "height": image.height},
            "coordinate_scale": 1000,  # boxes/polygons are 0..1000 relative to the image
            "inference_ms": ms,
            "options": options,
            "result": raw,
        }

    def analyze_frame(self, data: bytes, task: str) -> dict:
        """Live mode: one camera frame with the lightest settings."""
        image = self.open_image(data)
        raw, ms = self._run(image, LIVE_TASKS[task])
        return {"task": task, "inference_ms": ms, "result": raw}


service = VisionService()
