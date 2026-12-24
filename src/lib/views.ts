// Display-ready view models built from the dataset, so React components can
// stay purely presentational.

import { matchScore, type Score } from "./compute";
import { teamById, type Dataset } from "./dataset";
import { kickoffTime } from "./format";
import type { Match, Team } from "./types";

export interface MatchView {
  match: Match;
  home: Team;
  away: Team;
  score: Score | null; // null before kick-off
  statusLabel: string;
  statusTone: "muted" | "live" | "accent" | "warn";
  isLive: boolean;
  showScore: boolean;
}

export function buildMatchView(d: Dataset, match: Match): MatchView | null {
  const home = teamById(d, match.homeTeamId);
  const away = teamById(d, match.awayTeamId);
  if (!home || !away) return null;

  const hasScore =
    match.status === "live" ||
    match.status === "finished" ||
    match.status === "walkover";
  const score = hasScore ? matchScore(match, d.events, d.tournament.rules) : null;

  let statusLabel = kickoffTime(match.kickoff);
  let statusTone: MatchView["statusTone"] = "muted";
  switch (match.status) {
    case "live":
      statusLabel = match.clockMinute != null ? `${match.clockMinute}'` : "LIVE";
      statusTone = "live";
      break;
    case "finished":
      statusLabel = "FT";
      statusTone = "muted";
      break;
    case "postponed":
      statusLabel = "Postponed";
      statusTone = "warn";
      break;
    case "abandoned":
      statusLabel = "Abandoned";
      statusTone = "warn";
      break;
    case "walkover":
      statusLabel = "Walkover";
      statusTone = "warn";
      break;
  }

  return {
    match,
    home,
    away,
    score,
    statusLabel,
    statusTone,
    isLive: match.status === "live",
    showScore: hasScore,
  };
}

export function buildMatchViews(d: Dataset, matches: Match[]): MatchView[] {
  return matches
    .map((m) => buildMatchView(d, m))
    .filter((v): v is MatchView => v !== null);
}

export const byKickoff = (a: Match, b: Match) =>
  new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime();
