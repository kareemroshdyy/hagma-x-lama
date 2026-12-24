import { supabase } from "@/lib/supabase";
import { mapArticle, mapEvent, mapLineup, mapMatch, mapPlayer, mapTeam } from "@/lib/queries";
import type { Lineup, Match, MatchEvent, Player, Team } from "@/lib/types";

export interface ConsoleMatchData {
  match: Match & { officialId?: string | null };
  home: Team;
  away: Team;
  homeSquad: Player[];
  awaySquad: Player[];
  lineups: Lineup[];
  events: MatchEvent[];
}

export async function fetchConsoleMatch(id: string): Promise<ConsoleMatchData | null> {
  const { data: m } = await supabase.from("matches").select("*").eq("id", id).single();
  if (!m) return null;
  const match = mapMatch(m);
  const [teams, players, lineups, events] = await Promise.all([
    supabase.from("teams").select("*").in("id", [match.homeTeamId, match.awayTeamId]),
    supabase.from("players").select("*").in("team_id", [match.homeTeamId, match.awayTeamId]),
    supabase.from("lineups").select("*").eq("match_id", id),
    supabase.from("match_events").select("*").eq("match_id", id).order("created_at"),
  ]);
  const teamList = (teams.data ?? []).map(mapTeam);
  const home = teamList.find((t) => t.id === match.homeTeamId)!;
  const away = teamList.find((t) => t.id === match.awayTeamId)!;
  const all = (players.data ?? []).map(mapPlayer);
  const sort = (a: Player, b: Player) => (a.shirtNumber ?? 99) - (b.shirtNumber ?? 99);
  return {
    match,
    home,
    away,
    homeSquad: all.filter((p) => p.teamId === match.homeTeamId).sort(sort),
    awaySquad: all.filter((p) => p.teamId === match.awayTeamId).sort(sort),
    lineups: (lineups.data ?? []).map(mapLineup),
    events: (events.data ?? []).map(mapEvent),
  };
}

export async function fetchAssignedMatches(
  userId: string,
  isOrganizer: boolean,
): Promise<{ match: Match; home: Team; away: Team }[]> {
  let q = supabase.from("matches").select("*").order("kickoff");
  if (!isOrganizer) q = q.eq("official_id", userId);
  const { data: ms } = await q;
  if (!ms || ms.length === 0) return [];
  const teamIds = [...new Set(ms.flatMap((m) => [m.home_team_id, m.away_team_id]))];
  const { data: teams } = await supabase.from("teams").select("*").in("id", teamIds);
  const byId = new Map((teams ?? []).map(mapTeam).map((t) => [t.id, t]));
  return ms
    .map(mapMatch)
    .filter((m) => byId.has(m.homeTeamId) && byId.has(m.awayTeamId))
    .map((m) => ({ match: m, home: byId.get(m.homeTeamId)!, away: byId.get(m.awayTeamId)! }));
}

// Also used by the dashboard
export { mapArticle };
