import { asset } from "@/lib/asset";
import type { Team } from "@/lib/types";

type TeamLike = Pick<Team, "id" | "slug">;

/** The team's real kit shirt (brand rule: the kit stands for the team next to
 *  its name everywhere). Each team maps to a stable kit from public/kits. */
export function Kit({ team, size = 26 }: { team: TeamLike; size?: number }) {
  const n = kitNumber(team);
  return (
    <img
      src={asset(`kits/kit${String(n).padStart(2, "0")}.svg`)}
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size, flex: "none", display: "block", filter: "drop-shadow(0 0 1px #d9e8f1)" }}
    />
  );
}

/** Stable kit number 1..40 for a team. */
export function kitNumber(team: TeamLike): number {
  const key = team.slug || team.id || "";
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return (h % 40) + 1;
}

const CLOTHS = ["01", "09", "16", "17", "25"];
/** A stable cloth-texture asset for a team (used as a backdrop flourish). */
export function clothFor(team: TeamLike): string {
  return asset(`kits/cloth${CLOTHS[kitNumber(team) % CLOTHS.length]}.svg`);
}
