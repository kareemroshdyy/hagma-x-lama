import type { Team } from "@/lib/types";

/** Flat round crest: the team's initial on its colour, 3px ink outline.
 *  Matches the new-look design; real logos replace it when added. */
export function TeamCrest({
  team,
  size = 28,
}: {
  team: Pick<Team, "shortName" | "name" | "colors" | "logo">;
  size?: number;
}) {
  const border = size <= 26 ? 2 : 3;
  if (team.logo) {
    return (
      <img
        src={team.logo}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size, border: `${border}px solid var(--ink)` }}
      />
    );
  }
  const label = (team.shortName || team.name).slice(0, 1).toUpperCase();
  const bg = team.colors.primary;
  return (
    <span
      aria-hidden
      className="hx-crest shrink-0"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.44),
        background: bg,
        color: readableOn(bg),
        borderWidth: border,
      }}
    >
      {label}
    </span>
  );
}

/** Pick ink or paper text for a solid background by luminance. */
function readableOn(hex: string): string {
  const h = hex.replace("#", "");
  if (h.length < 6) return "#fffef2";
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? "#1c3447" : "#fffef2";
}
