import type { ReactNode, CSSProperties } from "react";
import { Link } from "react-router-dom";
import { asset } from "@/lib/asset";
import { StringLights } from "./StringLights";
import { ThemeToggle } from "./ThemeToggle";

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
}: {
  color?: CoverColor;
  lights?: boolean;
  title?: string;
  eyebrow?: ReactNode;
  cover?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const style = { "--cover": HEX[color], "--cover-ink": INK[color] } as CSSProperties;
  return (
    <div className="hx-col pb-nav">
      <div className="hx-cover" style={style}>
        {lights && <StringLights />}
        <header
          className="relative flex items-center gap-2"
          style={{ padding: lights ? "60px 0 0" : "16px 0 0" }}
        >
          <Link to="/" aria-label="Hagma x Lama home" className="me-auto flex">
            <img src={asset("brand/logos/full-badge.svg")} alt="Hagma x Lama" width={92} height={82}
              style={{ height: 82, width: "auto", display: "block" }} />
          </Link>
          <ThemeToggle className="hx-icon-btn" />
          <Link to="/sign-in" aria-label="Staff sign in" className="hx-icon-btn">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
              <circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
            </svg>
          </Link>
        </header>

        {cover}

        {title && (
          <div style={{ padding: "18px 0 40px" }}>
            {eyebrow && <div className="u-label" style={{ fontSize: 13, opacity: 0.85 }}>{eyebrow}</div>}
            <h1 className="display" style={{ margin: 0, fontSize: 64, lineHeight: "0.9", textTransform: "uppercase" }}>
              {title}
            </h1>
          </div>
        )}
      </div>

      <div className="hx-sheet" style={{ "--tile": `url(${asset("brand/graphics/tile-navy.svg")})` } as CSSProperties}>
        {children}
      </div>

      {footer}
    </div>
  );
}

/** Section heading row with optional right-side link. */
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3" style={{ minWidth: 0 }}>
      <div className="hx-h-row">
        <h2 className="hx-h">{title}</h2>
        {action && <div className="ms-auto">{action}</div>}
      </div>
      {children}
    </section>
  );
}
