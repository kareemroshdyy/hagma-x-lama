import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageLoader } from "@/components/site/PageLoader";
import { fetchOverview } from "@/lib/dashboard-queries";

export function Overview() {
  const [o, setO] = useState<Awaited<ReturnType<typeof fetchOverview>> | null>(null);
  useEffect(() => { fetchOverview().then(setO); }, []);
  if (!o) return <PageLoader />;

  const cards = [
    { label: "Live now", value: o.live, href: "/dashboard/results", tone: o.live > 0 ? "live" : "" },
    { label: "Today's fixtures", value: o.todayScheduled, href: "/dashboard/fixtures", tone: "" },
    { label: "Without an official", value: o.unassigned, href: "/dashboard/fixtures", tone: o.unassigned > 0 ? "warn" : "" },
    { label: "Active suspensions", value: o.suspensions, href: "/dashboard/discipline", tone: o.suspensions > 0 ? "warn" : "" },
    { label: "News in drafts", value: o.draftNews, href: "/dashboard/news", tone: "" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-3xl uppercase text-accent">What needs attention</h1>
        <p className="mt-1 text-sm text-text-muted">A snapshot of the tournament today.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <Link key={c.label} to={c.href} className="rounded-[var(--radius)] border border-border bg-surface p-4 hover:bg-surface-2/60">
            <div className={`tnum text-3xl font-extrabold ${c.tone === "warn" ? "text-warn" : c.tone === "live" ? "text-live" : "text-text"}`}>{c.value}</div>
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
  return <Link to={href} className="rounded-full border border-line-strong bg-surface-2 px-3.5 py-2 text-sm font-semibold hover:text-accent-text">{label}</Link>;
}
