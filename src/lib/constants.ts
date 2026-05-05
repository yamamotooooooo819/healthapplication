export const MEAL_TYPES = [
  { value: 'breakfast', label: '朝食' },
  { value: 'lunch', label: '昼食' },
  { value: 'dinner', label: '夕食' },
  { value: 'snack', label: '間食' },
] as const;

export const DEFAULT_CALORIE_GOAL = 2500;
export const DEFAULT_PROTEIN_GOAL = 150;
export const DEFAULT_FAT_GOAL = 70;
export const DEFAULT_CARBS_GOAL = 300;

export const ACTIVITY_LEVEL_OPTIONS = [
  { value: 'sedentary', label: '活動量少（ほぼ動かない）' },
  { value: 'light', label: '軽い（週1-3日軽い運動）' },
  { value: 'moderate', label: '中程度（週3-5日中程度の運動）' },
  { value: 'active', label: '高い（週6-7日激しい運動）' },
  { value: 'very_active', label: '非常に高い（毎日激しい運動）' },
] as const;

export const TRAINING_GOALS = [
  { value: 'muscle_gain', label: '筋力向上' },
  { value: 'fat_loss', label: '脂肪減少' },
  { value: 'maintenance', label: 'メンテナンス' },
  { value: 'recomposition', label: 'リコンポジション' },
] as const;

// MEXT 2020 (八訂) の食品群を吸収できるよう拡張済み。
// scripts/generate-mext-seed.js の GROUP_TO_CATEGORY マップと一致させること。
export const FOOD_CATEGORIES = [
  '肉類',
  '魚介類',
  '大豆製品',
  '卵・乳製品',
  '炭水化物',
  '野菜',
  '果物',
  'きのこ',
  '海藻',
  'ナッツ・種子',
  '油・脂肪',
  '調味料',
  '菓子',
  '飲料',
  '調理済み',
  'サプリメント',
] as const;

export const MACRO_COLORS = {
  protein: '#3B82F6', // Blue
  fat: '#F59E0B',     // Yellow/Amber
  carbs: '#10B981',   // Green
} as const;

export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
