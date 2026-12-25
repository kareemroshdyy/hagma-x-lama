# Hagma x Lama — remaining work (in order)

Working to the **final kit** in the updated zip (`design/screens/{phone-website,
laptop,web-app,referee-console,organizer-dashboard}`, `public/kits`,
`styles/tokens.css`). The screen-requirements doc is the newest authority.

## Done so far
- Full re-skin to the final branding: dark navy ground (#04202f), orange top bar
  with menu drawer + search (phone) / horizontal nav + search + Sign in (laptop),
  real kit SVGs via `Kit`, flat 20/16px panels, footer with text links.
- Phone-website: Home, Matches, Table, Stats, Match (Facts/Lineup/Stats/Table
  tabs + before-kickoff / postponed / abandoned / walkover views), Team, Player,
  News, Article, Play, Bracket, Account, Privacy, Game rules, 404.
- Laptop layouts: Home (3-col), Table (both groups, full columns), Match
  (side-by-side lineup + 2-col Facts), Stats/Team/Player (2-col); other pages
  widen responsively.
- Arabic/RTL: provider, toggle, dictionary (`ar.json` + supplement), chrome +
  most labels translated.
- Deployed to GitHub Pages (kareemroshdyy.github.io/hagma-x-lama).

## Remaining — do in this order

1. ~~**Champion / Home-after-the-final** page~~ ✅ done (`/champion`; shows on
   Home when the final is decided). Photos + best-predictor pending fan data.
2. ~~**Bespoke laptop layouts**~~ ✅ largely done — News (flat lead + card grid),
   Matches (2-col with scorers/news sidebar), Bracket (horizontal tree), Play
   (2-up predictions); `WebPage` gained a `wide` option. Match page got the full
   3-column layout + pitch lineup + cloth header. Still thin on laptop:
   Article, Account, legal (they just widen) and the insight screens (#10).
3. ~~**Web-app interface** (installed PWA)~~ ✅ done — standalone (or `?app=1`)
   shell: bottom bar (Matches/Table/My team/Play/Alerts), first-open team
   picker, My team screen, Alerts (toggles + tonight feed). Chosen team +
   app flag persist in localStorage. Still to wire: real web-push, PWA
   manifest/install prompt, "Your team is playing" hero label.
4. **Referee console** — reskinned to the `referee-console/` designs (flat dark
   shell, "My matches" list, live control with kit scoreboard, big Goal/Card
   buttons, period chips, Undo, All events; scorer + card sheets; status sheet
   with **abandoned** + walkover-winner picker). Existing recording, offline
   queue and submit kept. ✅ core done.
   Still to add later: lineup check (block suspended, >6 starters, <4),
   **shoot-out recording (R6)**, **hand-over (R8)**, check-with-referee before
   submit, keep-awake, clock that survives lock/restart, edit (not just delete)
   events, substitutions. Console i18n only partial (a few English fallbacks in
   Arabic mode).
5. ~~**Shoot-out match view**~~ ✅ done — compute helpers (`shootoutKicks`,
   `shootoutScore`, `shootoutWinner`); public/app Match gains a Shoot-out tab
   (winner banner + kick-by-kick grid + "doesn't count in score/scorers" note)
   and an "after extra time · won X-Y on penalties" header line; the Bracket
   advances the shoot-out winner; the console records kicks in a Penalties mode
   (running tally, next-kick taker, Scored/Missed, Undo, Submit).
   Later: ET vs 90-min distinction, "sudden death" past 5, per-kick edit.
6. **Organizer dashboard** — reskinned to `organizer-dashboard/` designs: orange
   bar (+ "See the site"), left sidebar with the full section list, flat tables.
   Today (needs-attention counts + quick actions), Fixtures (assign officials +
   clash banner), Results (reopen to correct), Teams (group filter), Discipline,
   News list + Article editor. Existing actions kept. ✅ core done.
   Still to build (sidebar sections are placeholders for now): Group draw,
   Schedule, Teams add / Squad / Import, Discipline override, Accounts
   invite/revoke, Settings (lock rules at first kick-off), immutable Audit log,
   results-correct reason, article second-language + preview. Dashboard i18n not
   wired yet (English only).
7. ~~**Staff sign-in** screen to match~~ ✅ done — reskinned to the flat
   `ConsoleSignIn` design: magic-link ("Send me a sign-in link", via
   signInWithOtp) as the primary flow with a "check your email" state, a
   password fallback (keeps the demo/dev accounts working), role-based redirect
   once a session loads, and the "never share a login" note.
   Later: 2-step sign-in (MFA) for owner/organizers; sign-in i18n (English now).
8. ~~**Fan auth + fan games (R1)**~~ ✅ done (needs migration `0003_fan_games.sql`
   applied to Supabase to go live):
   - Fan sign-in at `/join` ("Join the game" — Google + magic link).
   - Predictions: functional on `/play` (score steppers, save/update, locked at
     kick-off); the lock is enforced **server-side** by RLS (`can_predict`), and
     scoring (5/3/2/0) runs automatically via a trigger when a match finishes.
   - Leaderboard at `/leaderboard` via a security-definer RPC (aggregate only).
   - Player-of-the-match fan vote on finished matches (own vote, after FT, with a
     public tally RPC).
   Degrades gracefully with no session / no Supabase. Later: the design's extra
   games (fantasy, bracket challenge, leagues, badges), POTM 30-min window,
   realtime leaderboard, fan-games i18n polish.
9. ~~**Realtime live updates**~~ ✅ done (needs migration `0004_realtime.sql` +
   Supabase configured). DataProvider subscribes to `matches`, `match_events`
   and `articles` and does a debounced, quiet re-fetch (~0.8s) on any change, so
   every public page (Home, Match, Table, Stats, Bracket…) updates with no
   refresh. Exposes a `live` flag. No-op in seed mode. Later: targeted
   per-match subscriptions, realtime in the console/dashboard and leaderboard.
10. ~~**Insight screens**~~ ✅ largely done — `src/lib/insights.ts` helpers +
    pages: Awards race (`/awards`), Team of the round (`/team-of-the-round`),
    How ratings work (`/rating-rules`), Insights hub (`/insights`: form, match
    facts, goal timing, goal involvement). Player ratings already on the lineup
    pitch; Scenarios already routed. Linked from the Home sidebar + Stats page.
    ~~**Compare**~~ ✅ (`/compare`: two players side by side — goals, assists,
    matches, avg rating, yellows). Captain registration form ✅ (`/captains`).
    Data-blocked, deferred: **Chances** (needs the real 40-team / 2×20-group
    format — seed has 8 teams) and **Shots** (needs shot-tracking data; events
    are goals/cards only).
11. **Account/help screens** — ~~Fan account~~ ✅ (`/account`: name, email, language
    toggle, team, alerts, fan-games points/rank, sign out, delete account with
    confirm; signed-out → Join / staff sign-in) and ~~Help~~ ✅ (`/help`: reload,
    how-it-works links, contact); both linked in the footer. ~~Search~~ ✅
    (`/search`: teams/players/news, ≥2 letters, grouped with empty hints; wired
    to the top-bar field). ~~Following~~ ✅ (`/following`), ~~Media~~ ✅ (`/media`,
    placeholder gallery by match), ~~History~~ ✅ (`/history`: champion, awards,
    records, Volume-1 note). Still to do: real (owner-approved) Privacy +
    Game-rules text (that's #14 content).
12. ~~**Share image** per match~~ ✅ done — a 1080×1920 card drawn client-side on a
    canvas (`src/lib/shareCard.ts`): header, kits, score, status, scorers, and
    the bilingual footer. A Share button on played matches opens a preview with
    Download + Web-Share. Later: a fully-Arabic variant and auto-generation /
    posting at full time.
13. **Finish Arabic** — ✅ every fan-facing screen now translates (added ~67
    missing strings: account, help, search, following, insights, awards, share,
    etc.). Still English (use literal strings, not `t()`): the staff **sign-in**,
    **referee console** and **organizer dashboard**; plus team/player **names**
    come from the data (Arabic names are #14). Egyptian-Arabic review of the new
    strings + Arabic article fields in the editor still pending.
14. **Real content/data**: 40 teams (EN+AR names, short names, kits, captains),
    8 players each (+ photos + consent), fixtures/schedule/pitches/officials,
    ≥5 news articles (covers), sponsors. Assign real kit numbers per team.
15. **Settings-driven config** (no hard-coding): dates (8–20 Feb 2027), pitches
    & kick-off times, schedule, rules/tie-breakers/bans/rating values.
16. **Bracket format** to the decided shape: 40 teams, Round of 16 → QF → SF →
    Final (no third place); A1 v B8 pairings.
17. **Quality / launch**: loading skeletons everywhere; per-screen states
    (empty / no-internet / failed-action / saving / success / not-allowed /
    delete-confirm); accessibility pass (contrast, focus, labels); no sample
    content or placeholder boxes on launch; backups + tested restore; 1,000-user
    live-match load test; run the launch checklist in the screen-requirements doc.

## Loose polish (any time)
- Play page headings → match `Play.html`.
- Hero cloth banner fidelity (currently a two-tone strip).
- Remove the old `TeamCrest`/`Jersey` once every usage is on `Kit`.
- ~~Route the already-built `Scenarios.tsx` ("What teams need").~~ ✅ done
  (`/scenarios`, flat design, linked from Table + Home sidebar).
