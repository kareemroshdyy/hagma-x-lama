import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

type Result = { ok: boolean; error?: string };

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60) || "article";
}

export async function assignOfficial(matchId: string, officialId: string | null): Promise<Result> {
  const { error } = await supabase.from("matches").update({ official_id: officialId }).eq("id", matchId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function reopenMatch(matchId: string): Promise<Result> {
  const { error } = await supabase.from("matches").update({ status: "live", period: "second_half" }).eq("id", matchId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function setMatchPhoto(matchId: string, photo: string | null): Promise<Result> {
  const { error } = await supabase.from("matches").update({ photo }).eq("id", matchId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Move the whole schedule so the first match lands on `startDate` (YYYY-MM-DD),
 *  shifting every match by the same number of days (times and spacing kept). */
export async function shiftSchedule(startDate: string): Promise<Result & { shifted?: number }> {
  const { data: ms, error } = await supabase.from("matches").select("id, kickoff, tournament_id").order("kickoff");
  if (error) return { ok: false, error: error.message };
  const rows = ms ?? [];
  if (!rows.length) return { ok: false, error: "No matches to move yet." };
  const first = new Date(rows[0].kickoff);
  const firstMidnight = new Date(first.getFullYear(), first.getMonth(), first.getDate()).getTime();
  const target = new Date(`${startDate}T00:00:00`).getTime();
  if (Number.isNaN(target)) return { ok: false, error: "Pick a valid date." };
  const deltaMs = target - firstMidnight;
  if (deltaMs === 0) return { ok: true, shifted: 0 };

  const results = await Promise.all(rows.map((r) => {
    const nk = new Date(new Date(r.kickoff).getTime() + deltaMs).toISOString();
    return supabase.from("matches").update({ kickoff: nk }).eq("id", r.id);
  }));
  const failed = results.find((x) => x.error);
  if (failed?.error) return { ok: false, error: failed.error.message };

  // Shift the tournament window too (best-effort; owner-only by RLS).
  const last = new Date(new Date(rows[rows.length - 1].kickoff).getTime() + deltaMs);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  await supabase.from("tournaments").update({ start_date: startDate, end_date: iso(last) }).eq("id", rows[0].tournament_id);

  return { ok: true, shifted: rows.length };
}

export interface ArticleInput {
  title: string; excerpt: string; body: string; category: string; cover: string | null;
  linkedTeamIds: string[]; linkedPlayerIds: string[]; linkedMatchIds: string[];
}

export async function saveArticle(id: string | null, input: ArticleInput, authorName: string): Promise<Result & { id?: string }> {
  const payload = {
    title: input.title, excerpt: input.excerpt, body: input.body, category: input.category, cover: input.cover,
    linked_team_ids: input.linkedTeamIds, linked_player_ids: input.linkedPlayerIds, linked_match_ids: input.linkedMatchIds,
  };
  if (id) {
    const { error } = await supabase.from("articles").update(payload).eq("id", id);
    return error ? { ok: false, error: error.message } : { ok: true, id };
  }
  const slug = `${slugify(input.title)}-${Math.random().toString(36).slice(2, 6)}`;
  const { data, error } = await supabase.from("articles").insert({ ...payload, slug, status: "draft", author_name: authorName }).select("id").single();
  return error ? { ok: false, error: error.message } : { ok: true, id: data.id };
}

export async function setArticleStatus(id: string, status: "draft" | "scheduled" | "published"): Promise<Result> {
  const patch: Record<string, unknown> = { status };
  if (status === "published") patch.publish_time = new Date().toISOString();
  const { error } = await supabase.from("articles").update(patch).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}
export async function togglePin(id: string, pinned: boolean): Promise<Result> {
  const { error } = await supabase.from("articles").update({ pinned }).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}
export async function deleteArticle(id: string): Promise<Result> {
  const { error } = await supabase.from("articles").delete().eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

// ---------------------------------------------------------------------------
// Tournament settings (owner only; RLS enforces it).
// ---------------------------------------------------------------------------
export async function saveTournamentRules(id: string, rules: unknown): Promise<Result> {
  const { error } = await supabase.from("tournaments").update({ rules }).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

// ---------------------------------------------------------------------------
// Staff roles (owner only).
// ---------------------------------------------------------------------------
export async function setProfileRole(id: string, role: string): Promise<Result> {
  const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

// Email allowlist: who becomes what on first sign-in (owner only).
export async function addInvite(email: string, role: string, teamId: string | null): Promise<Result> {
  const clean = email.trim().toLowerCase();
  if (!clean) return { ok: false, error: "Enter an email." };
  const { error } = await supabase.from("access_invites").upsert({ email: clean, role, team_id: teamId }, { onConflict: "email" });
  return error ? { ok: false, error: error.message } : { ok: true };
}
export async function removeInvite(email: string): Promise<Result> {
  const { error } = await supabase.from("access_invites").delete().eq("email", email);
  return error ? { ok: false, error: error.message } : { ok: true };
}

// ---------------------------------------------------------------------------
// Teams (organizer).
// ---------------------------------------------------------------------------
export async function saveTeam(id: string, patch: { name: string; shortName: string; group: string | null }): Promise<Result> {
  const { error } = await supabase.from("teams").update({ name: patch.name, short_name: patch.shortName, group_label: patch.group }).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

// ---------------------------------------------------------------------------
// Discipline: manual suspensions (organizer). Card-based bans are derived
// automatically; these are overrides the organizer adds or lifts by hand.
// ---------------------------------------------------------------------------
export async function addSuspension(tournamentId: string, playerId: string, reason: string, matchesBanned: number): Promise<Result> {
  const { error } = await supabase.from("suspensions").insert({ tournament_id: tournamentId, player_id: playerId, reason, matches_banned: matchesBanned, manual: true });
  return error ? { ok: false, error: error.message } : { ok: true };
}
export async function clearSuspension(id: string): Promise<Result> {
  const { error } = await supabase.from("suspensions").delete().eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

// ---------------------------------------------------------------------------
// Import: bulk add teams + players from parsed CSV rows (organizer). Teams are
// matched by name (case-insensitive) and created when missing.
// ---------------------------------------------------------------------------
export interface RosterRow { team: string; player: string; number: number | null; position: string }
const POS: Record<string, string> = { goalkeeper: "GK", gk: "GK", keeper: "GK", defender: "DEF", def: "DEF", back: "DEF", midfielder: "MID", mid: "MID", winger: "FWD", forward: "FWD", striker: "FWD", fwd: "FWD" };

export async function importRoster(tournamentId: string, rows: RosterRow[]): Promise<Result & { teams: number; players: number }> {
  void tournamentId;
  const { data: existing, error: readErr } = await supabase.from("teams").select("id, name");
  if (readErr) return { ok: false, error: readErr.message, teams: 0, players: 0 };
  const byName = new Map((existing ?? []).map((t) => [String(t.name).toLowerCase(), t.id as string]));

  let newTeams = 0, newPlayers = 0;
  const wantedTeams = [...new Set(rows.map((r) => r.team.trim()).filter(Boolean))];
  for (const name of wantedTeams) {
    if (byName.has(name.toLowerCase())) continue;
    const slug = `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await supabase.from("teams").insert({ name, short_name: name.slice(0, 12), slug }).select("id").single();
    if (error) return { ok: false, error: error.message, teams: newTeams, players: newPlayers };
    byName.set(name.toLowerCase(), data.id); newTeams++;
  }

  const players = rows.filter((r) => r.player.trim()).map((r) => ({
    team_id: byName.get(r.team.trim().toLowerCase()) ?? null,
    display_name: r.player.trim(),
    slug: `${slugify(r.player)}-${Math.random().toString(36).slice(2, 6)}`,
    shirt_number: r.number,
    position: POS[r.position.trim().toLowerCase()] ?? "MID",
  }));
  if (players.length) {
    const { error } = await supabase.from("players").insert(players);
    if (error) return { ok: false, error: error.message, teams: newTeams, players: newPlayers };
    newPlayers = players.length;
  }
  return { ok: true, teams: newTeams, players: newPlayers };
}

// ---------------------------------------------------------------------------
// Registration approval (organizer writes teams.registration_status).
// ---------------------------------------------------------------------------
export async function setRegistrationStatus(teamId: string, status: "pending" | "approved" | "changes_requested"): Promise<Result> {
  const { error } = await supabase.from("teams").update({ registration_status: status }).eq("id", teamId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Review a public team sign-up (team_registrations): set its status and an optional note. */
export async function setTeamRegistrationStatus(
  id: string,
  status: "waiting" | "approved" | "changes" | "rejected",
  message?: string,
): Promise<Result> {
  const { error } = await supabase.from("team_registrations").update({ status, message: message ?? null }).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

// ---------------------------------------------------------------------------
// Sponsors (organizer). One sponsor per named slot; upsert replaces it.
// ---------------------------------------------------------------------------
export async function saveSponsor(tournamentId: string, slot: string, name: string, logo: string | null): Promise<Result> {
  const { error } = await supabase.from("sponsors").upsert({ tournament_id: tournamentId, slot, name, logo }, { onConflict: "tournament_id,slot" });
  return error ? { ok: false, error: error.message } : { ok: true };
}
export async function clearSponsor(tournamentId: string, slot: string): Promise<Result> {
  const { error } = await supabase.from("sponsors").delete().eq("tournament_id", tournamentId).eq("slot", slot);
  return error ? { ok: false, error: error.message } : { ok: true };
}

// ---------------------------------------------------------------------------
// Fan alerts (organizer broadcasts a one-off message).
// ---------------------------------------------------------------------------
export async function sendAlert(tournamentId: string, message: string, createdBy: string | null): Promise<Result> {
  const { error } = await supabase.from("alerts").insert({ tournament_id: tournamentId, message, created_by: createdBy });
  return error ? { ok: false, error: error.message } : { ok: true };
}
export async function deleteAlert(id: string): Promise<Result> {
  const { error } = await supabase.from("alerts").delete().eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

// re-export so editors can grab the author name
export { useAuth };
