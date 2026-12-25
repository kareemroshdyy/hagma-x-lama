-- Realtime: broadcast changes on the public match tables so open pages update
-- live (within a few seconds, no refresh). Supabase creates the
-- `supabase_realtime` publication by default; add our tables to it, idempotently.
-- Row-Level Security still applies — anon subscribers only receive rows their
-- public read policies allow (published articles, non-cancelled events, etc.).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'matches') then
      alter publication supabase_realtime add table public.matches;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'match_events') then
      alter publication supabase_realtime add table public.match_events;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'articles') then
      alter publication supabase_realtime add table public.articles;
    end if;
  end if;
end $$;
