-- =========================================================
-- 0026: Nama contoh pada template bawaan diganti ke "Fulanah & Fulan"
-- (undangan baru sendiri sudah otomatis memakai nama yang diinput user).
-- =========================================================

update public.templates
set default_sections = (
  replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(
    default_sections::text,
    'Rizka Amalia Putri, S.Pd.', 'Fulanah'),
    'Rizka Amalia Putri', 'Fulanah'),
    'Muhammad Alfarizi, S.T.', 'Fulan'),
    '@rizkaamalia', ''),
    '@alfarizi', ''),
    'Rizka & Aal', 'Fulanah & Fulan'),
    'Rizka', 'Fulanah'),
    'Aal', 'Fulan'),
    'Budi Santoso, S.T.', 'Fulan'),
    'Rani Rahmawati, S.Pd.', 'Fulanah'),
    'Budi', 'Fulan')
)::jsonb
where default_sections::text ~ '(Rizka|Aal|Budi|Rani)';

update public.templates
set default_sections = replace(default_sections::text, 'Rani', 'Fulanah')::jsonb
where default_sections::text like '%Rani%';
