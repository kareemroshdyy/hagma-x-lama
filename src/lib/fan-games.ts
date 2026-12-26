// Client-side state for the fan games that don't yet have a Supabase table
// (bracket picks, fantasy squad, private leagues, goal-of-the-round). Stored in
// localStorage so the games are fully playable in the browser; production would
// move these to Supabase alongside predictions and POTM votes.
import type { Dataset } from "./dataset";
import { playerStats } from "./compute";
import { lineupIndex } from "./dataset";

const KEY = "hxl.fan.v1";

export interface Squad { players: string[]; captain: string | null }
export interface League { name: string; code: string; founder: boolean }
export interface FanStore {
  bracket: Record<string, string>; // matchId -> picked teamId
  squad: Squad;
  leagues: League[];
  gotr: Record<string, string>; // round key -> eventId
}

export const EMPTY: FanStore = { bracket: {}, squad: { players: [], captain: null }, leagues: [], gotr: {} };

export function loadFan(): FanStore {
  try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return { ...EMPTY }; }
}
export function saveFan(s: FanStore) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } }

// ---- Fantasy ----
export const FANTASY_BUDGET = 60;
export const FANTASY_SIZE = 6;
export const FANTASY_MAX_PER_TEAM = 2;

export const FANTASY_POINTS: { label: string; out: string; gk: string }[] = [
  { label: "Plays", out: "+1", gk: "+1" },
  { label: "Goal", out: "+4", gk: "+8" },
  { label: "Assist", out: "+3", gk: "+3" },
  { label: "Clean sheet", out: "0", gk: "+5" },
  { label: "Penalty saved", out: "0", gk: "+5" },
  { label: "Player of the match", out: "+3", gk: "+3" },
  { label: "Yellow card", out: "-1", gk: "-1" },
  { label: "Penalty missed", out: "-2", gk: "-2" },
  { label: "Own goal", out: "-2", gk: "-2" },
  { label: "Red card", out: "-3", gk: "-3" },
];

/** A stable 5..14 credit cost per player, from goals + assists in the tournament. */
export function playerCosts(d: Dataset): Map<string, number> {
  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const out = new Map<string, number>();
  for (const p of d.players) {
    const s = stats.get(p.id);
    const g = s?.goals ?? 0, a = s?.assists ?? 0;
    out.set(p.id, Math.max(5, Math.min(14, 5 + g * 3 + a)));
  }
  return out;
}
