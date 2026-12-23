# Hagma x Lama — football platform

Live scores, tables, player stats, insights, news and fan games for the
Hagma x Lama tournament. One TypeScript codebase (Next.js) for the public
site, with a match console and organizer dashboard to follow.

> **Design note:** the current look is a neutral placeholder. Branding
> (logos, colours, type, team crests) lands in the next phase.

## Status — Release 1, public site vertical slice

Working now, served from a deterministic seed dataset so it runs with no
backend:

- **Home** — live match, today's fixtures, latest results, top of the table,
  top scorers, news.
- **Matches** — every fixture by day, filtered by group and status.
- **Match page** — score, clock, scorers, event timeline, lineups,
  head-to-head, player of the match.
- **Table** — full standings with the complete tie-breaker chain and
  qualification places.
- **Knockout bracket**, **Stats** (goals / assists / G+A / clean sheets /
  cards), **Team** and **Player** pages, **News** + article, **Play** (score
  predictions).

**Principle:** match events are the single source of truth. Scores, tables,
rankings and player ratings are all derived from events — never stored by hand.
See `src/lib/compute.ts`.

## Architecture

- `src/lib/types.ts` — domain model.
- `src/lib/seed.ts` — deterministic demo dataset (teams, players, matches,
  events), anchored around "now" so there is always a live match.
- `src/lib/compute.ts` — standings, rankings, player ratings (all derived).
- `src/lib/data.ts` — repository: reads from Supabase when configured, else the
  seed. Pages only ever call this.
- `supabase/migrations/0001_init.sql` — Postgres schema + row-level security.
- `scripts/seed-supabase.ts` — populates a Supabase project from the seed.

## Run locally

```bash
npm run dev        # http://localhost:3000  (serves seed data)
npm run build      # type-check + production build
```

## Go live with Supabase

1. Create a Supabase project.
2. Apply the schema: paste `supabase/migrations/0001_init.sql` into the
   Supabase SQL editor and run it (or `supabase db push`).
3. Copy `.env.example` to `.env.local` and fill in the project URL, anon key
   and service-role key (service-role is only used by the seed script).
4. Seed the demo data, then restart dev:
   ```bash
   npm run db:seed
   npm run dev
   ```
   The "Preview data" banner disappears and the site serves live data.

## Next

- Supabase auth (fan sign-in, roles) and realtime (<5s live updates).
- Match console (offline-capable scoring) and organizer dashboard.
- Branding pass.
