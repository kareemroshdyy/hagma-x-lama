// Fan-game writes. The database enforces the rules (predictions only before
// kick-off, votes only after full time, one row per fan per match).
import { supabase } from "./supabase";

type Result = { ok: boolean; error?: string };

export async function savePrediction(userId: string, matchId: string, home: number, away: number): Promise<Result> {
  const { error } = await supabase
    .from("predictions")
    .upsert({ user_id: userId, match_id: matchId, home_score: home, away_score: away }, { onConflict: "user_id,match_id" });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function castVote(userId: string, matchId: string, playerId: string): Promise<Result> {
  const { error } = await supabase
    .from("potm_votes")
    .upsert({ user_id: userId, match_id: matchId, player_id: playerId }, { onConflict: "user_id,match_id" });
  return error ? { ok: false, error: error.message } : { ok: true };
}
