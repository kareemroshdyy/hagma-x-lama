import { supabase } from "@/lib/supabase";
import { mapArticle, mapMatch, mapTeam } from "@/lib/queries";
import type { Article, Match, Team } from "@/lib/types";

export interface Official { id: string; name: string; }

export async function fetchOfficials(): Promise<Official[]> {
  const { data } = await supabase.from("profiles").select("id, display_name, role").in("role", ["match_official", "stats_tracker"]);
  return (data ?? []).map((r) => ({ id: r.id, name: r.display_name ?? "Official" }));
}

export interface InviteRow { email: string; role: string; teamId: string | null; }
export async function fetchInvites(): Promise<InviteRow[]> {
  const { data } = await supabase.from("access_invites").select("email, role, team_id").order("created_at", { ascending: false });
  return (data ?? []).map((r) => ({ email: r.email, role: r.role, teamId: r.team_id }));
}

export interface StaffProfile { id: string; name: string; role: string; }
export async function fetchStaff(): Promise<StaffProfile[]> {
  const { data } = await supabase.from("profiles").select("id, display_name, role").neq("role", "fan").order("role");
  return (data ?? []).map((r) => ({ id: r.id, name: r.display_name ?? "—", role: r.role }));
}

export interface ManualSuspension { id: string; playerId: string; reason: string; matchesBanned: number; }
export async function fetchManualSuspensions(): Promise<ManualSuspension[]> {
  const { data } = await supabase.from("suspensions").select("id, player_id, reason, matches_banned").eq("manual", true);
  return (data ?? []).map((r) => ({ id: r.id, playerId: r.player_id, reason: r.reason, matchesBanned: r.matches_banned }));
}

export interface RegistrationRow { teamId: string; name: string; slug: string; captain: string | null; squad: number; status: string; }
export async function fetchRegistrations(): Promise<RegistrationRow[]> {
  const [{ data: ts }, { data: ps }] = await Promise.all([
    supabase.from("teams").select("id, name, slug, registration_status, captain_id").order("name"),
    supabase.from("players").select("id, team_id, display_name"),
  ]);
  const counts = new Map<string, number>();
  const nameById = new Map<string, string>();
  for (const p of ps ?? []) { if (p.team_id) counts.set(p.team_id, (counts.get(p.team_id) ?? 0) + 1); nameById.set(p.id, p.display_name); }
  return (ts ?? []).map((t) => ({
    teamId: t.id, name: t.name, slug: t.slug,
    captain: t.captain_id ? nameById.get(t.captain_id) ?? null : null,
    squad: counts.get(t.id) ?? 0, status: t.registration_status ?? "approved",
  }));
}

export interface SignupPlayer { slot: number; isCaptain: boolean; nameEn: string; nameAr: string; number: number; position: string; photoUrl: string | null; }
export interface SignupRow {
  id: string; reference: string; nameEn: string; nameAr: string; phone: string; email: string;
  status: string; message: string | null; createdAt: string; players: SignupPlayer[];
}
/** Public team sign-ups (team_registrations) for the organizer review screen. Photos are
 *  in a private bucket, so each is handed back as a short-lived signed URL. */
export async function fetchTeamRegistrations(): Promise<SignupRow[]> {
  const { data } = await supabase
    .from("team_registrations")
    .select("id, reference, name_en, name_ar, phone, email, status, message, created_at, team_registration_players(slot, is_captain, name_en, name_ar, shirt_number, position, photo_path)")
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as Array<Record<string, unknown> & { team_registration_players?: Array<Record<string, unknown>> }>;
  const paths = rows.flatMap((r) => (r.team_registration_players ?? []).map((p) => p.photo_path as string));
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data: urls } = await supabase.storage.from("player-photos").createSignedUrls(paths, 3600);
    for (const u of urls ?? []) if (u.signedUrl && u.path) signed.set(u.path, u.signedUrl);
  }
  return rows.map((r) => ({
    id: r.id as string, reference: r.reference as string, nameEn: r.name_en as string, nameAr: r.name_ar as string,
    phone: r.phone as string, email: r.email as string, status: r.status as string,
    message: (r.message as string) ?? null, createdAt: r.created_at as string,
    players: (r.team_registration_players ?? [])
      .slice().sort((a, b) => (a.slot as number) - (b.slot as number))
      .map((p) => ({
        slot: p.slot as number, isCaptain: p.is_captain as boolean, nameEn: p.name_en as string, nameAr: p.name_ar as string,
        number: p.shirt_number as number, position: p.position as string, photoUrl: signed.get(p.photo_path as string) ?? null,
      })),
  }));
}

export interface SponsorRow { slot: string; name: string; logo: string | null; }
export async function fetchSponsors(): Promise<SponsorRow[]> {
  const { data } = await supabase.from("sponsors").select("slot, name, logo");
  return (data ?? []).map((r) => ({ slot: r.slot, name: r.name, logo: r.logo }));
}

export interface AlertRow { id: string; message: string; createdAt: string; }
export async function fetchAlerts(): Promise<AlertRow[]> {
  const { data } = await supabase.from("alerts").select("id, message, created_at").order("created_at", { ascending: false }).limit(30);
  return (data ?? []).map((r) => ({ id: r.id, message: r.message, createdAt: r.created_at }));
}

