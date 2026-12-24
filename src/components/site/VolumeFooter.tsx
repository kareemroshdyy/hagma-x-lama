import { asset } from "@/lib/asset";

/** The sky "لمتنا بتكبر · VOLUME 2" band plus a football/star pattern strip,
 *  sitting under the navy sheet at the foot of a page. */
export function VolumeFooter() {
  return (
    <div style={{ background: "var(--navy)" }}>
      <div style={{ background: "var(--sky)", borderTop: "3px solid var(--ink)", padding: "26px 0 0", textAlign: "center", overflow: "hidden" }}>
        <div lang="ar" dir="rtl" style={{ font: "900 clamp(40px, 15vw, 58px)/1.3 var(--font-ar)", color: "var(--ink)", whiteSpace: "nowrap" }}>
          لمتنا بتكبر
        </div>
        <div dir="ltr" style={{ font: "900 26px/30px var(--font-sans)", color: "var(--brick)", padding: "4px 0 24px", letterSpacing: "0.02em" }}>
          VOLUME 2
        </div>
      </div>
      <div aria-hidden style={{ height: 74, borderTop: "3px solid var(--ink)", borderBottom: "3px solid var(--ink)", background: `url(${asset("brand/graphics/pattern-navy.svg")}) center / 132px 132px` }} />
    </div>
  );
}
