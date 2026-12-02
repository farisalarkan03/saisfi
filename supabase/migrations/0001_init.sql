-- =========================================================
-- TABEL
-- =========================================================

-- Katalog template (metadata + default isi)
create table public.templates (
  id               text primary key,                 -- contoh: 'elegant-gold'
  name             text not null,
  description      text,
  thumbnail_url    text,
  default_theme    jsonb not null,
  default_sections jsonb not null,                   -- array section tanpa 'id'
  is_active        boolean not null default true,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now()
);

-- Undangan (satu baris = satu website undangan)
create table public.invitations (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references auth.users(id) on delete cascade,
  slug                text not null unique,
  title               text not null,                 -- contoh: 'Rani & Budi'
  template_id         text not null references public.templates(id),
  theme               jsonb not null default '{}'::jsonb,
  sections            jsonb not null default '[]'::jsonb,
  meta                jsonb not null default '{}'::jsonb,   -- ogTitle, ogDescription, ogImage
  wa_message_template text not null default
    E'Kepada Yth. {nama},\n\nKami mengundang Anda ke acara pernikahan kami. Silakan buka undangan digital di sini:\n{link}\n\nTerima kasih.\n{pasangan}',
  is_published        boolean not null default false,
  event_date          timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  constraint invitations_slug_format
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 60),
  constraint invitations_slug_reserved
    check (slug <> all (array['admin','superadmin','share','assets','api','login','u','static','favicon','robots','functions']))
);

-- Tamu
create table public.guests (
  id            uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 120),
  phone         text check (phone is null or phone ~ '^[0-9]{9,15}$'),   -- format 628xxxx
  slug          text not null,
  group_name    text,
  wa_sent_at    timestamptz,
  opened_at     timestamptz,
  open_count    int not null default 0,
  created_at    timestamptz not null default now(),

  unique (invitation_id, slug)
);

-- =========================================================
-- INDEX
-- =========================================================
create index invitations_owner_idx   on public.invitations (owner_id);
create index guests_invitation_idx   on public.guests (invitation_id);
create index guests_sent_idx         on public.guests (invitation_id, wa_sent_at);

-- =========================================================
-- TRIGGER updated_at
-- =========================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger trg_invitations_updated
  before update on public.invitations
  for each row execute function public.set_updated_at();

-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================
alter table public.templates   enable row level security;
alter table public.invitations enable row level security;
alter table public.guests      enable row level security;

-- Template: siapa pun boleh baca yang aktif
create policy templates_read on public.templates
  for select to anon, authenticated
  using (is_active);

-- Undangan: hanya pemilik
create policy invitations_owner_all on public.invitations
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Tamu: hanya pemilik undangan induknya
create policy guests_owner_all on public.guests
  for all to authenticated
  using (exists (
    select 1 from public.invitations i
    where i.id = guests.invitation_id and i.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.invitations i
    where i.id = guests.invitation_id and i.owner_id = (select auth.uid())
  ));

-- Pertahanan berlapis: anon tidak boleh menyentuh tabel sensitif sama sekali
revoke all on public.invitations from anon;
revoke all on public.guests      from anon;

-- =========================================================
-- RPC PUBLIK (akses tamu tanpa membuka tabel)
-- =========================================================

-- Data undangan publik + nama tamu (hanya kolom yang aman)
create or replace function public.get_public_invitation(
  p_slug       text,
  p_guest_slug text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_inv        public.invitations%rowtype;
  v_guest_name text;
begin
  select * into v_inv
  from public.invitations
  where slug = lower(p_slug) and is_published = true;

  if not found then
    return null;
  end if;

  if p_guest_slug is not null then
    select g.name into v_guest_name
    from public.guests g
    where g.invitation_id = v_inv.id and g.slug = p_guest_slug;
  end if;

  return jsonb_build_object(
    'id',          v_inv.id,
    'slug',        v_inv.slug,
    'title',       v_inv.title,
    'template_id', v_inv.template_id,
    'theme',       v_inv.theme,
    'sections',    v_inv.sections,
    'meta',        v_inv.meta,
    'event_date',  v_inv.event_date,
    'guest_name',  v_guest_name
  );
end $$;

-- Tandai tamu membuka undangan
create or replace function public.mark_guest_opened(
  p_slug       text,
  p_guest_slug text
)
returns void
language sql
security definer
set search_path = public
as $$
  update public.guests g
  set opened_at  = coalesce(g.opened_at, now()),
      open_count = g.open_count + 1
  from public.invitations i
  where i.id = g.invitation_id
    and i.slug = lower(p_slug)
    and i.is_published = true
    and g.slug = p_guest_slug;
$$;

-- Statistik untuk dashboard (security invoker → RLS berlaku, hanya data milik sendiri)
create or replace function public.get_guest_stats(p_invitation_id uuid)
returns table (total bigint, sent bigint, opened bigint)
language sql
security invoker
stable
as $$
  select count(*), count(wa_sent_at), count(opened_at)
  from public.guests
  where invitation_id = p_invitation_id;
$$;

revoke execute on function public.get_public_invitation(text, text) from public;
revoke execute on function public.mark_guest_opened(text, text)     from public;
grant  execute on function public.get_public_invitation(text, text) to anon, authenticated;
grant  execute on function public.mark_guest_opened(text, text)     to anon, authenticated;
grant  execute on function public.get_guest_stats(uuid)             to authenticated;
