// Insight derivations — all from goals, cards, lineups and results.
import { matchScore, playerMatchRating } from "./compute";
import type { Dataset } from "./dataset";
import type { Player } from "./types";

const FINISHED = (s: string) => s === "finished" || s === "walkover";

function appearedMap(d: Dataset): Map<string, Set<string>> {
  const m = new Map<string, Set<string>>();
  for (const l of d.lineups) {
    if (!m.has(l.matchId)) m.set(l.matchId, new Set());
    m.get(l.matchId)!.add(l.playerId);
  }
  return m;
}
function appeared(d: Dataset, seen: Map<string, Set<string>>, playerId: string, matchId: string): boolean {
  return seen.get(matchId)?.has(playerId) || d.events.some((e) => e.matchId === matchId && (e.playerId === playerId || e.assistPlayerId === playerId));
}

export interface RatedPlayer { player: Player; rating: number; apps: number; }

/** A player's average match rating across the matches they appeared in. */
export function avgRating(d: Dataset, player: Player, seen = appearedMap(d)): RatedPlayer {
  let sum = 0, n = 0;
  for (const mt of d.matches) {
    if (!FINISHED(mt.status)) continue;
    if (mt.homeTeamId !== player.teamId && mt.awayTeamId !== player.teamId) continue;
    if (!appeared(d, seen, player.id, mt.id)) continue;
    const r = playerMatchRating(player.id, player, mt, d.events, true);
    if (r != null) { sum += r; n++; }
  }
  return { player, rating: n ? Math.round((sum / n) * 10) / 10 : 0, apps: n };
}

export function allRated(d: Dataset): RatedPlayer[] {
  const seen = appearedMap(d);
  return d.players.map((p) => avgRating(d, p, seen)).filter((r) => r.apps > 0);
}

/** Group-stage rounds that already have results, ascending. */
export function roundsWithResults(d: Dataset): number[] {
  return [...new Set(d.matches.filter((m) => m.stage === "group" && FINISHED(m.status)).map((m) => m.round))].sort((a, b) => a - b);
}

/** The six best-rated players in a given round. */
export function teamOfRound(d: Dataset, round: number): RatedPlayer[] {
  const ms = d.matches.filter((m) => m.round === round && FINISHED(m.status));
  const seen = appearedMap(d);
  const out: RatedPlayer[] = [];
  for (const p of d.players) {
    for (const mt of ms) {
      if (mt.homeTeamId !== p.teamId && mt.awayTeamId !== p.teamId) continue;
      if (!appeared(d, seen, p.id, mt.id)) continue;
      const r = playerMatchRating(p.id, p, mt, d.events, true);
      if (r != null) out.push({ player: p, rating: r, apps: 1 });
      break;
    }
  }
  return out.sort((a, b) => b.rating - a.rating).slice(0, 6);
}

/** Goals by minute bucket (0-10 … 51+), scored across the tournament. */
export function goalTiming(d: Dataset): number[] {
  const buckets = [0, 0, 0, 0, 0, 0];
  for (const e of d.events) {
    if (e.type !== "goal" || e.cancelled || e.minute == null) continue;
    const i = Math.min(5, Math.floor((e.minute - 1) / 10));
    buckets[Math.max(0, i)]++;
  }
  return buckets;
}
export const TIMING_LABELS = ["0-10", "11-20", "21-30", "31-40", "41-50", "51+"];

/** Share of a team's goals a player was directly involved in (goal or assist). */
export function goalInvolvement(d: Dataset, limit = 6): { player: Player; pct: number }[] {
  const teamGoals = new Map<string, number>();
  const involved = new Map<string, number>();
  for (const e of d.events) {
    if (e.type !== "goal" || e.cancelled) continue;
    teamGoals.set(e.teamId, (teamGoals.get(e.teamId) ?? 0) + 1);
    if (e.playerId) involved.set(e.playerId, (involved.get(e.playerId) ?? 0) + 1);
    if (e.assistPlayerId) involved.set(e.assistPlayerId, (involved.get(e.assistPlayerId) ?? 0) + 1);
  }
  const rows: { player: Player; pct: number }[] = [];
  for (const [pid, n] of involved) {
    const p = d.players.find((x) => x.id === pid);
    if (!p) continue;
    const tg = teamGoals.get(p.teamId) ?? 0;
    if (tg === 0) continue;
    rows.push({ player: p, pct: Math.round((n / tg) * 100) });
  }
  return rows.sort((a, b) => b.pct - a.pct).slice(0, limit);
}

/** Short "match fact" per team (unbeaten run, scoring run, or no goal yet). */
export function matchFacts(d: Dataset): { teamId: string; fact: string }[] {
  const out: { teamId: string; fact: string }[] = [];
  for (const team of d.teams) {
    const played = d.matches.filter((m) => FINISHED(m.status) && (m.homeTeamId === team.id || m.awayTeamId === team.id))
      .sort((a, b) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime());
    if (played.length === 0) continue;
    let scored = 0, unbeaten = 0;
    let scoredEvery = true;
    for (const m of played) {
      const s = matchScore(m, d.events, d.tournament.rules);
      const my = m.homeTeamId === team.id ? s.home : s.away;
      const opp = m.homeTeamId === team.id ? s.away : s.home;
      scored += my;
      if (my === 0) scoredEvery = false;
    }
    // unbeaten streak from the end
    for (let i = played.length - 1; i >= 0; i--) {
      const m = played[i]; const s = matchScore(m, d.events, d.tournament.rules);
      const my = m.homeTeamId === team.id ? s.home : s.away;
      const opp = m.homeTeamId === team.id ? s.away : s.home;
      if (my >= opp) unbeaten++; else break;
    }
    let fact = "";
    if (scored === 0) fact = "Still looking for a first goal";
    else if (scoredEvery && played.length >= 2) fact = "Scored in every match";
    else if (unbeaten >= 2) fact = `Unbeaten in ${unbeaten}`;
    if (fact) out.push({ teamId: team.id, fact });
  }
  return out;
}
