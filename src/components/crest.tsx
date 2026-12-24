import type { Team } from "@/lib/types";
import { Jersey } from "@/components/site/Jersey";

/** Team identity mark: the team's kit shirt, shown next to its name
 *  everywhere (brand rule). A real crest logo replaces it when provided. */
export function TeamCrest({
  team,
  size = 28,
}: {
  team: Pick<Team, "shortName" | "name" | "colors" | "logo">;
  size?: number;
}) {
  if (team.logo) {
    return (
      <img
        src={team.logo}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size, border: `${size <= 26 ? 2 : 3}px solid var(--ink)` }}
      />
    );
  }
  return (
    <span className="inline-flex shrink-0" style={{ width: size, height: size }}>
      <Jersey primary={team.colors.primary} secondary={team.colors.secondary} size={size} outline />
    </span>
  );
}
