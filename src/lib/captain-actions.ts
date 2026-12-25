import { supabase } from "@/lib/supabase";

type Result = { ok: boolean; error?: string };

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 50) || "player";
}

export interface PlayerInput { displayName: string; shirtNumber: number | null; position: string }

/** A captain's own-team writes. RLS limits them to their team (public.my_team()). */
export async function addPlayer(teamId: string, input: PlayerInput): Promise<Result & { id?: string }> {
  if (!input.displayName.trim()) return { ok: false, error: "Enter a player name." };
  const slug = `${slugify(input.displayName)}-${Math.random().toString(36).slice(2, 6)}`;
  const { data, error } = await supabase.from("players").insert({
    team_id: teamId, display_name: input.displayName.trim(), slug,
    position: input.position, shirt_number: input.shirtNumber, public_profile: true,
  }).select("id").single();
  return error ? { ok: false, error: error.message } : { ok: true, id: data.id };
}

export async function updatePlayer(id: string, input: PlayerInput): Promise<Result> {
  const { error } = await supabase.from("players").update({
    display_name: input.displayName.trim(), position: input.position, shirt_number: input.shirtNumber,
  }).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function removePlayer(id: string): Promise<Result> {
  const { error } = await supabase.from("players").delete().eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function setTeamCaptain(teamId: string, playerId: string | null): Promise<Result> {
  const { error } = await supabase.from("teams").update({ captain_id: playerId }).eq("id", teamId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function submitRegistration(teamId: string): Promise<Result> {
  const { error } = await supabase.from("teams").update({ registration_status: "pending" }).eq("id", teamId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export interface CaptainTeam {
  id: string; name: string; shortName: string; slug: string; captainId: string | null; status: string;
  players: { id: string; displayName: string; shirtNumber: number | null; position: string }[];
}

export async function fetchCaptainTeam(teamId: string): Promise<CaptainTeam | null> {
  const [{ data: t }, { data: ps }] = await Promise.all([
    supabase.from("teams").select("id, name, short_name, slug, captain_id, registration_status").eq("id", teamId).single(),
    supabase.from("players").select("id, display_name, shirt_number, position").eq("team_id", teamId).order("shirt_number"),
  ]);
  if (!t) return null;
  return {
    id: t.id, name: t.name, shortName: t.short_name, slug: t.slug, captainId: t.captain_id, status: t.registration_status ?? "approved",
    players: (ps ?? []).map((p) => ({ id: p.id, displayName: p.display_name, shirtNumber: p.shirt_number, position: p.position })),
  };
}
