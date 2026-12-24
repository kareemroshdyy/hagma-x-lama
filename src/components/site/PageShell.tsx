import type { ReactNode, CSSProperties } from "react";
import { Link, NavLink } from "react-router-dom";
import { asset } from "@/lib/asset";
import { useLang } from "@/lib/i18n";
import { StringLights } from "./StringLights";
import { ThemeToggle } from "./ThemeToggle";

function LangToggle() {
  const { lang, setLang } = useLang();
  const next = lang === "en" ? "ar" : "en";
  return (
    <button
      onClick={() => setLang(next)}
      aria-label={lang === "en" ? "التبديل إلى العربية" : "Switch to English"}
      className="hx-icon-btn"
      style={{ width: "auto", minWidth: 44, padding: "0 12px", borderRadius: 22, fontWeight: 800, fontSize: 14 }}
    >
      <span style={{ fontFamily: lang === "en" ? "var(--font-ar)" : "var(--font-sans)" }}>
        {lang === "en" ? "عربي" : "EN"}
      </span>
    </button>
  );
}

export type CoverColor = "orange" | "sky" | "mustard" | "cream" | "brick" | "navy" | "red";

const HEX: Record<CoverColor, string> = {
  orange: "var(--orange)", sky: "var(--sky)", mustard: "var(--mustard)",
  cream: "var(--cream)", brick: "var(--brick)", navy: "var(--navy)", red: "var(--red)",
};
const INK: Record<CoverColor, string> = {
  orange: "var(--ink)", sky: "var(--ink)", mustard: "var(--ink)",
  cream: "var(--ink)", brick: "var(--cream)", navy: "var(--paper)", red: "var(--paper)",
};

const NAV = [
  { to: "/", label: "Home", end: true },
  { to: "/matches", label: "Matches" },
  { to: "/table", label: "Table" },
  { to: "/stats", label: "Stats" },
  { to: "/news", label: "News" },
  { to: "/play", label: "Play" },
];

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
          <header
            className="relative flex items-center gap-2"
            style={{ padding: lights ? "60px 0 0" : "16px 0 0" }}
          >
            <Link to="/" aria-label="Hagma x Lama home" className="flex">
              <img src={asset("brand/logos/full-badge.svg")} alt="Hagma x Lama" width={92} height={82}
                style={{ height: 82, width: "auto", display: "block" }} />
            </Link>
            <nav className="hx-topnav" aria-label="Main" style={{ marginInlineStart: 20 }}>
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end}>{t(n.label)}</NavLink>
              ))}
            </nav>
            <div className="ms-auto flex items-center gap-2">
              <LangToggle />
              <ThemeToggle className="hx-icon-btn" />
              <Link to="/sign-in" aria-label="Staff sign in" className="hx-icon-btn">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                  <circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
                </svg>
              </Link>
            </div>
          </header>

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
