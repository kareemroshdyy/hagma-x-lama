import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { asset } from "@/lib/asset";
import { HeaderSearch } from "@/components/site/HeaderSearch";
import { useLang } from "@/lib/i18n";

const NAV = [
  { to: "/matches", label: "Matches" },
  { to: "/table", label: "Table" },
  { to: "/bracket", label: "Knockouts" },
  { to: "/stats", label: "Stats" },
  { to: "/news", label: "News" },
  { to: "/play", label: "Play" },
  { to: "/register", label: "Register" },
];

const MENU = [
  { to: "/matches", label: "Matches" },
  { to: "/table", label: "Table" },
  { to: "/bracket", label: "Knockouts" },
  { to: "/stats", label: "Player stats" },
  { to: "/insights", label: "Insights" },
  { to: "/news", label: "News" },
  { to: "/play", label: "Fan games" },
  { to: "/awards", label: "Awards" },
  { to: "/register", label: "Register your team" },
];

export function TopBar({ app = false }: { app?: boolean }) {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40" style={{ background: "var(--orange)" }}>
        <div className="mx-auto flex items-center gap-x-3" style={{ maxWidth: 1280, padding: "6px 8px 6px 14px" }}>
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

          <HeaderSearch />

          <div className="hidden items-center gap-3 lg:flex">
            <button onClick={() => setLang(lang === "en" ? "ar" : "en")} style={{ color: "var(--ink)", fontWeight: 700, fontFamily: lang === "en" ? "var(--font-ar)" : "var(--font-sans)" }}>{lang === "en" ? "عربي" : "EN"}</button>
            <Link to="/sign-in" className="whitespace-nowrap rounded-full px-5 py-2 text-sm font-bold" style={{ background: "var(--ink)", color: "var(--text)" }}>{t("Sign in")}</Link>
          </div>

          {/* Mobile controls */}
          <button onClick={() => setLang(lang === "en" ? "ar" : "en")} className="lg:hidden" style={{ color: "var(--ink)", fontWeight: 700, padding: "11px 8px", fontFamily: lang === "en" ? "var(--font-ar)" : "var(--font-sans)" }}>{lang === "en" ? "عربي" : "EN"}</button>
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
  return (
    <div className="fixed inset-0 z-50 flex flex-col lg:hidden" style={{ background: "var(--ground)", color: "var(--text)" }}>
      <header className="flex items-center" style={{ background: "var(--orange)", padding: "6px 8px 6px 14px" }}>
        <Link to="/" onClick={onClose} aria-label="Hagma x Lama home" className="me-auto">
          <img src={asset("brand/logos/main-logo.webp")} alt="Hagma x Lama" style={{ height: 48, width: "auto", display: "block" }} />
        </Link>
        <button onClick={() => setLang(lang === "en" ? "ar" : "en")} style={{ color: "var(--ink)", fontWeight: 700, padding: "11px 8px", fontFamily: lang === "en" ? "var(--font-ar)" : "var(--font-sans)" }}>{lang === "en" ? "عربي" : "English"}</button>
        <Link to="/search" onClick={onClose} aria-label={t("Search")} className="grid h-11 w-11 place-items-center" style={{ color: "var(--ink)" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></svg>
        </Link>
        <button onClick={onClose} aria-label={t("Close")} className="grid h-11 w-11 place-items-center" style={{ color: "var(--ink)" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M5 5l14 14M19 5L5 19" /></svg>
        </button>
      </header>

      <nav className="no-scrollbar flex-1 overflow-y-auto" style={{ padding: "8px 20px 24px" }} aria-label={t("Menu")}>
        <ul className="m-0 list-none p-0">
          {MENU.map((it) => (
            <li key={it.to}>
              <Link to={it.to} onClick={onClose} className="flex items-center" style={{ minHeight: 64, borderBottom: "1px solid var(--navy-line)", color: "var(--text)", fontWeight: 900, fontSize: 26 }}>
                {t(it.label)}
                <span className="ms-auto" style={{ color: "var(--orange)" }}>
                  <svg className="rtl:-scale-x-100" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ display: "block" }}><path d="M9 5l7 7-7 7" /></svg>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <section className="mt-5 flex items-center gap-3 rounded-[20px] p-4" style={{ background: "var(--cream)", color: "var(--ink)" }}>
          <img src={asset("brand/logos/full-badge.svg")} alt="" style={{ width: 62, height: 56 }} />
          <div className="flex-1 text-sm font-semibold leading-snug">{t("Get goal alerts for your team.")}</div>
          <Link to="/help" onClick={onClose} className="whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-bold" style={{ background: "var(--ink)", color: "var(--text)" }}>{t("Add the app")}</Link>
        </section>

        <Link to="/sign-in" onClick={onClose} className="mt-4 block rounded-full py-4 text-center text-base font-black" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Sign in")}</Link>
      </nav>
    </div>
  );
}
