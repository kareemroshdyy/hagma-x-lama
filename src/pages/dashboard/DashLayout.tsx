import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL, isOrganizer, type AppRole } from "@/lib/roles";
import { asset } from "@/lib/asset";

export function DashLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-bg text-text">
      <header className="sticky top-0 z-30 border-b-[3px] border-ink bg-surface">
        <div className="mx-auto max-w-5xl px-4">
          <div className="flex h-14 items-center justify-between">
            <Link to="/dashboard" className="flex items-center gap-2">
              <img src={asset("brand/logos/icon.svg")} alt="" className="h-7 w-7" />
              <span className="text-sm font-black uppercase tracking-wide">Organizer dashboard</span>
            </Link>
            <div className="flex items-center gap-3">
              {user && (
                <div className="text-right leading-tight">
                  <div className="text-xs font-bold">{user.displayName}</div>
                  <div className="text-[10px] text-text-muted">{ROLE_LABEL[user.role]}</div>
                </div>
              )}
              <button onClick={async () => { await signOut(); navigate("/sign-in"); }} className="rounded-full border-2 border-navy-line px-3 py-1.5 text-xs font-bold text-text hover:bg-navy-line">
                Sign out
              </button>
            </div>
          </div>
          <DashNav role={user?.role ?? "fan"} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-5"><Outlet /></main>
    </div>
  );
}

function DashNav({ role }: { role: AppRole }) {
  const items = [
    { to: "/dashboard", label: "Overview", end: true, orgOnly: false },
    { to: "/dashboard/fixtures", label: "Fixtures", orgOnly: true },
    { to: "/dashboard/results", label: "Results", orgOnly: true },
    { to: "/dashboard/teams", label: "Teams", orgOnly: true },
    { to: "/dashboard/discipline", label: "Discipline", orgOnly: true },
    { to: "/dashboard/news", label: "News", orgOnly: false },
  ].filter((i) => !i.orgOnly || isOrganizer(role));
  return (
    <nav className="no-scrollbar -mb-[3px] flex gap-1 overflow-x-auto">
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) =>
          `shrink-0 border-b-[3px] px-3 py-2.5 text-sm font-bold ${isActive ? "border-orange text-accent" : "border-transparent text-text-muted hover:text-text"}`}>
          {i.label}
        </NavLink>
      ))}
    </nav>
  );
}
