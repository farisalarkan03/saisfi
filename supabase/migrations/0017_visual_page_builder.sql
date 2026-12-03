-- =========================================================
-- 0017: FITUR TAMBAHAN VISUAL PAGE BUILDER (HALAMAN, TEMPLATE, & FORM)
-- =========================================================

-- 1. Perbarui daftar reserved slug di invitations agar tidak bentrok dengan '/p' dan '/pages'
alter table public.invitations drop constraint if exists invitations_slug_reserved;
alter table public.invitations add constraint invitations_slug_reserved
  check (slug <> all (array[
    'admin','superadmin','share','assets','audio','images','api','login','u','static',
    'favicon','robots','functions','contoh','harga','syarat-ketentuan','kebijakan-privasi',
    'p','pages'
  ]));

-- 2. Tabel Halaman Builder (draft terpisah dari published agar edit aman)
create table if not exists public.builder_pages (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references auth.users(id) on delete cascade,
  title          text not null check (char_length(trim(title)) between 1 and 140),
  slug           text not null unique
                   check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 80),
  status         text not null default 'draft'
                   check (status in ('draft', 'published', 'archived')),
  draft_data     jsonb not null default '{"sections":[]}'::jsonb,
  published_data jsonb,
  seo            jsonb not null default '{}'::jsonb,
  settings       jsonb not null default '{"showHeader":true,"showFooter":true,"customCss":""}'::jsonb,
  revisions      jsonb not null default '[]'::jsonb,
  published_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists builder_pages_owner_idx  on public.builder_pages (owner_id, updated_at desc);
create index if not exists builder_pages_status_idx on public.builder_pages (status, slug);

drop trigger if exists trg_builder_pages_updated on public.builder_pages;
create trigger trg_builder_pages_updated
  before update on public.builder_pages
  for each row execute function public.set_updated_at();

alter table public.builder_pages enable row level security;
revoke all on public.builder_pages from anon;
grant select, insert, update, delete on public.builder_pages to authenticated;

drop policy if exists builder_pages_owner_all on public.builder_pages;
create policy builder_pages_owner_all on public.builder_pages
  for all to authenticated
  using (owner_id = (select auth.uid()) or public.is_superadmin())
  with check (owner_id = (select auth.uid()) or public.is_superadmin());

