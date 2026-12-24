import { Link, NavLink } from "react-router-dom";
import { ThemeToggle } from "./ThemeToggle";
import { asset } from "@/lib/asset";

const NAV = [
  { to: "/matches", label: "Matches" },
  { to: "/table", label: "Table" },
  { to: "/stats", label: "Stats" },
  { to: "/news", label: "News" },
  { to: "/play", label: "Play" },
];

export function TopBar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg-elevated/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
        <Link to="/" aria-label="Hagma x Lama home" className="flex items-center">
          <img src={asset("brand/logos/lockup-on-dark.svg")} alt="Hagma x Lama" className="logo-dark h-8 w-auto" />
          <img src={asset("brand/logos/lockup-on-light.svg")} alt="Hagma x Lama" className="logo-light h-8 w-auto" />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `u-label rounded-full px-3.5 py-2 text-xs transition-colors ${
                  isActive ? "text-accent-text" : "text-text-muted hover:text-text"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/sign-in"
            className="hidden rounded-full border border-line-strong px-3.5 py-1.5 text-xs font-semibold text-text hover:bg-surface-2 sm:inline-flex"
          >
            Staff
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
