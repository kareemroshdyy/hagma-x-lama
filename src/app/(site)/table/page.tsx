import Link from "next/link";
import { TeamCrest } from "@/components/crest";
import { Card, FormDots } from "@/components/ui";
import { standings, type StandingRow } from "@/lib/compute";
import { getDataset, teamById, type Dataset } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function TablePage() {
  const d = await getDataset();
  const rules = d.tournament.rules;
  const anyLive = d.matches.some((m) => m.status === "live");

  const groups = (["A", "B"] as const).map((g) => ({
    group: g,
    rows: standings(g, d.teams, d.matches, d.events, rules),
  }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1 pt-1">
        <h1 className="text-xl font-bold">Table</h1>
        {anyLive && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-live">
            <span className="live-dot" /> Live
          </span>
        )}
      </div>

      {groups.map(({ group, rows }) => (
        <section key={group}>
          <h2 className="px-1 pb-1.5 text-xs font-semibold uppercase tracking-wide text-text-faint">
            Group {group}
          </h2>
          <StandingsTable rows={rows} d={d} />
        </section>
      ))}

      <div className="flex items-center gap-2 px-1 text-[11px] text-text-faint">
        <span className="h-2.5 w-2.5 rounded-full bg-accent" />
        Qualifies for the semi-finals
      </div>
    </div>
  );
}

function StandingsTable({ rows, d }: { rows: StandingRow[]; d: Dataset }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[460px] text-sm">
          <thead>
            <tr className="border-b border-border text-[11px] uppercase tracking-wide text-text-faint">
              <th className="py-2 pl-3 pr-1 text-left font-semibold">#</th>
              <th className="py-2 pr-2 text-left font-semibold">Team</th>
              <Th>P</Th>
              <Th>W</Th>
              <Th>D</Th>
              <Th>L</Th>
              <Th>GF</Th>
              <Th>GA</Th>
              <Th>GD</Th>
              <th className="py-2 pr-2 text-right font-semibold">Pts</th>
              <th className="hidden py-2 pr-3 text-right font-semibold sm:table-cell">
                Form
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const team = teamById(d, r.teamId)!;
              return (
                <tr
                  key={r.teamId}
                  className="border-b border-border last:border-0"
                >
                  <td className="relative py-2.5 pl-3 pr-1 text-xs text-text-faint tnum">
                    {r.qualifies && (
                      <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r bg-accent" />
                    )}
                    {r.rank}
                  </td>
                  <td className="py-2.5 pr-2">
                    <Link
                      href={`/team/${team.slug}`}
                      className="flex items-center gap-2"
                    >
                      <TeamCrest team={team} size={22} />
                      <span className="truncate">{team.name}</span>
                    </Link>
                  </td>
                  <Td>{r.played}</Td>
                  <Td>{r.won}</Td>
                  <Td>{r.drawn}</Td>
                  <Td>{r.lost}</Td>
                  <Td>{r.goalsFor}</Td>
                  <Td>{r.goalsAgainst}</Td>
                  <Td>
                    {r.goalDifference > 0 ? "+" : ""}
                    {r.goalDifference}
                  </Td>
                  <td className="py-2.5 pr-2 text-right font-bold tnum">
                    {r.points}
                  </td>
                  <td className="hidden py-2.5 pr-3 text-right sm:table-cell">
                    <FormDots form={r.form} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="py-2 px-1.5 text-center font-semibold">{children}</th>;
}
function Td({ children }: { children: React.ReactNode }) {
  return <td className="py-2.5 px-1.5 text-center text-text-muted tnum">{children}</td>;
}
