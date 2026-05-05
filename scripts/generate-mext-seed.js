#!/usr/bin/env node
/**
 * Generate a Supabase migration SQL file from the MEXT 2020 food composition JSON.
 *
 * Source: https://github.com/katoharu432/standards-tables-of-food-composition-in-japan
 * License: CC BY 4.0 — must attribute "日本食品標準成分表（八訂）増補2023年" (MEXT, 2020/2023).
 *
 * Usage: node scripts/generate-mext-seed.js
 */

const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'supabase', 'seed', 'mext-2020.json');

// MEXT 18 食品群 → application categories.
// Keep in sync with src/lib/constants.ts FOOD_CATEGORIES.
const GROUP_TO_CATEGORY = {
  1: '炭水化物',     // 穀類
  2: '炭水化物',     // いも及びでん粉類
  3: '調味料',       // 砂糖及び甘味類
  4: '大豆製品',     // 豆類
  5: 'ナッツ・種子', // 種実類
  6: '野菜',         // 野菜類
  7: '果物',         // 果実類
  8: 'きのこ',       // きのこ類
  9: '海藻',         // 藻類
  10: '魚介類',      // 魚介類
  11: '肉類',        // 肉類
  12: '卵・乳製品',  // 卵類
  13: '卵・乳製品',  // 乳類
  14: '油・脂肪',    // 油脂類
  15: '菓子',        // 菓子類
  16: '飲料',        // し好飲料類
  17: '調味料',      // 調味料及び香辛料類
  18: '調理済み',    // 調理済み流通食品類
};

const BATCH_SIZE = 100;

function escSql(s) {
  // Single-quote escape for SQL string literals
  return String(s).replace(/'/g, "''");
}

function num(value, fallback = 0) {
  if (value === null || value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

function buildRow(record) {
  const category = GROUP_TO_CATEGORY[record.groupId];
  if (!category) {
    throw new Error(`Unknown groupId: ${record.groupId} for ${record.foodName}`);
  }
  // Truncate excessively long names defensively (DB column is TEXT so unlimited,
  // but keep UI happy)
  const name = String(record.foodName || '').trim().slice(0, 200);
  if (!name) return null;

  return {
    name,
    name_en: null,
    brand: null,
    category,
    calories: num(record.enercKcal),
    protein: num(record.prot),
    fat: num(record.fat),
    carbs: num(record.chocdf),
    fiber: num(record.fib),
    sodium_mg: num(record.na),
    serving_size_g: 100,
    serving_unit: 'g',
    is_verified: true,
  };
}

function main() {
  if (!fs.existsSync(SRC)) {
    console.error(`Source JSON not found: ${SRC}`);
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(SRC, 'utf8'));
  if (!Array.isArray(data)) {
    console.error('Expected JSON array');
    process.exit(1);
  }

  const rows = data
    .map(buildRow)
    .filter((r) => r !== null);

  console.error(`Prepared ${rows.length} rows from ${data.length} source records`);

  const lines = [];
  lines.push('-- ============================================================');
  lines.push('-- MEXT 2020 (八訂) Food Composition Database seed');
  lines.push('-- Source: https://github.com/katoharu432/standards-tables-of-food-composition-in-japan');
  lines.push('-- Original: 文部科学省「日本食品標準成分表（八訂）増補2023年」');
  lines.push('-- License: CC BY 4.0');
  lines.push(`-- Records: ${rows.length}`);
  lines.push('-- Generated: scripts/generate-mext-seed.js');
  lines.push('-- ============================================================');
  lines.push('');
  lines.push('-- Idempotent: skip rows whose (name, brand=NULL) already exists in food_items.');
  lines.push('-- Uses a temporary stage table because food_items has no UNIQUE constraint on name.');
  lines.push('');
  lines.push('CREATE TEMP TABLE _mext_stage (');
  lines.push('  name TEXT, name_en TEXT, brand TEXT, category TEXT,');
  lines.push('  calories_per_100g NUMERIC, protein_per_100g NUMERIC,');
  lines.push('  fat_per_100g NUMERIC, carbs_per_100g NUMERIC,');
  lines.push('  fiber_per_100g NUMERIC, sodium_mg_per_100g NUMERIC,');
  lines.push('  serving_size_g NUMERIC, serving_unit TEXT, is_verified BOOLEAN');
  lines.push(') ON COMMIT DROP;');
  lines.push('');

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    lines.push(
      'INSERT INTO _mext_stage (name, name_en, brand, category, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g, fiber_per_100g, sodium_mg_per_100g, serving_size_g, serving_unit, is_verified) VALUES'
    );
    const values = batch.map((r, idx) => {
      const tail = idx === batch.length - 1 ? ';' : ',';
      return `  ('${escSql(r.name)}', NULL, NULL, '${escSql(r.category)}', ${r.calories}, ${r.protein}, ${r.fat}, ${r.carbs}, ${r.fiber}, ${r.sodium_mg}, ${r.serving_size_g}, 'g', TRUE)${tail}`;
    });
    lines.push(...values);
    lines.push('');
  }

  lines.push('-- Insert only rows that don\'t already have a system food (created_by IS NULL) with the same name.');
  lines.push('INSERT INTO public.food_items (');
  lines.push('  name, name_en, brand, category,');
  lines.push('  calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g,');
  lines.push('  fiber_per_100g, sodium_mg_per_100g,');
  lines.push('  serving_size_g, serving_unit, is_verified, created_by');
  lines.push(')');
  lines.push('SELECT');
  lines.push('  s.name, s.name_en, s.brand, s.category,');
  lines.push('  s.calories_per_100g, s.protein_per_100g, s.fat_per_100g, s.carbs_per_100g,');
  lines.push('  s.fiber_per_100g, s.sodium_mg_per_100g,');
  lines.push('  s.serving_size_g, s.serving_unit, s.is_verified, NULL');
  lines.push('FROM _mext_stage s');
  lines.push('WHERE NOT EXISTS (');
  lines.push('  SELECT 1 FROM public.food_items f');
  lines.push('  WHERE f.name = s.name AND f.created_by IS NULL');
  lines.push(');');
  lines.push('');

  // Write output
  const ts = new Date()
    .toISOString()
    .replace(/[-:T]/g, '')
    .slice(0, 14);
  const outPath = path.join(
    __dirname,
    '..',
    'supabase',
    'migrations',
    `${ts}_mext_food_seed.sql`
  );
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
  console.error(`Wrote ${outPath}`);
}

main();
