-- Fan games (R1): prediction lock, automatic scoring, leaderboard, POTM votes.
-- The prediction "lock" and the scoring are enforced in the database, because
-- the app is static (no server) and reads/writes Supabase directly.

-- ---------------------------------------------------------------------------
-- 1. Lock predictions to before kick-off.
--    A fan may insert/update a prediction only while the match is still
--    scheduled and its kick-off is in the future.
-- ---------------------------------------------------------------------------
create or replace function public.can_predict(p_match uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.matches m
    where m.id = p_match and m.status = 'scheduled' and m.kickoff > now()
  );
$$;

drop policy if exists "own predictions write" on predictions;
drop policy if exists "own predictions update" on predictions;
create policy "own predictions write" on predictions
  for insert with check (auth.uid() = user_id and public.can_predict(match_id));
create policy "own predictions update" on predictions
  for update using (auth.uid() = user_id and public.can_predict(match_id))
             with check (auth.uid() = user_id and public.can_predict(match_id));

-- ---------------------------------------------------------------------------
-- 2. Score predictions automatically when a match is finalised.
--    Exact 5 · right winner and goal difference 3 · right winner 2 · else 0.
-- ---------------------------------------------------------------------------
create or replace function public.match_goals(p_match uuid, p_team uuid)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from public.match_events e
  where e.match_id = p_match and e.type = 'goal' and e.team_id = p_team and e.cancelled = false;
$$;

create or replace function public.score_match_predictions(p_match uuid)
returns void language plpgsql security definer set search_path = public as $$
declare m record; hs int; as_ int;
begin
  select * into m from public.matches where id = p_match;
  if not found then return; end if;
  hs := public.match_goals(p_match, m.home_team_id);
  as_ := public.match_goals(p_match, m.away_team_id);
  update public.predictions p set points = case
    when p.home_score = hs and p.away_score = as_ then 5
    when sign(p.home_score - p.away_score) = sign(hs - as_)
         and (p.home_score - p.away_score) = (hs - as_) then 3
    when sign(p.home_score - p.away_score) = sign(hs - as_) then 2
    else 0
  end
  where p.match_id = p_match;
end;
$$;

create or replace function public.on_match_finalised()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'finished' and (old.status is distinct from 'finished') then
    perform public.score_match_predictions(new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists score_predictions on matches;
create trigger score_predictions after update on matches
  for each row execute function public.on_match_finalised();

-- ---------------------------------------------------------------------------
-- 3. Public leaderboard (aggregate only — never exposes a fan's picks).
-- ---------------------------------------------------------------------------
create or replace function public.fan_leaderboard()
returns table (user_id uuid, display_name text, points bigint, exacts bigint, played bigint)
language sql stable security definer set search_path = public as $$
  select p.user_id,
         coalesce(pr.display_name, 'Fan') as display_name,
         coalesce(sum(p.points), 0) as points,
         count(*) filter (where p.points = 5) as exacts,
         count(*) filter (where p.points is not null) as played
  from public.predictions p
  left join public.profiles pr on pr.id = p.user_id
  group by p.user_id, pr.display_name
  having count(*) filter (where p.points is not null) > 0
  order by coalesce(sum(p.points), 0) desc, count(*) filter (where p.points = 5) desc
  limit 100;
$$;
grant execute on function public.fan_leaderboard() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Player-of-the-match votes. One per fan per match, after full time.
-- ---------------------------------------------------------------------------
create table if not exists potm_votes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  match_id   uuid not null references matches (id) on delete cascade,
  player_id  uuid not null references players (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, match_id)
);
alter table potm_votes enable row level security;

create or replace function public.can_vote(p_match uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.matches m where m.id = p_match and m.status = 'finished');
$$;

create policy "own vote read"   on potm_votes for select using (auth.uid() = user_id);
create policy "own vote write"  on potm_votes for insert with check (auth.uid() = user_id and public.can_vote(match_id));
create policy "own vote update" on potm_votes for update using (auth.uid() = user_id and public.can_vote(match_id))
                                                        with check (auth.uid() = user_id and public.can_vote(match_id));
grant insert, update on public.potm_votes to authenticated;

-- Public tally (aggregate counts, never who voted).
create or replace function public.potm_tally(p_match uuid)
returns table (player_id uuid, votes bigint)
language sql stable security definer set search_path = public as $$
  select v.player_id, count(*) as votes
  from public.potm_votes v
  where v.match_id = p_match
  group by v.player_id
  order by count(*) desc;
$$;
grant execute on function public.potm_tally(uuid) to anon, authenticated;
