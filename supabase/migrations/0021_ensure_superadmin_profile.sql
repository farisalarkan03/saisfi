-- 0021_ensure_superadmin_profile.sql
-- Pastikan baris profil ada di public.profiles untuk semua auth.users yang belum tersinkron,
-- dan tetapkan farisalarkan655@gmail.com sebagai superadmin secara permanen.

insert into public.profiles (id, email, full_name, avatar_url, role)
select
  u.id,
  u.email,
  coalesce(
    u.raw_user_meta_data->>'full_name',
    u.raw_user_meta_data->>'name',
    split_part(u.email, '@', 1)
  ),
  coalesce(
    u.raw_user_meta_data->>'avatar_url',
    u.raw_user_meta_data->>'picture',
    ''
  ),
  case
    when lower(u.email) = 'farisalarkan655@gmail.com' then 'superadmin'
    else 'customer'
  end
from auth.users u
on conflict (id) do update
set
  email = excluded.email,
  role = case
    when lower(excluded.email) = 'farisalarkan655@gmail.com' then 'superadmin'
    else public.profiles.role
  end,
  updated_at = now();
