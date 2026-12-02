-- =========================================================
-- BAGIKAN DAFTAR TAMU KE ORANG LAIN (HELPER / CO-HOST)
-- =========================================================
alter table public.invitations
  add column if not exists share_token text unique;

create index if not exists invitations_share_token_idx
  on public.invitations (share_token)
  where share_token is not null;

-- Ambil ringkasan undangan + daftar tamu lewat share_token (tanpa perlu login admin)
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
    'guests', v_guests
  );
end $$;

-- Tandai tamu sudah dikirimi WA dari halaman share
create or replace function public.mark_shared_guest_sent(
  p_share_token text,
  p_guest_id    uuid
)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
begin
  if p_share_token is null or char_length(trim(p_share_token)) < 8 then
    return null;
  end if;

  update public.guests g
  set wa_sent_at = v_now
  from public.invitations i
  where i.id = g.invitation_id
    and i.share_token = p_share_token
    and g.id = p_guest_id;

  if not found then
    return null;
  end if;

  return v_now;
end $$;

revoke execute on function public.get_shared_guests(text) from public;
revoke execute on function public.mark_shared_guest_sent(text, uuid) from public;
grant  execute on function public.get_shared_guests(text) to anon, authenticated;
grant  execute on function public.mark_shared_guest_sent(text, uuid) to anon, authenticated;
