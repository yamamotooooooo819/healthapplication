-- ============================================================
-- SEED FOOD DATABASE WITH COMMON JAPANESE FOODS
-- ============================================================

-- Meat / 肉類
INSERT INTO public.food_items (name, name_en, category, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g, serving_size_g) VALUES
('鶏胸肉', 'Chicken breast', '肉類', 165, 31, 3.6, 0, 100),
('鶏もも肉', 'Chicken thigh', '肉類', 253, 20, 19, 0, 100),
('牛赤身肉', 'Lean beef', '肉類', 133, 21, 5.3, 0, 100),
('豚ロース', 'Pork loin', '肉類', 263, 20, 21, 0, 100),
('豚肩ロース', 'Pork shoulder', '肉類', 215, 21, 14, 0, 100),
('ツナ缶（水煮）', 'Canned tuna (water)', '肉類', 71, 16, 0.5, 0, 100),
('鶏ひき肉', 'Ground chicken', '肉類', 209, 19.2, 14.7, 0, 100);

-- Seafood / 魚介類
INSERT INTO public.food_items (name, name_en, category, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g, serving_size_g) VALUES
('サーモン', 'Salmon', '魚介類', 208, 22, 13, 0, 100),
('マグロ赤身', 'Lean tuna', '魚介類', 122, 26, 1.4, 0, 100),
('サバ', 'Mackerel', '魚介類', 202, 20.6, 12.5, 0, 100),
('イワシ', 'Sardine', '魚介類', 208, 24.4, 12, 0, 100),
('タイ', 'Sea bream', '魚介類', 120, 19.8, 4.3, 0, 100),
('エビ', 'Shrimp', '魚介類', 99, 20.3, 0.8, 1.5, 100),
('タコ', 'Octopus', '魚介類', 54, 11.5, 0.7, 0, 100),
('貝類（アサリ）', 'Clams', '魚介類', 51, 9.1, 0.3, 1.9, 100);

-- Soy Products / 大豆製品
INSERT INTO public.food_items (name, name_en, category, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g, serving_size_g) VALUES
('木綿豆腐', 'Firm tofu', '大豆製品', 76, 8.2, 4.7, 1.6, 100),
('絹ごし豆腐', 'Silken tofu', '大豆製品', 55, 4.9, 3, 2.1, 100),
('納豆', 'Natto', '大豆製品', 200, 16.5, 11.3, 5.4, 50),
('枝豆', 'Edamame', '大豆製品', 95, 11, 5, 6.3, 100),
('豆乳', 'Soy milk', '大豆製品', 46, 3.6, 2, 2.9, 100),
('味噌', 'Miso', '大豆製品', 161, 9.7, 5.6, 13.5, 18);

-- Eggs / Dairy / 卵・乳製品
INSERT INTO public.food_items (name, name_en, category, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g, serving_size_g) VALUES
('全卵（L）', 'Whole egg (large)', '卵・乳製品', 155, 13, 11.6, 0.6, 50),
('卵白', 'Egg white', '卵・乳製品', 52, 11, 0.3, 0.7, 30),
('卵黄', 'Egg yolk', '卵・乳製品', 322, 16, 26.5, 1.1, 18),
('ギリシャヨーグルト', 'Greek yogurt', '卵・乳製品', 59, 10.2, 0.4, 3.3, 100),
('カッテージチーズ', 'Cottage cheese', '卵・乳製品', 98, 11, 5, 3.4, 100),
('低脂肪牛乳', 'Low-fat milk', '卵・乳製品', 49, 3.3, 1.5, 4.8, 100),
('チーズ（ナチュラル）', 'Natural cheese', '卵・乳製品', 402, 25, 33, 1.3, 28);

-- Carbohydrates / 炭水化物
INSERT INTO public.food_items (name, name_en, category, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g, serving_size_g) VALUES
('白米', 'White rice (cooked)', '炭水化物', 156, 2.7, 0.3, 37, 100),
('玄米', 'Brown rice (cooked)', '炭水化物', 150, 3, 1, 32, 100),
('オートミール', 'Oatmeal (dry)', '炭水化物', 389, 16.9, 6.9, 66.3, 40),
('さつまいも', 'Sweet potato', '炭水化物', 103, 1.6, 0.1, 24, 100),
('ジャガイモ（ゆで）', 'Boiled potato', '炭水化物', 70, 1.7, 0.1, 16, 100),
('そば（ゆで）', 'Buckwheat noodles', '炭水化物', 99, 4.8, 0.4, 20.8, 100),
('うどん（ゆで）', 'Udon noodles', '炭水化物', 95, 2.6, 0.3, 21, 100),
('食パン', 'Bread (white)', '炭水化物', 264, 9.3, 4.3, 46.7, 30),
('全粒粉パン', 'Whole wheat bread', '炭水化物', 217, 8.7, 3.6, 40.5, 30),
('バナナ', 'Banana', '炭水化物', 86, 1.1, 0.2, 22.8, 100);

