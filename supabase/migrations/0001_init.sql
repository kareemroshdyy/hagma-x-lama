-- Hagma x Lama platform — initial schema (Release 1)
-- Principle: match_events are the single source of truth. Scores, tables,
-- rankings, ratings and fan points are derived, never written by hand.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type match_status as enum
  ('scheduled', 'live', 'finished', 'postponed', 'abandoned', 'walkover');

create type match_period as enum
  ('pre', 'first_half', 'half_time', 'second_half', 'extra_time', 'penalties', 'full_time');

create type stage as enum ('group', 'semi', 'third_place', 'final');

create type player_position as enum ('GK', 'DEF', 'MID', 'FWD');

create type goal_kind as enum ('open_play', 'penalty', 'free_kick', 'own_goal');

create type match_event_type as enum
  ('goal', 'yellow_card', 'red_card', 'second_yellow',
   'penalty_missed', 'penalty_saved',
   'penalty_shootout_goal', 'penalty_shootout_miss');

create type app_role as enum
  ('fan', 'match_official', 'stats_tracker', 'news_editor', 'organizer', 'owner');

create type article_status as enum ('draft', 'scheduled', 'published');

-- ---------------------------------------------------------------------------
-- Core tournament structure
-- ---------------------------------------------------------------------------
create table tournaments (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  volume        int not null,
  start_date    date not null,
  end_date      date not null,
  format        text not null,
  rules         jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);

create table teams (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  short_name      text not null,
  slug            text not null unique,
  logo            text,
  color_primary   text not null default '#3b82f6',
  color_secondary text not null default '#1e293b',
  group_label     text,                      -- 'A' | 'B'
  captain_id      uuid,                       -- set after players exist
  created_at      timestamptz not null default now()
);

-- Players belong to the platform (carry across volumes).
create table players (
  id              uuid primary key default gen_random_uuid(),
  team_id         uuid references teams (id) on delete set null,
  display_name    text not null,
  slug            text not null unique,
  photo           text,
  position        player_position not null default 'MID',
  shirt_number    int,
  public_profile  boolean not null default true,
  created_at      timestamptz not null default now()
);

alter table teams
  add constraint teams_captain_fk
  foreign key (captain_id) references players (id) on delete set null;

-- Squad entries belong to one volume.
create table squad_entries (
  id            uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments (id) on delete cascade,
  team_id       uuid not null references teams (id) on delete cascade,
  player_id     uuid not null references players (id) on delete cascade,
  shirt_number  int,
  unique (tournament_id, player_id)
);

create table matches (
  id            uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments (id) on delete cascade,
  stage         stage not null default 'group',
  group_label   text,
  round         int not null default 1,
  label         text not null,
  home_team_id  uuid not null references teams (id),
  away_team_id  uuid not null references teams (id),
  kickoff       timestamptz not null,
  pitch         text,
  official_name text,
  status        match_status not null default 'scheduled',
  period        match_period not null default 'pre',
  clock_minute  int,
  status_reason text,
  created_at    timestamptz not null default now()
);
create index matches_tournament_idx on matches (tournament_id, kickoff);
create index matches_status_idx on matches (status);

create table lineups (
  id            uuid primary key default gen_random_uuid(),
  match_id      uuid not null references matches (id) on delete cascade,
  team_id       uuid not null references teams (id) on delete cascade,
  player_id     uuid not null references players (id) on delete cascade,
  role          text not null default 'starter',   -- 'starter' | 'substitute'
  is_goalkeeper boolean not null default false,
  is_captain    boolean not null default false,
  unique (match_id, player_id)
);

-- The single source of truth.
create table match_events (
  id              uuid primary key default gen_random_uuid(),
  match_id        uuid not null references matches (id) on delete cascade,
  type            match_event_type not null,
  team_id         uuid not null references teams (id),
  player_id       uuid references players (id),
  assist_player_id uuid references players (id),
  goal_kind       goal_kind,
  minute          int,
  recorded_by     uuid,
  cancelled       boolean not null default false,
  created_at      timestamptz not null default now()
);
create index match_events_match_idx on match_events (match_id, created_at);

create table suspensions (
  id             uuid primary key default gen_random_uuid(),
  tournament_id  uuid not null references tournaments (id) on delete cascade,
  player_id      uuid not null references players (id) on delete cascade,
  reason         text not null,
  matches_banned int not null default 1,
  matches_served int not null default 0,
  manual         boolean not null default false,
  created_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- News
-- ---------------------------------------------------------------------------
create table articles (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  title         text not null,
  excerpt       text not null default '',
  body          text not null default '',
  cover         text,
  category      text not null default 'news',
  status        article_status not null default 'draft',
  publish_time  timestamptz not null default now(),
  pinned        boolean not null default false,
  author_name   text not null default 'Editorial',
  linked_team_ids   uuid[] not null default '{}',
  linked_player_ids uuid[] not null default '{}',
  linked_match_ids  uuid[] not null default '{}',
  created_at    timestamptz not null default now()
);
create index articles_published_idx on articles (status, publish_time desc);

-- ---------------------------------------------------------------------------
-- Accounts, fan games, audit
-- ---------------------------------------------------------------------------
create table profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  display_name   text,
  role           app_role not null default 'fan',
  followed_team_ids uuid[] not null default '{}',
  created_at     timestamptz not null default now()
);

create table predictions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  match_id    uuid not null references matches (id) on delete cascade,
  home_score  int not null,
  away_score  int not null,
  banker      boolean not null default false,
  points      int,
  created_at  timestamptz not null default now(),
  unique (user_id, match_id)
);

create table audit_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid,
  action      text not null,
  old_value   jsonb,
  new_value   jsonb,
  reason      text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- Public data is world-readable. Writes are locked down here and will be
-- opened to specific roles as the console and dashboard are built.
-- ---------------------------------------------------------------------------
alter table tournaments  enable row level security;
alter table teams        enable row level security;
alter table players      enable row level security;
alter table squad_entries enable row level security;
alter table matches      enable row level security;
alter table lineups      enable row level security;
alter table match_events enable row level security;
alter table suspensions  enable row level security;
alter table articles     enable row level security;
alter table profiles     enable row level security;
alter table predictions  enable row level security;
alter table audit_entries enable row level security;

-- Public read policies
create policy "public read tournaments" on tournaments for select using (true);
create policy "public read teams"       on teams       for select using (true);
create policy "public read players"     on players     for select using (public_profile = true);
create policy "public read squads"      on squad_entries for select using (true);
create policy "public read matches"     on matches     for select using (true);
create policy "public read lineups"     on lineups     for select using (true);
create policy "public read events"      on match_events for select using (cancelled = false);
create policy "public read suspensions" on suspensions for select using (true);
create policy "public read published articles" on articles
  for select using (status = 'published' and publish_time <= now());

-- Profiles: a user sees and edits only their own profile.
create policy "own profile read"   on profiles for select using (auth.uid() = id);
create policy "own profile write"  on profiles for insert with check (auth.uid() = id);
create policy "own profile update" on profiles for update using (auth.uid() = id);

-- Predictions: a user manages only their own.
create policy "own predictions read"   on predictions for select using (auth.uid() = user_id);
create policy "own predictions write"  on predictions for insert with check (auth.uid() = user_id);
create policy "own predictions update" on predictions for update using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Role grants. RLS policies filter rows, but the anon/authenticated roles
-- still need table-level privileges to reach them at all.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
-- authenticated fans manage their own profile and predictions (RLS enforces which rows)
grant insert, update on public.profiles    to authenticated;
grant insert, update on public.predictions to authenticated;
