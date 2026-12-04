-- =========================================================
-- 0018: PERBAIKAN LENGKAP HASIL SECURITY AUDIT & SECURE-WEB-GUARD
-- Mencakup:
--   1. SAISFI-01: Isolasi published_snapshot untuk mengunci batas 3x revisi paket Silver
--   2. SAISFI-02: Row-level locking (FOR UPDATE) & proteksi multi-order pada kuota referral & revisi
--   3. SAISFI-03: Constraint panjang share_token (>= 16) & pembatasan fitur /share khusus paket berbayar
--   4. SAISFI-04: Penutupan akses upload baru ke bucket lama Supabase Storage (migrasi penuh ke R2)
--   5. SAISFI-05/07: Rate-limit berbasis hash IP pada RPC publik (RSVP, Form Builder, Open Count, QR)
--   6. SAISFI-08: Verifikasi email terkonfirmasi pada transfer undangan, sinkronisasi reserved slug
--                 ('p', 'pages', 'media'), & RPC batch statistik tamu (anti N+1 query)
-- =========================================================

-- ─────────────────────────────────────────────────────────
-- 1. SINKRONISASI RESERVED SLUGS ('p', 'pages', 'media')
-- ─────────────────────────────────────────────────────────
alter table public.invitations drop constraint if exists invitations_slug_reserved;
alter table public.invitations add constraint invitations_slug_reserved
  check (slug <> all (array[
    'admin','superadmin','share','assets','audio','images','api','login','u','static',
    'favicon','robots','functions','contoh','harga','syarat-ketentuan','kebijakan-privasi',
    'p','pages','media'
  ]));

-- ─────────────────────────────────────────────────────────
-- 2. PROTEKSI SHARE_TOKEN (MINIMAL 16 KARAKTER & WAJIB PAKET BERBAYAR)
-- ─────────────────────────────────────────────────────────
update public.invitations
set share_token = null
where share_token is not null
  and (char_length(trim(share_token)) < 16 or plan_code = 'free');

alter table public.invitations drop constraint if exists invitations_share_token_len;
alter table public.invitations add constraint invitations_share_token_len
  check (share_token is null or char_length(trim(share_token)) >= 16);

-- ─────────────────────────────────────────────────────────
-- 3. SNAPSHOT DATA TAYANG UNDANGAN (KUNCI KETAT REVISI SILVER)
-- ─────────────────────────────────────────────────────────
alter table public.invitations
  add column if not exists published_snapshot jsonb;

-- Backfill undangan yang saat ini sudah berstatus tayang agar tidak terdampak
update public.invitations
set published_snapshot = jsonb_build_object(
  'title',              title,
  'template_id',        template_id,
  'theme',              theme,
  'sections',           sections,
  'meta',               meta,
  'event_date',         event_date,
  'auto_scroll',        auto_scroll,
  'auto_scroll_speed',  auto_scroll_speed,
  'qr_checkin_enabled', qr_checkin_enabled
)
where is_published = true and published_snapshot is null;

create or replace function public.enforce_invitation_plan_rules()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_bypass text := coalesce(current_setting('app.bypass_plan_guard', true), '');
begin
  -- Izinkan operasi internal dari RPC resmi / service_role / SQL Editor / Super Admin
  if v_bypass = '1'
     or auth.uid() is null
     or current_setting('role', true) = 'service_role'
     or public.is_superadmin() then
    -- Untuk Super Admin yang mengedit undangan tayang, sinkronkan snapshot tayang otomatis
    if tg_op = 'UPDATE' and new.is_published = true and v_bypass <> '1' then
      new.published_snapshot := jsonb_build_object(
        'title',              new.title,
        'template_id',        new.template_id,
        'theme',              new.theme,
        'sections',           new.sections,
        'meta',               new.meta,
        'event_date',         new.event_date,
        'auto_scroll',        new.auto_scroll,
        'auto_scroll_speed',  new.auto_scroll_speed,
        'qr_checkin_enabled', new.qr_checkin_enabled
      );
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.plan_code is distinct from old.plan_code
       or new.revision_limit is distinct from old.revision_limit
       or new.revision_used is distinct from old.revision_used
       or new.has_published_once is distinct from old.has_published_once
       or new.created_by_admin is distinct from old.created_by_admin then
      raise exception 'Perubahan status paket hanya dapat dilakukan melalui aktivasi pesanan atau Super Admin.';
    end if;

    if new.is_published = true and new.plan_code = 'free' then
      raise exception 'Pilih paket Silver, Gold, atau Platinum sebelum mempublikasikan undangan.';
    end if;

    if new.share_token is not null and new.plan_code = 'free' then
      raise exception 'Fitur Bagikan Daftar Tamu ke Panitia tersedia mulai paket Silver.';
    end if;

    -- Cegah customer mengubah langsung published_snapshot via PostgREST:
    -- Pada Gold/Platinum (revisi unlimited), autosave langsung menyinkronkan snapshot tayang.
    -- Pada Silver (batas 3x revisi), snapshot tayang HANYA berubah saat memanggil RPC publish_invitation_revision.
    if new.plan_code in ('gold', 'platinum') and new.is_published = true then
      new.published_snapshot := jsonb_build_object(
        'title',              new.title,
        'template_id',        new.template_id,
        'theme',              new.theme,
        'sections',           new.sections,
        'meta',               new.meta,
        'event_date',         new.event_date,
        'auto_scroll',        new.auto_scroll,
        'auto_scroll_speed',  new.auto_scroll_speed,
        'qr_checkin_enabled', new.qr_checkin_enabled
      );
    else
      new.published_snapshot := old.published_snapshot;
    end if;
  end if;

  if tg_op = 'INSERT' then
    new.plan_code := 'free';
    new.revision_used := 0;
    new.revision_limit := null;
    new.has_published_once := false;
    new.is_published := false;
    new.created_by_admin := false;
    new.share_token := null;
    new.published_snapshot := null;
  end if;

  return new;
