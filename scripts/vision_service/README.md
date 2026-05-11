# Vision Service

Next.js から呼び出す GroundingDINO + MobileSAM 用の FastAPI サービスです。

`DETECTOR_PROVIDER=mock` は開発確認用の固定レスポンスを返します。
`DETECTOR_PROVIDER=grounding-dino-mobile-sam` は実際の GroundingDINO + MobileSAM 推論を実行します。

## Mock 起動

```powershell
cd scripts/vision_service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
$env:DETECTOR_PROVIDER="mock"
uvicorn app:app --reload --port 8001
```

Next.js 側では次を設定します。

```powershell
$env:GROUNDING_DINO_SAM_ENDPOINT="http://127.0.0.1:8001/detect"
```

## Real 起動

```powershell
cd scripts/vision_service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements-real.txt
.\download-models.ps1
```

モデルは `scripts/vision_service/models/` に保存されます。このフォルダは Git 管理外です。

```powershell
$env:DETECTOR_PROVIDER="grounding-dino-mobile-sam"
$env:VISION_DEVICE="cpu"
$env:GROUNDING_DINO_BOX_THRESHOLD="0.28"
$env:GROUNDING_DINO_TEXT_THRESHOLD="0.25"
uvicorn app:app --reload --port 8001
```

GPU が使える環境では `VISION_DEVICE="cuda"` に変更できます。

デフォルトでは次を自動で使います。

- GroundingDINO config: インストール済み package 内の `GroundingDINO_SwinT_OGC.py`
- GroundingDINO weights: `scripts/vision_service/models/groundingdino_swint_ogc.pth`
- MobileSAM weights: `scripts/vision_service/models/mobile_sam.pt`

別の場所に置く場合は `GROUNDING_DINO_CONFIG`、`GROUNDING_DINO_WEIGHTS`、`MOBILE_SAM_WEIGHTS` を指定してください。

## API

```http
POST /detect
```

Input:

```json
{
  "imageBase64": "...",
  "mimeType": "image/jpeg",
  "mealType": "lunch",
  "candidateLabels": ["hamburg steak", "sauce", "broccoli", "carrot", "potato"],
  "includeMask": true
}
```

Output:

```json
{
  "detector_name": "grounding-dino-mobile-sam",
  "detector_version": "0.2.0",
  "image_width": 1024,
  "image_height": 768,
  "detections": [
    {
      "label": "hamburg steak",
      "confidence": 0.81,
      "bbox": { "x": 0.52, "y": 0.55, "width": 0.42, "height": 0.34 },
      "mask_polygon": [{ "x": 0.31, "y": 0.4 }]
    }
  ]
}
```
