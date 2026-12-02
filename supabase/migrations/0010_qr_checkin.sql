-- =========================================================
-- 0010: QR CODE CHECK-IN TAMU & UPDATE RPC PUBLIK / SHARE
-- =========================================================

alter table public.guests
  add column if not exists qr_token        text unique default encode(gen_random_bytes(6), 'hex'),
  add column if not exists checked_in_at   timestamptz,
  add column if not exists checked_in_pax  int;

-- Backfill qr_token untuk tamu yang sudah ada
update public.guests
set qr_token = encode(gen_random_bytes(6), 'hex')
where qr_token is null;

-- Update get_public_invitation agar mengembalikan info paket, auto_scroll, & qr_token tamu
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
  v_inv   public.invitations%rowtype;
  v_guest public.guests%rowtype;
begin
  select * into v_inv
  from public.invitations
  where slug = lower(p_slug) and is_published = true;

  if not found then
    return null;
  end if;

  if p_guest_slug is not null and trim(p_guest_slug) <> '' then
    select * into v_guest
    from public.guests
    where invitation_id = v_inv.id and slug = p_guest_slug;
  end if;

  return jsonb_build_object(
    'id',                 v_inv.id,
    'slug',               v_inv.slug,
    'title',              v_inv.title,
    'template_id',        v_inv.template_id,
    'theme',              v_inv.theme,
    'sections',           v_inv.sections,
    'meta',               v_inv.meta,
    'event_date',         v_inv.event_date,
    'plan_code',          v_inv.plan_code,
    'auto_scroll',        v_inv.auto_scroll,
    'auto_scroll_speed',  v_inv.auto_scroll_speed,
    'qr_checkin_enabled', v_inv.qr_checkin_enabled,
    'guest_name',         v_guest.name,
    'guest_qr_token',     case when v_inv.plan_code = 'platinum' and v_inv.qr_checkin_enabled then v_guest.qr_token else null end,
    'guest_checked_in_at',v_guest.checked_in_at
  );
end $$;

-- Update get_shared_guests agar menyertakan qr_token, checked_in_at & plan_code
create or replace function public.get_shared_guests(p_share_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_inv    public.invitations%rowtype;
  v_guests jsonb;
begin
  if p_share_token is null or char_length(trim(p_share_token)) < 8 then
    return null;
  end if;

  select * into v_inv
  from public.invitations
  where share_token = p_share_token;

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
        'qr_token', g.qr_token,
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

-- Check-in tamu lewat QR Token (khusus Platinum — bisa oleh owner atau panitia penerima tamu via share_token)
create or replace function public.checkin_guest_by_qr(
  p_invitation_id uuid,
  p_qr_token      text,
  p_pax           int default 1,
  p_share_token   text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv   public.invitations%rowtype;
  v_guest public.guests%rowtype;
begin
  select * into v_inv
  from public.invitations
  where id = p_invitation_id;

  if not found then
    raise exception 'Undangan tidak ditemukan';
  end if;

  if not (
    v_inv.owner_id = auth.uid()
    or public.is_superadmin()
    or (p_share_token is not null and v_inv.share_token = p_share_token)
  ) then
    raise exception 'Akses check-in ditolak';
  end if;

  if v_inv.plan_code <> 'platinum' then
    raise exception 'Fitur QR Code Check-in Tamu hanya tersedia untuk paket Platinum';
  end if;

  select * into v_guest
  from public.guests
  where invitation_id = v_inv.id
    and lower(qr_token) = lower(trim(p_qr_token));

  if not found then
    raise exception 'QR Code tidak terdaftar pada daftar tamu undangan ini';
  end if;

  update public.guests
  set checked_in_at  = coalesce(checked_in_at, now()),
      checked_in_pax = greatest(coalesce(p_pax, 1), 1)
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

-- Check-in manual dari daftar tamu (bila tamu tidak membawa QR)
create or replace function public.manual_checkin_guest(
  p_guest_id    uuid,
  p_pax         int default 1,
  p_share_token text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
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
    or (p_share_token is not null and v_inv.share_token = p_share_token)
  ) then
    raise exception 'Akses check-in ditolak';
  end if;

  if v_inv.plan_code <> 'platinum' then
    raise exception 'Fitur Check-in Tamu hanya tersedia untuk paket Platinum';
  end if;

  update public.guests
  set checked_in_at  = coalesce(checked_in_at, now()),
      checked_in_pax = greatest(coalesce(p_pax, 1), 1)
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

revoke execute on function public.checkin_guest_by_qr(uuid, text, int, text) from public;
revoke execute on function public.manual_checkin_guest(uuid, int, text) from public;

grant execute on function public.checkin_guest_by_qr(uuid, text, int, text) to anon, authenticated;
grant execute on function public.manual_checkin_guest(uuid, int, text) to anon, authenticated;
