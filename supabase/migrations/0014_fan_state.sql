-- Cross-device sync for the fan games that live in localStorage (bracket picks,
-- fantasy squad, private leagues, goal-of-the-round). One JSON row per fan.
-- Predictions and POTM votes already sync through their own tables.

create table if not exists fan_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table fan_state enable row level security;

create policy "own fan_state read"   on fan_state for select using (auth.uid() = user_id);
create policy "own fan_state write"  on fan_state for insert with check (auth.uid() = user_id);
create policy "own fan_state update" on fan_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- The blanket grant in 0001 only covered tables that existed then, so grant explicitly.
grant select, insert, update on fan_state to authenticated;
