-- =========================================================
-- 0023: PROTEKSI BEBAN DATABASE (anti resource-exhaustion)
--  1. statement_timeout per role
--  2. Rate limiter UNLOGGED + pembersihan terjadwal
--  3. Rate limit & batas hasil pada RPC publik/share
--  4. Clamp p_limit pada RPC superadmin, batasi array batch
--  5. Batas jumlah tamu per undangan + index tambahan
--  6. RPC atomik aktivasi pesanan lunas (dipakai webhook)
-- =========================================================

-- 1. statement_timeout -------------------------------------
alter role anon          set statement_timeout = '5s';
alter role authenticated set statement_timeout = '15s';
alter role authenticator set statement_timeout = '30s';

-- 2. Rate limiter ------------------------------------------
-- UNLOGGED: tulis ringan tanpa WAL (data sementara, aman hilang saat crash)
alter table public.rpc_rate_limits set unlogged;

create or replace function public.purge_rpc_rate_limits()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.rpc_rate_limits where window_start < now() - interval '2 hours';
$$;
revoke execute on function public.purge_rpc_rate_limits() from public, anon, authenticated;

-- Jadwalkan via pg_cron bila tersedia (aktifkan di Dashboard > Database > Extensions)
do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule('purge_rpc_rate_limits')
    where exists (select 1 from cron.job where jobname = 'purge_rpc_rate_limits');
  perform cron.schedule('purge_rpc_rate_limits', '*/10 * * * *', 'select public.purge_rpc_rate_limits()');
exception when others then
  raise notice 'pg_cron tidak tersedia, pembersihan rate limit tetap probabilistik: %', sqlerrm;
end $$;

-- 3. RPC publik --------------------------------------------
create or replace function public.get_public_rsvps(
  p_slug  text,
  p_limit int default 50
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_inv  public.invitations%rowtype;
  v_list jsonb;
  v_attending int;
  v_absent int;
  v_total_pax int;
begin
  perform public.check_rpc_rate_limit('get_rsvps', lower(left(coalesce(p_slug, ''), 64)), 60, 60);

  select * into v_inv
  from public.invitations
  where slug = lower(p_slug) and is_published = true;

  if not found then
    return jsonb_build_object('items', '[]'::jsonb, 'attending_count', 0, 'absent_count', 0, 'total_pax', 0);
  end if;

  select
    count(*) filter (where attending = true),
    count(*) filter (where attending = false),
    coalesce(sum(pax) filter (where attending = true), 0)
  into v_attending, v_absent, v_total_pax
  from public.rsvps
  where invitation_id = v_inv.id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'guest_name', r.guest_name,
        'attending', r.attending,
        'pax', r.pax,
        'message', r.message,
        'sticker_id', r.sticker_id,
        'owner_reply', case when v_inv.plan_code = 'platinum' then r.owner_reply else null end,
        'owner_replied_at', case when v_inv.plan_code = 'platinum' then r.owner_replied_at else null end,
        'created_at', r.created_at
      )
      order by r.created_at desc
    ),
    '[]'::jsonb
  )
  into v_list
  from (
    select * from public.rsvps
    where invitation_id = v_inv.id
    order by created_at desc
    limit greatest(1, least(coalesce(p_limit, 50), 100))
  ) r;

  return jsonb_build_object(
    'items', v_list,
    'attending_count', coalesce(v_attending, 0),
    'absent_count', coalesce(v_absent, 0),
    'total_pax', coalesce(v_total_pax, 0)
  );
end $$;

create or replace function public.get_shared_guests(p_share_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_inv    public.invitations%rowtype;
  v_guests jsonb;
begin
  if p_share_token is null or char_length(trim(p_share_token)) < 16 then
    return null;
  end if;

  perform public.check_rpc_rate_limit('shared_guests', left(trim(p_share_token), 16), 60, 60);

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
  from (
    select * from public.guests
    where invitation_id = v_inv.id
    order by created_at asc
    limit 2000
  ) g;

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

-- 4. Clamp limit RPC superadmin -----------------------------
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
      p.id, p.email, p.full_name, p.avatar_url, p.plan,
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
    limit least(greatest(coalesce(p_limit, 100), 1), 200)
    offset greatest(coalesce(p_offset, 0), 0);
end $$;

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
      o.id, o.user_id, p.email, p.full_name, o.invitation_id,
      i.title, i.slug, o.plan_code, o.service_mode, o.amount_idr,
      o.payment_method, o.payment_status, o.customer_note, o.paid_at, o.created_at
    from public.orders o
    left join public.profiles p on p.id = o.user_id
    left join public.invitations i on i.id = o.invitation_id
    order by o.created_at desc
    limit least(greatest(coalesce(p_limit, 100), 1), 200)
    offset greatest(coalesce(p_offset, 0), 0);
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
      i.id, i.slug, i.title, i.owner_id, p.email, p.full_name,
      i.plan_code, i.is_published, i.created_by_admin, i.updated_at
    from public.invitations i
    left join public.profiles p on p.id = i.owner_id
    order by i.updated_at desc
    limit least(greatest(coalesce(p_limit, 100), 1), 500);
end $$;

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
  where g.invitation_id = any (
    (coalesce(p_invitation_ids, array[]::uuid[]))[1:100]
  )
  group by g.invitation_id;
$$;

-- 5. Batas tamu per undangan + index -------------------------
create or replace function public.enforce_guest_limit()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (select count(*) from public.guests where invitation_id = new.invitation_id) >= 2000 then
    raise exception 'Batas maksimum 2000 tamu per undangan telah tercapai.';
  end if;
  return new;
end $$;

drop trigger if exists trg_guests_limit on public.guests;
create trigger trg_guests_limit
  before insert on public.guests
  for each row execute function public.enforce_guest_limit();

create index if not exists guests_invitation_created_idx on public.guests (invitation_id, created_at);
create index if not exists orders_gateway_ref_idx on public.orders (gateway_ref) where gateway_ref is not null;

-- 6. Aktivasi pesanan lunas secara atomik (hanya service_role) -
create or replace function public.activate_paid_order(
  p_order_id       uuid,
  p_gateway_ref    text default null,
  p_payment_method text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'order_not_found');
  end if;
  if v_order.payment_status = 'paid' then
    return jsonb_build_object('ok', true, 'already_paid', true, 'plan', v_order.plan_code);
  end if;

  perform set_config('app.bypass_plan_guard', '1', true);

  update public.orders
  set payment_status = 'paid',
      payment_method = coalesce(p_payment_method, payment_method, 'fintar'),
      gateway_ref    = coalesce(p_gateway_ref, gateway_ref),
      paid_at        = now()
  where id = p_order_id;

  if v_order.invitation_id is not null then
    update public.invitations
    set plan_code = v_order.plan_code,
        revision_limit = case when v_order.plan_code = 'silver' then 3 else null end
    where id = v_order.invitation_id;

    delete from public.orders
    where invitation_id = v_order.invitation_id
      and payment_status = 'pending'
      and id <> p_order_id;
  end if;

  return jsonb_build_object('ok', true, 'plan', v_order.plan_code);
end $$;

revoke execute on function public.activate_paid_order(uuid, text, text) from public, anon, authenticated;
grant  execute on function public.activate_paid_order(uuid, text, text) to service_role;
