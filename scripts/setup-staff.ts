// Applies the staff-write migration (0002), creates demo staff accounts via the
// admin API, sets their roles, and assigns officials to matches. Re-runnable.
// Run: npm run db:staff

import { readFileSync } from "node:fs";
import { Client } from "pg";
import { createClient } from "@supabase/supabase-js";

try {
  const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  for (const line of env.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {}

const conn = process.env.SUPABASE_DB_URL ?? "";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!conn || !url || !serviceKey) {
  console.error("Need SUPABASE_DB_URL, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const PASSWORD = "Hagma2027!";
const STAFF = [
  { email: "organizer@hagmalama.app", name: "Tournament Organizer", role: "owner" },
  { email: "ref1@hagmalama.app", name: "Hesham Awad", role: "match_official" },
  { email: "ref2@hagmalama.app", name: "Nader Fouad", role: "match_official" },
  { email: "captain@hagmalama.app", name: "Demo Captain", role: "captain", captainTeam: true },
  { email: "fan@hagmalama.app", name: "Demo Fan", role: "fan" },
] as const;

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function ensureUser(email: string, name: string): Promise<string> {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: name },
  });
  if (!error && data.user) return data.user.id;
  // already exists → find it
  const list = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  const found = list.data.users.find((u) => u.email === email);
  if (found) {
    await admin.auth.admin.updateUserById(found.id, {
      password: PASSWORD,
      user_metadata: { display_name: name },
    });
    return found.id;
  }
  throw new Error(`could not create or find ${email}: ${error?.message}`);
}

async function main() {
  const client = new Client({ connectionString: conn, ssl: { rejectUnauthorized: false } });
  await client.connect();

  console.log("Applying 0002_staff_write.sql…");
  const sql = readFileSync(new URL("../supabase/migrations/0002_staff_write.sql", import.meta.url), "utf8");
  // idempotent re-run: drop policies/objects this migration creates, then apply
  await client.query(`
    drop policy if exists "staff read all events" on match_events;
    drop policy if exists "write events" on match_events;
    drop policy if exists "update events" on match_events;
    drop policy if exists "delete events" on match_events;
    drop policy if exists "write lineups" on lineups;
    drop policy if exists "update lineups" on lineups;
    drop policy if exists "delete lineups" on lineups;
    drop policy if exists "official updates match" on matches;
    drop policy if exists "organizer inserts match" on matches;
    drop policy if exists "organizer deletes match" on matches;
    drop policy if exists "organizer writes teams" on teams;
    drop policy if exists "organizer writes players" on players;
    drop policy if exists "organizer writes squads" on squad_entries;
    drop policy if exists "organizer writes susp" on suspensions;
    drop policy if exists "editor writes articles" on articles;
    drop policy if exists "staff read all articles" on articles;
    drop policy if exists "organizer reads profiles" on profiles;
    drop policy if exists "organizer reads audit" on audit_entries;
    drop policy if exists "staff writes audit" on audit_entries;
  `);
  await client.query(sql);

  // A real team for the demo captain to manage.
  const demoTeam = (await client.query(`select id, name from teams where "group" = 'A' order by name limit 1`)).rows[0] as { id: string; name: string } | undefined;

  console.log("Creating staff accounts…");
  const ids: Record<string, string> = {};
  for (const s of STAFF) {
    const id = await ensureUser(s.email, s.name);
    ids[s.email] = id;
    const teamId = "captainTeam" in s && s.captainTeam ? demoTeam?.id ?? null : null;
    await client.query(
      `insert into profiles (id, display_name, role, team_id) values ($1,$2,$3,$4)
       on conflict (id) do update set display_name = excluded.display_name, role = excluded.role, team_id = excluded.team_id`,
      [id, s.name, s.role, teamId],
    );
    console.log(`  ${s.email} → ${s.role}${teamId ? ` (team: ${demoTeam?.name})` : ""}`);
  }

  // Make the demo captain their team's captain, so /captain shows a full squad.
  if (demoTeam && ids["captain@hagmalama.app"]) {
    await client.query(`update teams set captain_id = $1::uuid where id = $2::uuid`, [ids["captain@hagmalama.app"], demoTeam.id]);
  }

  console.log("Assigning officials to matches…");
  const ref1 = ids["ref1@hagmalama.app"];
  const ref2 = ids["ref2@hagmalama.app"];
  // ref1 takes the matches still to be played/live; ref2 takes the finished ones.
  await client.query(`update matches set official_id = $1::uuid where status in ('scheduled','live')`, [ref1]);
  await client.query(`update matches set official_id = $1::uuid where status in ('finished','walkover')`, [ref2]);

  const counts = await client.query(
    `select (select count(*) from matches where official_id = $1::uuid) as ref1,
            (select count(*) from matches where official_id = $2::uuid) as ref2`,
    [ref1, ref2],
  );
  console.log("Assignments:", counts.rows[0]);
  console.log(`\nStaff sign-in password for all accounts: ${PASSWORD}`);
  await client.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
