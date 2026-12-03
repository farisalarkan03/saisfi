-- =========================================================
-- 0011: HAK AKSES PENUH SUPER ADMIN (EDIT TERIMA BERES & HAPUS UNDANGAN)
-- =========================================================

-- 1. Super Admin boleh membaca, mengedit, dan menghapus semua undangan (layanan Terima Beres)
drop policy if exists invitations_superadmin_all on public.invitations;
create policy invitations_superadmin_all on public.invitations
  for all to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

-- 2. Super Admin boleh mengelola daftar tamu semua undangan
drop policy if exists guests_superadmin_all on public.guests;
create policy guests_superadmin_all on public.guests
  for all to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

-- 3. Super Admin boleh mengelola & membalas ucapan RSVP semua undangan
drop policy if exists rsvps_superadmin_all on public.rsvps;
create policy rsvps_superadmin_all on public.rsvps
  for all to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

-- 4. Super Admin boleh mengelola aset gambar/musik di bucket invitation-assets
drop policy if exists assets_superadmin_all on storage.objects;
create policy assets_superadmin_all on storage.objects
  for all to authenticated
  using (bucket_id = 'invitation-assets' and public.is_superadmin())
  with check (bucket_id = 'invitation-assets' and public.is_superadmin());

-- 5. RPC hapus undangan oleh Super Admin (memastikan penghapusan aman + cascade tamu/rsvp)
create or replace function public.superadmin_delete_invitation(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_superadmin() then
    raise exception 'Access denied: Super admin only';
  end if;

  delete from public.invitations
  where id = p_invitation_id;

  if not found then
    raise exception 'Undangan tidak ditemukan';
  end if;
end $$;

revoke execute on function public.superadmin_delete_invitation(uuid) from public;
grant  execute on function public.superadmin_delete_invitation(uuid) to authenticated;
