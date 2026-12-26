import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { DataProvider } from "@/components/DataProvider";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL, isOrganizer, type AppRole } from "@/lib/roles";

const NAV: { to: string; label: string; end?: boolean; orgOnly?: boolean }[] = [
  { to: "/dashboard", label: "Today", end: true },
  { to: "/dashboard/schedule", label: "Schedule", orgOnly: true },
  { to: "/dashboard/fixtures", label: "Fixtures", orgOnly: true },
  { to: "/dashboard/results", label: "Results", orgOnly: true },
  { to: "/dashboard/registrations", label: "Registrations", orgOnly: true },
  { to: "/dashboard/signups", label: "Sign-ups", orgOnly: true },
  { to: "/dashboard/teams", label: "Teams", orgOnly: true },
  { to: "/dashboard/squad", label: "Squads", orgOnly: true },
  { to: "/dashboard/draw", label: "Draw", orgOnly: true },
  { to: "/dashboard/news", label: "News" },
  { to: "/dashboard/discipline", label: "Discipline", orgOnly: true },
  { to: "/dashboard/alerts", label: "Alerts", orgOnly: true },
  { to: "/dashboard/sponsors", label: "Sponsors", orgOnly: true },
  { to: "/dashboard/import", label: "Import", orgOnly: true },
  { to: "/dashboard/reports", label: "Reports", orgOnly: true },
  { to: "/dashboard/accounts", label: "Accounts", orgOnly: true },
  { to: "/dashboard/settings", label: "Settings", orgOnly: true },
  { to: "/dashboard/audit", label: "Audit log", orgOnly: true },
];

export function DashLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const items = NAV.filter((i) => !i.orgOnly || isOrganizer((user?.role ?? "fan") as AppRole));

  return (
    <div className="min-h-screen" style={{ background: "var(--ground)", color: "var(--text)" }}>
      <header className="sticky top-0 z-30" style={{ background: "var(--orange)" }}>
        <div className="mx-auto flex h-14 max-w-[1120px] items-center gap-3 px-4">
          <Link to="/dashboard" className="text-sm font-black" style={{ color: "var(--ink)" }}>Organizer dashboard</Link>
          <Link to="/" className="rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: "rgba(28,52,71,.14)", color: "var(--ink)" }}>See the site</Link>
          <div className="ms-auto flex items-center gap-3">
            {user && <span className="text-xs font-bold" style={{ color: "var(--ink)" }}>{user.displayName}, {ROLE_LABEL[user.role]}</span>}
            <button onClick={async () => { await signOut(); navigate("/sign-in"); }} className="rounded-full px-3 py-1.5 text-xs font-bold" style={{ background: "var(--ink)", color: "var(--text)" }}>Sign out</button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1120px] gap-4 px-4 py-4 sm:grid-cols-[210px_1fr]">
        <aside className="sm:sticky sm:top-[72px] sm:self-start sm:rounded-[18px] sm:bg-[var(--panel)] sm:p-2">
          <nav className="no-scrollbar flex gap-1 overflow-x-auto sm:flex-col sm:overflow-visible" aria-label="Dashboard">
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end}
                className="shrink-0 rounded-[12px] px-3 py-2 text-sm font-bold sm:shrink"
                style={({ isActive }) => ({ background: isActive ? "var(--raised)" : "transparent", color: isActive ? "var(--orange)" : "var(--muted-on-navy)" })}>
                {i.label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <main className="min-w-0"><DataProvider><Outlet /></DataProvider></main>
      </div>
    </div>
  );
}
