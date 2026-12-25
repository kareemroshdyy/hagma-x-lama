import { asset } from "@/lib/asset";
import type { Team } from "@/lib/types";

type TeamLike = Pick<Team, "id" | "slug">;

// Dominant body colour of each shipped kit SVG (extracted from the torso path),
// so a team's cloth can be recoloured to match the exact shirt it wears.
const KIT_COLORS: Record<number, string> = {
  1: "#a81f27", 2: "#a81f27", 3: "#a81f27", 4: "#c4302f", 5: "#8c2a1d", 6: "#f5edaa", 7: "#8c2a1d", 8: "#8c2a1d",
  9: "#f59c24", 10: "#f59c24", 11: "#f59c24", 12: "#f59c24", 13: "#edce51", 14: "#edce51", 15: "#edce51", 16: "#edce51",
  17: "#8c2a1d", 18: "#99bfe0", 19: "#f5edaa", 20: "#f5edaa", 21: "#fffef2", 22: "#fffef2", 23: "#fffef2", 24: "#fffef2",
  25: "#99bfe0", 26: "#99bfe0", 27: "#99bfe0", 28: "#99bfe0", 29: "#f59c24", 30: "#073f5e", 31: "#073f5e", 32: "#073f5e",
  33: "#1c3447", 34: "#1c3447", 35: "#1c3447", 36: "#1c3447", 37: "#0a7a3b", 38: "#0a7a3b", 39: "#0a7a3b", 40: "#0a7a3b",
};
function kitColor(team: TeamLike): string {
  return KIT_COLORS[kitNumber(team)] || "#0a3247";
}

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

// Only five khayameya cloths ship as assets. We take one as the base weave and
// recolour it to each team's own shirt colour with a "color" blend, so the
// backdrop keeps the woven texture but matches the kit the team actually wears.
const CLOTHS = [1, 9, 16, 17, 25];
function clothFor(team: TeamLike): string {
  const n = kitNumber(team);
  const best = CLOTHS.includes(n) ? n : CLOTHS.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
  return asset(`kits/cloth${String(best).padStart(2, "0")}.svg`);
}

/** One clipped, team-coloured khayameya panel. The cloth image carries the
 *  weave; an overlay in the team's primary colour (blend "color") tints it to
 *  match the shirt. `start` picks the left (home) or right (away) edge + clip. */
function ClothPanel({ team, start, width }: { team: TeamLike; start: boolean; width: string }) {
  const edge = start ? { insetInlineStart: 0 } : { insetInlineEnd: 0 };
  const clip = start
    ? "polygon(0 0,100% 0,100% 25%,88% 25%,88% 50%,76% 50%,76% 75%,64% 75%,64% 100%,0 100%)"
    : "polygon(0 0,100% 0,100% 100%,36% 100%,36% 75%,24% 75%,24% 50%,12% 50%,12% 25%,0 25%)";
  const tint = kitColor(team);
  return (
    <div className="absolute inset-y-0" style={{ ...edge, width, overflow: "hidden", isolation: "isolate", clipPath: clip }}>
      <img src={clothFor(team)} alt="" className="absolute" style={{ ...edge, top: "50%", transform: "translateY(-50%)", width: "100%", minWidth: 300, height: "auto", display: "block" }} />
      <div className="absolute inset-0" style={{ background: tint, mixBlendMode: "color", opacity: 0.88 }} />
      <div className="absolute inset-0" style={{ background: tint, opacity: 0.18 }} />
    </div>
  );
}

/** Laptop match header khayameya: two clipped cloth panels on the left and right
 *  behind the team cards, as in LapMatch. */
export function ClothSides({ home, away }: { home: TeamLike; away: TeamLike }) {
  return (
    <div aria-hidden className="pointer-events-none">
      <ClothPanel team={home} start width="34%" />
      <ClothPanel team={away} start={false} width="34%" />
    </div>
  );
}

/** The decorative khayameya strip behind two crests (home start side, away end
 *  side), as in the WebMatch/WebHome headers. Sits 84px tall with the crest row
 *  pulled up over it via marginBottom: -48. */
export function ClothStrip({ home, away }: { home: TeamLike; away: TeamLike }) {
  return (
    <div aria-hidden className="relative" style={{ height: 84, marginBottom: -48, overflow: "hidden" }}>
      <ClothPanel team={home} start width="58%" />
      <ClothPanel team={away} start={false} width="58%" />
    </div>
  );
}
