-- Staff identity + write permissions.
-- Match officials score only their assigned matches; organizers/owner manage
-- everything. Enforced in the database by RLS, not just the interface.

-- A match is assigned to one official (a staff user).
alter table matches
  add column if not exists official_id uuid references profiles (id) on delete set null;

-- Role of the current user (security definer so policies can read profiles).
create or replace function public.jwt_role()
returns app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_organizer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.jwt_role() in ('organizer', 'owner'), false);
$$;

-- Give every new auth user a profile (role fan by default).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
          'fan')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper: is the current user the official assigned to this match, and is the
-- match still editable (not yet submitted/final)?
create or replace function public.can_score(p_match uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.matches m
    where m.id = p_match
      and m.official_id = auth.uid()
      and m.status in ('scheduled', 'live')
  );
$$;

-- ---------------------------------------------------------------------------
-- Staff can read everything (officials need cancelled events to edit).
-- ---------------------------------------------------------------------------
create policy "staff read all events" on match_events
  for select using (public.jwt_role() is not null);

-- ---------------------------------------------------------------------------
-- Match events: officials on their assigned (open) match, organizers always.
-- ---------------------------------------------------------------------------
create policy "write events" on match_events
  for insert with check (public.is_organizer() or public.can_score(match_id));
create policy "update events" on match_events
  for update using (public.is_organizer() or public.can_score(match_id));
create policy "delete events" on match_events
  for delete using (public.is_organizer() or public.can_score(match_id));

-- Lineups
create policy "write lineups" on lineups
  for insert with check (public.is_organizer() or public.can_score(match_id));
create policy "update lineups" on lineups
  for update using (public.is_organizer() or public.can_score(match_id));
create policy "delete lineups" on lineups
  for delete using (public.is_organizer() or public.can_score(match_id));

-- Matches: officials may update their assigned match (clock/status/period);
-- organizers may do anything (fixtures, corrections).
create policy "official updates match" on matches
  for update using (
    public.is_organizer()
    or (official_id = auth.uid() and status in ('scheduled', 'live', 'finished'))
  );
create policy "organizer inserts match" on matches
  for insert with check (public.is_organizer());
create policy "organizer deletes match" on matches
  for delete using (public.is_organizer());

-- Organizer-managed tables.
create policy "organizer writes teams"   on teams        for all using (public.is_organizer()) with check (public.is_organizer());
create policy "organizer writes players" on players      for all using (public.is_organizer()) with check (public.is_organizer());
create policy "organizer writes squads"  on squad_entries for all using (public.is_organizer()) with check (public.is_organizer());
create policy "organizer writes susp"    on suspensions  for all using (public.is_organizer()) with check (public.is_organizer());

-- Articles: organizers and news editors manage; everyone still reads published.
create policy "editor writes articles" on articles
  for all
  using (public.jwt_role() in ('news_editor', 'organizer', 'owner'))
  with check (public.jwt_role() in ('news_editor', 'organizer', 'owner'));

-- Staff may read every article (drafts included) and every profile row.
create policy "staff read all articles" on articles
  for select using (public.jwt_role() in ('news_editor', 'organizer', 'owner'));
create policy "organizer reads profiles" on profiles
  for select using (public.is_organizer());

-- Audit log: organizers read, anyone authenticated may append (via actions).
create policy "organizer reads audit" on audit_entries
  for select using (public.is_organizer());
create policy "staff writes audit" on audit_entries
  for insert with check (public.jwt_role() is not null);

-- ---------------------------------------------------------------------------
-- Table-level write privileges for authenticated staff. RLS still decides
-- which rows; without these GRANTs every write is "permission denied".
-- ---------------------------------------------------------------------------
grant insert, update, delete on
  match_events, lineups, matches, teams, players, squad_entries,
  suspensions, articles to authenticated;
grant insert on audit_entries to authenticated;