end $$;

-- Perbarui publish_invitation_revision dengan row lock (FOR UPDATE) & salinan published_snapshot
create or replace function public.publish_invitation_revision(p_invitation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_inv  public.invitations%rowtype;
  v_snap jsonb;
begin
  -- Row-level lock mencegah race condition TOCTOU pada kuota revisi
  select * into v_inv
  from public.invitations
  where id = p_invitation_id
  for update;

  if not found then
    raise exception 'Undangan tidak ditemukan';
  end if;

  if v_inv.owner_id <> auth.uid() and not public.is_superadmin() then
    raise exception 'Akses ditolak';
  end if;

  if v_inv.plan_code = 'free' and not public.is_superadmin() then
    raise exception 'Paket Uji Coba Gratis belum bisa disebar ke tamu. Silakan pilih paket Silver, Gold, atau Platinum.';
  end if;

  v_snap := jsonb_build_object(
    'title',              v_inv.title,
    'template_id',        v_inv.template_id,
    'theme',              v_inv.theme,
    'sections',           v_inv.sections,
    'meta',               v_inv.meta,
    'event_date',         v_inv.event_date,
    'auto_scroll',        v_inv.auto_scroll,
    'auto_scroll_speed',  v_inv.auto_scroll_speed,
    'qr_checkin_enabled', v_inv.qr_checkin_enabled
  );

  perform set_config('app.bypass_plan_guard', '1', true);

  if not v_inv.has_published_once then
    update public.invitations
    set is_published       = true,
        has_published_once = true,
        published_snapshot = v_snap
    where id = v_inv.id
    returning * into v_inv;
  else
    if v_inv.revision_limit is not null
       and v_inv.revision_used >= v_inv.revision_limit
       and not public.is_superadmin() then
      raise exception 'Batas %x revisi untuk paket Silver sudah habis. Upgrade ke Gold atau Platinum untuk revisi tanpa batas.', v_inv.revision_limit;
    end if;

    update public.invitations
    set is_published       = true,
        revision_used      = case when public.is_superadmin() then revision_used else revision_used + 1 end,
        published_snapshot = v_snap
    where id = v_inv.id
    returning * into v_inv;
  end if;

  return jsonb_build_object(
    'is_published',       v_inv.is_published,
    'plan_code',          v_inv.plan_code,
    'revision_used',      v_inv.revision_used,
    'revision_limit',     v_inv.revision_limit,
    'has_published_once', v_inv.has_published_once
  );
end $$;

-- Perbarui get_public_invitation agar membaca published_snapshot bila tersedia (mengunci tayangan Silver)
create or replace function public.get_public_invitation(
  p_slug       text,
  p_guest_slug text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
stable
as $$
declare
  v_inv   public.invitations%rowtype;
  v_guest public.guests%rowtype;
  v_snap  jsonb;
  v_qr_on boolean;
begin
  select * into v_inv
  from public.invitations
  where slug = lower(trim(coalesce(p_slug, '')))
    and is_published = true
    and plan_code <> 'free';

  if not found then
    return null;
  end if;

  if p_guest_slug is not null and trim(p_guest_slug) <> '' then
    select * into v_guest
    from public.guests
    where invitation_id = v_inv.id and slug = p_guest_slug;
  end if;

  v_snap := v_inv.published_snapshot;
  v_qr_on := coalesce((v_snap->>'qr_checkin_enabled')::boolean, v_inv.qr_checkin_enabled);

  return jsonb_build_object(
    'id',                 v_inv.id,
    'slug',               v_inv.slug,
    'title',              coalesce(v_snap->>'title', v_inv.title),
    'template_id',        coalesce(v_snap->>'template_id', v_inv.template_id),
    'theme',              coalesce(v_snap->'theme', v_inv.theme),
    'sections',           coalesce(v_snap->'sections', v_inv.sections),
    'meta',               coalesce(v_snap->'meta', v_inv.meta),
    'event_date',         coalesce((v_snap->>'event_date')::timestamptz, v_inv.event_date),
    'plan_code',          v_inv.plan_code,
    'auto_scroll',        coalesce((v_snap->>'auto_scroll')::boolean, v_inv.auto_scroll),
    'auto_scroll_speed',  coalesce(v_snap->>'auto_scroll_speed', v_inv.auto_scroll_speed),
    'qr_checkin_enabled', v_qr_on,
    'guest_name',         v_guest.name,
    'guest_qr_token',     case when v_inv.plan_code = 'platinum' and v_qr_on then v_guest.qr_token else null end,
    'guest_checked_in_at',v_guest.checked_in_at
  );
end $$;

-- ─────────────────────────────────────────────────────────
-- 4. RATE LIMITER INTERNAL BERBASIS HASH IP (TANPA SIMPAN IP MENTAH)
-- ─────────────────────────────────────────────────────────
create table if not exists public.rpc_rate_limits (
  bucket_key   text primary key,
  hits         int not null default 1,
  window_start timestamptz not null default now()
);

create index if not exists rpc_rate_limits_window_idx on public.rpc_rate_limits (window_start);

alter table public.rpc_rate_limits enable row level security;
revoke all on public.rpc_rate_limits from public, anon, authenticated;

create or replace function public.check_rpc_rate_limit(
  p_action         text,
  p_scope          text,
  p_max_hits       int,
  p_window_seconds int
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_headers jsonb;
  v_raw_ip  text;
  v_key     text;
  v_hits    int;
begin
  begin
    v_headers := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  exception when others then
    v_headers := '{}'::jsonb;
  end;

  v_raw_ip := coalesce(
    nullif(trim(v_headers->>'cf-connecting-ip'), ''),
    nullif(trim(split_part(coalesce(v_headers->>'x-forwarded-for', ''), ',', 1)), ''),
    coalesce(auth.uid()::text, 'anon')
  );

  v_key := p_action || ':' || left(coalesce(p_scope, 'global'), 64) || ':' || md5('saisfi-rl:' || v_raw_ip);

  -- Bersihkan entri kedaluwarsa secara ringan (probabilistik 2%)
  if random() < 0.02 then
    delete from public.rpc_rate_limits
    where window_start < now() - interval '2 hours';
  end if;

  insert into public.rpc_rate_limits (bucket_key, hits, window_start)
  values (v_key, 1, now())
  on conflict (bucket_key) do update
    set hits = case
                 when rpc_rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then 1
                 else rpc_rate_limits.hits + 1
               end,
        window_start = case
                         when rpc_rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then now()
                         else rpc_rate_limits.window_start
                       end
  returning hits into v_hits;

  if v_hits > p_max_hits then
    raise exception 'Terlalu banyak permintaan dalam waktu singkat. Silakan tunggu beberapa saat lalu coba lagi.';
  end if;
end $$;

revoke execute on function public.check_rpc_rate_limit(text, text, int, int) from public, anon, authenticated;

-- ─────────────────────────────────────────────────────────
-- 5. PERKETAT RPC PUBLIK & SHARE DENGAN RATE LIMIT + PLAN GATING
-- ─────────────────────────────────────────────────────────
create or replace function public.mark_guest_opened(
  p_slug       text,
  p_guest_slug text
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_slug is null or p_guest_slug is null then
    return;
  end if;

  -- Maksimal 3 pencatatan buka per 5 menit per IP untuk link tamu yang sama
  begin
    perform public.check_rpc_rate_limit('open_guest', lower(p_slug) || '/' || left(p_guest_slug, 40), 3, 300);
  exception when others then
    return;
  end;

  update public.guests g
  set opened_at  = coalesce(g.opened_at, now()),
      open_count = g.open_count + 1
  from public.invitations i
  where i.id = g.invitation_id
    and i.slug = lower(trim(p_slug))
    and i.is_published = true
    and g.slug = p_guest_slug;
end $$;

create or replace function public.get_shared_guests(p_share_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
stable
as $$
declare
  v_inv    public.invitations%rowtype;
  v_guests jsonb;
begin
  if p_share_token is null or char_length(trim(p_share_token)) < 16 then
    return null;
  end if;

  select * into v_inv
  from public.invitations
  where share_token = trim(p_share_token)
    and plan_code <> 'free';

  if not found then
    return null;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', g.id,
        'invitation_id', g.invitation_id,
        'name', g.name,
        'phone', g.phone,
        'slug', g.slug,
        'group_name', g.group_name,
        'wa_sent_at', g.wa_sent_at,
        'opened_at', g.opened_at,
        'open_count', g.open_count,
        'qr_token', case when v_inv.plan_code = 'platinum' then g.qr_token else null end,
        'checked_in_at', g.checked_in_at,
        'checked_in_pax', g.checked_in_pax,
        'created_at', g.created_at
      )
      order by g.created_at asc
    ),
    '[]'::jsonb
  )
  into v_guests
  from public.guests g
  where g.invitation_id = v_inv.id;

  return jsonb_build_object(
    'id', v_inv.id,
    'slug', v_inv.slug,
    'title', v_inv.title,
    'wa_message_template', v_inv.wa_message_template,
    'is_published', v_inv.is_published,
    'plan_code', v_inv.plan_code,
    'qr_checkin_enabled', v_inv.qr_checkin_enabled,
    'guests', v_guests
  );
end $$;

create or replace function public.mark_shared_guest_sent(
  p_share_token text,
  p_guest_id    uuid
)
returns timestamptz
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_now timestamptz := now();
begin
  if p_share_token is null or char_length(trim(p_share_token)) < 16 then
    return null;
  end if;

  update public.guests g
  set wa_sent_at = v_now
  from public.invitations i
  where i.id = g.invitation_id
    and i.share_token = trim(p_share_token)
    and i.plan_code <> 'free'
    and g.id = p_guest_id;

  if not found then
    return null;
  end if;

  return v_now;
end $$;

create or replace function public.checkin_guest_by_qr(
  p_invitation_id uuid,
  p_qr_token      text,
  p_pax           int default 1,
  p_share_token   text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_inv   public.invitations%rowtype;
  v_guest public.guests%rowtype;
begin
  perform public.check_rpc_rate_limit('qr_checkin', coalesce(p_invitation_id::text, 'none'), 30, 60);

  select * into v_inv
  from public.invitations
  where id = p_invitation_id;

  if not found then
    raise exception 'Undangan tidak ditemukan';
  end if;

  if not (
    v_inv.owner_id = auth.uid()
    or public.is_superadmin()
    or (
      p_share_token is not null
      and char_length(trim(p_share_token)) >= 16
      and v_inv.share_token = trim(p_share_token)
    )
  ) then
    raise exception 'Akses check-in ditolak';
  end if;

  if v_inv.plan_code <> 'platinum' then
    raise exception 'Fitur QR Code Check-in Tamu hanya tersedia untuk paket Platinum';
  end if;

  select * into v_guest
  from public.guests
  where invitation_id = v_inv.id
    and lower(qr_token) = lower(trim(coalesce(p_qr_token, '')));

  if not found then
    raise exception 'QR Code tidak terdaftar pada daftar tamu undangan ini';
  end if;

  update public.guests
  set checked_in_at  = coalesce(checked_in_at, now()),
      checked_in_pax = greatest(least(coalesce(p_pax, 1), 20), 1)
  where id = v_guest.id
  returning * into v_guest;

  return jsonb_build_object(
    'id', v_guest.id,
    'name', v_guest.name,
    'group_name', v_guest.group_name,
    'qr_token', v_guest.qr_token,
    'checked_in_at', v_guest.checked_in_at,
    'checked_in_pax', v_guest.checked_in_pax
  );
end $$;

create or replace function public.manual_checkin_guest(
  p_guest_id    uuid,
  p_pax         int default 1,
  p_share_token text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_inv   public.invitations%rowtype;
  v_guest public.guests%rowtype;
begin
  select g.* into v_guest from public.guests g where g.id = p_guest_id;
  if not found then
    raise exception 'Tamu tidak ditemukan';
  end if;

  select * into v_inv from public.invitations where id = v_guest.invitation_id;

  if not (
    v_inv.owner_id = auth.uid()
    or public.is_superadmin()
    or (
      p_share_token is not null
      and char_length(trim(p_share_token)) >= 16
      and v_inv.share_token = trim(p_share_token)
    )
  ) then
    raise exception 'Akses check-in ditolak';
  end if;

  if v_inv.plan_code <> 'platinum' then
    raise exception 'Fitur Check-in Tamu hanya tersedia untuk paket Platinum';
  end if;

  update public.guests
  set checked_in_at  = coalesce(checked_in_at, now()),
      checked_in_pax = greatest(least(coalesce(p_pax, 1), 20), 1)
  where id = v_guest.id
  returning * into v_guest;

  return jsonb_build_object(
    'id', v_guest.id,
    'name', v_guest.name,
    'group_name', v_guest.group_name,
    'qr_token', v_guest.qr_token,
    'checked_in_at', v_guest.checked_in_at,
    'checked_in_pax', v_guest.checked_in_pax
  );
end $$;

-- Perketat submit_rsvp dengan rate-limit per IP (maks 6 kiriman per menit per undangan)
create or replace function public.submit_rsvp(
  p_slug       text,
  p_guest_slug text default null,
  p_guest_name text default null,
  p_attending  boolean default true,
  p_pax        int default 1,
  p_message    text default '',
  p_sticker_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_inv      public.invitations%rowtype;
  v_guest    public.guests%rowtype;
  v_existing public.rsvps%rowtype;
  v_name     text;
  v_count    int;
  v_row      public.rsvps%rowtype;
begin
  perform public.check_rpc_rate_limit('submit_rsvp', lower(trim(coalesce(p_slug, ''))), 6, 60);

  select * into v_inv
  from public.invitations
  where slug = lower(trim(coalesce(p_slug, ''))) and is_published = true;

  if not found then
    raise exception 'Undangan tidak ditemukan atau belum dipublikasikan';
  end if;

  if p_guest_slug is not null and trim(p_guest_slug) <> '' then
    select * into v_guest
    from public.guests
    where invitation_id = v_inv.id and slug = p_guest_slug;
  end if;

  v_name := coalesce(
    nullif(trim(p_guest_name), ''),
    v_guest.name,
    'Tamu Undangan'
  );

  if v_guest.id is not null then
    select * into v_existing
    from public.rsvps
    where guest_id = v_guest.id
    for update;

    if found and v_existing.owner_reply is not null then
      raise exception 'Ucapan Anda sudah dibalas oleh mempelai dan tidak dapat ditimpa lagi.';
    end if;

    insert into public.rsvps (
      invitation_id, guest_id, guest_name, attending, pax, message, sticker_id
    ) values (
      v_inv.id, v_guest.id, left(v_name, 120), p_attending, greatest(least(coalesce(p_pax, 1), 20), 0), left(trim(coalesce(p_message, '')), 500), left(nullif(trim(coalesce(p_sticker_id, '')), ''), 40)
    )
    on conflict (guest_id) where guest_id is not null do update
      set guest_name = excluded.guest_name,
          attending  = excluded.attending,
          pax        = excluded.pax,
          message    = excluded.message,
          sticker_id = excluded.sticker_id
    returning * into v_row;
  else
    select count(*) into v_count
    from public.rsvps
    where invitation_id = v_inv.id;

    if v_count >= 2000 then
      raise exception 'Batas maksimum ucapan untuk undangan ini telah tercapai.';
    end if;

    insert into public.rsvps (
      invitation_id, guest_id, guest_name, attending, pax, message, sticker_id
    ) values (
      v_inv.id, null, left(v_name, 120), p_attending, greatest(least(coalesce(p_pax, 1), 20), 0), left(trim(coalesce(p_message, '')), 500), left(nullif(trim(coalesce(p_sticker_id, '')), ''), 40)
    )
    returning * into v_row;
  end if;

  return jsonb_build_object(
    'id', v_row.id,
    'guest_name', v_row.guest_name,
    'attending', v_row.attending,
    'pax', v_row.pax,
    'message', v_row.message,
    'sticker_id', v_row.sticker_id,
    'owner_reply', v_row.owner_reply,
    'owner_replied_at', v_row.owner_replied_at,
    'created_at', v_row.created_at
  );
end $$;

-- Perketat submit_builder_form (rate-limit per IP + validasi jumlah key & panjang field JSON)
create or replace function public.submit_builder_form(
  p_page_slug text,
  p_widget_id text,
  p_form_name text,
  p_payload   jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_page    public.builder_pages%rowtype;
  v_clean   jsonb := '{}'::jsonb;
  v_k       text;
  v_v       text;
  v_fields  int := 0;
  v_count   int;
  v_id      uuid;
begin
  perform public.check_rpc_rate_limit('submit_form', lower(trim(coalesce(p_page_slug, ''))), 6, 60);

  select * into v_page
  from public.builder_pages
  where slug = lower(trim(coalesce(p_page_slug, '')))
    and status = 'published';

  if not found then
    raise exception 'Halaman tidak ditemukan atau belum dipublikasikan';
  end if;

  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Format data form tidak valid';
  end if;

  if pg_column_size(p_payload) > 16384 then
    raise exception 'Ukuran data form melebihi batas maksimum';
  end if;

  for v_k, v_v in select key, value #>> '{}' from jsonb_each(p_payload) loop
    v_fields := v_fields + 1;
    if v_fields > 25 then
      raise exception 'Jumlah kolom form melebihi batas maksimum (25 kolom)';
    end if;
    v_clean := v_clean || jsonb_build_object(left(trim(v_k), 80), left(coalesce(v_v, ''), 2000));
  end loop;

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
    v_clean
  )
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

-- ─────────────────────────────────────────────────────────
-- 6. PROTEKSI RACE CONDITION (TOCTOU) KODE REFERRAL
-- ─────────────────────────────────────────────────────────
create or replace function public.resolve_referral(
  p_plan_code          text,
  p_code               text,
  p_exclude_order_id   uuid default null,
  p_lock_row           boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_base         int;
  v_code         text;
  v_ref          public.referral_codes%rowtype;
  v_active_holds int := 0;
  v_discount     int;
begin
  v_base := case p_plan_code
    when 'silver'   then 50000
    when 'gold'     then 100000
    when 'platinum' then 150000
    else null
  end;

  if v_base is null then
    return jsonb_build_object('valid', false, 'message', 'Paket tidak valid');
  end if;

  v_code := upper(trim(coalesce(p_code, '')));

  if v_code = '' then
    return jsonb_build_object(
      'valid', false, 'message', 'Masukkan kode referral',
      'base_idr', v_base, 'discount_idr', 0, 'final_idr', v_base
    );
  end if;

  if p_lock_row then
    select * into v_ref from public.referral_codes where code = v_code for update;
  else
    select * into v_ref from public.referral_codes where code = v_code;
  end if;

  if not found
     or not v_ref.is_active
     or (v_ref.expires_at is not null and v_ref.expires_at < now()) then
    return jsonb_build_object(
      'valid', false, 'message', 'Kode referral tidak valid atau sudah kedaluwarsa',
      'base_idr', v_base, 'discount_idr', 0, 'final_idr', v_base
    );
  end if;

  -- Hitung pemakaian lunas + reservasi order pending aktif (2 jam terakhir) untuk mencegah race multi-order
  if v_ref.max_uses is not null then
    select count(*) into v_active_holds
    from public.orders
    where referral_code = v_ref.code
      and payment_status = 'pending'
      and created_at > now() - interval '2 hours'
      and (p_exclude_order_id is null or id <> p_exclude_order_id);

    if (v_ref.used_count + v_active_holds) >= v_ref.max_uses then
      return jsonb_build_object(
        'valid', false, 'message', 'Kuota kode referral ini sudah habis digunakan',
        'base_idr', v_base, 'discount_idr', 0, 'final_idr', v_base
      );
    end if;
  end if;

  -- Cegah 1 user memakai kode yang sama di banyak order pending/paid sekaligus
  if auth.uid() is not null and exists (
    select 1 from public.orders
    where user_id = auth.uid()
      and referral_code = v_ref.code
      and (
        payment_status = 'paid'
        or (payment_status = 'pending' and created_at > now() - interval '2 hours')
      )
      and (p_exclude_order_id is null or id <> p_exclude_order_id)
  ) then
    return jsonb_build_object(
      'valid', false, 'message', 'Kode referral ini sudah digunakan pada pesanan Anda',
      'base_idr', v_base, 'discount_idr', 0, 'final_idr', v_base
    );
  end if;

  if v_ref.discount_type = 'percent' then
    v_discount := floor(v_base * v_ref.discount_value / 100.0)::int;
  else
    v_discount := v_ref.discount_value;
  end if;

  v_discount := greatest(0, least(v_discount, v_base - 1000));

  return jsonb_build_object(
    'valid', true,
    'message', 'Kode referral berhasil diterapkan',
    'code', v_ref.code,
    'discount_type', v_ref.discount_type,
    'discount_value', v_ref.discount_value,
    'base_idr', v_base,
    'discount_idr', v_discount,
    'final_idr', v_base - v_discount
  );
end $$;

revoke execute on function public.resolve_referral(text, text, uuid, boolean) from public, anon, authenticated;

create or replace function public.preview_referral(p_plan_code text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is null then
    raise exception 'Harus login terlebih dahulu';
  end if;
  return public.resolve_referral(p_plan_code, p_code, null, false);
end $$;

revoke execute on function public.preview_referral(text, text) from public, anon;
grant  execute on function public.preview_referral(text, text) to authenticated;

create or replace function public.create_plan_order(
  p_invitation_id uuid,
  p_plan_code     text,
  p_service_mode  text default 'self_service',
  p_customer_note text default null,
  p_referral_code text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_base     int;
  v_discount int := 0;
  v_final    int;
  v_ref_code text := null;
  v_res      jsonb;
  v_existing public.orders%rowtype;
  v_order    public.orders%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Harus login terlebih dahulu';
  end if;

  if p_invitation_id is not null then
    if not exists (
      select 1 from public.invitations
      where id = p_invitation_id
        and (owner_id = auth.uid() or public.is_superadmin())
    ) then
      raise exception 'Undangan tidak ditemukan atau bukan milik Anda';
    end if;

    select * into v_existing
    from public.orders
    where invitation_id = p_invitation_id
      and payment_status = 'pending'
    order by created_at desc
    limit 1
    for update;
  end if;

  v_base := case p_plan_code
    when 'silver'   then 50000
    when 'gold'     then 100000
    when 'platinum' then 150000
    else null
  end;

  if v_base is null then
    raise exception 'Paket tidak valid';
  end if;

  if p_referral_code is not null and trim(p_referral_code) <> '' then
    -- p_lock_row = true mengunci baris kode referral dengan FOR UPDATE selama transaksi
    v_res := public.resolve_referral(p_plan_code, p_referral_code, v_existing.id, true);
    if coalesce((v_res->>'valid')::boolean, false) is not true then
      raise exception '%', coalesce(v_res->>'message', 'Kode referral tidak valid');
    end if;
    v_discount := (v_res->>'discount_idr')::int;
    v_ref_code := v_res->>'code';
  end if;

  v_final := v_base - v_discount;

  if v_existing.id is not null then
    update public.orders
    set plan_code       = p_plan_code,
        service_mode    = coalesce(p_service_mode, 'self_service'),
        base_amount_idr = v_base,
        discount_idr    = v_discount,
        referral_code   = v_ref_code,
        amount_idr      = v_final,
        customer_note   = left(coalesce(p_customer_note, ''), 500),
        checkout_url    = case when plan_code = p_plan_code and amount_idr = v_final then checkout_url else null end,
        gateway_ref     = case when plan_code = p_plan_code and amount_idr = v_final then gateway_ref else null end
    where id = v_existing.id
    returning * into v_order;

    return v_order;
  end if;

  insert into public.orders (
    user_id, invitation_id, plan_code, service_mode,
    base_amount_idr, discount_idr, referral_code, amount_idr,
    payment_method, customer_note
  ) values (
    auth.uid(), p_invitation_id, p_plan_code, coalesce(p_service_mode, 'self_service'),
    v_base, v_discount, v_ref_code, v_final,
    'manual_wa', left(coalesce(p_customer_note, ''), 500)
  )
  returning * into v_order;

  return v_order;
end $$;

revoke execute on function public.create_plan_order(uuid, text, text, text, text) from public, anon;
grant  execute on function public.create_plan_order(uuid, text, text, text, text) to authenticated;

-- ─────────────────────────────────────────────────────────
-- 7. HARDENING TRANSFER ADMIN, SLUG CHECKER, BATCH STATS & LEGACY STORAGE
-- ─────────────────────────────────────────────────────────
create or replace function public.superadmin_transfer_invitation(
  p_invitation_id uuid,
  p_target_email  text,
  p_plan_code     text default 'gold'
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_target_id uuid;
  v_rev_limit int;
begin
  if not public.is_superadmin() then
    raise exception 'Access denied: Super admin only';
  end if;

  -- Wajib akun dengan email yang sudah terkonfirmasi (cegah email squatting)
  select p.id into v_target_id
  from public.profiles p
  join auth.users u on u.id = p.id
  where lower(p.email) = lower(trim(p_target_email))
    and u.email_confirmed_at is not null
  limit 1;

  if v_target_id is null then
    raise exception 'Akun customer dengan email % belum terdaftar atau emailnya belum terverifikasi.', p_target_email;
  end if;

  if p_plan_code not in ('free', 'silver', 'gold', 'platinum') then
    raise exception 'Kode paket tidak valid';
  end if;

  v_rev_limit := case when p_plan_code = 'silver' then 3 else null end;

  perform set_config('app.bypass_plan_guard', '1', true);

  update public.invitations
  set owner_id       = v_target_id,
      plan_code      = p_plan_code,
      revision_limit = v_rev_limit,
      created_by_admin = true
  where id = p_invitation_id;

  if not found then
    raise exception 'Undangan tidak ditemukan';
  end if;
end $$;

create or replace function public.check_invitation_slug(
  p_slug       text,
  p_exclude_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
stable
as $$
declare
  v_clean     text;
  v_base      text;
  v_year      text := extract(year from now())::text;
  v_reserved  text[] := array[
    'admin','superadmin','share','assets','audio','images','api','login','u','static',
    'favicon','robots','functions','contoh','harga','syarat-ketentuan','kebijakan-privasi',
    'p','pages','media'
  ];
  v_available boolean := false;
  v_cand      text;
  v_cands     text[];
  v_alts      text[] := array[]::text[];
  v_i         int;
  v_rand      text;
begin
  if auth.uid() is null then
    raise exception 'Harus login terlebih dahulu';
  end if;

  v_clean := regexp_replace(lower(trim(coalesce(p_slug, ''))), '[^a-z0-9]+', '-', 'g');
  v_clean := regexp_replace(v_clean, '^-+|-+$', '', 'g');
  v_clean := left(v_clean, 60);
  v_clean := regexp_replace(v_clean, '-+$', '', 'g');

  if char_length(v_clean) < 3 then
    v_clean := rpad(coalesce(nullif(v_clean, ''), 'undangan'), 3, 'x');
  end if;

  v_available := (v_clean <> all (v_reserved)) and not exists (
    select 1 from public.invitations i
    where i.slug = v_clean
      and (p_exclude_id is null or i.id <> p_exclude_id)
  );

  v_base := left(v_clean, 44);
  v_base := regexp_replace(v_base, '-+$', '', 'g');

  v_cands := array[
    v_base || '-wedding',
    'the-wedding-of-' || left(v_base, 42),
    'nikahan-' || left(v_base, 48),
    v_base || '-' || v_year,
    v_base || '-2',
    v_base || '-3',
    v_base || '-4',
    v_base || '-5'
  ];

  foreach v_cand in array v_cands loop
    v_cand := regexp_replace(v_cand, '-+$', '', 'g');
    if char_length(v_cand) between 3 and 60
       and (v_cand <> all (v_reserved))
       and v_cand <> v_clean
       and not (v_cand = any (v_alts))
       and not exists (
         select 1 from public.invitations i
         where i.slug = v_cand
           and (p_exclude_id is null or i.id <> p_exclude_id)
       ) then
      v_alts := array_append(v_alts, v_cand);
      exit when coalesce(array_length(v_alts, 1), 0) >= 4;
    end if;
  end loop;

  v_i := 0;
  while coalesce(array_length(v_alts, 1), 0) < 4 and v_i < 10 loop
    v_i := v_i + 1;
    v_rand := substr(md5(random()::text || clock_timestamp()::text), 1, 4);
    v_cand := left(v_base, 54) || '-' || v_rand;
    if not (v_cand = any (v_alts)) and not exists (
      select 1 from public.invitations i where i.slug = v_cand
    ) then
      v_alts := array_append(v_alts, v_cand);
    end if;
  end loop;

  return jsonb_build_object(
    'available', v_available,
    'normalized', v_clean,
    'suggested', case when v_available then v_clean else v_alts[1] end,
    'alternatives', to_jsonb(v_alts)
  );
end $$;

-- RPC Batch Statistik Tamu (menghilangkan N+1 query di halaman daftar undangan)
create or replace function public.get_guest_stats_batch(p_invitation_ids uuid[])
returns table (
  invitation_id uuid,
  total         bigint,
  sent          bigint,
  opened        bigint
)
language sql
security invoker
stable
as $$
  select
    g.invitation_id,
    count(*)             as total,
    count(g.wa_sent_at)  as sent,
    count(g.opened_at)   as opened
  from public.guests g
  where g.invitation_id = any (coalesce(p_invitation_ids, array[]::uuid[]))
  group by g.invitation_id;
$$;

grant execute on function public.get_guest_stats_batch(uuid[]) to authenticated;

-- Tutup akses upload/update baru ke bucket lama Supabase Storage (migrasi penuh ke Cloudflare R2)
drop policy if exists "assets_owner_insert" on storage.objects;
drop policy if exists "assets_owner_update" on storage.objects;
