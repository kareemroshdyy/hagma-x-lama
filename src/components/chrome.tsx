"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/", label: "Home", icon: IconHome },
  { href: "/matches", label: "Matches", icon: IconBall },
  { href: "/table", label: "Table", icon: IconTable },
  { href: "/stats", label: "Stats", icon: IconStats },
  { href: "/play", label: "Play", icon: IconPlay },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg-elevated/95 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Primary"
    >
      <ul className="mx-auto flex max-w-2xl items-stretch justify-around">
        {NAV.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? "text-accent" : "text-text-faint hover:text-text-muted"
                }`}
              >
                <Icon active={active} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function TopBar() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg-elevated/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
        <Link href="/" className="flex items-center" aria-label="Hagma x Lama — home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logos/lockup-on-dark.svg"
            alt="Hagma x Lama"
            className="logo-dark h-8 w-auto"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logos/lockup-on-light.svg"
            alt="Hagma x Lama"
            className="logo-light h-8 w-auto"
          />
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/news"
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-muted hover:bg-surface-2"
          >
            News
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  useEffect(() => {
    const stored = localStorage.getItem("hxl-theme") as "dark" | "light" | null;
    if (stored) {
      setTheme(stored);
      document.documentElement.setAttribute("data-theme", stored);
    }
  }, []);
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("hxl-theme", next);
  };
  return (
    <button
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      className="rounded-lg p-2 text-text-muted hover:bg-surface-2"
    >
      {theme === "dark" ? <IconSun /> : <IconMoon />}
    </button>
  );
}

// --- icons ------------------------------------------------------------------
type IconProps = { active?: boolean };
const s = (active?: boolean) => (active ? 2.2 : 1.8);

function IconHome({ active }: IconProps) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M3 10.5 12 3l9 7.5" stroke="currentColor" strokeWidth={s(active)} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 9.5V20h14V9.5" stroke="currentColor" strokeWidth={s(active)} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconBall({ active }: IconProps) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth={s(active)} />
      <path d="M12 7.5l3.2 2.3-1.2 3.7h-4L8.8 9.8 12 7.5z" stroke="currentColor" strokeWidth={s(active)} strokeLinejoin="round" />
    </svg>
  );
}
function IconTable({ active }: IconProps) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth={s(active)} />
      <path d="M3.5 9.5h17M3.5 14.5h17M9 4.5v15" stroke="currentColor" strokeWidth={s(active)} />
    </svg>
  );
}
function IconStats({ active }: IconProps) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M5 19V10M12 19V5M19 19v-6" stroke="currentColor" strokeWidth={s(active) + 0.4} strokeLinecap="round" />
    </svg>
  );
}
function IconPlay({ active }: IconProps) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M7 5.5v13l11-6.5-11-6.5z" stroke="currentColor" strokeWidth={s(active)} strokeLinejoin="round" fill={active ? "currentColor" : "none"} />
    </svg>
  );
}
function IconSun() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
function IconMoon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M20 14.5A8 8 0 019.5 4 7 7 0 1020 14.5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}
