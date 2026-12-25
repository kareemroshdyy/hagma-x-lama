// Client-side data access. Reads live from Supabase (anon key + RLS) when
// configured, otherwise serves the deterministic seed so the site always renders.
import { getSeed } from "./seed";
import { isSupabaseConfigured, supabase } from "./supabase";
import type { Dataset } from "./dataset";
import type { Article, Lineup, Match, MatchEvent, Player, Team, Tournament } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
export const mapTeam = (r: any): Team => ({
  id: r.id, name: r.name, shortName: r.short_name, slug: r.slug, logo: r.logo,
  colors: { primary: r.color_primary, secondary: r.color_secondary },
  group: r.group_label, captainPlayerId: r.captain_id,
  kit: r.kit ?? undefined,
});
export const mapPlayer = (r: any): Player => ({
  id: r.id, teamId: r.team_id, displayName: r.display_name, slug: r.slug,
  photo: r.photo, position: r.position, shirtNumber: r.shirt_number,
  publicProfile: r.public_profile,
});
export const mapMatch = (r: any): Match & { officialId?: string | null } => ({
  id: r.id, tournamentId: r.tournament_id, stage: r.stage, group: r.group_label,
  round: r.round, label: r.label, homeTeamId: r.home_team_id, awayTeamId: r.away_team_id,
  kickoff: r.kickoff, pitch: r.pitch, officialName: r.official_name, status: r.status,
  period: r.period, clockMinute: r.clock_minute, statusReason: r.status_reason,
  officialId: r.official_id ?? null, photo: r.photo ?? null,
});
export const mapEvent = (r: any): MatchEvent => ({
  id: r.id, matchId: r.match_id, type: r.type, teamId: r.team_id, playerId: r.player_id,
  assistPlayerId: r.assist_player_id, goalKind: r.goal_kind, minute: r.minute,
  recordedBy: r.recorded_by, cancelled: r.cancelled, createdAt: r.created_at,
});
export const mapLineup = (r: any): Lineup => ({
  matchId: r.match_id, teamId: r.team_id, playerId: r.player_id, role: r.role,
  isGoalkeeper: r.is_goalkeeper, isCaptain: r.is_captain,
});
export const mapArticle = (r: any): Article => ({
  id: r.id, slug: r.slug, title: r.title, excerpt: r.excerpt, body: r.body, cover: r.cover,
  category: r.category, status: r.status, publishTime: r.publish_time, pinned: r.pinned,
  linkedTeamIds: r.linked_team_ids ?? [], linkedPlayerIds: r.linked_player_ids ?? [],
  linkedMatchIds: r.linked_match_ids ?? [], authorName: r.author_name,
});
const mapTournament = (r: any): Tournament => ({
  id: r.id, name: r.name, volume: r.volume, startDate: r.start_date, endDate: r.end_date,
  format: r.format, rules: r.rules,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

export const dataSource = isSupabaseConfigured ? "supabase" : "seed";

async function fetchFromSupabase(): Promise<Dataset> {
  const [tournaments, teams, players, matches, events, lineups, articles] = await Promise.all([
    supabase.from("tournaments").select("*").limit(1),
    supabase.from("teams").select("*"),
    supabase.from("players").select("*"),
    supabase.from("matches").select("*"),
    supabase.from("match_events").select("*").eq("cancelled", false),
    supabase.from("lineups").select("*"),
    supabase.from("articles").select("*").eq("status", "published"),
  ]);

  if (tournaments.error || teams.error || matches.error) return getSeed();

  return {
    tournament: tournaments.data?.[0] ? mapTournament(tournaments.data[0]) : getSeed().tournament,
    teams: (teams.data ?? []).map(mapTeam),
    players: (players.data ?? []).map(mapPlayer),
    matches: (matches.data ?? []).map(mapMatch),
    events: (events.data ?? []).map(mapEvent),
    lineups: (lineups.data ?? []).map(mapLineup),
    articles: (articles.data ?? []).map(mapArticle),
  };
}

export async function getDataset(): Promise<Dataset> {
  if (!isSupabaseConfigured) return getSeed();
  try {
    return await fetchFromSupabase();
  } catch {
    return getSeed();
  }
}
