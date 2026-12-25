import { asset } from "@/lib/asset";
import type { Team } from "@/lib/types";

type TeamLike = Pick<Team, "id" | "slug" | "kit">;

/** The team's real kit shirt (brand rule: the kit stands for the team next to
 *  its name everywhere). Each team wears its own kit from public/kits. */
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

/** The kit number 1..40 for a team. Uses the team's own assigned kit when set;
 *  otherwise a stable hash so every team still gets a consistent shirt. */
export function kitNumber(team: TeamLike): number {
  if (team.kit && team.kit >= 1 && team.kit <= 40) return team.kit;
  const key = team.slug || team.id || "";
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return (h % 40) + 1;
}

// Each kit ships with its OWN khayameya background pattern (same number). It
// already carries its own colours, so it is shown as-is — never recoloured.
function patternFor(team: TeamLike): string {
  return asset(`kits/pattern${String(kitNumber(team)).padStart(2, "0")}.svg`);
}

/** One clipped background panel showing the team's own kit pattern, as-is. */
function ClothPanel({ team, start, width }: { team: TeamLike; start: boolean; width: string }) {
  const edge = start ? { insetInlineStart: 0 } : { insetInlineEnd: 0 };
  const clip = start
    ? "polygon(0 0,100% 0,100% 25%,88% 25%,88% 50%,76% 50%,76% 75%,64% 75%,64% 100%,0 100%)"
    : "polygon(0 0,100% 0,100% 100%,36% 100%,36% 75%,24% 75%,24% 50%,12% 50%,12% 25%,0 25%)";
  return (
    <div className="absolute inset-y-0" style={{ ...edge, width, overflow: "hidden", clipPath: clip }}>
      <img src={patternFor(team)} alt="" className="absolute inset-0 h-full w-full" style={{ objectFit: "cover", display: "block" }} />
    </div>
  );
}

/** Laptop match header: two clipped kit-pattern panels on the left and right
 *  behind the team cards, as in LapMatch. */
export function ClothSides({ home, away }: { home: TeamLike; away: TeamLike }) {
  return (
    <div aria-hidden className="pointer-events-none">
      <ClothPanel team={home} start width="34%" />
      <ClothPanel team={away} start={false} width="34%" />
    </div>
  );
}

/** The decorative strip behind two crests (home start side, away end side), as
 *  in the WebMatch/WebHome headers. 84px tall, crest row pulled up over it. */
export function ClothStrip({ home, away }: { home: TeamLike; away: TeamLike }) {
  return (
    <div aria-hidden className="relative" style={{ height: 84, marginBottom: -48, overflow: "hidden" }}>
      <ClothPanel team={home} start width="58%" />
      <ClothPanel team={away} start={false} width="58%" />
    </div>
  );
}
