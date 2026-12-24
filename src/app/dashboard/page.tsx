import Link from "next/link";
import { fetchOverview } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";

export default async function DashboardOverview() {
  const o = await fetchOverview();

  const cards = [
    { label: "Live now", value: o.live, href: "/dashboard/results", tone: o.live > 0 ? "live" : "muted" },
    { label: "Today's fixtures", value: o.todayScheduled, href: "/dashboard/fixtures" },
    { label: "Without an official", value: o.unassigned, href: "/dashboard/fixtures", tone: o.unassigned > 0 ? "warn" : "muted" },
    { label: "Active suspensions", value: o.suspensions, href: "/dashboard/discipline", tone: o.suspensions > 0 ? "warn" : "muted" },
    { label: "News in drafts", value: o.draftNews, href: "/dashboard/news" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">What needs attention</h1>
        <p className="mt-1 text-sm text-text-muted">A snapshot of the tournament today.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="rounded-[var(--radius)] border border-border bg-surface p-4 hover:bg-surface-2/60"
          >
            <div
              className={`text-3xl font-extrabold tnum ${
                c.tone === "warn" ? "text-warn" : c.tone === "live" ? "text-live" : "text-text"
              }`}
            >
              {c.value}
            </div>
            <div className="mt-1 text-xs text-text-muted">{c.label}</div>
          </Link>
        ))}
      </div>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Quick actions</h2>
        <div className="flex flex-wrap gap-2">
          <Action href="/dashboard/fixtures" label="Assign officials" />
          <Action href="/dashboard/news/new" label="Write news" />
          <Action href="/dashboard/results" label="Correct a result" />
          <Action href="/dashboard/discipline" label="Review discipline" />
        </div>
      </section>
    </div>
  );
}

function Action({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="rounded-md border border-line-strong bg-surface-2 px-3.5 py-2 text-sm font-semibold hover:text-accent">
      {label}
    </Link>
  );
}
