# GroundingDINO + SAM Pipeline

## Goal

料理画像から食材候補を自動検出し、ユーザーの最小限の修正を経て、
YOLO などの軽量モデル学習用データセットへつなげる。

## When To Bring Images In

料理画像は Stage 1 の最初に取り込む。

このアプリでは、ユーザーがアップロードした料理画像を
`POST /api/ai/detect-ingredients` に渡す。API は画像を推論に使ったあと、
同じ画像を Supabase Storage の `ingredient-images` bucket に保存する。

保存した画像は `ingredient_detection_jobs.image_storage_path` にひも付く。
以降のレビュー、YOLO 変換、軽量モデル学習では、この保存済み画像を使う。

つまり画像の扱いは次の順番になる。

1. Stage 1: 画像アップロード、GroundingDINO + SAM 検出
2. Stage 2: 元画像と検出結果を Supabase に保存
3. Stage 3: ユーザーが間違いだけ修正
4. Stage 4: 保存済み画像と修正済み bbox を YOLO 形式へ変換
5. Stage 5: YOLO などの軽量モデルを学習
6. Stage 6: 健康アプリに軽量モデルを組み込む

## Flow

1. GroundingDINO で候補ラベル付き bbox を検出
2. SAM 系モデルでマスク輪郭を抽出
3. 元画像、検出ジョブ、検出結果を Supabase に保存
4. ユーザーは誤検出やラベルだけを修正
5. 修正済みデータを YOLO 形式へ変換
6. 軽量モデルを学習して健康アプリへ組み込む

## Implemented

- `ingredient-images` storage bucket
- `ingredient_detection_jobs` と `ingredient_detections` テーブル
- `POST /api/ai/detect-ingredients`
- `GET/PATCH /api/ai/detection-jobs/[jobId]`
- `GET /api/ai/detection-jobs/[jobId]/export-yolo`
- `GET /api/ai/datasets/yolo`
- `mock-grounding-dino-sam` fallback
- FastAPI mock service in `scripts/vision_service`

## Provider Contract

`GROUNDING_DINO_SAM_ENDPOINT` を設定すると、Next.js API は外部推論サービスへ
以下の JSON を POST する。

```json
{
  "imageBase64": "...",
  "mimeType": "image/jpeg",
  "mealType": "lunch",
  "candidateLabels": ["hamburg steak", "sauce", "broccoli", "carrot", "potato"],
  "includeMask": true
}
```

期待するレスポンス:

```json
{
  "detector_name": "grounding-dino-sam",
  "detector_version": "0.1.0",
  "image_width": 1024,
  "image_height": 1024,
  "detections": [
    {
      "label": "rice",
      "confidence": 0.92,
      "bbox": { "x": 0.5, "y": 0.6, "width": 0.4, "height": 0.3 },
      "mask_polygon": [
        { "x": 0.3, "y": 0.4 },
        { "x": 0.7, "y": 0.4 },
        { "x": 0.7, "y": 0.75 }
      ]
    }
  ]
}
```

## Recommended Python Side

- Detector: GroundingDINO
- Segmenter: MobileSAM
- Serving: FastAPI

最初は `GroundingDINO + MobileSAM` が扱いやすい。
学習データ収集の段階では、速度と導入しやすさのバランスがよい。

## Real Inference Provider

FastAPI service supports:

- `DETECTOR_PROVIDER=mock`
- `DETECTOR_PROVIDER=grounding-dino-mobile-sam`

Real provider requires:

```bash
GROUNDING_DINO_CONFIG=/path/to/GroundingDINO_SwinT_OGC.py
GROUNDING_DINO_WEIGHTS=/path/to/groundingdino_swint_ogc.pth
MOBILE_SAM_MODEL_TYPE=vit_t
MOBILE_SAM_WEIGHTS=/path/to/mobile_sam.pt
VISION_DEVICE=cpu
```

Next.js connects through:

```bash
GROUNDING_DINO_SAM_ENDPOINT=http://127.0.0.1:8001/detect
```

## Next Step

1. Dataset export JSON をローカルの `images/train` と `labels/train` に展開する
2. Python 推論サービスに実際の GroundingDINO + MobileSAM を接続する
3. レビュー UI に画像上の bbox overlay を追加する

## Dataset Export

修正済みデータセットは次の API で取得する。

```http
GET /api/ai/datasets/yolo?signed_urls=true
```

レスポンスには `data_yaml` と `items[]` が含まれる。
`items[].annotation` は YOLO label file の中身で、
`items[].image_signed_url` は Supabase Storage から画像を取得するための短期URL。

ローカルに YOLO dataset として展開する場合:

```bash
node scripts/materialize-yolo-dataset.mjs --input yolo-export.json --output datasets/ingredients-yolo
```

出力構成:

```text
datasets/ingredients-yolo/
  data.yaml
  images/train/<job-id>.jpg
  labels/train/<job-id>.txt
```

## Training

YOLO dataset を展開したあと、軽量モデルを学習する。

```bash
pip install -r scripts/requirements-training.txt
python scripts/train-yolo-ingredients.py --data datasets/ingredients-yolo/data.yaml --model yolo11n.pt --epochs 50
```

最初は `yolo11n.pt` や `yolov8n.pt` のような nano モデルで始める。
健康アプリへ組み込む段階では、推論速度と精度を見ながら `n` / `s` のどちらを採用するか決める。
