from __future__ import annotations

import argparse
from pathlib import Path


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train a lightweight ingredient YOLO model.")
    parser.add_argument(
        "--data",
        default="datasets/ingredients-yolo/data.yaml",
        help="Path to YOLO data.yaml",
    )
    parser.add_argument(
        "--model",
        default="yolo11n.pt",
        help="Base YOLO model, e.g. yolo11n.pt or yolov8n.pt",
    )
    parser.add_argument("--epochs", type=int, default=50)
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--batch", type=int, default=8)
    parser.add_argument("--project", default="runs/ingredients")
    parser.add_argument("--name", default="yolo-ingredients")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    data_path = Path(args.data)

    if not data_path.exists():
        raise SystemExit(f"data.yaml not found: {data_path}")

    try:
        from ultralytics import YOLO
    except ImportError as exc:
        raise SystemExit(
            "ultralytics is not installed. Run: pip install ultralytics"
        ) from exc

    model = YOLO(args.model)
    model.train(
        data=str(data_path),
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=args.batch,
        project=args.project,
        name=args.name,
    )


if __name__ == "__main__":
    main()
