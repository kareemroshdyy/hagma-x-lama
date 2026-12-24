"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";

type Result = { ok: boolean; error?: string };

async function client() {
  return createServerClient();
}
function revalidate(matchId: string) {
  revalidatePath(`/console/match/${matchId}`);
  revalidatePath("/console");
}

/** Seed a default lineup (6 starters incl GK + 2 subs) if none exists. */
async function ensureLineups(matchId: string, teamIds: string[]) {
  const sb = await client();
  const { data: existing } = await sb
    .from("lineups")
    .select("id")
    .eq("match_id", matchId)
    .limit(1);
  if (existing && existing.length > 0) return;

  const rows: Record<string, unknown>[] = [];
  for (const teamId of teamIds) {
    const { data: squad } = await sb
      .from("players")
      .select("id, position, shirt_number")
      .eq("team_id", teamId)
      .order("shirt_number");
    const players = squad ?? [];
    // GK first, then the rest; 6 start (incl GK), up to 2 subs.
    const gk = players.find((p) => p.position === "GK");
    const outfield = players.filter((p) => p.position !== "GK");
    const ordered = gk ? [gk, ...outfield] : players;
    ordered.slice(0, 8).forEach((p, i) => {
      rows.push({
        match_id: matchId,
        team_id: teamId,
        player_id: p.id,
        role: i < 6 ? "starter" : "substitute",
        is_goalkeeper: p.position === "GK",
        is_captain: i === 0,
      });
    });
  }
  if (rows.length) await sb.from("lineups").insert(rows);
}

export async function startMatch(matchId: string): Promise<Result> {
  const sb = await client();
  const { data: m } = await sb
    .from("matches")
    .select("home_team_id, away_team_id")
    .eq("id", matchId)
    .single();
  if (!m) return { ok: false, error: "Match not found" };
  await ensureLineups(matchId, [m.home_team_id, m.away_team_id]);
  const { error } = await sb
    .from("matches")
    .update({
      status: "live",
      period: "first_half",
      kickoff: new Date().toISOString(),
      clock_minute: 0,
    })
    .eq("id", matchId);
  if (error) return { ok: false, error: error.message };
  revalidate(matchId);
  return { ok: true };
}

export async function setPeriod(
  matchId: string,
  period: string,
): Promise<Result> {
  const sb = await client();
  const { error } = await sb.from("matches").update({ period }).eq("id", matchId);
  if (error) return { ok: false, error: error.message };
  revalidate(matchId);
  return { ok: true };
}

export async function recordGoal(input: {
  matchId: string;
  teamId: string;
  playerId: string | null;
  assistPlayerId: string | null;
  goalKind: string;
  minute: number;
}): Promise<Result> {
  const sb = await client();
  const me = await getSessionUser();
  const { error } = await sb.from("match_events").insert({
    match_id: input.matchId,
    type: "goal",
    team_id: input.teamId,
    player_id: input.playerId,
    assist_player_id: input.assistPlayerId,
    goal_kind: input.goalKind,
    minute: input.minute,
    recorded_by: me?.id ?? null,
  });
  if (error) return { ok: false, error: error.message };
  revalidate(input.matchId);
  return { ok: true };
}

export async function recordCard(input: {
  matchId: string;
  teamId: string;
  playerId: string;
  card: "yellow_card" | "red_card";
  minute: number;
}): Promise<Result> {
  const sb = await client();
  const me = await getSessionUser();

  // A second yellow in the same match becomes a red automatically.
  let secondYellow = false;
  if (input.card === "yellow_card") {
    const { data: prior } = await sb
      .from("match_events")
      .select("id")
      .eq("match_id", input.matchId)
      .eq("player_id", input.playerId)
      .eq("type", "yellow_card")
      .eq("cancelled", false);
    secondYellow = (prior?.length ?? 0) >= 1;
  }

  const rows: Record<string, unknown>[] = [
    {
      match_id: input.matchId,
      type: input.card,
      team_id: input.teamId,
      player_id: input.playerId,
      minute: input.minute,
      recorded_by: me?.id ?? null,
    },
  ];
  if (secondYellow) {
    rows.push({
      match_id: input.matchId,
      type: "red_card",
      team_id: input.teamId,
      player_id: input.playerId,
      minute: input.minute,
      recorded_by: me?.id ?? null,
    });
  }
  const { error } = await sb.from("match_events").insert(rows);
  if (error) return { ok: false, error: error.message };
  revalidate(input.matchId);
  return { ok: true };
}

export async function deleteEvent(
  matchId: string,
  eventId: string,
): Promise<Result> {
  const sb = await client();
  const { error } = await sb.from("match_events").delete().eq("id", eventId);
  if (error) return { ok: false, error: error.message };
  revalidate(matchId);
  return { ok: true };
}

export async function undoLast(matchId: string): Promise<Result> {
  const sb = await client();
  const { data: last } = await sb
    .from("match_events")
    .select("id")
    .eq("match_id", matchId)
    .order("created_at", { ascending: false })
    .limit(1);
  if (!last || last.length === 0) return { ok: true };
  return deleteEvent(matchId, last[0].id);
}

export async function submitMatch(matchId: string): Promise<Result> {
  const sb = await client();
  const { error } = await sb
    .from("matches")
    .update({ status: "finished", period: "full_time" })
    .eq("id", matchId);
  if (error) return { ok: false, error: error.message };
  revalidate(matchId);
  return { ok: true };
}

export async function markSpecial(
  matchId: string,
  status: "postponed" | "abandoned" | "walkover",
  reason: string,
): Promise<Result> {
  const sb = await client();
  const { error } = await sb
    .from("matches")
    .update({ status, status_reason: reason })
    .eq("id", matchId);
  if (error) return { ok: false, error: error.message };
  revalidate(matchId);
  return { ok: true };
}
