-- =========================================================
-- 0008: SISTEM 3 PAKET (SILVER, GOLD, PLATINUM), ORDER & REVISI
-- =========================================================

-- 1. Tambah kolom paket, revisi, auto scroll & QR check-in di invitations
alter table public.invitations
  add column if not exists plan_code          text not null default 'free'
    check (plan_code in ('free', 'silver', 'gold', 'platinum')),
  add column if not exists revision_used      int not null default 0,
  add column if not exists revision_limit     int,
  add column if not exists has_published_once boolean not null default false,
  add column if not exists auto_scroll        boolean not null default false,
  add column if not exists auto_scroll_speed  text not null default 'slow'
    check (auto_scroll_speed in ('slow', 'medium')),
  add column if not exists qr_checkin_enabled boolean not null default false,
  add column if not exists created_by_admin   boolean not null default false;

-- Perbarui daftar slug yang dicadangkan untuk rute publik baru
alter table public.invitations drop constraint if exists invitations_slug_reserved;
alter table public.invitations add constraint invitations_slug_reserved
  check (slug <> all (array[
    'admin','superadmin','share','assets','api','login','u','static',
    'favicon','robots','functions','contoh','harga','syarat-ketentuan','kebijakan-privasi'
  ]));

-- 2. Tabel transaksi / pesanan upgrade paket & layanan Terima Beres
create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  invitation_id  uuid references public.invitations(id) on delete set null,
  plan_code      text not null check (plan_code in ('silver', 'gold', 'platinum')),
  service_mode   text not null default 'self_service'
    check (service_mode in ('self_service', 'done_for_you')),
  amount_idr     int not null check (amount_idr > 0),
  payment_method text not null default 'manual_wa',
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'expired', 'failed')),
  gateway_ref    text,
  checkout_url   text,
  customer_note  text,
  paid_at        timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists orders_user_idx       on public.orders (user_id, created_at desc);
create index if not exists orders_invitation_idx on public.orders (invitation_id);
create index if not exists orders_status_idx     on public.orders (payment_status, created_at desc);

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated
  before update on public.orders
  for each row execute function public.set_updated_at();

alter table public.orders enable row level security;
revoke all on public.orders from anon;

drop policy if exists orders_owner_select on public.orders;
create policy orders_owner_select on public.orders
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_superadmin());

drop policy if exists orders_owner_insert on public.orders;
create policy orders_owner_insert on public.orders
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and payment_status = 'pending'
  );

-- 3. Trigger proteksi plan & publish di tabel invitations
create or replace function public.enforce_invitation_plan_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bypass text := coalesce(current_setting('app.bypass_plan_guard', true), '');
begin
  -- Izinkan jika dari SQL editor / service_role / RPC internal / superadmin
  if v_bypass = '1'
     or auth.uid() is null
     or current_setting('role', true) = 'service_role'
     or public.is_superadmin() then
    return new;
  end if;

  -- Customer tidak boleh ubah plan_code, batas revisi, atau flag admin langsung dari client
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
  end if;

  if tg_op = 'INSERT' then
    new.plan_code := 'free';
    new.revision_used := 0;
    new.revision_limit := null;
    new.has_published_once := false;
    new.is_published := false;
    new.created_by_admin := false;
  end if;

  return new;
end $$;

drop trigger if exists trg_invitations_plan_guard on public.invitations;
create trigger trg_invitations_plan_guard
  before insert or update on public.invitations
  for each row execute function public.enforce_invitation_plan_rules();

