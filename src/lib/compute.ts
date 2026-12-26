// Derivations. Everything here is computed from match events — the single
// source of truth. Nothing in this file is ever stored by hand.

import type {
  Group,
  Match,
  MatchEvent,
  Player,
  Team,
  TournamentRules,
} from "./types";

export interface Score {
  home: number;
  away: number;
}

const liveOrFinished = (m: Match) =>
  m.status === "live" || m.status === "finished" || m.status === "walkover";

const activeEvents = (events: MatchEvent[]) =>
  events.filter((e) => !e.cancelled);

/** Goals scored in a match, per team. Own goals count for the beneficiary
 *  team (stored as that team's event). Walkovers use the configured score. */
export function matchScore(
  match: Match,
  events: MatchEvent[],
  rules?: TournamentRules,
): Score {
  if (match.status === "walkover" && rules) {
    const [w, l] = rules.walkoverScore;
    // statusReason carries a [home]/[away] winner marker; default home wins.
    const r = match.statusReason ?? "";
    const awayWins = /^\[away\]/i.test(r) || (!/^\[home\]/i.test(r) && r.toLowerCase().includes("away"));
    return awayWins ? { home: l, away: w } : { home: w, away: l };
  }
  let home = 0;
  let away = 0;
  for (const e of activeEvents(events)) {
    if (e.matchId !== match.id) continue;
    if (e.type !== "goal") continue;
    if (e.teamId === match.homeTeamId) home++;
    else if (e.teamId === match.awayTeamId) away++;
  }
  return { home, away };
}

export type Result = "W" | "D" | "L";

export interface StandingRow {
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  cardPoints: number;
  form: Result[]; // most recent last
  rank: number;
  qualifies: boolean;
}

function cardPointsFor(
  teamId: string,
  matchIds: Set<string>,
  events: MatchEvent[],
  rules: TournamentRules,
): number {
  let pts = 0;
  for (const e of activeEvents(events)) {
    if (!matchIds.has(e.matchId) || e.teamId !== teamId) continue;
    if (e.type === "yellow_card" || e.type === "second_yellow")
      pts += rules.yellowCardPoints;
    else if (e.type === "red_card") pts += rules.redCardPoints;
  }
  return pts;
}

/** Group standings with the full tie-breaker chain:
 *  points → head-to-head points → goal difference → goals for →
 *  fewest card points → (drawing of lots, left as insertion order). */
