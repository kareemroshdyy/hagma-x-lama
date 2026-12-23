// One-shot database setup over the Postgres connection (session pooler).
// Applies the schema from supabase/migrations and seeds the demo tournament.
// Re-runnable: drops our objects first. Run:  npm run db:setup
//
// Reads SUPABASE_DB_URL from .env.local. Trusted seed data only, so values are
// formatted as SQL literals (unknown-typed → cast cleanly to enums/uuid/jsonb).

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { Client } from "pg";
import { buildSeed } from "../src/lib/seed";

// --- load .env.local --------------------------------------------------------
try {
  const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  for (const line of env.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {
  /* rely on ambient env */
}

const conn = process.env.SUPABASE_DB_URL ?? "";
if (!conn) {
  console.error("Missing SUPABASE_DB_URL in .env.local");
  process.exit(1);
}

// --- SQL literal helpers ----------------------------------------------------
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
function lit(v: unknown): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  if (Array.isArray(v)) return q(`{${v.join(",")}}`); // uuid[] literal
  if (typeof v === "object") return `${q(JSON.stringify(v))}::jsonb`;
  return q(String(v));
}
function insert(table: string, cols: string[], rows: unknown[][]): string {
  if (rows.length === 0) return "";
  const values = rows
    .map((r) => `(${r.map(lit).join(",")})`)
    .join(",\n  ");
  return `insert into ${table} (${cols.join(", ")}) values\n  ${values};`;
}

// --- build seed + id remap --------------------------------------------------
const d = buildSeed();
const idMap = new Map<string, string>();
const uid = (k: string) => {
  let v = idMap.get(k);
  if (!v) {
    v = randomUUID();
    idMap.set(k, v);
  }
  return v;
};

const seedSql: string[] = [];

seedSql.push(
  insert(
    "tournaments",
    ["id", "name", "volume", "start_date", "end_date", "format", "rules"],
    [[uid(d.tournament.id), d.tournament.name, d.tournament.volume, d.tournament.startDate, d.tournament.endDate, d.tournament.format, d.tournament.rules]],
  ),
);

seedSql.push(
  insert(
    "teams",
    ["id", "name", "short_name", "slug", "logo", "color_primary", "color_secondary", "group_label", "captain_id"],
    d.teams.map((t) => [uid(t.id), t.name, t.shortName, t.slug, t.logo, t.colors.primary, t.colors.secondary, t.group, null]),
  ),
);

seedSql.push(
  insert(
    "players",
    ["id", "team_id", "display_name", "slug", "photo", "position", "shirt_number", "public_profile"],
    d.players.map((p) => [uid(p.id), uid(p.teamId), p.displayName, p.slug, p.photo, p.position, p.shirtNumber, p.publicProfile]),
  ),
);

// captains (now that players exist)
for (const t of d.teams) {
  if (t.captainPlayerId)
    seedSql.push(`update teams set captain_id = ${lit(uid(t.captainPlayerId))} where id = ${lit(uid(t.id))};`);
}

seedSql.push(
  insert(
    "squad_entries",
    ["tournament_id", "team_id", "player_id", "shirt_number"],
    d.players.map((p) => [uid(d.tournament.id), uid(p.teamId), uid(p.id), p.shirtNumber]),
  ),
);

seedSql.push(
  insert(
    "matches",
    ["id", "tournament_id", "stage", "group_label", "round", "label", "home_team_id", "away_team_id", "kickoff", "pitch", "official_name", "status", "period", "clock_minute", "status_reason"],
    d.matches.map((m) => [uid(m.id), uid(m.tournamentId), m.stage, m.group, m.round, m.label, uid(m.homeTeamId), uid(m.awayTeamId), m.kickoff, m.pitch, m.officialName, m.status, m.period, m.clockMinute, m.statusReason]),
  ),
);

seedSql.push(
  insert(
    "lineups",
    ["match_id", "team_id", "player_id", "role", "is_goalkeeper", "is_captain"],
    d.lineups.map((l) => [uid(l.matchId), uid(l.teamId), uid(l.playerId), l.role, l.isGoalkeeper, l.isCaptain]),
  ),
);

seedSql.push(
  insert(
    "match_events",
    ["id", "match_id", "type", "team_id", "player_id", "assist_player_id", "goal_kind", "minute", "recorded_by", "cancelled", "created_at"],
    d.events.map((e) => [uid(e.id), uid(e.matchId), e.type, uid(e.teamId), e.playerId ? uid(e.playerId) : null, e.assistPlayerId ? uid(e.assistPlayerId) : null, e.goalKind, e.minute, null, e.cancelled, e.createdAt]),
  ),
);

seedSql.push(
  insert(
    "articles",
    ["id", "slug", "title", "excerpt", "body", "cover", "category", "status", "publish_time", "pinned", "author_name", "linked_team_ids", "linked_player_ids", "linked_match_ids"],
    d.articles.map((a) => [uid(a.id), a.slug, a.title, a.excerpt, a.body, a.cover, a.category, a.status, a.publishTime, a.pinned, a.authorName, a.linkedTeamIds.map(uid), a.linkedPlayerIds.map(uid), a.linkedMatchIds.map(uid)]),
  ),
);

const TEARDOWN = `
drop table if exists audit_entries, predictions, profiles, articles, suspensions,
  match_events, lineups, matches, squad_entries, players, teams, tournaments cascade;
drop type if exists match_status, match_period, stage, player_position, goal_kind,
  match_event_type, app_role, article_status cascade;
`;

async function main() {
  const schema = readFileSync(
    new URL("../supabase/migrations/0001_init.sql", import.meta.url),
    "utf8",
  );

  const client = new Client({
    connectionString: conn,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  console.log("Connected. Resetting schema…");
  await client.query(TEARDOWN);
  console.log("Applying schema…");
  await client.query(schema);
  console.log("Seeding…");
  await client.query(seedSql.filter(Boolean).join("\n\n"));

  const counts = await client.query(
    `select
       (select count(*) from teams) as teams,
       (select count(*) from players) as players,
       (select count(*) from matches) as matches,
       (select count(*) from match_events) as events,
       (select count(*) from articles) as articles`,
  );
  console.log("Done:", counts.rows[0]);
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
