import { useSearchParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { MatchCard } from "@/components/site/MatchCard";
import { PageShell } from "@/components/site/PageShell";
import { PageLoader } from "@/components/site/PageLoader";
import { EmptyState } from "@/components/ui";
import { useLang } from "@/lib/i18n";
import { dayKey } from "@/lib/format";
import { buildMatchViews, byKickoff } from "@/lib/views";

const STATUS = [
  { key: "all", label: "All" },
  { key: "live", label: "Live" },
  { key: "scheduled", label: "Upcoming" },
  { key: "finished", label: "Results" },
];
const GROUPS = [
  { key: "all", label: "All" },
  { key: "A", label: "Group A" },
  { key: "B", label: "Group B" },
  { key: "ko", label: "Knockouts" },
];

export default function Matches() {
  const { dataset: d } = useData();
  const [params, setParams] = useSearchParams();
  if (!d) return <PageLoader />;

  const group = params.get("group") ?? "all";
  const status = params.get("status") ?? "all";

  let matches = [...d.matches].sort(byKickoff);
  if (status !== "all") matches = matches.filter((m) => m.status === status);
  if (group === "A" || group === "B") matches = matches.filter((m) => m.group === group);
  else if (group === "ko") matches = matches.filter((m) => m.stage !== "group");

  const byDay = new Map<string, typeof matches>();
  for (const m of matches) {
    const key = dayKey(m.kickoff);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key)!.push(m);
  }

  const setFilter = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v === "all") next.delete(k);
    else next.set(k, v);
    setParams(next, { replace: true });
  };

  return (
    <PageShell color="sky" title="Matches">
      <div className="flex flex-col gap-4">
        <FilterRow filters={STATUS} current={status} onPick={(k) => setFilter("status", k)} />
        <FilterRow filters={GROUPS} current={group} onPick={(k) => setFilter("group", k)} />

        {matches.length === 0 ? (
          <EmptyState title="No matches match this filter" hint="Try a different group or status." />
        ) : (
          [...byDay.entries()].map(([day, dayMatches]) => (
            <section key={day} className="flex flex-col gap-3">
              <h2 className="hx-h" style={{ fontSize: 18, lineHeight: "22px" }}>{day}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {buildMatchViews(d, dayMatches).map((v) => <MatchCard key={v.match.id} view={v} />)}
              </div>
            </section>
          ))
        )}
      </div>
    </PageShell>
  );
}

function FilterRow({
  filters,
  current,
  onPick,
}: {
  filters: { key: string; label: string }[];
  current: string;
  onPick: (k: string) => void;
}) {
  const { t } = useLang();
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
      {filters.map((f) => {
        const active = current === f.key;
        return (
          <button
            key={f.key}
            onClick={() => onPick(f.key)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
              active ? "bg-accent text-ink" : "bg-navy-line text-text hover:text-text"
            }`}
          >
            {t(f.label)}
          </button>
        );
      })}
    </div>
  );
}
