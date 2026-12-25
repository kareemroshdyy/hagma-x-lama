// Domain model for the Hagma x Lama platform.
// Match events are the single source of truth. Scores, tables, rankings,
// ratings and fan points are always derived from events — never stored by hand.

export type Group = "A" | "B";

export type Position = "GK" | "DEF" | "MID" | "FWD";

export type MatchStatus =
  | "scheduled"
  | "live"
  | "finished"
  | "postponed"
  | "abandoned"
  | "walkover";

export type MatchPeriod =
  | "pre"
  | "first_half"
  | "half_time"
  | "second_half"
  | "extra_time"
  | "penalties"
  | "full_time";

export type Stage = "group" | "r16" | "quarter" | "semi" | "third_place" | "final";

export type GoalKind = "open_play" | "penalty" | "free_kick" | "own_goal";

export type MatchEventType =
  | "goal"
  | "yellow_card"
  | "red_card"
  | "second_yellow"
  | "penalty_missed"
  | "penalty_saved"
  | "penalty_shootout_goal"
  | "penalty_shootout_miss";

export interface Tournament {
  id: string;
  name: string;
  volume: number;
  startDate: string; // ISO date
  endDate: string; // ISO date
  format: string;
  // Rules the owner can change in settings until the first match starts.
  rules: TournamentRules;
}

export interface TournamentRules {
  winPoints: number;
  drawPoints: number;
  lossPoints: number;
  // Tie-breakers applied in order.
  tieBreakers: TieBreaker[];
  yellowCardPoints: number;
  redCardPoints: number;
  // Suspension: one match after N yellows in different matches, or any red.
  yellowsForSuspension: number;
  yellowsClearedAfterGroups: boolean;
  walkoverScore: [number, number];
  squadSize: number; // 8
  startersOnPitch: number; // 6 incl. GK
  substitutes: number; // 2
  minPlayersToStart: number; // 4
}

export type TieBreaker =
  | "head_to_head"
  | "goal_difference"
  | "goals_for"
  | "fewest_card_points"
  | "drawing_of_lots";

export interface Team {
  id: string;
  name: string;
  shortName: string;
  slug: string;
  logo: string | null; // placeholder until branding phase
  colors: { primary: string; secondary: string };
  group: Group;
  captainPlayerId: string | null;
  // The kit (1..40) this team wears. Each team has its own; drives the shirt
  // and the matching khayameya background pattern.
  kit?: number;
}

export interface Player {
  id: string;
  teamId: string;
  displayName: string;
  slug: string;
  photo: string | null;
  position: Position;
  shirtNumber: number;
  publicProfile: boolean;
}

export interface Match {
  id: string;
  tournamentId: string;
  stage: Stage;
  group: Group | null;
  round: number; // matchday for group stage; 1 for semis, etc.
  label: string; // e.g. "Matchday 1", "Semi-final", "Final"
  homeTeamId: string;
  awayTeamId: string;
  kickoff: string; // ISO datetime (scheduled kick-off)
  pitch: string;
  officialName: string | null;
  status: MatchStatus;
  period: MatchPeriod;
  clockMinute: number | null; // current displayed minute for live matches
  statusReason: string | null; // for postponed/abandoned/walkover
  photo?: string | null; // optional match photo (public URL)
}

export interface Lineup {
  matchId: string;
  teamId: string;
  playerId: string;
  role: "starter" | "substitute";
  isGoalkeeper: boolean;
  isCaptain: boolean;
}

export interface MatchEvent {
  id: string;
  matchId: string;
  type: MatchEventType;
  teamId: string;
  playerId: string | null;
  assistPlayerId: string | null;
  goalKind: GoalKind | null;
  minute: number | null;
  recordedBy: string | null;
  cancelled: boolean;
  createdAt: string; // ISO datetime — ordering for the live feed
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string; // markdown-ish plain text for now
  cover: string | null;
  category: "news" | "report" | "preview" | "feature";
  status: "draft" | "scheduled" | "published";
  publishTime: string; // ISO datetime
  pinned: boolean;
  linkedTeamIds: string[];
  linkedPlayerIds: string[];
  linkedMatchIds: string[];
  authorName: string;
}
