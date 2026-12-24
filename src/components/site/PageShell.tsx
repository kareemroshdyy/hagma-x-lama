import type { ReactNode, CSSProperties } from "react";
import { asset } from "@/lib/asset";
import { useLang } from "@/lib/i18n";
import { StringLights } from "./StringLights";

export type CoverColor = "orange" | "sky" | "mustard" | "cream" | "brick" | "navy" | "red";

const HEX: Record<CoverColor, string> = {
  orange: "var(--orange)", sky: "var(--sky)", mustard: "var(--mustard)",
  cream: "var(--cream)", brick: "var(--brick)", navy: "var(--navy)", red: "var(--red)",
};
const INK: Record<CoverColor, string> = {
  orange: "var(--ink)", sky: "var(--ink)", mustard: "var(--ink)",
  cream: "var(--ink)", brick: "var(--cream)", navy: "var(--paper)", red: "var(--paper)",
};

export function PageShell({
  color = "orange",
  lights = false,
  title,
  eyebrow,
  cover,
  children,
  footer,
  width = "wide",
  titleBig = false,
  coverColor,
  coverInk,
}: {
  color?: CoverColor;
  lights?: boolean;
  title?: string;
  eyebrow?: ReactNode;
  cover?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: "wide" | "reading";
  titleBig?: boolean;
  coverColor?: string;
  coverInk?: string;
}) {
  const { t } = useLang();
  const style = { "--cover": coverColor ?? HEX[color], "--cover-ink": coverInk ?? INK[color] } as CSSProperties;
  const inner = `hx-inner hx-inner--${width === "reading" ? "read" : "wide"}`;
  return (
    <div className="hx-col pb-nav">
      <div className="hx-cover" style={style}>
        {lights && <StringLights />}
        <div className={inner}>
          <div style={{ height: lights ? 60 : 16 }} />
          {cover}

          {title && titleBig && (
            <h1 className="display hx-title-big" style={{ margin: "14px 0 18px", textAlign: "center", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden" }}>
              {t(title)}
            </h1>
          )}
          {title && !titleBig && (
            <div style={{ padding: "6px 0 30px" }}>
              {eyebrow && <div className="u-label" style={{ fontSize: 13, opacity: 0.85 }}>{typeof eyebrow === "string" ? t(eyebrow) : eyebrow}</div>}
              <h1 className="display hx-title" style={{ margin: 0, textTransform: "uppercase" }}>
                {t(title)}
              </h1>
            </div>
          )}
        </div>
      </div>

      <div className="hx-sheet" style={{ "--tile": `url(${asset("brand/graphics/tile-navy.svg")})` } as CSSProperties}>
        <div className={`${inner} hx-sheet-body`}>{children}</div>
      </div>

      {footer}
    </div>
  );
}

/** Section heading row with optional right-side link. */
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const { t } = useLang();
  return (
    <section className="flex flex-col gap-3" style={{ minWidth: 0 }}>
      <div className="hx-h-row">
        <h2 className="hx-h">{t(title)}</h2>
        {action && <div className="ms-auto">{action}</div>}
      </div>
      {children}
    </section>
  );
}
