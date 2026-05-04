export const formatJapaneseDate = (date: Date | string): string => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();

  return `${year}年${month}月${day}日`;
};

export const formatJapaneseDateShort = (date: Date | string): string => {
  const d = new Date(date);
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const dayOfWeek = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()];

  return `${month}月${day}日(${dayOfWeek})`;
};

export const getMealTypeInJapanese = (mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack'): string => {
  const labels: Record<string, string> = {
    breakfast: '朝食',
    lunch: '昼食',
    dinner: '夕食',
    snack: '間食',
  };
  return labels[mealType] || mealType;
};

export const getCurrentDate = (): string => {
  const now = new Date();
  return now.toISOString().split('T')[0];
};