/** Shoot-out kicks for a match, in the order they were taken. */
export function shootoutKicks(matchId: string, events: MatchEvent[]): MatchEvent[] {
  return events
    .filter((e) => e.matchId === matchId && !e.cancelled && (e.type === "penalty_shootout_goal" || e.type === "penalty_shootout_miss"))
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

/** Shoot-out tally per team (does not affect the match score). */
export function shootoutScore(match: Match, events: MatchEvent[]): Score {
  let home = 0, away = 0;
  for (const e of shootoutKicks(match.id, events)) {
    if (e.type !== "penalty_shootout_goal") continue;
    if (e.teamId === match.homeTeamId) home++;
    else if (e.teamId === match.awayTeamId) away++;
  }
  return { home, away };
}

/** Winner decided by a shoot-out, or null if there is none / it is level. */
export function shootoutWinner(match: Match, events: MatchEvent[]): string | null {
  if (shootoutKicks(match.id, events).length === 0) return null;
  const s = shootoutScore(match, events);
  if (s.home === s.away) return null;
  return s.home > s.away ? match.homeTeamId : match.awayTeamId;
}

/** Prediction scoring, mirroring score_match_predictions() in the database. */
export function predictionPoints(predHome: number, predAway: number, home: number, away: number): number {
  if (predHome === home && predAway === away) return 5;
  const ps = Math.sign(predHome - predAway), rs = Math.sign(home - away);
  if (ps === rs && predHome - predAway === home - away) return 3;
  if (ps === rs) return 2;
  return 0;
}

export function standings(
  group: Group,
  teams: Team[],
  matches: Match[],
  events: MatchEvent[],
  rules: TournamentRules,
  qualifyCount = 8, // top 8 of each group reach the Round of 16
): StandingRow[] {
  const groupTeams = teams.filter((t) => t.group === group);
  const groupMatches = matches.filter(
    (m) => m.stage === "group" && m.group === group && liveOrFinished(m),
  );

  const base = new Map<string, StandingRow>();
  for (const t of groupTeams) {
    base.set(t.id, {
      teamId: t.id,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
      cardPoints: 0,
      form: [],
      rank: 0,
      qualifies: false,
    });
  }

  // chronological for form order
  const ordered = [...groupMatches].sort(
    (a, b) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime(),
  );

  for (const m of ordered) {
    const s = matchScore(m, events, rules);
    const home = base.get(m.homeTeamId);
    const away = base.get(m.awayTeamId);
    if (!home || !away) continue;
    home.played++;
    away.played++;
    home.goalsFor += s.home;
    home.goalsAgainst += s.away;
    away.goalsFor += s.away;
    away.goalsAgainst += s.home;
    if (s.home > s.away) {
      home.won++;
      away.lost++;
      home.points += rules.winPoints;
      away.points += rules.lossPoints;
      home.form.push("W");
      away.form.push("L");
    } else if (s.home < s.away) {
      away.won++;
      home.lost++;
      away.points += rules.winPoints;
      home.points += rules.lossPoints;
      away.form.push("W");
      home.form.push("L");
    } else {
      home.drawn++;
      away.drawn++;
      home.points += rules.drawPoints;
      away.points += rules.drawPoints;
      home.form.push("D");
      away.form.push("D");
    }
  }

  const allMatchIds = new Set(ordered.map((m) => m.id));
  for (const row of base.values()) {
    row.goalDifference = row.goalsFor - row.goalsAgainst;
    row.cardPoints = cardPointsFor(row.teamId, allMatchIds, events, rules);
    row.form = row.form.slice(-5);
  }

  // head-to-head points among a tied set
  const h2hPoints = (teamIds: string[]): Map<string, number> => {
    const pts = new Map(teamIds.map((id) => [id, 0]));
    const set = new Set(teamIds);
    for (const m of ordered) {
      if (!set.has(m.homeTeamId) || !set.has(m.awayTeamId)) continue;
      const s = matchScore(m, events, rules);
      if (s.home > s.away) pts.set(m.homeTeamId, pts.get(m.homeTeamId)! + rules.winPoints);
      else if (s.home < s.away) pts.set(m.awayTeamId, pts.get(m.awayTeamId)! + rules.winPoints);
      else {
        pts.set(m.homeTeamId, pts.get(m.homeTeamId)! + rules.drawPoints);
        pts.set(m.awayTeamId, pts.get(m.awayTeamId)! + rules.drawPoints);
      }
    }
    return pts;
  };

  const rows = [...base.values()];
  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    // tie-breakers among those level on points
    const tied = rows
      .filter((r) => r.points === a.points)
      .map((r) => r.teamId);
    if (tied.length > 1) {
      const h2h = h2hPoints(tied);
      const ah = h2h.get(a.teamId) ?? 0;
      const bh = h2h.get(b.teamId) ?? 0;
      if (bh !== ah) return bh - ah;
    }
    if (b.goalDifference !== a.goalDifference)
      return b.goalDifference - a.goalDifference;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    if (a.cardPoints !== b.cardPoints) return a.cardPoints - b.cardPoints; // fewer is better
    return 0; // drawing of lots → stable order
  });

  rows.forEach((r, i) => {
    r.rank = i + 1;
    r.qualifies = i < qualifyCount;
  });
  return rows;
}

// --- Player stats -----------------------------------------------------------
export interface PlayerStatLine {
  playerId: string;
  goals: number;
  assists: number;
  goalsPlusAssists: number;
  yellowCards: number;
  redCards: number;
  cleanSheets: number;
  appearances: number;
}

