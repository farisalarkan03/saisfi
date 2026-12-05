-- 0019_form_builder.sql
-- Menu Form Builder + Database Spreadsheet bawaan SAISFI + Integrasi Opsional Google Sheets

create table if not exists public.custom_forms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  slug text not null unique,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  fields jsonb not null default '[]'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  submission_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint custom_forms_slug_format check (slug ~ '^[a-z0-9-]+$' and char_length(slug) between 2 and 80)
);

create index if not exists custom_forms_owner_idx on public.custom_forms (owner_id, updated_at desc);

create table if not exists public.custom_form_submissions (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.custom_forms(id) on delete cascade,
  status_tag text not null default 'Baru' check (status_tag in ('Baru', 'Diproses', 'Selesai', 'Ditolak')),
  data jsonb not null default '{}'::jsonb,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists custom_form_sub_form_idx on public.custom_form_submissions (form_id, created_at desc);

-- Trigger updated_at
drop trigger if exists custom_forms_set_updated_at on public.custom_forms;
create trigger custom_forms_set_updated_at
  before update on public.custom_forms
  for each row execute function public.set_updated_at();

drop trigger if exists custom_form_sub_set_updated_at on public.custom_form_submissions;
create trigger custom_form_sub_set_updated_at
  before update on public.custom_form_submissions
  for each row execute function public.set_updated_at();

-- RLS ketat: hanya pemilik & superadmin yang dapat mengakses data form & baris spreadsheet
alter table public.custom_forms enable row level security;
revoke all on public.custom_forms from anon;
grant select, insert, update, delete on public.custom_forms to authenticated;

drop policy if exists custom_forms_owner_all on public.custom_forms;
create policy custom_forms_owner_all on public.custom_forms
  for all to authenticated
  using (owner_id = auth.uid() or public.is_superadmin())
  with check (owner_id = auth.uid() or public.is_superadmin());

alter table public.custom_form_submissions enable row level security;
revoke all on public.custom_form_submissions from anon;
grant select, insert, update, delete on public.custom_form_submissions to authenticated;

drop policy if exists custom_form_sub_owner_all on public.custom_form_submissions;
create policy custom_form_sub_owner_all on public.custom_form_submissions
  for all to authenticated
  using (
    exists (
      select 1 from public.custom_forms f
      where f.id = custom_form_submissions.form_id
        and (f.owner_id = auth.uid() or public.is_superadmin())
    )
  )
  with check (
    exists (
      select 1 from public.custom_forms f
      where f.id = custom_form_submissions.form_id
        and (f.owner_id = auth.uid() or public.is_superadmin())
    )
  );

-- Cek ketersediaan slug form
create or replace function public.check_custom_form_slug(
  p_slug text,
  p_exclude_id uuid default null
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    p_slug ~ '^[a-z0-9-]+$'
    and char_length(p_slug) between 2 and 80
    and not exists (
      select 1 from public.custom_forms f
      where f.slug = p_slug
        and (p_exclude_id is null or f.id <> p_exclude_id)
    );
$$;

revoke execute on function public.check_custom_form_slug(text, uuid) from public;
grant execute on function public.check_custom_form_slug(text, uuid) to authenticated;

-- Ambil form publik (/f/:slug) tanpa membocorkan webhook rahasia milik pemilik
create or replace function public.get_public_custom_form(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', f.id,
    'title', f.title,
    'slug', f.slug,
    'description', f.description,
    'status', f.status,
    'fields', f.fields,
    'settings', coalesce(f.settings, '{}'::jsonb) - 'googleSheetWebhookUrl'
  )
  from public.custom_forms f
  where f.slug = lower(trim(p_slug))
    and f.status in ('published', 'closed')
  limit 1;
$$;

revoke execute on function public.get_public_custom_form(text) from public;
grant execute on function public.get_public_custom_form(text) to anon, authenticated;

-- Kirim form publik secara aman (rate-limited + payload bounded)
create or replace function public.submit_custom_form(
  p_slug text,
  p_data jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_form public.custom_forms%rowtype;
  v_sub_id uuid;
  v_key_count int;
begin
  perform public.check_rpc_rate_limit('submit_custom_form', lower(trim(coalesce(p_slug, ''))), 20, 60);

  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'Format data formulir tidak valid';
  end if;

  if octet_length(p_data::text) > 12000 then
    raise exception 'Ukuran data formulir terlalu besar';
  end if;

  select count(*) into v_key_count from jsonb_object_keys(p_data);
  if v_key_count > 45 then
    raise exception 'Jumlah field melebihi batas';
  end if;

  select * into v_form
  from public.custom_forms
  where slug = lower(trim(p_slug))
  limit 1;

  if not found then
    raise exception 'Formulir tidak ditemukan';
  end if;

  if v_form.status <> 'published' then
    raise exception 'Formulir ini sedang ditutup atau belum dipublikasikan';
  end if;

  insert into public.custom_form_submissions (form_id, status_tag, data)
  values (v_form.id, 'Baru', p_data)
  returning id into v_sub_id;

  update public.custom_forms
  set submission_count = submission_count + 1
  where id = v_form.id;

  return jsonb_build_object(
    'ok', true,
    'submission_id', v_sub_id,
    'auto_sync_sheet', coalesce((v_form.settings->>'autoSyncSheet')::boolean, false)
  );
end;
$$;

revoke execute on function public.submit_custom_form(text, jsonb) from public;
grant execute on function public.submit_custom_form(text, jsonb) to anon, authenticated;
