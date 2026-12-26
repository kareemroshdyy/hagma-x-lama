-- Organizer review of the public team sign-ups: let organizers/owners read the
-- registrations + players and update a registration's status, and read the
-- (private) player photos so they display in the dashboard.

create policy "organizers read registrations" on team_registrations
  for select to authenticated using (public.jwt_role() in ('organizer', 'owner'));

create policy "organizers update registrations" on team_registrations
  for update to authenticated
  using (public.jwt_role() in ('organizer', 'owner'))
  with check (public.jwt_role() in ('organizer', 'owner'));

create policy "organizers read registration players" on team_registration_players
  for select to authenticated using (public.jwt_role() in ('organizer', 'owner'));

-- Photos stay private to the public; organizers can read them (for signed URLs).
create policy "organizers read registration photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'player-photos' and public.jwt_role() in ('organizer', 'owner'));
