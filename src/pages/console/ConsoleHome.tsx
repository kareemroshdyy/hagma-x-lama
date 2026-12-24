import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { TeamCrest } from "@/components/crest";
import { PageLoader } from "@/components/site/PageLoader";
import { useAuth } from "@/lib/auth";
import { isOrganizer } from "@/lib/roles";
import { fetchAssignedMatches } from "@/lib/console-queries";
import { kickoffDay, kickoffTime } from "@/lib/format";

type Row = Awaited<ReturnType<typeof fetchAssignedMatches>>[number];

export function ConsoleHome() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchAssignedMatches(user.id, isOrganizer(user.role)).then(setRows);
  }, [user]);

  if (!rows) return <PageLoader />;
  const live = rows.filter((m) => m.match.status === "live");
  const upcoming = rows.filter((m) => m.match.status === "scheduled");
  const done = rows.filter((m) => ["finished", "walkover", "abandoned", "postponed"].includes(m.match.status));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-3xl" style={{ color: "var(--accent)", textTransform: "uppercase" }}>Your matches</h1>
        <p className="mt-1 text-sm text-text-muted">
          {user && isOrganizer(user.role) ? "Every match in the tournament." : "Only the matches assigned to you."}
        </p>
      </div>
      {rows.length === 0 && (
        <div className="rounded-[24px] border-[3px] border-dashed border-navy-line px-5 py-10 text-center text-sm text-text-muted">No matches assigned to you yet.</div>
      )}
      {live.length > 0 && <Section title="Live" items={live} tone="live" />}
      {upcoming.length > 0 && <Section title="Up next" items={upcoming} />}
      {done.length > 0 && <Section title="Completed" items={done} dim />}
    </div>
  );
}

function Section({ title, items, tone, dim }: { title: string; items: Row[]; tone?: "live"; dim?: boolean }) {
  return (
    <section>
      <h2 className="hx-h mb-2" style={{ fontSize: 18 }}>{title}</h2>
      <div className="space-y-2">
        {items.map(({ match, home, away }) => (
          <Link key={match.id} to={`/console/match/${match.id}`} className={`block rounded-[24px] border-2 border-navy-line bg-surface p-3.5 hover:border-line-strong ${dim ? "opacity-70" : ""}`}>
            <div className="u-label mb-2 flex items-center justify-between text-[11px] text-text-muted">
              <span>{match.label}{match.group ? ` · Group ${match.group}` : ""}</span>
              {tone === "live" ? <span className="inline-flex items-center gap-1 font-black text-live"><span className="live-dot" /> LIVE</span> : <span>{kickoffDay(match.kickoff)} {kickoffTime(match.kickoff)}</span>}
            </div>
            <div className="flex items-center justify-between">
              <div className="flex flex-1 items-center gap-2"><TeamCrest team={home} size={28} /><span className="truncate text-sm font-semibold">{home.name}</span></div>
              <span className="px-2 text-xs text-text-faint">vs</span>
              <div className="flex flex-1 flex-row-reverse items-center gap-2"><TeamCrest team={away} size={28} /><span className="truncate text-sm font-semibold">{away.name}</span></div>
            </div>
            <div className="mt-2 text-[11px] text-text-faint">{match.pitch}</div>
          </Link>
        ))}
      </div>
    </section>
  );
}
