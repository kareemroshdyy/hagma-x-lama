import Link from "next/link";
import { MatchRow } from "@/components/match";
import { Card, EmptyState } from "@/components/ui";
import { getDataset } from "@/lib/data";
import { dayKey } from "@/lib/format";
import { buildMatchViews, byKickoff } from "@/lib/views";

export const dynamic = "force-dynamic";

type Search = { group?: string; status?: string };

const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "live", label: "Live" },
  { key: "scheduled", label: "Upcoming" },
  { key: "finished", label: "Results" },
];
const GROUP_FILTERS = [
  { key: "all", label: "All" },
  { key: "A", label: "Group A" },
  { key: "B", label: "Group B" },
  { key: "ko", label: "Knockouts" },
];

export default async function MatchesPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const { group = "all", status = "all" } = await searchParams;
  const d = await getDataset();

  let matches = [...d.matches].sort(byKickoff);
  if (status !== "all") matches = matches.filter((m) => m.status === status);
  if (group === "A" || group === "B")
    matches = matches.filter((m) => m.group === group);
  else if (group === "ko")
    matches = matches.filter((m) => m.stage !== "group");

  // group by day
  const byDay = new Map<string, typeof matches>();
  for (const m of matches) {
    const key = dayKey(m.kickoff);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key)!.push(m);
  }

  const qs = (next: Partial<Search>) => {
    const p = new URLSearchParams({ group, status, ...next });
    for (const [k, v] of [...p.entries()]) if (v === "all") p.delete(k);
    const s = p.toString();
    return s ? `/matches?${s}` : "/matches";
  };

  return (
    <div className="space-y-3">
      <h1 className="px-1 pt-1 text-xl font-bold">Matches</h1>

      <FilterRow
        filters={STATUS_FILTERS}
        current={status}
        href={(k) => qs({ status: k })}
      />
      <FilterRow
        filters={GROUP_FILTERS}
        current={group}
        href={(k) => qs({ group: k })}
      />

      {matches.length === 0 ? (
        <EmptyState
          title="No matches match this filter"
          hint="Try a different group or status."
        />
      ) : (
        [...byDay.entries()].map(([day, dayMatches]) => (
          <section key={day}>
            <h2 className="px-1 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-text-faint">
              {day}
            </h2>
            <Card>
              <div className="divide-y divide-border">
                {buildMatchViews(d, dayMatches).map((v) => (
                  <MatchRow key={v.match.id} view={v} />
                ))}
              </div>
            </Card>
          </section>
        ))
      )}
    </div>
  );
}

function FilterRow({
  filters,
  current,
  href,
}: {
  filters: { key: string; label: string }[];
  current: string;
  href: (key: string) => string;
}) {
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
      {filters.map((f) => {
        const active = current === f.key;
        return (
          <Link
            key={f.key}
            href={href(f.key)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              active
                ? "bg-accent text-accent-ink"
                : "bg-surface-2 text-text-muted hover:text-text"
            }`}
          >
            {f.label}
          </Link>
        );
      })}
    </div>
  );
}
