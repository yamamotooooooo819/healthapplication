# AI 画像分析の統合

Claude Vision API を使った料理画像分析機能の設計。

## 機能概要

ユーザーが料理の写真を撮影/アップロードすると、Claude Haiku 4.5 が画像を分析し、含まれる食品とその栄養素（カロリー、タンパク質、脂質、炭水化物）を JSON 形式で返却する。

## 採用モデル

**`claude-haiku-4-5-20251001`**

選定理由：
- ビジョン対応モデルで最も高速かつ低コスト
- 食品認識タスクで十分な精度
- レイテンシが低く、ユーザー体験を損なわない

## エンドツーエンドフロー

```
1. ユーザーが /meals/add ページで「AI画像分析」タブを選択
2. <ImageUploadZone> コンポーネントが表示される
   - モバイル: capture="environment" でカメラを直接起動
   - デスクトップ: ドラッグ&ドロップ対応
3. ユーザーが画像を選択/撮影
4. クライアント側で画像をリサイズ
   - 最大 1920px、JPEG 85% 品質
   - lib/utils/image.ts の resizeImage() 関数
5. Base64 エンコード
6. POST /api/ai/analyze-food にリクエスト
   - Body: { imageBase64, mimeType }
7. サーバー側
   - Supabase Auth でユーザー検証（401 を返す可能性）
   - 画像サイズチェック（5MB 上限）
   - Claude API を呼び出し（プロンプトキャッシュ適用）
8. Claude が JSON 形式で食品リストと栄養素を返答
9. サーバー側でレスポンスをパース
10. ai_analysis_logs テーブルに監査ログを記録
11. クライアントに結果を返す
12. <ConfirmAnalysis> コンポーネントが結果を表示
13. ユーザーが各食品の量を調整可能
14. 「確定」ボタンで meal_entries テーブルに保存
```

## システムプロンプト

`src/lib/claude/food-analysis.ts` で定義。

```
あなたは食事と栄養の専門家AIです。
食事の画像を分析し、含まれる食品と栄養素を推定します。

以下のJSON形式で必ず回答してください。他のテキストは含めないでください:

{
  "detected_foods": [
    {
      "name": "食品名（日本語）",
      "name_en": "food name (English)",
      "estimated_quantity_g": 数値,
      "quantity_description": "1人前/1杯/100g等",
      "calories": 数値,
      "protein_g": 数値,
      "fat_g": 数値,
      "carbs_g": 数値,
      "confidence": 0.0〜1.0の数値
    }
  ],
  "total_calories": 数値,
  "total_protein_g": 数値,
  "total_fat_g": 数値,
  "total_carbs_g": 数値,
  "meal_description": "食事全体の簡単な説明",
  "analysis_notes": "推定の根拠や注意点",
  "overall_confidence": 0.0〜1.0の数値
}

推定が難しい場合は、最も一般的な量・調理法を仮定してください。
```

**ポイント**
- 「他のテキストは含めないでください」と明示し、純粋な JSON 出力を強制
- 各食品ごとに `confidence`（信頼度）を返させ、ユーザーに「この値は不確かかも」を伝えられる
- `analysis_notes` で推定根拠を提示、透明性を担保

## API リクエスト構造

```typescript
const response = await anthropic.messages.create({
  model: 'claude-haiku-4-5-20251001',
  max_tokens: 1024,
  system: [
    {
      type: 'text',
      text: FOOD_ANALYSIS_SYSTEM_PROMPT,
      cache_control: { type: 'ephemeral' },  // ← プロンプトキャッシュ
    },
  ],
  messages: [
    {
      role: 'user',
      content: [
        {
          type: 'image',
          source: {
            type: 'base64',
            media_type: mimeType,  // image/jpeg | image/png | image/webp
            data: imageBase64,
          },
        },
        {
          type: 'text',
          text: '画像の食事を分析して、含まれる食品と栄養素をJSON形式で教えてください。',
        },
      ],
    },
  ],
});
```

### プロンプトキャッシュの効果

`cache_control: { type: 'ephemeral' }` を system プロンプトに設定することで：

- 初回リクエスト: 通常価格でシステムプロンプトを書き込み
- 5分以内の連続リクエスト: 入力トークン料金が **約90%割引** に
- システムプロンプトは長く（約 600 トークン）、毎回送信するため効果大
- ユーザーが連続して食事を分析する場面で特に有効

## レスポンス例

```json
{
  "detected_foods": [
    {
      "name": "鶏胸肉のグリル",
      "name_en": "Grilled chicken breast",
      "estimated_quantity_g": 150,
      "quantity_description": "1人前",
      "calories": 248,
      "protein_g": 46.5,
      "fat_g": 5.4,
      "carbs_g": 0,
      "confidence": 0.92
    },
    {
      "name": "白米",
      "name_en": "White rice",
      "estimated_quantity_g": 200,
      "quantity_description": "茶碗1杯",
      "calories": 312,
      "protein_g": 5.4,
      "fat_g": 0.6,
      "carbs_g": 74,
      "confidence": 0.88
    },
    {
      "name": "ブロッコリー",
      "name_en": "Broccoli",
      "estimated_quantity_g": 80,
      "quantity_description": "副菜1人前",
      "calories": 27,
      "protein_g": 2.2,
      "fat_g": 0.3,
      "carbs_g": 5.6,
      "confidence": 0.95
    }
  ],
  "total_calories": 587,
  "total_protein_g": 54.1,
  "total_fat_g": 6.3,
  "total_carbs_g": 79.6,
  "meal_description": "鶏胸肉、白米、ブロッコリーのバランスの取れた筋トレ向け食事",
  "analysis_notes": "鶏胸肉は皮なしで調理されていると推定。白米の量は標準的な茶碗1杯（約200g）で算出。",
  "overall_confidence": 0.91
}
```

## エラーハンドリング

| シナリオ | 対応 |
|---|---|
| 未認証ユーザー | 401 Unauthorized |
| 画像なし | 400 Bad Request |
| 画像サイズ超過（>5MB） | 413 Payload Too Large |
| Claude API エラー | 500 + エラーメッセージをログ記録 |
| JSON パース失敗 | 500 + 「Invalid food analysis response format」 |
| 信頼度が低い場合 | クライアント側で警告表示（confidence < 0.5 で赤バッジ） |

## クライアント側の表示

`<ConfirmAnalysis>` コンポーネントは：

1. 検出された各食品をカード表示
2. 量（g）を編集可能なスライダー or 数値入力
3. 量を変更すると栄養素もリアルタイム再計算
4. `confidence` に応じてカードの背景色を変化（高=緑、中=黄、低=赤）
5. 「すべて確定」or「個別に削除」が可能
6. 「確定」で `meal_entries` テーブルに保存（`ai_analyzed=true` フラグ付き）

## 監査ログ

`ai_analysis_logs` テーブルに全リクエストを記録：

- 後でモデル精度の改善に活用
- ユーザーが「不正確だった」とフィードバックする機能を追加可能
- API コスト分析に使用

## コスト試算

claude-haiku-4-5 の料金（2026年5月時点）:
- 入力: $1.00 / 100万トークン
- 出力: $5.00 / 100万トークン
- プロンプトキャッシュヒット: 入力の 10%

1回の食事分析あたり：
- システムプロンプト: ~600 トークン（キャッシュ後 ~60 トークン換算）
- 画像: ~1500 トークン（解像度依存）
- ユーザーテキスト: ~30 トークン
- 出力: ~400 トークン

**1分析あたりのコスト: 約 0.003 USD（約 0.4 円）**