-- 4. RPC Customer: Publish atau catat revisi undangan
create or replace function public.publish_invitation_revision(p_invitation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv public.invitations%rowtype;
begin
  select * into v_inv
  from public.invitations
  where id = p_invitation_id;

  if not found then
    raise exception 'Undangan tidak ditemukan';
  end if;

  if v_inv.owner_id <> auth.uid() and not public.is_superadmin() then
    raise exception 'Akses ditolak';
  end if;

  if v_inv.plan_code = 'free' then
    raise exception 'Paket Uji Coba Gratis belum bisa disebar ke tamu. Silakan pilih paket Silver, Gold, atau Platinum.';
  end if;

  perform set_config('app.bypass_plan_guard', '1', true);

  if not v_inv.has_published_once then
    update public.invitations
    set is_published = true,
        has_published_once = true
    where id = v_inv.id
    returning * into v_inv;
  else
    if v_inv.revision_limit is not null and v_inv.revision_used >= v_inv.revision_limit then
      raise exception 'Batas %x revisi untuk paket Silver sudah habis. Upgrade ke Gold atau Platinum untuk revisi tanpa batas.', v_inv.revision_limit;
    end if;

    update public.invitations
    set is_published = true,
        revision_used = revision_used + 1
    where id = v_inv.id
    returning * into v_inv;
  end if;

  return jsonb_build_object(
    'is_published', v_inv.is_published,
    'plan_code', v_inv.plan_code,
    'revision_used', v_inv.revision_used,
    'revision_limit', v_inv.revision_limit,
    'has_published_once', v_inv.has_published_once
  );
end $$;

-- 5. RPC Customer: Buat pesanan paket
create or replace function public.create_plan_order(
  p_invitation_id uuid,
  p_plan_code     text,
  p_service_mode  text default 'self_service',
  p_customer_note text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_amount int;
  v_order  public.orders%rowtype;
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
  end if;

  v_amount := case p_plan_code
    when 'silver'   then 50000
    when 'gold'     then 100000
    when 'platinum' then 150000
    else null
  end;

  if v_amount is null then
    raise exception 'Paket tidak valid';
  end if;

  insert into public.orders (
    user_id, invitation_id, plan_code, service_mode, amount_idr, payment_method, customer_note
  ) values (
    auth.uid(), p_invitation_id, p_plan_code, coalesce(p_service_mode, 'self_service'), v_amount, 'manual_wa', p_customer_note
  )
  returning * into v_order;

  return v_order;
end $$;

-- 6. RPC SuperAdmin: Lihat semua order, undangan, aktivasi paket, & serah terima ("Terima Beres")
create or replace function public.get_all_orders(
  p_limit  int default 100,
  p_offset int default 0
)
returns table (
  id               uuid,
  user_id          uuid,
  customer_email   text,
  customer_name    text,
  invitation_id    uuid,
  invitation_title text,
  invitation_slug  text,
  plan_code        text,
  service_mode     text,
  amount_idr       int,
  payment_method   text,
  payment_status   text,
  customer_note    text,
  paid_at          timestamptz,
  created_at       timestamptz
)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if not public.is_superadmin() then
    raise exception 'Access denied: Super admin only';
  end if;

  return query
    select
      o.id,
      o.user_id,
      p.email       as customer_email,
      p.full_name   as customer_name,
      o.invitation_id,
      i.title       as invitation_title,
      i.slug        as invitation_slug,
      o.plan_code,
      o.service_mode,
      o.amount_idr,
      o.payment_method,
      o.payment_status,
      o.customer_note,
      o.paid_at,
      o.created_at
    from public.orders o
    left join public.profiles p on p.id = o.user_id
    left join public.invitations i on i.id = o.invitation_id
    order by o.created_at desc
    limit p_limit offset p_offset;
end $$;

create or replace function public.get_superadmin_invitations(
  p_limit int default 100
)
returns table (
  id               uuid,
  slug             text,
  title            text,
  owner_id         uuid,
  owner_email      text,
  owner_name       text,
  plan_code        text,
  is_published     boolean,
  created_by_admin boolean,
  updated_at       timestamptz
)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if not public.is_superadmin() then
    raise exception 'Access denied: Super admin only';
  end if;

  return query
    select
      i.id,
      i.slug,
      i.title,
      i.owner_id,
      p.email,
      p.full_name,
      i.plan_code,
      i.is_published,
      i.created_by_admin,
      i.updated_at
    from public.invitations i
    left join public.profiles p on p.id = i.owner_id
    order by i.updated_at desc
    limit p_limit;
end $$;

create or replace function public.superadmin_activate_invitation_plan(
  p_invitation_id uuid,
  p_plan_code     text,
  p_order_id      uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rev_limit int;
begin
  if not public.is_superadmin() then
    raise exception 'Access denied: Super admin only';
  end if;

  if p_plan_code not in ('free', 'silver', 'gold', 'platinum') then
    raise exception 'Kode paket tidak valid';
  end if;

  v_rev_limit := case when p_plan_code = 'silver' then 3 else null end;

  perform set_config('app.bypass_plan_guard', '1', true);

  if p_invitation_id is not null then
    update public.invitations
    set plan_code = p_plan_code,
        revision_limit = v_rev_limit
    where id = p_invitation_id;
  end if;

  if p_order_id is not null then
    update public.orders
    set payment_status = 'paid',
        paid_at = coalesce(paid_at, now())
    where id = p_order_id;
  end if;
end $$;

create or replace function public.superadmin_transfer_invitation(
  p_invitation_id uuid,
  p_target_email  text,
  p_plan_code     text default 'gold'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target_id uuid;
  v_rev_limit int;
begin
  if not public.is_superadmin() then
    raise exception 'Access denied: Super admin only';
  end if;

  select id into v_target_id
  from public.profiles
  where lower(email) = lower(trim(p_target_email))
  limit 1;

  if v_target_id is null then
    raise exception 'Akun customer dengan email % belum terdaftar. Minta customer login terlebih dahulu.', p_target_email;
  end if;

  if p_plan_code not in ('free', 'silver', 'gold', 'platinum') then
    raise exception 'Kode paket tidak valid';
  end if;

  v_rev_limit := case when p_plan_code = 'silver' then 3 else null end;

  perform set_config('app.bypass_plan_guard', '1', true);

  update public.invitations
  set owner_id = v_target_id,
      plan_code = p_plan_code,
      revision_limit = v_rev_limit,
      created_by_admin = true
  where id = p_invitation_id;

  if not found then
    raise exception 'Undangan tidak ditemukan';
  end if;
end $$;

revoke execute on function public.publish_invitation_revision(uuid) from public;
revoke execute on function public.create_plan_order(uuid, text, text, text) from public;
revoke execute on function public.get_all_orders(int, int) from public;
revoke execute on function public.get_superadmin_invitations(int) from public;
revoke execute on function public.superadmin_activate_invitation_plan(uuid, text, uuid) from public;
revoke execute on function public.superadmin_transfer_invitation(uuid, text, text) from public;

grant execute on function public.publish_invitation_revision(uuid) to authenticated;
grant execute on function public.create_plan_order(uuid, text, text, text) to authenticated;
grant execute on function public.get_all_orders(int, int) to authenticated;
grant execute on function public.get_superadmin_invitations(int) to authenticated;
grant execute on function public.superadmin_activate_invitation_plan(uuid, text, uuid) to authenticated;
grant execute on function public.superadmin_transfer_invitation(uuid, text, text) to authenticated;
