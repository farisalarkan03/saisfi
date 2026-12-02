-- =========================================================
-- TABEL PROFILES (otomatis dibuat saat user sign up)
-- =========================================================
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  full_name   text,
  avatar_url  text,
  role        text not null default 'customer'
                   check (role in ('customer', 'superadmin')),
  plan        text not null default 'free'
                   check (plan in ('free', 'pro', 'unlimited')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index profiles_role_idx on public.profiles (role);
create index profiles_email_idx on public.profiles (email);

-- Trigger updated_at
create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- =========================================================
-- TRIGGER: buat profil otomatis saat user baru signup
-- (mendukung Google OAuth & email/password)
-- =========================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(new.email, '@', 1)
    ),
    coalesce(
      new.raw_user_meta_data->>'avatar_url',
      new.raw_user_meta_data->>'picture',
      ''
    )
  )
  on conflict (id) do update
    set email      = excluded.email,
        full_name  = coalesce(excluded.full_name, profiles.full_name),
        avatar_url = coalesce(nullif(excluded.avatar_url, ''), profiles.avatar_url),
        updated_at = now();
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================
alter table public.profiles enable row level security;

-- Helper: cek apakah user saat ini adalah superadmin
-- Menggunakan security definer agar tidak terjadi infinite recursion
create or replace function public.is_superadmin()
returns boolean
language sql security definer
set search_path = public
stable
as $$
  select coalesce(
    (select role = 'superadmin' from public.profiles where id = auth.uid()),
    false
  );
$$;

-- Customer hanya boleh baca/update profil sendiri
create policy profiles_self on public.profiles
  for all to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = 'customer');  -- customer tidak bisa ubah role diri sendiri

-- Superadmin bisa baca semua profil (is_superadmin() pakai security definer → no recursion)
create policy profiles_superadmin_read on public.profiles
  for select to authenticated
  using (public.is_superadmin());

-- =========================================================
-- RPC SUPERADMIN: Statistik global
-- =========================================================
create or replace function public.get_superadmin_stats()
returns table (
  total_customers     bigint,
  total_invitations   bigint,
  total_guests        bigint,
  published_inv       bigint,
  google_customers    bigint
)
language plpgsql security definer
set search_path = public
stable
as $$
begin
  if not public.is_superadmin() then
    raise exception 'Access denied: Super admin only';
  end if;

  return query
    select
      (select count(*) from public.profiles where role = 'customer')                   as total_customers,
      (select count(*) from public.invitations)                                         as total_invitations,
      (select count(*) from public.guests)                                              as total_guests,
      (select count(*) from public.invitations where is_published = true)               as published_inv,
      (select count(*) from public.profiles p
         join auth.users u on u.id = p.id
         where p.role = 'customer'
           and u.raw_app_meta_data->>'provider' = 'google')                             as google_customers;
end $$;

-- =========================================================
-- RPC SUPERADMIN: Daftar semua customer
-- =========================================================
create or replace function public.get_all_customers(
  p_limit  int default 100,
  p_offset int default 0
)
returns table (
  id               uuid,
  email            text,
  full_name        text,
  avatar_url       text,
  plan             text,
  joined_at        timestamptz,
  provider         text,
  invitation_count bigint,
  guest_count      bigint,
  last_updated     timestamptz
)
language plpgsql security definer
set search_path = public
stable
as $$
begin
  if not public.is_superadmin() then
    raise exception 'Access denied: Super admin only';
  end if;

  return query
    select
      p.id,
      p.email,
      p.full_name,
      p.avatar_url,
      p.plan,
      p.created_at                                        as joined_at,
      coalesce(u.raw_app_meta_data->>'provider', 'email') as provider,
      count(distinct i.id)                               as invitation_count,
      count(distinct g.id)                               as guest_count,
      max(coalesce(i.updated_at, p.created_at))          as last_updated
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.invitations i on i.owner_id = p.id
    left join public.guests g on g.invitation_id = i.id
    where p.role = 'customer'
    group by p.id, p.email, p.full_name, p.avatar_url, p.plan, p.created_at, u.raw_app_meta_data
    order by p.created_at desc
    limit p_limit offset p_offset;
end $$;

-- Grant execute hanya ke authenticated (RPC sendiri sudah cek is_superadmin)
grant execute on function public.is_superadmin()         to authenticated;
grant execute on function public.get_superadmin_stats()  to authenticated;
grant execute on function public.get_all_customers(int, int) to authenticated;

-- =========================================================
-- CARA SET SUPERADMIN
-- Setelah login pertama kali, jalankan SQL ini di Supabase SQL Editor:
-- UPDATE public.profiles SET role = 'superadmin' WHERE email = 'email-anda@gmail.com';
-- =========================================================
