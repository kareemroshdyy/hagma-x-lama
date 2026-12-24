import { NavLink } from "react-router-dom";
import { useLang } from "@/lib/i18n";

const NAV = [
  { to: "/", label: "Home", end: true, icon: IconHome },
  { to: "/matches", label: "Matches", icon: IconBall },
  { to: "/table", label: "Table", icon: IconTable },
  { to: "/stats", label: "Stats", icon: IconStats },
  { to: "/news", label: "News", icon: IconNews },
  { to: "/play", label: "Play", icon: IconPlay },
];

export function BottomNav() {
  const { t } = useLang();
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <nav aria-label="Main" className="hx-nav hx-inner">
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} end={item.end}>
              <Icon />
              {t(item.label)}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}

function IconHome() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <path d="M3 11l9-8 9 8v10h-6v-7H9v7H3z" />
    </svg>
  );
}
function IconBall() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <circle cx="12" cy="12" r="9" /><path d="M12 8l4 3-1.5 4.5h-5L8 11z" />
    </svg>
  );
}
function IconTable() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <path d="M3 5h18M3 12h18M3 19h18" />
    </svg>
  );
}
function IconStats() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <path d="M5 21V11M12 21V4M19 21v-7" />
    </svg>
  );
}
function IconNews() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <path d="M4 5h13v14H4zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7M7 17h4" />
    </svg>
  );
}
function IconPlay() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <path d="M12 3l2.6 6 6.4.5-5 4.2 1.6 6.3L12 16.5 6.4 20 8 13.7 3 9.5 9.4 9z" />
    </svg>
  );
}
