-- Sponsors, one-off fan alerts, and team registration status.
-- Public may read all three (they surface on the public site); organizers write.

-- Sponsors occupy named slots (main sponsor, match ball, gate, backdrop, ...).
create table sponsors (
  id            uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments (id) on delete cascade,
  slot          text not null,
  name          text not null,
  logo          text,
  created_at    timestamptz not null default now(),
  unique (tournament_id, slot)
);
alter table sponsors enable row level security;
create policy "public read sponsors" on sponsors for select using (true);
create policy "organizer writes sponsors" on sponsors
  for all using (public.is_organizer()) with check (public.is_organizer());

-- One-off alerts an organizer broadcasts to fans (match alerts are automatic).
create table alerts (
  id            uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments (id) on delete cascade,
  message       text not null,
  created_by    uuid references profiles (id) on delete set null,
  created_at    timestamptz not null default now()
);
alter table alerts enable row level security;
create policy "public read alerts" on alerts for select using (true);
create policy "organizer sends alerts" on alerts
  for insert with check (public.is_organizer());
create policy "organizer deletes alerts" on alerts
  for delete using (public.is_organizer());

-- Registration approval: captains submit a squad, organizers approve it or ask
-- for changes. Existing teams default to approved; writes use the existing
-- "organizer writes teams" policy.
create type registration_status as enum ('pending', 'approved', 'changes_requested');
alter table teams
  add column if not exists registration_status registration_status not null default 'approved';

grant select on sponsors, alerts to anon, authenticated;
grant insert, update, delete on sponsors to authenticated;
grant insert, delete on alerts to authenticated;
