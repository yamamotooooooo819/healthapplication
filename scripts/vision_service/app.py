from __future__ import annotations

import base64
import os
import tempfile
from functools import lru_cache
from io import BytesIO
from pathlib import Path
from typing import Any

import numpy as np
from fastapi import FastAPI, HTTPException
from PIL import Image
from pydantic import BaseModel, Field


class Point(BaseModel):
    x: float
    y: float


class BoundingBox(BaseModel):
    x: float = Field(ge=0, le=1)
    y: float = Field(ge=0, le=1)
    width: float = Field(ge=0, le=1)
    height: float = Field(ge=0, le=1)


class DetectionRequest(BaseModel):
    imageBase64: str
    mimeType: str
    mealType: str | None = None
    candidateLabels: list[str] | None = None
    includeMask: bool = True


class DetectionItem(BaseModel):
    label: str
    confidence: float = Field(ge=0, le=1)
    bbox: BoundingBox
    mask_polygon: list[Point] | None = None


class DetectionResponse(BaseModel):
    detector_name: str
    detector_version: str | None = None
    image_width: int
    image_height: int
    detections: list[DetectionItem]
    raw: dict[str, Any] | None = None


app = FastAPI(title="GroundingDINO + MobileSAM Service", version="0.2.0")

SERVICE_DIR = Path(__file__).resolve().parent
MODEL_DIR = SERVICE_DIR / "models"


def mock_detect(labels: list[str] | None) -> DetectionResponse:
    candidates = labels or ["hamburg steak", "sauce", "broccoli"]
    primary = candidates[0]
    secondary = candidates[1] if len(candidates) > 1 else "salad"

    return DetectionResponse(
        detector_name="mock-grounding-dino-sam",
        detector_version="local-dev",
        image_width=1024,
        image_height=1024,
        raw={"mocked": True},
        detections=[
            DetectionItem(
                label=primary,
                confidence=0.88,
                bbox=BoundingBox(x=0.51, y=0.58, width=0.43, height=0.34),
                mask_polygon=[
                    Point(x=0.30, y=0.43),
                    Point(x=0.71, y=0.44),
                    Point(x=0.73, y=0.73),
                    Point(x=0.28, y=0.71),
                ],
            ),
            DetectionItem(
                label=secondary,
                confidence=0.73,
                bbox=BoundingBox(x=0.32, y=0.40, width=0.17, height=0.16),
                mask_polygon=[
                    Point(x=0.24, y=0.31),
                    Point(x=0.40, y=0.33),
                    Point(x=0.43, y=0.48),
                    Point(x=0.26, y=0.47),
                ],
            ),
        ],
    )


def decode_image(request: DetectionRequest) -> tuple[Image.Image, bytes]:
    try:
        image_bytes = base64.b64decode(request.imageBase64, validate=True)
    except Exception:
        image_bytes = base64.b64decode(request.imageBase64)

    try:
        image = Image.open(BytesIO(image_bytes)).convert("RGB")
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Invalid imageBase64") from exc

    return image, image_bytes


def label_prompt(labels: list[str] | None) -> str:
    candidates = labels or ["hamburg steak", "sauce", "broccoli", "carrot", "potato"]
    return ". ".join(candidates) + "."


def cxcywh_to_xyxy_pixels(box: Any, width: int, height: int) -> tuple[float, float, float, float]:
    cx, cy, bw, bh = [float(v) for v in box]
    x1 = max(0.0, (cx - bw / 2) * width)
    y1 = max(0.0, (cy - bh / 2) * height)
    x2 = min(float(width), (cx + bw / 2) * width)
    y2 = min(float(height), (cy + bh / 2) * height)
    return x1, y1, x2, y2


def xyxy_pixels_to_bbox(
    xyxy: tuple[float, float, float, float], width: int, height: int
) -> BoundingBox:
    x1, y1, x2, y2 = xyxy
    box_width = max(1.0, x2 - x1)
    box_height = max(1.0, y2 - y1)
    return BoundingBox(
        x=(x1 + box_width / 2) / width,
        y=(y1 + box_height / 2) / height,
        width=box_width / width,
        height=box_height / height,
    )


def mask_to_polygon(mask: np.ndarray, width: int, height: int) -> list[Point] | None:
    try:
        import cv2

        binary = mask.astype("uint8") * 255
        contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if not contours:
            return None
        contour = max(contours, key=cv2.contourArea)
        epsilon = 0.01 * cv2.arcLength(contour, True)
        approx = cv2.approxPolyDP(contour, epsilon, True).reshape(-1, 2)
        if len(approx) < 3:
            return None
        return [Point(x=float(x) / width, y=float(y) / height) for x, y in approx[:80]]
    except Exception:
        return None