-- 3. Tabel Template Builder (Halaman Penuh & Blok Section; pribadi & bersama)
create table if not exists public.builder_templates (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references auth.users(id) on delete cascade,
  name          text not null check (char_length(trim(name)) between 1 and 120),
  description   text not null default '',
  kind          text not null default 'page'
                  check (kind in ('page', 'section')),
  category      text not null default 'Umum',
  tags          text[] not null default array[]::text[],
  thumbnail_url text not null default '',
  is_shared     boolean not null default false,
  content       jsonb not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists builder_templates_owner_idx  on public.builder_templates (owner_id, created_at desc);
create index if not exists builder_templates_shared_idx on public.builder_templates (is_shared, kind, category);

drop trigger if exists trg_builder_templates_updated on public.builder_templates;
create trigger trg_builder_templates_updated
  before update on public.builder_templates
  for each row execute function public.set_updated_at();

alter table public.builder_templates enable row level security;
revoke all on public.builder_templates from anon;
grant select, insert, update, delete on public.builder_templates to authenticated;

drop policy if exists builder_templates_read on public.builder_templates;
create policy builder_templates_read on public.builder_templates
  for select to authenticated
  using (owner_id = (select auth.uid()) or is_shared = true or public.is_superadmin());

drop policy if exists builder_templates_write on public.builder_templates;
create policy builder_templates_write on public.builder_templates
  for insert to authenticated
  with check (
    (owner_id = (select auth.uid()) and (is_shared = false or public.is_superadmin()))
    or public.is_superadmin()
  );

drop policy if exists builder_templates_update on public.builder_templates;
create policy builder_templates_update on public.builder_templates
  for update to authenticated
  using (owner_id = (select auth.uid()) or public.is_superadmin())
  with check (
    (owner_id = (select auth.uid()) and (is_shared = false or public.is_superadmin()))
    or public.is_superadmin()
  );

drop policy if exists builder_templates_delete on public.builder_templates;
create policy builder_templates_delete on public.builder_templates
  for delete to authenticated
  using (owner_id = (select auth.uid()) or public.is_superadmin());

-- 4. Tabel Kiriman Form dari Halaman Landing Builder
create table if not exists public.builder_form_submissions (
  id         uuid primary key default gen_random_uuid(),
  page_id    uuid not null references public.builder_pages(id) on delete cascade,
  widget_id  text not null,
  form_name  text not null default 'Form Kontak',
  payload    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists builder_form_sub_page_idx on public.builder_form_submissions (page_id, created_at desc);

alter table public.builder_form_submissions enable row level security;
revoke all on public.builder_form_submissions from anon;
grant select, delete on public.builder_form_submissions to authenticated;

drop policy if exists builder_form_sub_owner_read on public.builder_form_submissions;
create policy builder_form_sub_owner_read on public.builder_form_submissions
  for select to authenticated
  using (
    exists (
      select 1 from public.builder_pages p
      where p.id = builder_form_submissions.page_id
        and (p.owner_id = (select auth.uid()) or public.is_superadmin())
    )
  );

drop policy if exists builder_form_sub_owner_delete on public.builder_form_submissions;
create policy builder_form_sub_owner_delete on public.builder_form_submissions
  for delete to authenticated
  using (
    exists (
      select 1 from public.builder_pages p
      where p.id = builder_form_submissions.page_id
        and (p.owner_id = (select auth.uid()) or public.is_superadmin())
    )
  );

-- 5. RPC Publik: Ambil halaman builder yang sudah Published (ringan, hanya data tayang)
create or replace function public.get_published_builder_page(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_page public.builder_pages%rowtype;
begin
  select * into v_page
  from public.builder_pages
  where slug = lower(trim(coalesce(p_slug, '')))
    and status = 'published'
    and published_data is not null;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_page.id,
    'title', v_page.title,
    'slug', v_page.slug,
    'data', v_page.published_data,
    'seo', v_page.seo,
    'settings', v_page.settings,
    'published_at', v_page.published_at,
    'updated_at', v_page.updated_at
  );
end $$;

revoke execute on function public.get_published_builder_page(text) from public;
grant  execute on function public.get_published_builder_page(text) to anon, authenticated;

-- 6. RPC Publik: Simpan kiriman form dari halaman builder yang sudah Published
create or replace function public.submit_builder_form(
  p_page_slug text,
  p_widget_id text,
  p_form_name text,
  p_payload   jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_page  public.builder_pages%rowtype;
  v_count int;
  v_id    uuid;
begin
  select * into v_page
  from public.builder_pages
  where slug = lower(trim(coalesce(p_page_slug, '')))
    and status = 'published';

  if not found then
    raise exception 'Halaman tidak ditemukan atau belum dipublikasikan';
  end if;

  if pg_column_size(p_payload) > 16384 then
    raise exception 'Ukuran data form melebihi batas maksimum';
  end if;

  select count(*) into v_count
  from public.builder_form_submissions
  where page_id = v_page.id;

  if v_count >= 5000 then
    raise exception 'Kuota penyimpanan respons untuk halaman ini sudah penuh';
  end if;

  insert into public.builder_form_submissions (page_id, widget_id, form_name, payload)
  values (
    v_page.id,
    left(coalesce(p_widget_id, 'form'), 64),
    left(coalesce(nullif(trim(p_form_name), ''), 'Form Kontak'), 120),
    coalesce(p_payload, '{}'::jsonb)
  )
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

revoke execute on function public.submit_builder_form(text, text, text, jsonb) from public;
grant  execute on function public.submit_builder_form(text, text, text, jsonb) to anon, authenticated;
