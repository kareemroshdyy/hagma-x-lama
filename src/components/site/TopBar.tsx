import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { asset } from "@/lib/asset";
import { useLang } from "@/lib/i18n";

const NAV = [
  { to: "/matches", label: "Matches" },
  { to: "/table", label: "Table" },
  { to: "/bracket", label: "Knockouts" },
  { to: "/stats", label: "Stats" },
  { to: "/news", label: "News" },
  { to: "/play", label: "Play" },
];

const DRAWER = [{ to: "/", label: "Home", end: true }, ...NAV, { to: "/account", label: "Account" }];

export function TopBar({ app = false }: { app?: boolean }) {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40" style={{ background: "var(--orange)" }}>
        <div className="mx-auto flex items-center" style={{ maxWidth: 1280, padding: "6px 8px 6px 14px" }}>
          <Link to="/" aria-label="Hagma x Lama home" className="me-auto flex lg:me-6">
            <img src={asset("brand/logos/main-logo.webp")} alt="Hagma x Lama" style={{ height: 56, width: "auto", display: "block" }} />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to}
                className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-bold ${isActive ? "" : "hover:opacity-80"}`}
                style={({ isActive }) => isActive ? { background: "var(--ink)", color: "var(--text)" } : { color: "var(--ink)" }}>
                {t(n.label)}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex" style={{ marginInlineStart: "auto" }}>
            <Link to="/search" className="flex items-center gap-2 rounded-full px-4" style={{ height: 40, background: "var(--panel)", color: "var(--muted-on-navy)", minWidth: 220 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></svg>
              <span className="text-sm">{t("Team or player")}</span>
            </Link>
            <button onClick={() => setLang(lang === "en" ? "ar" : "en")} style={{ color: "var(--ink)", fontWeight: 700, fontFamily: lang === "en" ? "var(--font-ar)" : "var(--font-sans)" }}>{lang === "en" ? "عربي" : "EN"}</button>
            <Link to="/sign-in" className="rounded-full px-5 py-2 text-sm font-bold" style={{ background: "var(--ink)", color: "var(--text)" }}>{t("Sign in")}</Link>
          </div>

          {/* Mobile controls */}
          <button onClick={() => setLang(lang === "en" ? "ar" : "en")} className="lg:hidden" style={{ color: "var(--ink)", fontWeight: 700, padding: "11px 8px", fontFamily: lang === "en" ? "var(--font-ar)" : "var(--font-sans)" }}>{lang === "en" ? "عربي" : "EN"}</button>
          <Link to="/search" aria-label={t("Search")} className="grid h-11 w-11 place-items-center lg:hidden" style={{ color: "var(--ink)" }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></svg>
          </Link>
          {!app && (
            <button onClick={() => setOpen(true)} aria-label={t("Open menu")} className="grid h-11 w-11 place-items-center lg:hidden" style={{ color: "var(--ink)" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
          )}
        </div>
      </header>

      {open && <MenuDrawer onClose={() => setOpen(false)} />}
    </>
  );
}

function MenuDrawer({ onClose }: { onClose: () => void }) {
  const { lang, setLang, t } = useLang();
  const loc = useLocation();
  return (
    <div className="fixed inset-0 z-50 flex justify-end lg:hidden" style={{ background: "rgba(0,0,0,.5)" }} onClick={onClose}>
      <div className="flex h-full w-[86%] max-w-[360px] flex-col gap-1 overflow-y-auto p-4" style={{ background: "var(--panel)", borderInlineStart: "1px solid var(--navy-line)" }} onClick={(e) => e.stopPropagation()}>
        <div className="mb-2 flex items-center">
          <img src={asset("brand/logos/main-logo.webp")} alt="Hagma x Lama" style={{ height: 48, width: "auto" }} />
          <button onClick={onClose} aria-label="Close menu" className="ms-auto grid h-11 w-11 place-items-center text-text">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {DRAWER.map((s) => {
          const end = (s as { end?: boolean }).end;
          const active = end ? loc.pathname === "/" : loc.pathname.startsWith(s.to);
          return (
            <Link key={s.to} to={s.to} onClick={onClose} className="rounded-[12px] px-3 py-3 text-base font-bold"
              style={active ? { background: "var(--orange)", color: "var(--ink)" } : { color: "var(--text)" }}>{t(s.label)}</Link>
          );
        })}
        <div className="my-2" style={{ height: 1, background: "var(--navy-line)" }} />
        <button onClick={() => setLang(lang === "en" ? "ar" : "en")} className="rounded-[12px] px-3 py-3 text-start text-base font-bold text-text">{lang === "en" ? "اللغة العربية" : "English"}</button>
        <Link to="/sign-in" onClick={onClose} className="rounded-[12px] px-3 py-3 text-base font-bold" style={{ color: "var(--muted-on-navy)" }}>{t("Staff sign in")}</Link>
      </div>
    </div>
  );
}
