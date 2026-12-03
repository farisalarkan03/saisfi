-- =========================================================
-- 0014: SECURITY HARDENING (ORDERS, PROFILES, RSVP)
-- =========================================================

-- 1. CRITICAL FIX: Cegah customer melakukan INSERT langsung ke public.orders
--    dengan nominal (amount_idr) yang dimanipulasi via PostgREST.
--    Semua pembuatan order WAJIB melalui RPC create_plan_order (SECURITY DEFINER).
drop policy if exists orders_owner_insert on public.orders;
revoke insert, update, delete on public.orders from authenticated;
revoke all on public.orders from anon;

-- Pertahanan berlapis: jamin di level tabel bahwa nominal order sesuai harga resmi paket
alter table public.orders drop constraint if exists orders_plan_amount_valid;
alter table public.orders add constraint orders_plan_amount_valid
  check (
    (plan_code = 'silver'   and amount_idr = 50000) or
    (plan_code = 'gold'     and amount_idr = 100000) or
    (plan_code = 'platinum' and amount_idr = 150000)
  );

-- 2. MEDIUM FIX: Perketat RLS public.profiles
--    Customer hanya boleh SELECT & UPDATE profil sendiri (tanpa DELETE/INSERT langsung)
--    dan tidak boleh mengubah kolom role maupun plan.
drop policy if exists profiles_self on public.profiles;
drop policy if exists profiles_self_select on public.profiles;
drop policy if exists profiles_self_update on public.profiles;

create policy profiles_self_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_self_update on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and role = 'customer');

revoke delete, insert on public.profiles from authenticated;
revoke all on public.profiles from anon;

create or replace function public.enforce_profile_protected_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Izinkan jika dari SQL Editor / service_role / superadmin
  if auth.uid() is null
     or current_setting('role', true) = 'service_role'
     or public.is_superadmin() then
    return new;
  end if;

  if new.role is distinct from old.role or new.plan is distinct from old.plan then
    raise exception 'Perubahan role atau plan profil hanya dapat dilakukan oleh Super Admin.';
  end if;

  return new;
end $$;

drop trigger if exists trg_profiles_protected_columns on public.profiles;
create trigger trg_profiles_protected_columns
  before update on public.profiles
  for each row execute function public.enforce_profile_protected_columns();

-- 3. LOW FIX: Perketat submit_rsvp agar tidak menimpa ucapan tamu yang sudah dibalas pemilik
--    dan batasi total ucapan per undangan sebagai perlindungan anti-spam dasar.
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
set search_path = public
as $$
declare
  v_inv      public.invitations%rowtype;
  v_guest    public.guests%rowtype;
  v_existing public.rsvps%rowtype;
  v_name     text;
  v_count    int;
  v_row      public.rsvps%rowtype;
begin
  select * into v_inv
  from public.invitations
  where slug = lower(p_slug) and is_published = true;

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
    where guest_id = v_guest.id;

    if found and v_existing.owner_reply is not null then
      raise exception 'Ucapan Anda sudah dibalas oleh mempelai dan tidak dapat ditimpa lagi.';
    end if;

    insert into public.rsvps (
      invitation_id, guest_id, guest_name, attending, pax, message, sticker_id
    ) values (
      v_inv.id, v_guest.id, left(v_name, 120), p_attending, greatest(least(coalesce(p_pax, 1), 20), 0), left(trim(coalesce(p_message, '')), 500), nullif(trim(p_sticker_id), '')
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
      v_inv.id, null, left(v_name, 120), p_attending, greatest(least(coalesce(p_pax, 1), 20), 0), left(trim(coalesce(p_message, '')), 500), nullif(trim(p_sticker_id), '')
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
