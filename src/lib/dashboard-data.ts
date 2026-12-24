// Data for the organizer dashboard, read through the authenticated client.
import { createServerClient } from "./supabase/server";
import type { Article, Match, Team } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
const mapTeam = (r: any): Team => ({
  id: r.id, name: r.name, shortName: r.short_name, slug: r.slug, logo: r.logo,
  colors: { primary: r.color_primary, secondary: r.color_secondary },
  group: r.group_label, captainPlayerId: r.captain_id,
});
const mapMatch = (r: any): Match & { officialId: string | null } => ({
  id: r.id, tournamentId: r.tournament_id, stage: r.stage, group: r.group_label,
  round: r.round, label: r.label, homeTeamId: r.home_team_id, awayTeamId: r.away_team_id,
  kickoff: r.kickoff, pitch: r.pitch, officialName: r.official_name, status: r.status,
  period: r.period, clockMinute: r.clock_minute, statusReason: r.status_reason,
  officialId: r.official_id,
});
const mapArticle = (r: any): Article => ({
  id: r.id, slug: r.slug, title: r.title, excerpt: r.excerpt, body: r.body,
  cover: r.cover, category: r.category, status: r.status, publishTime: r.publish_time,
  pinned: r.pinned, linkedTeamIds: r.linked_team_ids ?? [], linkedPlayerIds: r.linked_player_ids ?? [],
  linkedMatchIds: r.linked_match_ids ?? [], authorName: r.author_name,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

export interface Official {
  id: string;
  name: string;
}

export async function fetchOfficials(): Promise<Official[]> {
  const sb = await createServerClient();
  const { data } = await sb
    .from("profiles")
    .select("id, display_name, role")
    .in("role", ["match_official", "stats_tracker"]);
  return (data ?? []).map((r) => ({ id: r.id, name: r.display_name ?? "Official" }));
}

export interface FixtureRow {
  match: Match & { officialId: string | null };
  home: Team;
  away: Team;
  conflict: boolean; // team/pitch/official double-booked at the same kickoff
}

export async function fetchFixtures(): Promise<FixtureRow[]> {
  const sb = await createServerClient();
  const [{ data: ms }, { data: ts }] = await Promise.all([
    sb.from("matches").select("*").order("kickoff"),
    sb.from("teams").select("*"),
  ]);
  const teams = (ts ?? []).map(mapTeam);
  const byId = new Map(teams.map((t) => [t.id, t]));
  const matches = (ms ?? []).map(mapMatch);

  // double-booking: same kickoff slot sharing a team, pitch or official
  const conflictIds = new Set<string>();
  for (let i = 0; i < matches.length; i++) {
    for (let j = i + 1; j < matches.length; j++) {
      const a = matches[i], b = matches[j];
      if (new Date(a.kickoff).getTime() !== new Date(b.kickoff).getTime()) continue;
      const sharesTeam =
        a.homeTeamId === b.homeTeamId || a.homeTeamId === b.awayTeamId ||
        a.awayTeamId === b.homeTeamId || a.awayTeamId === b.awayTeamId;
      const samePitch = a.pitch && a.pitch === b.pitch;
      const sameOfficial = a.officialId && a.officialId === b.officialId;
      if (sharesTeam || samePitch || sameOfficial) {
        conflictIds.add(a.id);
        conflictIds.add(b.id);
      }
    }
  }

  return matches
    .filter((m) => byId.has(m.homeTeamId) && byId.has(m.awayTeamId))
    .map((m) => ({
      match: m,
      home: byId.get(m.homeTeamId)!,
      away: byId.get(m.awayTeamId)!,
      conflict: conflictIds.has(m.id),
    }));
}

export async function fetchArticles(): Promise<Article[]> {
  const sb = await createServerClient();
  const { data } = await sb
    .from("articles")
    .select("*")
    .order("publish_time", { ascending: false });
  return (data ?? []).map(mapArticle);
}

export async function fetchArticle(id: string): Promise<Article | null> {
  const sb = await createServerClient();
  const { data } = await sb.from("articles").select("*").eq("id", id).single();
  return data ? mapArticle(data) : null;
}

export async function fetchTeamsWithCounts(): Promise<
  { team: Team; squadSize: number }[]
> {
  const sb = await createServerClient();
  const [{ data: ts }, { data: ps }] = await Promise.all([
    sb.from("teams").select("*").order("group_label"),
    sb.from("players").select("id, team_id"),
  ]);
  const counts = new Map<string, number>();
  for (const p of ps ?? []) counts.set(p.team_id, (counts.get(p.team_id) ?? 0) + 1);
  return (ts ?? []).map(mapTeam).map((t) => ({ team: t, squadSize: counts.get(t.id) ?? 0 }));
}

export interface DisciplineRow {
  playerId: string;
  playerName: string;
  teamName: string;
  yellows: number;
  reds: number;
  suspendedNext: boolean;
}

export async function fetchDiscipline(): Promise<DisciplineRow[]> {
  const sb = await createServerClient();
  const [{ data: evs }, { data: ps }, { data: ts }] = await Promise.all([
    sb.from("match_events").select("type, player_id, cancelled").in("type", ["yellow_card", "red_card", "second_yellow"]),
    sb.from("players").select("id, display_name, team_id"),
    sb.from("teams").select("id, name"),
  ]);
  const teamName = new Map((ts ?? []).map((t) => [t.id, t.name as string]));
  const playerMap = new Map((ps ?? []).map((p) => [p.id, p]));
  const agg = new Map<string, { y: number; r: number }>();
  for (const e of evs ?? []) {
    if (e.cancelled || !e.player_id) continue;
    const a = agg.get(e.player_id) ?? { y: 0, r: 0 };
    if (e.type === "red_card") a.r++;
    else a.y++;
    agg.set(e.player_id, a);
  }
  const rows: DisciplineRow[] = [];
  for (const [pid, a] of agg) {
    const p = playerMap.get(pid);
    if (!p) continue;
    rows.push({
      playerId: pid,
      playerName: p.display_name,
      teamName: teamName.get(p.team_id) ?? "",
      yellows: a.y,
      reds: a.r,
      suspendedNext: a.r > 0 || a.y >= 2,
    });
  }
  return rows.sort((x, y) => Number(y.suspendedNext) - Number(x.suspendedNext) || y.reds - x.reds || y.yellows - x.yellows);
}

export async function fetchOverview() {
  const sb = await createServerClient();
  const { data: ms } = await sb.from("matches").select("id, status, official_id, kickoff");
  const matches = ms ?? [];
  const now = new Date();
  const isToday = (iso: string) => {
    const d = new Date(iso);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  };
  const [{ count: draftNews }, discipline] = await Promise.all([
    sb.from("articles").select("id", { count: "exact", head: true }).in("status", ["draft", "scheduled"]),
    fetchDiscipline(),
  ]);
  return {
    live: matches.filter((m) => m.status === "live").length,
    todayScheduled: matches.filter((m) => m.status === "scheduled" && isToday(m.kickoff)).length,
    unassigned: matches.filter((m) => !m.official_id && m.status === "scheduled").length,
    draftNews: draftNews ?? 0,
    suspensions: discipline.filter((d) => d.suspendedNext).length,
  };
}
