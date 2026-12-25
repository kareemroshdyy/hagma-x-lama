-- Captains + an email allowlist for onboarding (no server; the secret key never
-- reaches the browser). The owner adds an email + role (+ team for a captain);
-- the role is applied automatically on that person's first sign-in.

alter type app_role add value if not exists 'captain';

alter table profiles
  add column if not exists team_id uuid references teams (id) on delete set null;

-- Allowlist of who becomes what on first sign-in.
create table if not exists access_invites (
  email       text primary key,
  role        app_role not null,
  team_id     uuid references teams (id) on delete cascade,
  created_by  uuid references profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
alter table access_invites enable row level security;
create policy "owner manages invites" on access_invites
  for all using (public.jwt_role() = 'owner') with check (public.jwt_role() = 'owner');
grant select, insert, update, delete on access_invites to authenticated;

-- On signup, apply a matching invite (role + team), then consume it.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare inv public.access_invites;
begin
  select * into inv from public.access_invites where lower(email) = lower(new.email) limit 1;
  insert into public.profiles (id, display_name, role, team_id)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
          coalesce(inv.role, 'fan'),
          inv.team_id)
  on conflict (id) do nothing;
  if inv.email is not null then
    delete from public.access_invites where lower(email) = lower(new.email);
  end if;
  return new;
end;
$$;

-- A captain's own team (null for everyone else), for scoping their writes.
create or replace function public.my_team()
returns uuid
language sql
stable
security definer
set search_path = public
as $$ select team_id from public.profiles where id = auth.uid(); $$;

-- Captains manage only their own team's players, squad and team row.
create policy "captain writes own players" on players
  for all using (team_id = public.my_team()) with check (team_id = public.my_team());
create policy "captain writes own squad" on squad_entries
  for all using (team_id = public.my_team()) with check (team_id = public.my_team());
create policy "captain updates own team" on teams
  for update using (id = public.my_team()) with check (id = public.my_team());
