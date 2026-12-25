-- Media storage: one public bucket for match photos, news covers and sponsor
-- logos. Anyone can read; signed-in staff can upload, replace and remove.
insert into storage.buckets (id, name, public)
  values ('media', 'media', true)
  on conflict (id) do nothing;

create policy "public read media" on storage.objects
  for select using (bucket_id = 'media');
create policy "staff upload media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and public.jwt_role() is not null);
create policy "staff update media" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and public.jwt_role() is not null);
create policy "staff delete media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and public.jwt_role() is not null);

-- Match photo (articles.cover and sponsors.logo already exist).
alter table matches add column if not exists photo text;
