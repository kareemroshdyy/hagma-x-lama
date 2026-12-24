export type AppRole =
  | "fan"
  | "match_official"
  | "stats_tracker"
  | "news_editor"
  | "organizer"
  | "owner";

export const ROLE_LABEL: Record<AppRole, string> = {
  fan: "Fan",
  match_official: "Match official",
  stats_tracker: "Stats tracker",
  news_editor: "News editor",
  organizer: "Organizer",
  owner: "Owner",
};

export const isStaff = (r: AppRole) => r !== "fan";
export const isOrganizer = (r: AppRole) => r === "organizer" || r === "owner";
