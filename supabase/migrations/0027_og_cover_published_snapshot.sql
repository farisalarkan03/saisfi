-- ─────────────────────────────────────────────────────────
-- 0027: OG Image link undangan = tangkapan halaman cover ("Buka Undangan")
--
-- Masalah: get_public_invitation membaca meta dari published_snapshot. Pada undangan yang
-- sudah tayang sebelum fitur OG cover (atau paket Silver yang snapshot-nya terkunci),
-- meta.ogImage di snapshot masih berisi foto mentah pasangan, sehingga preview WhatsApp
-- menampilkan foto upload, bukan halaman cover undangan.
--
-- Solusi:
--   1. RPC set_invitation_og_image: menyimpan URL tangkapan cover ke meta live DAN ke
--      published_snapshot.meta (hanya field ogImage, tanpa memakai kuota revisi Silver).
--   2. get_public_invitation: bila ogImage di snapshot bukan tangkapan cover otomatis
--      sedangkan meta live sudah punya, pakai yang live.
-- ─────────────────────────────────────────────────────────

create or replace function public.set_invitation_og_image(
  p_invitation_id uuid,
  p_url           text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_inv public.invitations%rowtype;
  v_url text := trim(coalesce(p_url, ''));
begin
  if auth.uid() is null then
    raise exception 'Akses ditolak';
  end if;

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

  -- Hanya terima file tangkapan cover otomatis milik pemilik undangan / super admin yang mengunggah
  if length(v_url) > 500
     or v_url !~ '^https?://[A-Za-z0-9.:-]+/media/users/[0-9a-f-]+/images/[A-Za-z0-9._-]*og-cover-[A-Za-z0-9._-]*$'
     or (
       position('/media/users/' || v_inv.owner_id::text || '/images/' in v_url) = 0
       and position('/media/users/' || auth.uid()::text || '/images/' in v_url) = 0
     ) then
    raise exception 'URL OG Image tidak valid';
  end if;

  perform set_config('app.bypass_plan_guard', '1', true);

  update public.invitations
  set meta = jsonb_set(coalesce(meta, '{}'::jsonb), '{ogImage}', to_jsonb(v_url), true),
      published_snapshot = case
        when published_snapshot is null then null
        else jsonb_set(
          published_snapshot,
          '{meta}',
          jsonb_set(coalesce(published_snapshot -> 'meta', '{}'::jsonb), '{ogImage}', to_jsonb(v_url), true),
          true
        )
      end
  where id = v_inv.id
  returning * into v_inv;

  return v_inv.meta;
end $$;

revoke all on function public.set_invitation_og_image(uuid, text) from public, anon;
grant execute on function public.set_invitation_og_image(uuid, text) to authenticated;

-- ─────────────────────────────────────────────────────────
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
  v_meta  jsonb;
  v_live_og text;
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

  -- OG Image: utamakan tangkapan halaman cover (og-cover-*) daripada foto mentah
  v_meta := coalesce(v_snap->'meta', v_inv.meta, '{}'::jsonb);
  v_live_og := coalesce(v_inv.meta->>'ogImage', '');
  if coalesce(v_meta->>'ogImage', '') not like '%og-cover-%' and v_live_og like '%og-cover-%' then
    v_meta := jsonb_set(v_meta, '{ogImage}', to_jsonb(v_live_og), true);
  end if;

  return jsonb_build_object(
    'id',                 v_inv.id,
    'slug',               v_inv.slug,
    'title',              coalesce(v_snap->>'title', v_inv.title),
    'template_id',        coalesce(v_snap->>'template_id', v_inv.template_id),
    'theme',              coalesce(v_snap->'theme', v_inv.theme),
    'sections',           coalesce(v_snap->'sections', v_inv.sections),
    'meta',               v_meta,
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
