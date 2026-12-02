-- 0004_rsvp.sql (opsional - belum dijalankan; jalankan saat RSVP dibutuhkan)
create table public.rsvps (
  id            uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_id      uuid not null references public.guests(id) on delete cascade,
  attending     boolean not null,
  pax           int not null default 1 check (pax between 0 and 20),
  message       text check (message is null or char_length(message) <= 500),
  created_at    timestamptz not null default now(),
  unique (guest_id)
);
alter table public.rsvps enable row level security;
revoke all on public.rsvps from anon;

create policy rsvps_owner_select on public.rsvps
  for select to authenticated
  using (exists (select 1 from public.invitations i
                 where i.id = rsvps.invitation_id and i.owner_id = (select auth.uid())));

-- Tamu mengirim RSVP lewat RPC security definer (validasi slug tamu), bukan insert langsung
create or replace function public.submit_rsvp(
  p_slug text, p_guest_slug text, p_attending boolean, p_pax int, p_message text
) returns void language plpgsql security definer set search_path = public as $$
declare v_guest public.guests%rowtype;
begin
  select g.* into v_guest
  from public.guests g join public.invitations i on i.id = g.invitation_id
  where i.slug = lower(p_slug) and i.is_published and g.slug = p_guest_slug;
  if not found then raise exception 'tamu tidak ditemukan'; end if;

  insert into public.rsvps (invitation_id, guest_id, attending, pax, message)
  values (v_guest.invitation_id, v_guest.id, p_attending, greatest(p_pax, 0), left(p_message, 500))
  on conflict (guest_id) do update
    set attending = excluded.attending, pax = excluded.pax, message = excluded.message;
end $$;

revoke execute on function public.submit_rsvp(text, text, boolean, int, text) from public;
grant  execute on function public.submit_rsvp(text, text, boolean, int, text) to anon, authenticated;