-- Vegetables / 野菜
INSERT INTO public.food_items (name, name_en, category, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g, serving_size_g) VALUES
('ブロッコリー', 'Broccoli', '野菜', 34, 2.8, 0.4, 7, 100),
('ほうれん草', 'Spinach', '野菜', 20, 2.2, 0.4, 3.1, 100),
('キャベツ', 'Cabbage', '野菜', 25, 1.3, 0.1, 5.8, 100),
('トマト', 'Tomato', '野菜', 18, 0.9, 0.2, 3.9, 100),
('レタス', 'Lettuce', '野菜', 15, 0.9, 0.2, 2.9, 100),
('ニンジン', 'Carrot', '野菜', 36, 0.9, 0.2, 8.5, 100),
('タマネギ', 'Onion', '野菜', 37, 1.4, 0.1, 8.8, 100),
('ピーマン', 'Bell pepper', '野菜', 31, 1, 0.3, 7, 100),
('キュウリ', 'Cucumber', '野菜', 16, 0.6, 0.1, 3.6, 100),
('大根', 'Daikon radish', '野菜', 18, 0.6, 0.1, 4.1, 100);

-- Fruits / 果物
INSERT INTO public.food_items (name, name_en, category, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g, serving_size_g) VALUES
('リンゴ', 'Apple', '果物', 52, 0.3, 0.2, 14, 100),
('イチゴ', 'Strawberry', '果物', 34, 0.9, 0.4, 8.1, 100),
('オレンジ', 'Orange', '果物', 46, 0.9, 0.1, 11.8, 100),
('グレープフルーツ', 'Grapefruit', '果物', 38, 0.8, 0.1, 9.6, 100),
('ブドウ', 'Grapes', '果物', 67, 0.6, 0.4, 17, 100),
('キウイ', 'Kiwi', '果物', 61, 1.1, 0.5, 14.7, 100),
('マンゴー', 'Mango', '果物', 60, 0.8, 0.4, 15, 100),
('アボカド', 'Avocado', '果物', 160, 2, 15, 9, 100);

-- Nuts & Seeds / ナッツ・種子
INSERT INTO public.food_items (name, name_en, category, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g, serving_size_g) VALUES
('アーモンド', 'Almonds', 'ナッツ・種子', 579, 21.2, 50.6, 22.2, 28),
('ピーナッツバター', 'Peanut butter', 'ナッツ・種子', 588, 25.4, 50, 19.5, 32),
('くるみ', 'Walnuts', 'ナッツ・種子', 654, 9, 65.2, 14, 28),
('カシューナッツ', 'Cashews', 'ナッツ・種子', 553, 18, 44, 30, 28),
('ごま', 'Sesame seeds', 'ナッツ・種子', 565, 17.3, 50, 20, 9);

-- Oils & Fats / 油・脂肪
INSERT INTO public.food_items (name, name_en, category, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g, serving_size_g) VALUES
('オリーブオイル', 'Olive oil', '油・脂肪', 884, 0, 100, 0, 10),
('バター', 'Butter', '油・脂肪', 717, 0.9, 81.7, 0.1, 10),
('ココナッツオイル', 'Coconut oil', '油・脂肪', 892, 0, 99.1, 0, 10);

-- Protein Powder / タンパク質粉末
INSERT INTO public.food_items (name, name_en, category, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g, serving_size_g) VALUES
('ホエイプロテイン（粉末）', 'Whey protein powder', 'サプリメント', 387, 80, 5.5, 6, 30),
('カゼインプロテイン（粉末）', 'Casein protein powder', 'サプリメント', 390, 82, 4, 5, 30);

-- Japanese Special / 日本の特別な食品
INSERT INTO public.food_items (name, name_en, category, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g, serving_size_g) VALUES
('焼き鳥（鶏もも）', 'Yakitori (chicken thigh)', '肉類', 221, 19, 16, 0, 50),
('焼き鳥（鶏胸肉）', 'Yakitori (chicken breast)', '肉類', 135, 26, 4, 0, 50),
('寿司（サーモン）', 'Sushi (salmon)', '米飯', 159, 6.3, 1.9, 29.5, 50),
('天ぷら（海老）', 'Tempura (shrimp)', '揚げ物', 256, 6.7, 18, 22, 50),
('唐揚げ', 'Karaage (fried chicken)', '揚げ物', 362, 13.5, 31.6, 11.4, 50),
('みそ汁', 'Miso soup', 'スープ', 30, 1.7, 0.5, 4, 150),
('お粥', 'Rice porridge', '米飯', 71, 1.4, 0.1, 16, 100),
('おにぎり（梅）', 'Rice ball (plum)', '米飯', 106, 1.5, 0.3, 23.6, 50);

-- Common Combination Foods / よくある組み合わせ
INSERT INTO public.food_items (name, name_en, category, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g, serving_size_g) VALUES
('チキン＆ライス', 'Chicken & rice', '定食', 200, 20, 8, 18, 200),
('サーモン＆アスパラ', 'Salmon & asparagus', '定食', 180, 24, 9, 2, 200),
('ツナサラダ', 'Tuna salad', 'サラダ', 130, 20, 4, 6, 150);
