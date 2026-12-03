-- =========================================================
-- 0015: KODE REFERRAL (POTONGAN HARGA) & PERHITUNGAN HARGA DI SERVER
-- =========================================================

-- 1. Tabel kode referral (hanya Super Admin yang boleh mengelola / membaca langsung)
create table if not exists public.referral_codes (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique
                   check (code ~ '^[A-Z0-9_-]{3,24}$'),
  discount_type  text not null default 'percent'
                   check (discount_type in ('percent', 'fixed')),
  discount_value int  not null check (discount_value > 0),
  max_uses       int  check (max_uses is null or max_uses > 0),
  used_count     int  not null default 0,
  expires_at     timestamptz,
  is_active      boolean not null default true,
  note           text,
  created_by     uuid default auth.uid(),
  created_at     timestamptz not null default now(),
  constraint referral_percent_range
    check (discount_type <> 'percent' or discount_value between 1 and 90)
);

alter table public.referral_codes enable row level security;
revoke all on public.referral_codes from anon;
grant select, insert, update, delete on public.referral_codes to authenticated;

drop policy if exists referral_superadmin_all on public.referral_codes;
create policy referral_superadmin_all on public.referral_codes
  for all to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

-- 2. Kolom harga & diskon di orders
alter table public.orders
  add column if not exists base_amount_idr int,
  add column if not exists discount_idr    int not null default 0,
  add column if not exists referral_code   text;

update public.orders set base_amount_idr = amount_idr where base_amount_idr is null;
alter table public.orders alter column base_amount_idr set not null;

-- Integritas harga: harga dasar = tarif resmi paket, nominal akhir = dasar - diskon (minimal Rp 1.000)
alter table public.orders drop constraint if exists orders_plan_amount_valid;
alter table public.orders add constraint orders_plan_amount_valid check (
  base_amount_idr = case plan_code
    when 'silver'   then 50000
    when 'gold'     then 100000
    when 'platinum' then 150000
  end
  and discount_idr >= 0
  and amount_idr = greatest(base_amount_idr - discount_idr, 1000)
);

-- 3. Fungsi internal: validasi kode & hitung potongan (hanya dipanggil dari fungsi security definer lain)
create or replace function public.resolve_referral(p_plan_code text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_base     int;
  v_code     text;
  v_ref      public.referral_codes%rowtype;
  v_discount int;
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

  select * into v_ref from public.referral_codes where code = v_code;

  if not found
     or not v_ref.is_active
     or (v_ref.expires_at is not null and v_ref.expires_at < now())
     or (v_ref.max_uses is not null and v_ref.used_count >= v_ref.max_uses) then
    return jsonb_build_object(
      'valid', false, 'message', 'Kode referral tidak valid atau sudah kedaluwarsa',
      'base_idr', v_base, 'discount_idr', 0, 'final_idr', v_base
    );
  end if;

  if auth.uid() is not null and exists (
    select 1 from public.orders
    where user_id = auth.uid()
      and referral_code = v_ref.code
      and payment_status = 'paid'
  ) then
    return jsonb_build_object(
      'valid', false, 'message', 'Kode referral ini sudah pernah Anda gunakan',
      'base_idr', v_base, 'discount_idr', 0, 'final_idr', v_base
    );
  end if;

  if v_ref.discount_type = 'percent' then
    v_discount := floor(v_base * v_ref.discount_value / 100.0)::int;
  else
    v_discount := v_ref.discount_value;
  end if;

  -- Nominal akhir tidak boleh kurang dari Rp 1.000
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

revoke execute on function public.resolve_referral(text, text) from public, anon, authenticated;

-- 4. RPC pratinjau potongan harga untuk customer (login wajib)
create or replace function public.preview_referral(p_plan_code text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Harus login terlebih dahulu';
  end if;
  return public.resolve_referral(p_plan_code, p_code);
end $$;

revoke execute on function public.preview_referral(text, text) from public, anon;
grant  execute on function public.preview_referral(text, text) to authenticated;

-- 5. Perbarui create_plan_order: harga & diskon SELALU dihitung di server
drop function if exists public.create_plan_order(uuid, text, text, text);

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
set search_path = public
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
    v_res := public.resolve_referral(p_plan_code, p_referral_code);
    if coalesce((v_res->>'valid')::boolean, false) is not true then
      raise exception '%', coalesce(v_res->>'message', 'Kode referral tidak valid');
    end if;
    v_discount := (v_res->>'discount_idr')::int;
    v_ref_code := v_res->>'code';
  end if;

  v_final := v_base - v_discount;

  -- Satu pesanan pending per undangan: perbarui baris yang sama (anti duplikat)
  if p_invitation_id is not null then
    select * into v_existing
    from public.orders
    where invitation_id = p_invitation_id
      and payment_status = 'pending'
    order by created_at desc
    limit 1;

    if found then
      update public.orders
      set plan_code       = p_plan_code,
          service_mode    = coalesce(p_service_mode, 'self_service'),
          base_amount_idr = v_base,
          discount_idr    = v_discount,
          referral_code   = v_ref_code,
          amount_idr      = v_final,
          customer_note   = p_customer_note,
          -- Reset link pembayaran bila paket / nominal berubah agar Fintar membuat link baru
          checkout_url    = case when plan_code = p_plan_code and amount_idr = v_final then checkout_url else null end,
          gateway_ref     = case when plan_code = p_plan_code and amount_idr = v_final then gateway_ref else null end
      where id = v_existing.id
      returning * into v_order;

      return v_order;
    end if;
  end if;

  insert into public.orders (
    user_id, invitation_id, plan_code, service_mode,
    base_amount_idr, discount_idr, referral_code, amount_idr,
    payment_method, customer_note
  ) values (
    auth.uid(), p_invitation_id, p_plan_code, coalesce(p_service_mode, 'self_service'),
    v_base, v_discount, v_ref_code, v_final,
    'manual_wa', p_customer_note
  )
  returning * into v_order;

  return v_order;
end $$;

revoke execute on function public.create_plan_order(uuid, text, text, text, text) from public, anon;
grant  execute on function public.create_plan_order(uuid, text, text, text, text) to authenticated;

-- 6. Hitung pemakaian kode HANYA saat pesanan benar-benar lunas (lewat webhook maupun aktivasi manual)
create or replace function public.redeem_referral_on_paid()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.payment_status = 'paid'
     and old.payment_status is distinct from 'paid'
     and new.referral_code is not null then
    update public.referral_codes
    set used_count = used_count + 1
    where code = new.referral_code;
  end if;
  return new;
end $$;

drop trigger if exists trg_orders_redeem_referral on public.orders;
create trigger trg_orders_redeem_referral
  after update of payment_status on public.orders
  for each row execute function public.redeem_referral_on_paid();
