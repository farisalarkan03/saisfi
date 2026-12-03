-- =========================================================
-- 0013: SATU PESANAN PENDING PER UNDANGAN (ANTI DUPLIKAT)
-- =========================================================

-- 1. Bersihkan order pending yang sudah punya order Lunas (paid) pada undangan yang sama
delete from public.orders o
where o.payment_status = 'pending'
  and o.invitation_id is not null
  and exists (
    select 1 from public.orders p
    where p.invitation_id = o.invitation_id
      and p.payment_status = 'paid'
  );

-- 2. Jika masih ada beberapa order pending di undangan yang sama, sisakan 1 yang paling baru
delete from public.orders o
where o.payment_status = 'pending'
  and o.invitation_id is not null
  and o.id not in (
    select distinct on (invitation_id) id
    from public.orders
    where payment_status = 'pending' and invitation_id is not null
    order by invitation_id, created_at desc
  );

-- 3. Jamin di level database: maksimal 1 order pending per invitation_id
create unique index if not exists orders_one_pending_per_invitation_idx
  on public.orders (invitation_id)
  where invitation_id is not null and payment_status = 'pending';

-- 4. Perbarui create_plan_order agar UPDATE order pending yang sudah ada (tidak buat baris baru)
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
  v_amount   int;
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

  -- Jika undangan ini sudah punya order pending, pakai & perbarui baris yang sama (anti duplikat)
  if p_invitation_id is not null then
    select * into v_existing
    from public.orders
    where invitation_id = p_invitation_id
      and payment_status = 'pending'
    order by created_at desc
    limit 1;

    if found then
      update public.orders
      set plan_code     = p_plan_code,
          service_mode  = coalesce(p_service_mode, 'self_service'),
          amount_idr    = v_amount,
          customer_note = p_customer_note,
          -- Reset checkout_url bila paket/nominal berubah agar Fintar membuat link baru sesuai harga
          checkout_url  = case when plan_code = p_plan_code and amount_idr = v_amount then checkout_url else null end,
          gateway_ref   = case when plan_code = p_plan_code and amount_idr = v_amount then gateway_ref else null end
      where id = v_existing.id
      returning * into v_order;

      return v_order;
    end if;
  end if;

  insert into public.orders (
    user_id, invitation_id, plan_code, service_mode, amount_idr, payment_method, customer_note
  ) values (
    auth.uid(), p_invitation_id, p_plan_code, coalesce(p_service_mode, 'self_service'), v_amount, 'manual_wa', p_customer_note
  )
  returning * into v_order;

  return v_order;
end $$;

-- 5. Perbarui superadmin_activate_invitation_plan agar ikut membersihkan pending lain untuk undangan tsb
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

  if p_invitation_id is not null then
    delete from public.orders
    where invitation_id = p_invitation_id
      and payment_status = 'pending'
      and (p_order_id is null or id <> p_order_id);
  end if;
end $$;

-- 6. RPC hapus order (untuk membersihkan pesanan pending/uji coba oleh Super Admin)
create or replace function public.superadmin_delete_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_superadmin() then
    raise exception 'Access denied: Super admin only';
  end if;

  delete from public.orders where id = p_order_id;
end $$;

revoke execute on function public.superadmin_delete_order(uuid) from public;
grant  execute on function public.superadmin_delete_order(uuid) to authenticated;
