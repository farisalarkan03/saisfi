-- =========================================================
-- 0009: RSVP, STIKER UCAPAN & BALAS UCAPAN (PLATINUM)
-- =========================================================

create table if not exists public.rsvps (
  id               uuid primary key default gen_random_uuid(),
  invitation_id    uuid not null references public.invitations(id) on delete cascade,
  guest_id         uuid references public.guests(id) on delete set null,
  guest_name       text not null default 'Tamu Undangan',
  attending        boolean not null,
  pax              int not null default 1 check (pax between 0 and 20),
  message          text check (message is null or char_length(message) <= 500),
  sticker_id       text,
  owner_reply      text check (owner_reply is null or char_length(owner_reply) <= 500),
  owner_replied_at timestamptz,
  created_at       timestamptz not null default now()
);

-- Jika 0004_rsvp.sql sudah pernah dijalankan sebelumnya, tambahkan kolom yang belum ada
alter table public.rsvps
  alter column guest_id drop not null;

alter table public.rsvps
  add column if not exists guest_name       text not null default 'Tamu Undangan',
  add column if not exists sticker_id       text,
  add column if not exists owner_reply      text check (owner_reply is null or char_length(owner_reply) <= 500),
  add column if not exists owner_replied_at timestamptz;

create unique index if not exists rsvps_guest_unique_idx
  on public.rsvps (guest_id)
  where guest_id is not null;

create index if not exists rsvps_invitation_created_idx
  on public.rsvps (invitation_id, created_at desc);

alter table public.rsvps enable row level security;
revoke all on public.rsvps from anon;

drop policy if exists rsvps_owner_select on public.rsvps;
create policy rsvps_owner_select on public.rsvps
  for select to authenticated
  using (exists (
    select 1 from public.invitations i
    where i.id = rsvps.invitation_id and i.owner_id = (select auth.uid())
  ));

drop policy if exists rsvps_owner_delete on public.rsvps;
create policy rsvps_owner_delete on public.rsvps
  for delete to authenticated
  using (exists (
    select 1 from public.invitations i
    where i.id = rsvps.invitation_id and i.owner_id = (select auth.uid())
  ));

-- Kirim RSVP / Ucapan + Stiker dari undangan publik (mendukung tamu personal maupun pengunjung umum)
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
  v_inv   public.invitations%rowtype;
  v_guest public.guests%rowtype;
  v_name  text;
  v_row   public.rsvps%rowtype;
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
    insert into public.rsvps (
      invitation_id, guest_id, guest_name, attending, pax, message, sticker_id
    ) values (
      v_inv.id, v_guest.id, left(v_name, 120), p_attending, greatest(coalesce(p_pax, 1), 0), left(trim(coalesce(p_message, '')), 500), nullif(trim(p_sticker_id), '')
    )
    on conflict (guest_id) where guest_id is not null do update
      set guest_name = excluded.guest_name,
          attending  = excluded.attending,
          pax        = excluded.pax,
          message    = excluded.message,
          sticker_id = excluded.sticker_id
    returning * into v_row;
  else
    insert into public.rsvps (
      invitation_id, guest_id, guest_name, attending, pax, message, sticker_id
    ) values (
      v_inv.id, null, left(v_name, 120), p_attending, greatest(coalesce(p_pax, 1), 0), left(trim(coalesce(p_message, '')), 500), nullif(trim(p_sticker_id), '')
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

-- Ambil daftar ucapan & statistik RSVP untuk undangan publik
create or replace function public.get_public_rsvps(
  p_slug  text,
  p_limit int default 50
)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_inv  public.invitations%rowtype;
  v_list jsonb;
  v_attending int;
  v_absent int;
  v_total_pax int;
begin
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
    limit greatest(1, least(p_limit, 100))
  ) r;

  return jsonb_build_object(
    'items', v_list,
    'attending_count', coalesce(v_attending, 0),
    'absent_count', coalesce(v_absent, 0),
    'total_pax', coalesce(v_total_pax, 0)
  );
end $$;

-- Balas ucapan oleh pemilik undangan (khusus Platinum)
create or replace function public.reply_rsvp(
  p_rsvp_id uuid,
  p_reply   text
)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan text;
  v_now  timestamptz := now();
begin
  select i.plan_code into v_plan
  from public.rsvps r
  join public.invitations i on i.id = r.invitation_id
  where r.id = p_rsvp_id
    and (i.owner_id = auth.uid() or public.is_superadmin());

  if not found then
    raise exception 'Ucapan tidak ditemukan atau akses ditolak';
  end if;

  if v_plan <> 'platinum' then
    raise exception 'Fitur Balas Ucapan hanya tersedia pada paket Platinum';
  end if;

  update public.rsvps
  set owner_reply = nullif(left(trim(coalesce(p_reply, '')), 500), ''),
      owner_replied_at = case when nullif(trim(coalesce(p_reply, '')), '') is null then null else v_now end
  where id = p_rsvp_id;

  return v_now;
end $$;

revoke execute on function public.submit_rsvp(text, text, text, boolean, int, text, text) from public;
revoke execute on function public.get_public_rsvps(text, int) from public;
revoke execute on function public.reply_rsvp(uuid, text) from public;

grant execute on function public.submit_rsvp(text, text, text, boolean, int, text, text) to anon, authenticated;
grant execute on function public.get_public_rsvps(text, int) to anon, authenticated;
grant execute on function public.reply_rsvp(uuid, text) to authenticated;
