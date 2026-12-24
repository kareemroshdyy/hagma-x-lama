"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AppRole } from "@/lib/roles";
import { isOrganizer } from "@/lib/roles";

export function DashNav({ role }: { role: AppRole }) {
  const pathname = usePathname();
  const items = [
    { href: "/dashboard", label: "Overview", organizerOnly: false },
    { href: "/dashboard/fixtures", label: "Fixtures", organizerOnly: true },
    { href: "/dashboard/results", label: "Results", organizerOnly: true },
    { href: "/dashboard/teams", label: "Teams", organizerOnly: true },
    { href: "/dashboard/discipline", label: "Discipline", organizerOnly: true },
    { href: "/dashboard/news", label: "News", organizerOnly: false },
  ].filter((i) => !i.organizerOnly || isOrganizer(role));

  return (
    <nav className="no-scrollbar -mb-px flex gap-1 overflow-x-auto">
      {items.map((i) => {
        const active = i.href === "/dashboard" ? pathname === i.href : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={`shrink-0 border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors ${
              active ? "border-accent text-text" : "border-transparent text-text-muted hover:text-text"
            }`}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
