import { Link, useSearchParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { Card, EmptyState } from "@/components/ui";
import { PageShell } from "@/components/site/PageShell";
import { PageLoader } from "@/components/site/PageLoader";
import { useLang } from "@/lib/i18n";
import { playerStats, type PlayerStatLine } from "@/lib/compute";
import { lineupIndex, playerById, teamById } from "@/lib/dataset";

const METRICS = [
  { key: "goals", label: "Goals", get: (s: PlayerStatLine) => s.goals },
  { key: "assists", label: "Assists", get: (s: PlayerStatLine) => s.assists },
  { key: "ga", label: "Goals + assists", get: (s: PlayerStatLine) => s.goalsPlusAssists },
  { key: "clean_sheets", label: "Clean sheets", get: (s: PlayerStatLine) => s.cleanSheets },
  { key: "cards", label: "Cards", get: (s: PlayerStatLine) => s.yellowCards + s.redCards * 2 },
] as const;

export default function Stats() {
  const { dataset: d } = useData();
  const [params, setParams] = useSearchParams();
  if (!d) return <PageLoader />;

  const { t } = useLang();
  const metricKey = params.get("metric") ?? "goals";
  const active = METRICS.find((m) => m.key === metricKey) ?? METRICS[0];
  const anyPlayed = d.matches.some((m) => m.status === "finished" || m.status === "live");
  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const rows = [...stats.values()]
    .map((s) => ({ s, value: active.get(s) }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value || b.s.goals - a.s.goals)
    .slice(0, 25);

  return (
    <PageShell color="cream" width="reading" title="Stats">
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
        {METRICS.map((m) => {
          const on = m.key === active.key;
          return (
            <button
              key={m.key}
              onClick={() => { const n = new URLSearchParams(params); n.set("metric", m.key); setParams(n, { replace: true }); }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${on ? "bg-accent text-ink" : "bg-navy-line text-text"}`}
            >
              {t(m.label)}
            </button>
          );
        })}
      </div>

      {!anyPlayed || rows.length === 0 ? (
        <EmptyState title="Rankings start after kick-off" hint="As soon as matches are played, the leaders appear here." />
      ) : (
        <Card>
          <div className="divide-y divide-border">
            {rows.map((r, i) => {
              const p = playerById(d, r.s.playerId)!;
              const team = teamById(d, p.teamId)!;
              return (
                <Link key={r.s.playerId} to={`/player/${p.slug}`} className="flex items-center gap-3 px-3 py-2.5 hover:bg-surface-2/60">
                  <span className="tnum w-5 text-center text-xs font-bold text-text-faint">{i + 1}</span>
                  <TeamCrest team={team} size={24} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{p.displayName}</div>
                    <div className="truncate text-[11px] text-text-faint">{team.name} · {p.position}</div>
                  </div>
                  <span className="tnum text-lg font-bold">{r.value}</span>
                </Link>
              );
            })}
          </div>
        </Card>
      )}
    </PageShell>
  );
}
