import { useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { useApp } from "@/lib/appmode";
import { useLang } from "@/lib/i18n";

const ICON: Record<string, ReactNode> = {
  matches: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M12 5v14M3 12h18" /></>,
  table: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  team: <><circle cx="12" cy="8" r="3.4" /><path d="M5.5 19a6.5 6.5 0 0113 0" /></>,
  play: <><circle cx="12" cy="12" r="8.5" /><path d="M10 9l5 3-5 3z" fill="currentColor" stroke="none" /></>,
  alerts: <><path d="M6 10a6 6 0 1112 0c0 4 1.5 5 1.5 5H4.5S6 14 6 10z" /><path d="M10 19a2 2 0 004 0" /></>,
};

const TABS = [
  { to: "/", end: true, icon: "matches", label: "Matches" },
  { to: "/table", icon: "table", label: "Table" },
  { to: "/my-team", icon: "team", label: "My team" },
  { to: "/play", icon: "play", label: "Play" },
  { to: "/alerts", icon: "alerts", label: "Alerts" },
];

export function AppBottomBar() {
  const { t } = useLang();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40" aria-label="App" style={{ background: "var(--panel)", borderTop: "1px solid var(--navy-line)", paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="mx-auto flex max-w-[480px] items-stretch">
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end}
            className="flex flex-1 flex-col items-center justify-center gap-1 py-2"
            style={({ isActive }) => ({ color: isActive ? "var(--orange)" : "var(--muted-on-navy)" })}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICON[tab.icon]}</svg>
            <span className="text-[11px] font-bold">{t(tab.label)}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function AppWelcome() {
  const { dataset: d } = useData();
  const { myTeam, setMyTeam, welcomed, setWelcomed } = useApp();
  const { t } = useLang();
  const [pick, setPick] = useState<string | null>(myTeam);
  const [all, setAll] = useState(false);

  if (welcomed || !d) return null;
  const teams = [...d.teams].sort((a, b) => a.name.localeCompare(b.name));
  const shown = all ? teams : teams.slice(0, 8);

  const start = () => { setMyTeam(pick); setWelcomed(true); };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col" style={{ background: "var(--ground)" }}>
      <div className="flex-1 overflow-y-auto px-5 pt-10 pb-4">
        <div className="mx-auto max-w-[440px]">
          <h1 className="m-0 font-black" style={{ fontSize: 30, lineHeight: 1.05 }}>{t("Pick your team")}</h1>
          <p className="mb-5 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Its matches come first, and it sends your alerts.")}</p>
          <div className="grid grid-cols-2 gap-2.5">
            {shown.map((tm) => {
              const on = pick === tm.slug;
              return (
                <button key={tm.id} onClick={() => setPick(tm.slug)} className="flex items-center gap-2.5 rounded-[16px] p-3 text-start"
                  style={{ background: on ? "var(--orange)" : "var(--panel)", color: on ? "var(--ink)" : "var(--text)" }}>
                  <Kit team={tm} size={28} /><span className="truncate text-sm font-bold">{tm.name}</span>
                </button>
              );
            })}
          </div>
          {!all && teams.length > shown.length && (
            <button onClick={() => setAll(true)} className="mt-3 text-sm font-bold" style={{ color: "var(--orange)" }}>{t("See all 40 teams")}</button>
          )}
        </div>
      </div>
      <div className="px-5 pb-6 pt-2" style={{ borderTop: "1px solid var(--navy-line)" }}>
        <div className="mx-auto flex max-w-[440px] items-center gap-3">
          <button onClick={() => { setWelcomed(true); }} className="px-2 py-3 text-sm font-bold" style={{ color: "var(--muted-on-navy)" }}>{t("Skip")}</button>
          <button onClick={start} disabled={!pick} className="ms-auto rounded-full px-8 py-3 text-sm font-black" style={{ background: pick ? "var(--orange)" : "var(--raised)", color: pick ? "var(--ink)" : "var(--muted-on-navy)" }}>{t("Start")}</button>
        </div>
      </div>
    </div>
  );
}
