# Hagma x Lama — football platform

Live scores, tables, player stats, insights, news and fan games for the
Hagma x Lama Ramadan six-a-side tournament. A **static single-page app**
(Vite + React + TypeScript) that talks to **Supabase** directly from the
browser, styled in the Hagma x Lama brand with a TEDxGUC-style editorial layout.

Deployed on **GitHub Pages**: https://kareemroshdyy.github.io/hagma-x-lama/

## How it works

- **Public site** reads live data with the Supabase anon key; Row Level Security
  keeps it read-only. Falls back to a deterministic seed if the backend is down.
- **Match console** (`/console`) and **organizer dashboard** (`/dashboard`) sign
  in with Supabase auth; every write is RLS-enforced as the signed-in user.
- **Offline-first console**: match events queue in IndexedDB and sync to Supabase
  when back online (PWA service worker caches the app shell).
- **Principle:** match events are the single source of truth — scores, tables,
  rankings and ratings are all derived (`src/lib/compute.ts`), never stored by hand.

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static output in dist/
npm run preview    # serve the built app
```

Create `.env.local` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
(see `.env.example`). The anon key is public-safe.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds with the
Supabase env and publishes `dist/` to GitHub Pages (base path `/hagma-x-lama/`,
with `404.html` for SPA deep links). Pages source must be set to **GitHub Actions**.

## Backend

Supabase project `bnkfkxiayrotiugfpcte`. Schema and RLS live in
`supabase/migrations/`. Helper scripts (run with the service key in `.env.local`):

```bash
npm run db:setup   # apply schema + seed the demo tournament
npm run db:staff   # create staff accounts + match assignments
```

Demo staff (password `Hagma2027!`): `organizer@hagmalama.app` (owner),
`ref1@hagmalama.app` / `ref2@hagmalama.app` (officials).

## Structure

- `src/pages/**` — routes (public, `console/`, `dashboard/`)
- `src/components/**` — UI (`site/` chrome, `crest`, `ui`, console)
- `src/lib/**` — `supabase` client, `queries`/`*-queries` (reads),
  `*-actions` (writes), `offline` (queue), `compute`, `seed`, `types`
- `public/brand/**` — logos, patterns, string-lights, ball, cannon

## Sign-in (Supabase Auth)

Audiences: **fans** (predict/vote/follow), **captains** (manage their team's
squad at `/captain`), and **staff** (console/dashboard). Sign-in is **email +
password only**: `/sign-in` and `/join` let anyone create an account or sign in,
with a "Forgot password?" reset link.

Onboarding uses an **email allowlist** (no server): the owner adds an email +
role (+ team for a captain) in Dashboard → Accounts. When that person creates
their account, `handle_new_user` reads `access_invites` and applies the role/team
(everyone else defaults to `fan`).

Configure in the Supabase dashboard:
- **Auth → Providers → Email**: enabled (it is by default). Turn **Confirm email**
  **off** if you want new accounts to sign in immediately; leave it on to require
  the confirmation link (needs working email — default sender or SMTP).
- **Auth → URL Configuration**: Site URL + redirect allowlist must include
  `https://kareemroshdyy.github.io/hagma-x-lama/` and `http://localhost:3000`
  (used by the password-reset link).