export interface FixtureRow {
  match: Match & { officialId?: string | null };
  home: Team;
  away: Team;
  conflict: boolean;
}

export async function fetchFixtures(): Promise<FixtureRow[]> {
  const [{ data: ms }, { data: ts }] = await Promise.all([
    supabase.from("matches").select("*").order("kickoff"),
    supabase.from("teams").select("*"),
  ]);
  const byId = new Map((ts ?? []).map(mapTeam).map((t) => [t.id, t]));
  const matches = (ms ?? []).map(mapMatch);
  const conflicts = new Set<string>();
  for (let i = 0; i < matches.length; i++)
    for (let j = i + 1; j < matches.length; j++) {
      const a = matches[i], b = matches[j];
      if (new Date(a.kickoff).getTime() !== new Date(b.kickoff).getTime()) continue;
      const sharesTeam = a.homeTeamId === b.homeTeamId || a.homeTeamId === b.awayTeamId || a.awayTeamId === b.homeTeamId || a.awayTeamId === b.awayTeamId;
      if (sharesTeam || (a.pitch && a.pitch === b.pitch) || (a.officialId && a.officialId === b.officialId)) { conflicts.add(a.id); conflicts.add(b.id); }
    }
  return matches
    .filter((m) => byId.has(m.homeTeamId) && byId.has(m.awayTeamId))
    .map((m) => ({ match: m, home: byId.get(m.homeTeamId)!, away: byId.get(m.awayTeamId)!, conflict: conflicts.has(m.id) }));
}

export async function fetchArticles(): Promise<Article[]> {
  const { data } = await supabase.from("articles").select("*").order("publish_time", { ascending: false });
  return (data ?? []).map(mapArticle);
}
export async function fetchArticle(id: string): Promise<Article | null> {
  const { data } = await supabase.from("articles").select("*").eq("id", id).single();
  return data ? mapArticle(data) : null;
}

export async function fetchTeamsWithCounts(): Promise<{ team: Team; squadSize: number }[]> {
  const [{ data: ts }, { data: ps }] = await Promise.all([
    supabase.from("teams").select("*").order("group_label"),
    supabase.from("players").select("id, team_id"),
  ]);
  const counts = new Map<string, number>();
  for (const p of ps ?? []) counts.set(p.team_id, (counts.get(p.team_id) ?? 0) + 1);
  return (ts ?? []).map(mapTeam).map((t) => ({ team: t, squadSize: counts.get(t.id) ?? 0 }));
}

export interface DisciplineRow {
  playerId: string; playerName: string; teamName: string; yellows: number; reds: number; suspendedNext: boolean;
}
export async function fetchDiscipline(): Promise<DisciplineRow[]> {
  const [{ data: evs }, { data: ps }, { data: ts }] = await Promise.all([
    supabase.from("match_events").select("type, player_id, cancelled").in("type", ["yellow_card", "red_card", "second_yellow"]),
    supabase.from("players").select("id, display_name, team_id"),
    supabase.from("teams").select("id, name"),
  ]);
  const teamName = new Map((ts ?? []).map((t) => [t.id, t.name as string]));
  const playerMap = new Map((ps ?? []).map((p) => [p.id, p]));
  const agg = new Map<string, { y: number; r: number }>();
  for (const e of evs ?? []) {
    if (e.cancelled || !e.player_id) continue;
    const a = agg.get(e.player_id) ?? { y: 0, r: 0 };
    if (e.type === "red_card") a.r++; else a.y++;
    agg.set(e.player_id, a);
  }
  const rows: DisciplineRow[] = [];
  for (const [pid, a] of agg) {
    const p = playerMap.get(pid);
    if (!p) continue;
    rows.push({ playerId: pid, playerName: p.display_name, teamName: teamName.get(p.team_id) ?? "", yellows: a.y, reds: a.r, suspendedNext: a.r > 0 || a.y >= 2 });
  }
  return rows.sort((x, y) => Number(y.suspendedNext) - Number(x.suspendedNext) || y.reds - x.reds || y.yellows - x.yellows);
}

export async function fetchOverview() {
  const { data: ms } = await supabase.from("matches").select("id, status, official_id, kickoff");
  const matches = ms ?? [];
  const now = new Date();
  const isToday = (iso: string) => { const dt = new Date(iso); return dt.getFullYear() === now.getFullYear() && dt.getMonth() === now.getMonth() && dt.getDate() === now.getDate(); };
  const [{ count: draftNews }, discipline] = await Promise.all([
    supabase.from("articles").select("id", { count: "exact", head: true }).in("status", ["draft", "scheduled"]),
    fetchDiscipline(),
  ]);
  return {
    live: matches.filter((m) => m.status === "live").length,
    todayScheduled: matches.filter((m) => m.status === "scheduled" && isToday(m.kickoff)).length,
    unassigned: matches.filter((m) => !m.official_id && m.status === "scheduled").length,
    draftNews: draftNews ?? 0,
    suspensions: discipline.filter((dd) => dd.suspendedNext).length,
  };
}
