// Seeds a Supabase project with the deterministic demo tournament.
//
//   1. Apply supabase/migrations/0001_init.sql to the project first
//      (Supabase SQL editor, or `supabase db push`).
//   2. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.
//   3. Run:  npm run db:seed
//
// Re-running clears the seeded rows and inserts them again (idempotent).
// Seed string ids are remapped to real UUIDs so the schema stays production-grade.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { buildSeed } from "../src/lib/seed";

// Load .env.local without extra deps.
try {
  const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  for (const line of env.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {
  /* no .env.local — rely on the ambient environment */
}

const url =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. " +
      "Add them to .env.local (see .env.example).",
  );
  process.exit(1);
}

const sb = createClient(url, serviceKey, { auth: { persistSession: false } });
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

const ZERO = "00000000-0000-0000-0000-000000000000";
async function clear(table: string) {
  const { error } = await sb.from(table).delete().neq("id", ZERO);
  if (error) throw new Error(`clear ${table}: ${error.message}`);
}
async function insert(table: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const { error } = await sb.from(table).insert(rows);
  if (error) throw new Error(`insert ${table}: ${error.message}`);
  console.log(`  ${table}: ${rows.length}`);
}

async function main() {
  console.log("Clearing existing rows…");
  for (const t of [
    "match_events",
    "lineups",
    "matches",
    "squad_entries",
    "suspensions",
    "articles",
    "players",
    "teams",
    "tournaments",
  ]) {
    await clear(t);
  }

  console.log("Seeding…");

  await insert("tournaments", [
    {
      id: uid(d.tournament.id),
      name: d.tournament.name,
      volume: d.tournament.volume,
      start_date: d.tournament.startDate,
      end_date: d.tournament.endDate,
      format: d.tournament.format,
      rules: d.tournament.rules,
    },
  ]);

  // teams first with captain null (captain references players created later)
  await insert(
    "teams",
    d.teams.map((t) => ({
      id: uid(t.id),
      name: t.name,
      short_name: t.shortName,
      slug: t.slug,
      logo: t.logo,
      color_primary: t.colors.primary,
      color_secondary: t.colors.secondary,
      group_label: t.group,
      kit: t.kit ?? null,
      captain_id: null,
    })),
  );

  await insert(
    "players",
    d.players.map((p) => ({
      id: uid(p.id),
      team_id: uid(p.teamId),
      display_name: p.displayName,
      slug: p.slug,
      photo: p.photo,
      position: p.position,
      shirt_number: p.shirtNumber,
      public_profile: p.publicProfile,
    })),
  );

  // now set captains
  for (const t of d.teams) {
    if (!t.captainPlayerId) continue;
    const { error } = await sb
      .from("teams")
      .update({ captain_id: uid(t.captainPlayerId) })
      .eq("id", uid(t.id));
    if (error) throw new Error(`captain ${t.id}: ${error.message}`);
  }

  await insert(
    "squad_entries",
    d.players.map((p) => ({
      tournament_id: uid(d.tournament.id),
      team_id: uid(p.teamId),
      player_id: uid(p.id),
      shirt_number: p.shirtNumber,
    })),
  );

  await insert(
    "matches",
    d.matches.map((m) => ({
      id: uid(m.id),
      tournament_id: uid(m.tournamentId),
      stage: m.stage,
      group_label: m.group,
      round: m.round,
      label: m.label,
      home_team_id: uid(m.homeTeamId),
      away_team_id: uid(m.awayTeamId),
      kickoff: m.kickoff,
      pitch: m.pitch,
      official_name: m.officialName,
      status: m.status,
      period: m.period,
      clock_minute: m.clockMinute,
      status_reason: m.statusReason,
    })),
  );

  await insert(
    "lineups",
    d.lineups.map((l) => ({
      match_id: uid(l.matchId),
      team_id: uid(l.teamId),
      player_id: uid(l.playerId),
      role: l.role,
      is_goalkeeper: l.isGoalkeeper,
      is_captain: l.isCaptain,
    })),
  );

  await insert(
    "match_events",
    d.events.map((e) => ({
      id: uid(e.id),
      match_id: uid(e.matchId),
      type: e.type,
      team_id: uid(e.teamId),
      player_id: e.playerId ? uid(e.playerId) : null,
      assist_player_id: e.assistPlayerId ? uid(e.assistPlayerId) : null,
      goal_kind: e.goalKind,
      minute: e.minute,
      recorded_by: null,
      cancelled: e.cancelled,
      created_at: e.createdAt,
    })),
  );

  await insert(
    "articles",
    d.articles.map((a) => ({
      id: uid(a.id),
      slug: a.slug,
      title: a.title,
      excerpt: a.excerpt,
      body: a.body,
      cover: a.cover,
      category: a.category,
      status: a.status,
      publish_time: a.publishTime,
      pinned: a.pinned,
      author_name: a.authorName,
      linked_team_ids: a.linkedTeamIds.map(uid),
      linked_player_ids: a.linkedPlayerIds.map(uid),
      linked_match_ids: a.linkedMatchIds.map(uid),
    })),
  );

  console.log("Done. Reload the app — it now serves live Supabase data.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
