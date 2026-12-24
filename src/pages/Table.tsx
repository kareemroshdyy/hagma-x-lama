import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { Card, FormDots } from "@/components/ui";
import { PageShell } from "@/components/site/PageShell";
import { PageLoader } from "@/components/site/PageLoader";
import { useLang } from "@/lib/i18n";
import { standings, type StandingRow } from "@/lib/compute";
import { teamById, type Dataset } from "@/lib/dataset";

export default function Table() {
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;
  const rules = d.tournament.rules;
  const anyLive = d.matches.some((m) => m.status === "live");
  const groups = (["A", "B"] as const).map((g) => ({
    group: g,
    rows: standings(g, d.teams, d.matches, d.events, rules),
  }));

  return (
    <PageShell color="mustard" title="Table" eyebrow={anyLive ? "● Live now" : undefined}>
      {groups.map(({ group, rows }) => (
        <section key={group} className="flex flex-col gap-3">
          <h2 className="hx-h">{t("Group")} {group}</h2>
          <StandingsTable rows={rows} d={d} />
        </section>
      ))}

      <div className="flex items-center gap-2 text-xs text-text-muted">
        <span className="h-3 w-3 rounded-full" style={{ background: "var(--orange)", border: "2px solid var(--ink)" }} /> {t("Qualifies for the knockouts")}
      </div>
    </PageShell>
  );
}

function StandingsTable({ rows, d }: { rows: StandingRow[]; d: Dataset }) {
  const { t } = useLang();
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[460px] text-sm">
          <thead>
            <tr className="u-label border-b border-border text-[11px] text-text-muted">
              <th className="py-2 pl-3 pr-1 text-start">#</th>
              <th className="py-2 pr-2 text-start">{t("Team")}</th>
              {["P", "W", "D", "L", "GF", "GA", "GD"].map((h) => (
                <th key={h} className="px-1.5 py-2 text-center">{t(h)}</th>
              ))}
              <th className="py-2 pr-2 text-end">{t("Pts")}</th>
              <th className="hidden py-2 pr-3 text-end sm:table-cell">{t("Form")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const team = teamById(d, r.teamId)!;
              const lastQualifier = r.qualifies && !rows[i + 1]?.qualifies;
              return (
                <tr
                  key={r.teamId}
                  className="border-b border-border last:border-0"
                  style={lastQualifier ? { boxShadow: "inset 0 -3px 0 var(--orange)" } : undefined}
                >
                  <td className="tnum relative py-2.5 pl-3 pr-1 text-xs text-text-faint">
                    {r.qualifies && <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r bg-accent" />}
                    {r.rank}
                  </td>
                  <td className="py-2.5 pr-2">
                    <Link to={`/team/${team.slug}`} className="flex items-center gap-2">
                      <TeamCrest team={team} size={22} />
                      <span className="truncate">{team.name}</span>
                    </Link>
                  </td>
                  <Td>{r.played}</Td><Td>{r.won}</Td><Td>{r.drawn}</Td><Td>{r.lost}</Td>
                  <Td>{r.goalsFor}</Td><Td>{r.goalsAgainst}</Td>
                  <Td>{r.goalDifference > 0 ? "+" : ""}{r.goalDifference}</Td>
                  <td className="tnum py-2.5 pr-2 text-right font-bold">{r.points}</td>
                  <td className="hidden py-2.5 pr-3 text-right sm:table-cell"><FormDots form={r.form} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="tnum px-1.5 py-2.5 text-center text-text-muted">{children}</td>;
}
