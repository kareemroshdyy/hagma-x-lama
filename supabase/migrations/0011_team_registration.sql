-- Public team registration. Adapted for a no-server app: the submit RPC is
-- security-definer and callable by anyone (anon), and the photo bucket accepts
-- anonymous uploads. The tables stay private (RLS on, no browser read); the
-- organizer dashboard can add read policies later.

create table if not exists team_registrations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  name_en text not null check (length(name_en) between 1 and 24),
  name_ar text not null check (length(name_ar) between 1 and 24),
  phone text not null,
  email text not null,
  consent_at timestamptz not null default now(),
  status text not null default 'waiting' check (status in ('waiting', 'approved', 'changes', 'rejected')),
  message text,
  created_at timestamptz not null default now()
);
create unique index if not exists team_registrations_name_en on team_registrations (lower(name_en)) where status <> 'rejected';
create unique index if not exists team_registrations_name_ar on team_registrations (name_ar) where status <> 'rejected';

create table if not exists team_registration_players (
  registration_id uuid not null references team_registrations on delete cascade,
  slot smallint not null check (slot between 1 and 8),
  is_captain boolean not null default false,
  name_en text not null check (length(name_en) between 3 and 40),
  name_ar text not null check (length(name_ar) between 3 and 40),
  shirt_number smallint not null check (shirt_number between 1 and 99),
  position text not null check (position in ('goalkeeper', 'defender', 'midfielder', 'winger', 'forward')),
  photo_path text not null,
  primary key (registration_id, slot),
  constraint one_player_per_number unique (registration_id, shirt_number) deferrable initially immediate
);

alter table team_registrations enable row level security;
alter table team_registration_players enable row level security;

-- Saves the team and its players together, or nothing. Security-definer so an
-- anonymous caller can run it (it bypasses the table RLS), returns the reference.
create or replace function submit_team_registration(payload jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  new_id uuid;
  new_reference text;
  total int := jsonb_array_length(payload -> 'players');
begin
  if total not between 6 and 8 then
    raise exception 'A team has 6 to 8 players' using errcode = '22023';
  end if;

  loop
    new_reference := 'HXL-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
    exit when not exists (select 1 from team_registrations where reference = new_reference);
  end loop;

  insert into team_registrations (reference, name_en, name_ar, phone, email)
  values (new_reference, payload ->> 'teamEn', payload ->> 'teamAr', payload ->> 'phone', payload ->> 'email')
  returning id into new_id;

  insert into team_registration_players (registration_id, slot, is_captain, name_en, name_ar, shirt_number, position, photo_path)
  select new_id, n, n = 1, p ->> 'nameEn', p ->> 'nameAr', (p ->> 'number')::smallint, p ->> 'position', p ->> 'photo'
  from jsonb_array_elements(payload -> 'players') with ordinality as t(p, n);

  if not exists (select 1 from team_registration_players where registration_id = new_id and position = 'goalkeeper') then
    raise exception 'A team needs a goalkeeper' using errcode = '22023';
  end if;
  return new_reference;
end $$;

revoke all on function submit_team_registration(jsonb) from public;
grant execute on function submit_team_registration(jsonb) to anon, authenticated;

-- Photos: a bucket anyone can upload to (reads stay restricted).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('player-photos', 'player-photos', false, 600000, array['image/jpeg'])
on conflict (id) do nothing;

create policy "anyone uploads registration photos" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'player-photos');
