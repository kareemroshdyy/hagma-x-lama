import type { Team } from "@/lib/types";

/** Neutral placeholder crest: team initials on the team's colour.
 *  Real logos replace this in the branding phase. */
export function TeamCrest({
  team,
  size = 28,
}: {
  team: Pick<Team, "shortName" | "name" | "colors" | "logo">;
  size?: number;
}) {
  if (team.logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={team.logo}
        alt=""
        width={size}
        height={size}
        className="rounded-md object-cover shrink-0"
        style={{ width: size, height: size }}
      />
    );
  }
  const label = team.shortName?.slice(0, 3) || team.name.slice(0, 3);
  return (
    <span
      aria-hidden
      className="inline-flex items-center justify-center rounded-md font-bold shrink-0"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.34,
        background: `linear-gradient(135deg, ${team.colors.primary}, ${team.colors.secondary})`,
        color: "#fff",
        letterSpacing: "0.02em",
      }}
    >
      {label}
    </span>
  );
}