export function playerStats(
  players: Player[],
  matches: Match[],
  events: MatchEvent[],
  lineupPlayerIdsByMatch: Map<string, Set<string>>,
): Map<string, PlayerStatLine> {
  const stat = new Map<string, PlayerStatLine>();
  const ensure = (id: string) => {
    let s = stat.get(id);
    if (!s) {
      s = {
        playerId: id,
        goals: 0,
        assists: 0,
        goalsPlusAssists: 0,
        yellowCards: 0,
        redCards: 0,
        cleanSheets: 0,
        appearances: 0,
      };
      stat.set(id, s);
    }
    return s;
  };
  for (const p of players) ensure(p.id);

  const played = matches.filter(liveOrFinished);
  const playedIds = new Set(played.map((m) => m.id));

  for (const e of activeEvents(events)) {
    if (!playedIds.has(e.matchId)) continue;
    if (e.type === "goal") {
      if (e.playerId && e.goalKind !== "own_goal") ensure(e.playerId).goals++;
      if (e.assistPlayerId) ensure(e.assistPlayerId).assists++;
    } else if (e.type === "yellow_card" || e.type === "second_yellow") {
      if (e.playerId) ensure(e.playerId).yellowCards++;
    } else if (e.type === "red_card") {
      if (e.playerId) ensure(e.playerId).redCards++;
    }
  }

  // appearances + clean sheets (GK whose team conceded 0 in a finished match)
  const byId = new Map(players.map((p) => [p.id, p]));
  for (const m of played) {
    const lineup = lineupPlayerIdsByMatch.get(m.id);
    if (!lineup) continue;
    const score = matchScore(m, events);
    for (const pid of lineup) {
      const s = ensure(pid);
      s.appearances++;
      const pl = byId.get(pid);
      if (pl?.position === "GK" && m.status === "finished") {
        const conceded =
          pl.teamId === m.homeTeamId ? score.away : score.home;
        if (conceded === 0) s.cleanSheets++;
      }
    }
  }

  for (const s of stat.values()) s.goalsPlusAssists = s.goals + s.assists;
  return stat;
}

export interface ScorerRow extends PlayerStatLine {
  player: Player;
  teamName: string;
}

export function topScorers(
  statMap: Map<string, PlayerStatLine>,
  players: Player[],
  teams: Team[],
  limit = 20,
): ScorerRow[] {
  const teamName = (id: string) =>
    teams.find((t) => t.id === id)?.name ?? "";
  const byId = new Map(players.map((p) => [p.id, p]));
  return [...statMap.values()]
    .filter((s) => s.goals > 0 || s.assists > 0 || s.goalsPlusAssists > 0)
    .map((s) => ({ ...s, player: byId.get(s.playerId)!, teamName: teamName(byId.get(s.playerId)!.teamId) }))
    .filter((s) => s.player)
    .sort((a, b) =>
      b.goals - a.goals ||
      b.assists - a.assists ||
      a.appearances - b.appearances,
    )
    .slice(0, limit);
}

// --- Player match rating (Insight I5, weights from spec) --------------------
export const RATING_WEIGHTS = {
  goal: 1.0,
  assist: 0.7,
  penalty_saved: 0.8,
  clean_sheet_gk: 1.0,
  team_win: 0.3,
  goal_conceded_gk: -0.2,
  yellow_card: -0.3,
  penalty_missed: -0.7,
  own_goal: -0.8,
  red_card: -1.5,
};

export function playerMatchRating(
  playerId: string,
  player: Player,
  match: Match,
  events: MatchEvent[],
  appeared: boolean,
): number | null {
  if (!appeared) return null;
  let r = 6.0;
  const score = matchScore(match, events);
  const ev = activeEvents(events).filter((e) => e.matchId === match.id);
  const teamIsHome = player.teamId === match.homeTeamId;
  const teamGoals = teamIsHome ? score.home : score.away;
  const oppGoals = teamIsHome ? score.away : score.home;

  for (const e of ev) {
    if (e.type === "goal") {
      if (e.playerId === playerId && e.goalKind !== "own_goal") r += RATING_WEIGHTS.goal;
      if (e.playerId === playerId && e.goalKind === "own_goal") r += RATING_WEIGHTS.own_goal;
      if (e.assistPlayerId === playerId) r += RATING_WEIGHTS.assist;
    } else if (e.playerId === playerId) {
      if (e.type === "yellow_card") r += RATING_WEIGHTS.yellow_card;
      else if (e.type === "second_yellow") r += RATING_WEIGHTS.yellow_card;
      else if (e.type === "red_card") r += RATING_WEIGHTS.red_card;
      else if (e.type === "penalty_missed") r += RATING_WEIGHTS.penalty_missed;
      else if (e.type === "penalty_saved") r += RATING_WEIGHTS.penalty_saved;
    }
  }
  if (teamGoals > oppGoals) r += RATING_WEIGHTS.team_win;
  if (player.position === "GK") {
    r += oppGoals * RATING_WEIGHTS.goal_conceded_gk;
    if (oppGoals === 0 && match.status === "finished")
      r += RATING_WEIGHTS.clean_sheet_gk;
  }
  return Math.max(1, Math.min(10, Math.round(r * 10) / 10));
}
