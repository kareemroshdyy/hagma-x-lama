import Link from "next/link";
import { TeamCrest } from "@/components/crest";
import { Card, EmptyState } from "@/components/ui";
import { playerStats, type PlayerStatLine } from "@/lib/compute";
import { getDataset, lineupIndex, playerById, teamById } from "@/lib/data";

export const dynamic = "force-dynamic";

const METRICS = [
  { key: "goals", label: "Goals", get: (s: PlayerStatLine) => s.goals },
  { key: "assists", label: "Assists", get: (s: PlayerStatLine) => s.assists },
  { key: "ga", label: "Goals + assists", get: (s: PlayerStatLine) => s.goalsPlusAssists },
  { key: "clean_sheets", label: "Clean sheets", get: (s: PlayerStatLine) => s.cleanSheets },
  { key: "cards", label: "Cards", get: (s: PlayerStatLine) => s.yellowCards + s.redCards * 2 },
] as const;

export default async function StatsPage({
  searchParams,
}: {
  searchParams: Promise<{ metric?: string }>;
}) {
  const { metric = "goals" } = await searchParams;
  const active = METRICS.find((m) => m.key === metric) ?? METRICS[0];

  const d = await getDataset();
  const anyPlayed = d.matches.some(
    (m) => m.status === "finished" || m.status === "live",
  );
  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));

  const rows = [...stats.values()]
    .map((s) => ({ s, value: active.get(s) }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value || b.s.goals - a.s.goals)
    .slice(0, 25);

  return (
    <div className="space-y-3">
      <h1 className="px-1 pt-1 text-xl font-bold">Stats</h1>

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
        {METRICS.map((m) => {
          const on = m.key === active.key;
          return (
            <Link
              key={m.key}
              href={`/stats?metric=${m.key}`}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                on ? "bg-accent text-accent-ink" : "bg-surface-2 text-text-muted hover:text-text"
              }`}
            >
              {m.label}
            </Link>
          );
        })}
      </div>

      {!anyPlayed || rows.length === 0 ? (
        <EmptyState
          title="Rankings start after kick-off"
          hint="As soon as matches are played, the leaders appear here."
        />
      ) : (
        <Card>
          <div className="divide-y divide-border">
            {rows.map((r, i) => {
              const p = playerById(d, r.s.playerId)!;
              const team = teamById(d, p.teamId)!;
              return (
                <Link
                  key={r.s.playerId}
                  href={`/player/${p.slug}`}
                  className="flex items-center gap-3 px-3 py-2.5 hover:bg-surface-2/60"
                >
                  <span className="w-5 text-center text-xs font-bold text-text-faint tnum">
                    {i + 1}
                  </span>
                  <TeamCrest team={team} size={24} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{p.displayName}</div>
                    <div className="truncate text-[11px] text-text-faint">
                      {team.name} · {p.position}
                    </div>
                  </div>
                  <span className="text-lg font-bold tnum">{r.value}</span>
                </Link>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
