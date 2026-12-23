// Repository. Pages call these selectors; they never touch Supabase or the
// seed directly. When Supabase is configured the data is live; otherwise the
// deterministic seed is served so the site is fully previewable offline.

import { getSeed, type SeedData } from "./seed";
import { isSupabaseConfigured } from "./supabase/env";
import { anonClient } from "./supabase/server";
import type {
  Article,
  Match,
  MatchEvent,
  Player,
  Team,
  Tournament,
} from "./types";

export type Dataset = SeedData;

export const dataSource = isSupabaseConfigured ? "supabase" : "seed";

// --- mapping from DB rows (snake_case) to domain types ----------------------
/* eslint-disable @typescript-eslint/no-explicit-any */
const mapTeam = (r: any): Team => ({
  id: r.id,
  name: r.name,
  shortName: r.short_name,
  slug: r.slug,
  logo: r.logo,
  colors: { primary: r.color_primary, secondary: r.color_secondary },
  group: r.group_label,
  captainPlayerId: r.captain_id,
});

const mapPlayer = (r: any): Player => ({
  id: r.id,
  teamId: r.team_id,
  displayName: r.display_name,
  slug: r.slug,
  photo: r.photo,
  position: r.position,
  shirtNumber: r.shirt_number,
  publicProfile: r.public_profile,
});

const mapMatch = (r: any): Match => ({
  id: r.id,
  tournamentId: r.tournament_id,
  stage: r.stage,
  group: r.group_label,
  round: r.round,
  label: r.label,
  homeTeamId: r.home_team_id,
  awayTeamId: r.away_team_id,
  kickoff: r.kickoff,
  pitch: r.pitch,
  officialName: r.official_name,
  status: r.status,
  period: r.period,
  clockMinute: r.clock_minute,
  statusReason: r.status_reason,
});

const mapEvent = (r: any): MatchEvent => ({
  id: r.id,
  matchId: r.match_id,
  type: r.type,
  teamId: r.team_id,
  playerId: r.player_id,
  assistPlayerId: r.assist_player_id,
  goalKind: r.goal_kind,
  minute: r.minute,
  recordedBy: r.recorded_by,
  cancelled: r.cancelled,
  createdAt: r.created_at,
});

const mapArticle = (r: any): Article => ({
  id: r.id,
  slug: r.slug,
  title: r.title,
  excerpt: r.excerpt,
  body: r.body,
  cover: r.cover,
  category: r.category,
  status: r.status,
  publishTime: r.publish_time,
  pinned: r.pinned,
  linkedTeamIds: r.linked_team_ids ?? [],
  linkedPlayerIds: r.linked_player_ids ?? [],
  linkedMatchIds: r.linked_match_ids ?? [],
  authorName: r.author_name,
});

const mapTournament = (r: any): Tournament => ({
  id: r.id,
  name: r.name,
  volume: r.volume,
  startDate: r.start_date,
  endDate: r.end_date,
  format: r.format,
  rules: r.rules,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

async function fetchFromSupabase(): Promise<Dataset> {
  const sb = anonClient();
  const [tournaments, teams, players, matches, events, lineups, articles] =
    await Promise.all([
      sb.from("tournaments").select("*").limit(1),
      sb.from("teams").select("*"),
      sb.from("players").select("*"),
      sb.from("matches").select("*"),
      sb.from("match_events").select("*").eq("cancelled", false),
      sb.from("lineups").select("*"),
      sb.from("articles").select("*").eq("status", "published"),
    ]);

  // Fall back to seed on any failure so the site never goes blank.
  if (tournaments.error || teams.error || matches.error) {
    return getSeed();
  }

  return {
    tournament: tournaments.data?.[0]
      ? mapTournament(tournaments.data[0])
      : getSeed().tournament,
    teams: (teams.data ?? []).map(mapTeam),
    players: (players.data ?? []).map(mapPlayer),
    matches: (matches.data ?? []).map(mapMatch),
    events: (events.data ?? []).map(mapEvent),
    lineups: (lineups.data ?? []).map((r) => ({
      matchId: r.match_id,
      teamId: r.team_id,
      playerId: r.player_id,
      role: r.role,
      isGoalkeeper: r.is_goalkeeper,
      isCaptain: r.is_captain,
    })),
    articles: (articles.data ?? []).map(mapArticle),
  };
}

/** The full dataset for the current request. Small enough to load whole. */
export async function getDataset(): Promise<Dataset> {
  if (isSupabaseConfigured) {
    try {
      return await fetchFromSupabase();
    } catch {
      return getSeed();
    }
  }
  return getSeed();
}

// --- convenience selectors --------------------------------------------------
export function teamBySlug(d: Dataset, slug: string) {
  return d.teams.find((t) => t.slug === slug) ?? null;
}
export function teamById(d: Dataset, id: string) {
  return d.teams.find((t) => t.id === id) ?? null;
}
export function playerBySlug(d: Dataset, slug: string) {
  return d.players.find((p) => p.slug === slug) ?? null;
}
export function playerById(d: Dataset, id: string) {
  return d.players.find((p) => p.id === id) ?? null;
}
export function matchById(d: Dataset, id: string) {
  return d.matches.find((m) => m.id === id) ?? null;
}
export function articleBySlug(d: Dataset, slug: string) {
  return d.articles.find((a) => a.slug === slug) ?? null;
}
export function eventsForMatch(d: Dataset, matchId: string) {
  return d.events
    .filter((e) => e.matchId === matchId)
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
}
export function lineupsForMatch(d: Dataset, matchId: string) {
  return d.lineups.filter((l) => l.matchId === matchId);
}

/** player id -> set, for appearances/clean sheets in compute. */
export function lineupIndex(d: Dataset): Map<string, Set<string>> {
  const idx = new Map<string, Set<string>>();
  for (const l of d.lineups) {
    let s = idx.get(l.matchId);
    if (!s) {
      s = new Set();
      idx.set(l.matchId, s);
    }
    s.add(l.playerId);
  }
  return idx;
}
