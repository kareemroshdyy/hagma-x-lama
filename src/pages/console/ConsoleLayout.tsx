import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/roles";
import { asset } from "@/lib/asset";

export function ConsoleLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-bg text-text">
      <header className="sticky top-0 z-30 border-b-[3px] border-ink bg-surface">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-4">
          <Link to="/console" className="flex items-center gap-2">
            <img src={asset("brand/logos/icon.svg")} alt="" className="h-7 w-7" />
            <span className="text-sm font-black uppercase tracking-wide">Match console</span>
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
      </header>
      <main className="mx-auto w-full max-w-xl px-4 py-4"><Outlet /></main>
    </div>
  );
}
