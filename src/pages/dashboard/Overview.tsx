import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageLoader } from "@/components/site/PageLoader";
import { fetchOverview } from "@/lib/dashboard-queries";
import { DashPage, GhostBtn } from "./dash";

export function Overview() {
  const [o, setO] = useState<Awaited<ReturnType<typeof fetchOverview>> | null>(null);
  useEffect(() => { fetchOverview().then(setO); }, []);
  if (!o) return <PageLoader />;

  const needs = o.unassigned + o.suspensions + o.draftNews;
  const cards = [
    { label: "Live now", value: o.live, href: "/dashboard/results", tone: o.live > 0 ? "live" : "" },
    { label: "Today's fixtures", value: o.todayScheduled, href: "/dashboard/fixtures", tone: "" },
    { label: "Without an official", value: o.unassigned, href: "/dashboard/fixtures", tone: o.unassigned > 0 ? "warn" : "" },
    { label: "Active suspensions", value: o.suspensions, href: "/dashboard/discipline", tone: o.suspensions > 0 ? "warn" : "" },
    { label: "News in drafts", value: o.draftNews, href: "/dashboard/news", tone: "" },
  ];

  return (
    <DashPage title="Today" subtitle={needs > 0 ? `${needs} thing${needs === 1 ? "" : "s"} need you.` : "Everything is up to date."}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <Link key={c.label} to={c.href} className="rounded-[16px] p-4" style={{ background: "var(--panel)" }}>
            <div className="tnum text-3xl font-black" style={{ color: c.tone === "warn" ? "var(--orange)" : c.tone === "live" ? "var(--live)" : "var(--text)" }}>{c.value}</div>
            <div className="mt-1 text-xs" style={{ color: "var(--muted-on-navy)" }}>{c.label}</div>
          </Link>
        ))}
      </div>
      <section>
        <h2 className="mb-2 text-xs font-black uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>Quick actions</h2>
        <div className="flex flex-wrap gap-2">
          <GhostBtn to="/dashboard/fixtures">Assign officials</GhostBtn>
          <GhostBtn to="/dashboard/news/new">Write news</GhostBtn>
          <GhostBtn to="/dashboard/results">Correct a result</GhostBtn>
          <GhostBtn to="/dashboard/discipline">Review discipline</GhostBtn>
        </div>
      </section>
    </DashPage>
  );
}
