// Authentication helpers for Server Components and actions.
import { redirect } from "next/navigation";
import { createServerClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/env";
import type { AppRole } from "./roles";

export interface SessionUser {
  id: string;
  email: string | null;
  displayName: string;
  role: AppRole;
  followedTeamIds: string[];
}

/** The signed-in user + their profile, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (!isSupabaseConfigured) return null;
  const sb = await createServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;

  const { data: profile } = await sb
    .from("profiles")
    .select("display_name, role, followed_team_ids")
    .eq("id", user.id)
    .single();

  return {
    id: user.id,
    email: user.email ?? null,
    displayName: profile?.display_name ?? user.email?.split("@")[0] ?? "User",
    role: (profile?.role as AppRole) ?? "fan",
    followedTeamIds: profile?.followed_team_ids ?? [],
  };
}

/** Require one of the given roles, else redirect to sign-in. */
export async function requireRole(roles: AppRole[]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");
  if (!roles.includes(user.role)) redirect("/sign-in?denied=1");
  return user;
}

/** Where a role lands after signing in. */
export function homeForRole(role: AppRole): string {
  if (role === "owner" || role === "organizer" || role === "news_editor")
    return "/dashboard";
  if (role === "match_official" || role === "stats_tracker") return "/console";
  return "/";
}
