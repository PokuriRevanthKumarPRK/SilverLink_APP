/*
# Seed interest catalogue

1. Plain-English explanation
   Populates the `interests` table with the 14 interest options that the Customer
   onboarding form offers, each with translated names in English, Chinese, Malay and
   Tamil. Safe to re-run: existing rows are updated, no rows are deleted.

2. Tables affected
   - `interests` (insert only, no schema change)
*/

INSERT INTO public.interests (id, name_en, name_zh, name_ms, name_ta) VALUES
  ('gardening', 'Gardening', '园艺', 'Berkebun', 'தோட்டக்கலை'),
  ('cooking', 'Cooking', '烹饪', 'Memasak', 'சமையல்'),
  ('music', 'Music', '音乐', 'Muzik', 'இசை'),
  ('walking', 'Walking', '散步', 'Berjalan', 'நடைப்பயணம்'),
  ('reading', 'Reading', '阅读', 'Membaca', 'வாசிப்பு'),
  ('chess', 'Chess', '国际象棋', 'Catur', 'சதுரங்கம்'),
  ('travelling', 'Travelling', '旅行', 'Melancong', 'பயணம்'),
  ('exercise', 'Exercise', '运动', 'Senaman', 'உடற்பயிற்சி'),
  ('art', 'Art', '艺术', 'Seni', 'கலை'),
  ('photography', 'Photography', '摄影', 'Fotografi', 'புகைப்படம்'),
  ('pets', 'Pets', '宠物', 'Haiwan peliharaan', 'செல்லப்பிராணிகள்'),
  ('traditional_culture', 'Traditional Culture', '传统文化', 'Kebudayaan tradisional', 'பாரம்பரிய கலாச்சாரம்'),
  ('mahjong', 'Mahjong', '麻将', 'Mahjong', 'மஹ்ஜாங்'),
  ('tai_chi', 'Tai Chi', '太极拳', 'Tai Chi', 'தாய் சி')
ON CONFLICT (id) DO UPDATE
SET name_en = EXCLUDED.name_en,
    name_zh = EXCLUDED.name_zh,
    name_ms = EXCLUDED.name_ms,
    name_ta = EXCLUDED.name_ta;
