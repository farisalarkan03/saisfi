-- =========================================================
-- 0025: URL baru
--   Halaman Page Builder : saisfi.my.id/{slug}
--   Undangan             : saisfi.my.id/invite/{slug}[/{tamu}]
-- Link undangan lama (/{slug}, /{slug}/{tamu}) dialihkan otomatis oleh aplikasi
-- ke /invite/..., kecuali slug tersebut dipakai halaman Page Builder.
-- =========================================================

-- 1. Reserved slug halaman: 'invite' harus dicadangkan (NOT VALID: tidak memeriksa baris lama)
alter table public.builder_pages drop constraint if exists builder_pages_slug_reserved;
alter table public.builder_pages add constraint builder_pages_slug_reserved
  check (slug <> all (array[
    'admin','superadmin','share','assets','audio','images','api','login','u','static',
    'favicon','robots','functions','contoh','invitation','page','harga',
    'syarat-ketentuan','kebijakan-privasi','terms','privacy','p','pages','media','invite'
  ])) not valid;

-- 2. Helper: apakah slug sudah dipakai undangan atau halaman (lintas semua pemilik)
create or replace function public.slug_in_use(
  p_slug         text,
  p_exclude_page uuid default null,
  p_exclude_inv  uuid default null
)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.invitations i
    where i.slug = lower(trim(p_slug))
      and (p_exclude_inv is null or i.id <> p_exclude_inv)
  ) or exists (
    select 1 from public.builder_pages b
    where b.slug = lower(trim(p_slug))
      and (p_exclude_page is null or b.id <> p_exclude_page)
  );
$$;

revoke execute on function public.slug_in_use(text, uuid, uuid) from public, anon;
grant  execute on function public.slug_in_use(text, uuid, uuid) to authenticated;

-- 3. Slug halaman tidak boleh sama dengan slug undangan yang sudah ada,
--    supaya link undangan lama (/{slug}) tidak tertimpa halaman.
create or replace function public.enforce_page_slug_unique()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.invitations i where i.slug = new.slug) then
    raise exception 'Slug "%" sudah dipakai oleh sebuah undangan', new.slug
      using errcode = '23505';
  end if;
  return new;
end $$;

drop trigger if exists builder_pages_slug_unique_x on public.builder_pages;
create trigger builder_pages_slug_unique_x
  before insert or update of slug on public.builder_pages
  for each row execute function public.enforce_page_slug_unique();
