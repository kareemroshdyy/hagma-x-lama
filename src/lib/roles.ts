export type AppRole =
  | "fan"
  | "captain"
  | "match_official"
  | "stats_tracker"
  | "news_editor"
  | "organizer"
  | "owner";

export const ROLE_LABEL: Record<AppRole, string> = {
  fan: "Fan",
  captain: "Captain",
  match_official: "Match official",
  stats_tracker: "Stats tracker",
  news_editor: "News editor",
  organizer: "Organizer",
  owner: "Owner",
};

export const isStaff = (r: AppRole) => r !== "fan";
export const isOrganizer = (r: AppRole) => r === "organizer" || r === "owner";

/** Where a role lands after signing in. */
export function homeForRole(role: AppRole): string {
  if (role === "owner" || role === "organizer" || role === "news_editor") return "/dashboard";
  if (role === "match_official" || role === "stats_tracker") return "/console";
  if (role === "captain") return "/captain";
  return "/";
}
