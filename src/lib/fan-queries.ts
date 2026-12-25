// Fan-game reads: a fan's own predictions/votes, the public leaderboard, and
// public vote tallies. Leaderboard/tally go through security-definer RPCs so
// they expose aggregates only, never another fan's individual picks.
import { supabase } from "./supabase";

export interface PredictionRow { matchId: string; home: number; away: number; points: number | null; }
export interface LeaderRow { userId: string; name: string; points: number; exacts: number; played: number; }

export async function fetchMyPredictions(userId: string): Promise<Record<string, PredictionRow>> {
  const { data } = await supabase.from("predictions").select("match_id, home_score, away_score, points").eq("user_id", userId);
  const out: Record<string, PredictionRow> = {};
  for (const r of data ?? []) out[r.match_id] = { matchId: r.match_id, home: r.home_score, away: r.away_score, points: r.points };
  return out;
}

export async function fetchLeaderboard(): Promise<LeaderRow[]> {
  const { data } = await supabase.rpc("fan_leaderboard");
  return (data ?? []).map((r: { user_id: string; display_name: string; points: number; exacts: number; played: number }) => ({
    userId: r.user_id, name: r.display_name, points: Number(r.points), exacts: Number(r.exacts), played: Number(r.played),
  }));
}

export async function fetchMyVote(userId: string, matchId: string): Promise<string | null> {
  const { data } = await supabase.from("potm_votes").select("player_id").eq("user_id", userId).eq("match_id", matchId).maybeSingle();
  return data?.player_id ?? null;
}

export async function fetchPotmTally(matchId: string): Promise<Record<string, number>> {
  const { data } = await supabase.rpc("potm_tally", { p_match: matchId });
  const out: Record<string, number> = {};
  for (const r of (data ?? []) as { player_id: string; votes: number }[]) out[r.player_id] = Number(r.votes);
  return out;
}
