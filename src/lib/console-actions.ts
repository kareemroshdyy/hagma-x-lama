// Match console actions. Event recording goes through the offline queue so it
// works with no connection; match control (kick off, period, submit) is online.
import { supabase } from "@/lib/supabase";
import { enqueue, eventRow, flush } from "@/lib/offline";
import type { GoalKind, MatchEvent, MatchEventType } from "@/lib/types";

type Result = { ok: boolean; error?: string };

function newEvent(partial: Partial<MatchEvent> & { matchId: string; type: MatchEventType; teamId: string }): MatchEvent {
  return {
    id: crypto.randomUUID(),
    matchId: partial.matchId,
    type: partial.type,
    teamId: partial.teamId,
    playerId: partial.playerId ?? null,
    assistPlayerId: partial.assistPlayerId ?? null,
    goalKind: partial.goalKind ?? null,
    minute: partial.minute ?? null,
    recordedBy: partial.recordedBy ?? null,
    cancelled: false,
    createdAt: new Date().toISOString(),
  };
}

/** Record a goal. Returns the event for optimistic UI; queued + flushed. */
export async function recordGoal(
  input: { matchId: string; teamId: string; playerId: string | null; assistPlayerId: string | null; goalKind: GoalKind; minute: number },
  recordedBy: string | null,
): Promise<MatchEvent[]> {
  const ev = newEvent({ ...input, type: "goal", recordedBy });
  await enqueue({ matchId: input.matchId, action: "insert", row: eventRow(ev, recordedBy) });
  void flush();
  return [ev];
}

/** Record a card. A second yellow (given priorYellows) also records a red. */
export async function recordCard(
  input: { matchId: string; teamId: string; playerId: string; card: "yellow_card" | "red_card"; minute: number; priorYellows: number },
  recordedBy: string | null,
): Promise<MatchEvent[]> {
  const out: MatchEvent[] = [newEvent({ matchId: input.matchId, teamId: input.teamId, playerId: input.playerId, minute: input.minute, type: input.card, recordedBy })];
  if (input.card === "yellow_card" && input.priorYellows >= 1) {
    out.push(newEvent({ matchId: input.matchId, teamId: input.teamId, playerId: input.playerId, minute: input.minute, type: "red_card", recordedBy }));
  }
  for (const ev of out) {
    await enqueue({ matchId: input.matchId, action: "insert", row: eventRow(ev, recordedBy) });
  }
  void flush();
  return out;
}

/** Record a shoot-out kick (does not change the match score). */
export async function recordShootoutKick(
  input: { matchId: string; teamId: string; playerId: string | null; scored: boolean },
  recordedBy: string | null,
): Promise<MatchEvent[]> {
  const ev = newEvent({ matchId: input.matchId, teamId: input.teamId, playerId: input.playerId, type: input.scored ? "penalty_shootout_goal" : "penalty_shootout_miss", recordedBy });
  await enqueue({ matchId: input.matchId, action: "insert", row: eventRow(ev, recordedBy) });
  void flush();
  return [ev];
}

export async function deleteEventOp(matchId: string, eventId: string): Promise<void> {
  await enqueue({ matchId, action: "delete", eventId });
  void flush();
}

// --- match control (online) -------------------------------------------------
async function ensureLineups(matchId: string, teamIds: string[]) {
  const { data: existing } = await supabase.from("lineups").select("id").eq("match_id", matchId).limit(1);
  if (existing && existing.length > 0) return;
  const rows: Record<string, unknown>[] = [];
  for (const teamId of teamIds) {
    const { data: squad } = await supabase.from("players").select("id, position, shirt_number").eq("team_id", teamId).order("shirt_number");
    const players = squad ?? [];
    const gk = players.find((p) => p.position === "GK");
    const ordered = gk ? [gk, ...players.filter((p) => p.position !== "GK")] : players;
    ordered.slice(0, 8).forEach((p, i) => {
      rows.push({ match_id: matchId, team_id: teamId, player_id: p.id, role: i < 6 ? "starter" : "substitute", is_goalkeeper: p.position === "GK", is_captain: i === 0 });
    });
  }
  if (rows.length) await supabase.from("lineups").insert(rows);
}

export async function startMatch(matchId: string, homeId: string, awayId: string): Promise<Result> {
  await ensureLineups(matchId, [homeId, awayId]);
  const { error } = await supabase.from("matches").update({ status: "live", period: "first_half", kickoff: new Date().toISOString(), clock_minute: 0 }).eq("id", matchId);
  return error ? { ok: false, error: error.message } : { ok: true };
}
export async function setPeriod(matchId: string, period: string): Promise<Result> {
  const { error } = await supabase.from("matches").update({ period }).eq("id", matchId);
  return error ? { ok: false, error: error.message } : { ok: true };
}
export async function submitMatch(matchId: string): Promise<Result> {
  const n = await flush(); // make sure events are in before finalising
  if (n > 0) return { ok: false, error: `${n} event(s) still not synced — reconnect first.` };
  const { error } = await supabase.from("matches").update({ status: "finished", period: "full_time" }).eq("id", matchId);
  return error ? { ok: false, error: error.message } : { ok: true };
}
export async function markSpecial(
  matchId: string,
  status: "postponed" | "abandoned" | "walkover",
  reason: string,
  winnerSide?: "home" | "away",
): Promise<Result> {
  // For a walkover the winning side is encoded as a [home]/[away] marker that
  // compute() reads and the public views strip before display.
  const statusReason = status === "walkover" ? `[${winnerSide ?? "home"}] ${reason}`.trim() : reason;
  const { error } = await supabase.from("matches").update({ status, status_reason: statusReason }).eq("id", matchId);
  return error ? { ok: false, error: error.message } : { ok: true };
}
