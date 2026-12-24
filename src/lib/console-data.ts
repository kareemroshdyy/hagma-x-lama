// Data for the match console and organizer dashboard, read through the
// authenticated Supabase client so staff see drafts, cancelled events, etc.

import { createServerClient } from "./supabase/server";
import type {
  Lineup,
  Match,
  MatchEvent,
  Player,
  Team,
} from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
const mapTeam = (r: any): Team => ({
  id: r.id, name: r.name, shortName: r.short_name, slug: r.slug, logo: r.logo,
  colors: { primary: r.color_primary, secondary: r.color_secondary },
  group: r.group_label, captainPlayerId: r.captain_id,
});
const mapPlayer = (r: any): Player => ({
  id: r.id, teamId: r.team_id, displayName: r.display_name, slug: r.slug,
  photo: r.photo, position: r.position, shirtNumber: r.shirt_number,
  publicProfile: r.public_profile,
});
const mapMatch = (r: any): Match & { officialId: string | null } => ({
  id: r.id, tournamentId: r.tournament_id, stage: r.stage, group: r.group_label,
  round: r.round, label: r.label, homeTeamId: r.home_team_id,
  awayTeamId: r.away_team_id, kickoff: r.kickoff, pitch: r.pitch,
  officialName: r.official_name, status: r.status, period: r.period,
  clockMinute: r.clock_minute, statusReason: r.status_reason,
  officialId: r.official_id,
});
const mapEvent = (r: any): MatchEvent => ({
  id: r.id, matchId: r.match_id, type: r.type, teamId: r.team_id,
  playerId: r.player_id, assistPlayerId: r.assist_player_id,
  goalKind: r.goal_kind, minute: r.minute, recordedBy: r.recorded_by,
  cancelled: r.cancelled, createdAt: r.created_at,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

export interface ConsoleMatch {
  match: Match & { officialId: string | null };
  home: Team;
  away: Team;
  homeSquad: Player[];
  awaySquad: Player[];
  lineups: Lineup[];
  events: MatchEvent[];
}

export async function fetchConsoleMatch(id: string): Promise<ConsoleMatch | null> {
  const sb = await createServerClient();
  const { data: m } = await sb.from("matches").select("*").eq("id", id).single();
  if (!m) return null;
  const match = mapMatch(m);

  const [teams, players, lineups, events] = await Promise.all([
    sb.from("teams").select("*").in("id", [match.homeTeamId, match.awayTeamId]),
    sb.from("players").select("*").in("team_id", [match.homeTeamId, match.awayTeamId]),
    sb.from("lineups").select("*").eq("match_id", id),
    sb.from("match_events").select("*").eq("match_id", id).order("created_at"),
  ]);

  const teamList = (teams.data ?? []).map(mapTeam);
  const home = teamList.find((t) => t.id === match.homeTeamId)!;
  const away = teamList.find((t) => t.id === match.awayTeamId)!;
  const allPlayers = (players.data ?? []).map(mapPlayer);

  return {
    match,
    home,
    away,
    homeSquad: allPlayers.filter((p) => p.teamId === match.homeTeamId).sort((a, b) => (a.shirtNumber ?? 99) - (b.shirtNumber ?? 99)),
    awaySquad: allPlayers.filter((p) => p.teamId === match.awayTeamId).sort((a, b) => (a.shirtNumber ?? 99) - (b.shirtNumber ?? 99)),
    lineups: (lineups.data ?? []).map((r) => ({
      matchId: r.match_id, teamId: r.team_id, playerId: r.player_id,
      role: r.role, isGoalkeeper: r.is_goalkeeper, isCaptain: r.is_captain,
    })),
    events: (events.data ?? []).map(mapEvent),
  };
}

/** Matches assigned to the current official (or all open matches for organizers). */
export async function fetchAssignedMatches(
  userId: string,
  isOrganizer: boolean,
): Promise<{ match: Match; home: Team; away: Team }[]> {
  const sb = await createServerClient();
  let q = sb.from("matches").select("*").order("kickoff");
  if (!isOrganizer) q = q.eq("official_id", userId);
  const { data: ms } = await q;
  if (!ms || ms.length === 0) return [];

  const teamIds = [...new Set(ms.flatMap((m) => [m.home_team_id, m.away_team_id]))];
  const { data: teams } = await sb.from("teams").select("*").in("id", teamIds);
  const teamList = (teams ?? []).map(mapTeam);
  const byId = new Map(teamList.map((t) => [t.id, t]));

  return ms
    .map(mapMatch)
    .filter((m) => byId.has(m.homeTeamId) && byId.has(m.awayTeamId))
    .map((m) => ({ match: m, home: byId.get(m.homeTeamId)!, away: byId.get(m.awayTeamId)! }));
}
