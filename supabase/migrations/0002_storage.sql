insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invitation-assets', 'invitation-assets', true,
  10485760,  -- 10 MB
  array['image/jpeg','image/png','image/webp','audio/mpeg']
)
on conflict (id) do nothing;

-- Struktur path: {owner_id}/{invitation_id}/{nama-file}
-- Baca file lewat URL publik (bucket public). Policy di bawah untuk pemilik.

create policy "assets_owner_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'invitation-assets'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "assets_owner_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'invitation-assets'
              and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "assets_owner_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'invitation-assets'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "assets_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'invitation-assets'
         and (storage.foldername(name))[1] = (select auth.uid())::text);
