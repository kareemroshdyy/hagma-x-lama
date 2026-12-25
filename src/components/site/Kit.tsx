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

// Only these khayameya cloths ship as assets (same patterns as the matching
// kits). Each team's cloth is derived from its shirt so the backdrop matches the
// kit: the exact cloth when it exists, otherwise the nearest of the five.
const CLOTHS = [1, 9, 16, 17, 25];
function clothFor(team: TeamLike): string {
  const n = kitNumber(team);
  const best = CLOTHS.includes(n) ? n : CLOTHS.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
  return asset(`kits/cloth${String(best).padStart(2, "0")}.svg`);
}

/** Laptop match header khayameya: two clipped cloth panels on the left and right
 *  behind the team cards, as in LapMatch. */
export function ClothSides({ home, away }: { home: TeamLike; away: TeamLike }) {
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-y-0" style={{ insetInlineStart: 0, width: "34%", overflow: "hidden", clipPath: "polygon(0 0,100% 0,100% 25%,88% 25%,88% 50%,76% 50%,76% 75%,64% 75%,64% 100%,0 100%)" }}>
        <img src={clothFor(home)} alt="" className="absolute" style={{ insetInlineStart: 0, top: "50%", transform: "translateY(-50%)", width: "100%", minWidth: 300, height: "auto", display: "block" }} />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-y-0" style={{ insetInlineEnd: 0, width: "34%", overflow: "hidden", clipPath: "polygon(0 0,100% 0,100% 100%,36% 100%,36% 75%,24% 75%,24% 50%,12% 50%,12% 25%,0 25%)" }}>
        <img src={clothFor(away)} alt="" className="absolute" style={{ insetInlineEnd: 0, top: "50%", transform: "translateY(-50%)", width: "100%", minWidth: 300, height: "auto", display: "block" }} />
      </div>
    </>
  );
}

/** The decorative khayameya strip behind two crests (home start side, away end
 *  side), as in the WebMatch/WebHome headers. Sits 84px tall with the crest row
 *  pulled up over it via marginBottom: -48. */
export function ClothStrip({ home, away }: { home: TeamLike; away: TeamLike }) {
  return (
    <div aria-hidden className="relative" style={{ height: 84, marginBottom: -48, overflow: "hidden" }}>
      <div className="absolute inset-y-0" style={{ insetInlineStart: 0, width: "58%", overflow: "hidden", clipPath: "polygon(0 0,100% 0,100% 25%,88% 25%,88% 50%,76% 50%,76% 75%,64% 75%,64% 100%,0 100%)" }}>
        <img src={clothFor(home)} alt="" className="absolute" style={{ insetInlineStart: 0, top: "50%", transform: "translateY(-50%)", width: "100%", minWidth: 300, height: "auto", display: "block" }} />
      </div>
      <div className="absolute inset-y-0" style={{ insetInlineEnd: 0, width: "58%", overflow: "hidden", clipPath: "polygon(0 0,100% 0,100% 100%,36% 100%,36% 75%,24% 75%,24% 50%,12% 50%,12% 25%,0 25%)" }}>
        <img src={clothFor(away)} alt="" className="absolute" style={{ insetInlineEnd: 0, top: "50%", transform: "translateY(-50%)", width: "100%", minWidth: 300, height: "auto", display: "block" }} />
      </div>
    </div>
  );
}