class GroundingDinoMobileSamRunner:
    def __init__(self) -> None:
        self.device = os.getenv("VISION_DEVICE", "cpu")
        self.box_threshold = float(os.getenv("GROUNDING_DINO_BOX_THRESHOLD", "0.28"))
        self.text_threshold = float(os.getenv("GROUNDING_DINO_TEXT_THRESHOLD", "0.25"))
        self._load_models()

    def _load_models(self) -> None:
        try:
            import torch
            import groundingdino
            from groundingdino.util.inference import load_model
        except ImportError as exc:
            raise RuntimeError(
                "GroundingDINO dependencies are not installed. "
                "Install scripts/vision_service/requirements-real.txt first."
            ) from exc

        groundingdino_dir = Path(groundingdino.__file__).resolve().parent
        default_config = groundingdino_dir / "config" / "GroundingDINO_SwinT_OGC.py"
        default_dino_weights = MODEL_DIR / "groundingdino_swint_ogc.pth"
        config_path = os.getenv("GROUNDING_DINO_CONFIG", str(default_config))
        weights_path = os.getenv("GROUNDING_DINO_WEIGHTS", str(default_dino_weights))
        if not Path(config_path).exists():
            raise RuntimeError(f"GROUNDING_DINO_CONFIG was not found: {config_path}")
        if not Path(weights_path).exists():
            raise RuntimeError(f"GROUNDING_DINO_WEIGHTS was not found: {weights_path}")

        self.torch = torch
        self.dino_model = load_model(config_path, weights_path, device=self.device)

        try:
            from mobile_sam import SamPredictor, sam_model_registry
        except ImportError:
            try:
                from segment_anything import SamPredictor, sam_model_registry
            except ImportError as exc:
                raise RuntimeError(
                    "MobileSAM dependencies are not installed. "
                    "Install scripts/vision_service/requirements-real.txt first."
                ) from exc

        sam_type = os.getenv("MOBILE_SAM_MODEL_TYPE", "vit_t")
        default_sam_weights = MODEL_DIR / "mobile_sam.pt"
        sam_weights = os.getenv("MOBILE_SAM_WEIGHTS", str(default_sam_weights))
        if not Path(sam_weights).exists():
            raise RuntimeError(f"MOBILE_SAM_WEIGHTS was not found: {sam_weights}")

        sam = sam_model_registry[sam_type](checkpoint=sam_weights)
        sam.to(device=self.device)
        self.sam_predictor = SamPredictor(sam)

    def detect(self, request: DetectionRequest) -> DetectionResponse:
        from groundingdino.util.inference import load_image, predict

        image, image_bytes = decode_image(request)
        width, height = image.size

        suffix = ".jpg"
        if request.mimeType == "image/png":
            suffix = ".png"
        elif request.mimeType == "image/webp":
            suffix = ".webp"

        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as file:
            image_path = Path(file.name)
            file.write(image_bytes)

        try:
            image_source, image_tensor = load_image(str(image_path))
            boxes, logits, phrases = predict(
                model=self.dino_model,
                image=image_tensor,
                caption=label_prompt(request.candidateLabels),
                box_threshold=self.box_threshold,
                text_threshold=self.text_threshold,
                device=self.device,
            )
        finally:
            image_path.unlink(missing_ok=True)

        if len(boxes) == 0:
            return DetectionResponse(
                detector_name="grounding-dino-mobile-sam",
                detector_version="0.2.0",
                image_width=width,
                image_height=height,
                detections=[],
                raw={"prompt": label_prompt(request.candidateLabels), "empty": True},
            )

        image_np = np.asarray(image)
        self.sam_predictor.set_image(image_np)

        detections: list[DetectionItem] = []
        xyxy_boxes = [cxcywh_to_xyxy_pixels(box, width, height) for box in boxes]
        transformed_boxes = self.sam_predictor.transform.apply_boxes_torch(
            self.torch.tensor(xyxy_boxes, device=self.device), image_np.shape[:2]
        )

        masks, _, _ = self.sam_predictor.predict_torch(
            point_coords=None,
            point_labels=None,
            boxes=transformed_boxes,
            multimask_output=False,
        )

        for index, phrase in enumerate(phrases):
            label = str(phrase).strip()
            if not label:
                continue

            xyxy = xyxy_boxes[index]
            confidence = float(logits[index].detach().cpu().item())
            mask = masks[index][0].detach().cpu().numpy().astype(bool)
            polygon = mask_to_polygon(mask, width, height) if request.includeMask else None

            detections.append(
                DetectionItem(
                    label=label,
                    confidence=confidence,
                    bbox=xyxy_pixels_to_bbox(xyxy, width, height),
                    mask_polygon=polygon,
                )
            )

        return DetectionResponse(
            detector_name="grounding-dino-mobile-sam",
            detector_version="0.2.0",
            image_width=width,
            image_height=height,
            detections=detections,
            raw={
                "prompt": label_prompt(request.candidateLabels),
                "box_threshold": self.box_threshold,
                "text_threshold": self.text_threshold,
                "device": self.device,
            },
        )


@lru_cache(maxsize=1)
def real_runner() -> GroundingDinoMobileSamRunner:
    return GroundingDinoMobileSamRunner()


@app.get("/health")
def health() -> dict[str, str]:
    provider = os.getenv("DETECTOR_PROVIDER", "mock")
    return {"status": "ok", "provider": provider}


@app.post("/detect", response_model=DetectionResponse)
def detect(request: DetectionRequest) -> DetectionResponse:
    provider = os.getenv("DETECTOR_PROVIDER", "mock")
    if provider == "mock":
        return mock_detect(request.candidateLabels)
    if provider in {"grounding-dino-mobile-sam", "real"}:
        try:
            return real_runner().detect(request)
        except RuntimeError as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc

    raise HTTPException(
        status_code=400,
        detail=f"Unknown DETECTOR_PROVIDER: {provider}",
    )
