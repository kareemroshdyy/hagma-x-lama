import { Fragment, useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { FormDots } from "@/components/ui";
import { PageShell } from "@/components/site/PageShell";
import { PatternBand } from "@/components/site/PatternBand";
import { PageLoader } from "@/components/site/PageLoader";
import { standings, type StandingRow } from "@/lib/compute";
import { teamById, type Dataset } from "@/lib/dataset";
import { useLang } from "@/lib/i18n";

export default function Table() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const [group, setGroup] = useState<"A" | "B">("A");
  if (!d) return <PageLoader />;
  const rules = d.tournament.rules;
  const anyLive = d.matches.some((m) => m.status === "live");
  const rows = standings(group, d.teams, d.matches, d.events, rules);

  return (
    <PageShell
      color="mustard"
      titleBig
      title="Table"
      footer={<PatternBand pattern="mustard" />}
    >
      {/* Group switch */}
      <div className="flex gap-2" role="tablist" aria-label={t("Group")}>
        {(["A", "B"] as const).map((g) => {
          const on = g === group;
          return (
            <button
              key={g}
              role="tab"
              aria-selected={on}
              onClick={() => setGroup(g)}
              className={`flex-1 rounded-full border-[3px] py-2.5 text-sm font-black uppercase ${on ? "border-ink bg-orange text-ink" : "border-navy-line bg-transparent text-text-muted"}`}
            >
              {t("Group")} {g}
            </button>
          );
        })}
        {anyLive && (
          <span className="inline-flex items-center gap-1 self-center text-xs font-black text-live">
            <span className="live-dot" /> {t("Live")}
          </span>
        )}
      </div>

      <GroupStandings rows={rows} d={d} />

      <p className="text-xs leading-relaxed text-text-muted">
        <b className="text-text">{t("Level on points?")}</b>{" "}
        {t("Goal difference, then goals scored, most wins, fewest cards, and last a draw.")}
      </p>
    </PageShell>
  );
}

function GroupStandings({ rows, d }: { rows: StandingRow[]; d: Dataset }) {
  const { t } = useLang();
  return (
    <table className="w-full" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
      <thead>
        <tr style={{ color: "var(--muted-on-navy)", fontSize: 13 }}>
          <th style={{ width: "10%", padding: "6px 4px", textAlign: "center" }}>#</th>
          <th style={{ width: "42%", padding: "6px 4px", textAlign: "start" }}>{t("Team")}</th>
          <th style={{ width: "22%", padding: "6px 4px", textAlign: "center" }}>{t("Form")}</th>
          <th style={{ width: "9%", padding: "6px 4px", textAlign: "center" }}>{t("P")}</th>
          <th style={{ width: "9%", padding: "6px 4px", textAlign: "center" }}>{t("GD")}</th>
          <th style={{ width: "8%", padding: "6px 4px", textAlign: "center" }}>{t("Pts")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => {
          const team = teamById(d, r.teamId)!;
          const leader = i === 0;
          const lastQualifier = r.qualifies && !rows[i + 1]?.qualifies;
          const cell = leader
            ? { background: "var(--orange)", color: "var(--ink)" }
            : { color: "var(--paper)", borderBottom: "2px solid var(--navy-line)" };
          return (
            <Fragment key={r.teamId}>
              <tr>
                <td style={{ ...cell, padding: "9px 4px", textAlign: "center", fontWeight: 900, fontSize: leader ? 20 : 15, borderRadius: leader ? "22px 0 0 22px" : undefined }}>{r.rank}</td>
                <th scope="row" style={{ ...cell, padding: "9px 4px", textAlign: "start", fontWeight: 700 }}>
                  <Link to={`/team/${team.slug}`} className="flex items-center gap-2.5" style={{ color: "inherit" }}>
                    <TeamCrest team={team} size={leader ? 34 : 28} />
                    <span className="truncate" style={{ fontSize: leader ? 16 : 14 }}>{team.name}</span>
                  </Link>
                </th>
                <td style={{ ...cell, padding: "9px 4px", textAlign: "center" }}>
                  <FormDots form={r.form.slice(-3)} />
                </td>
                <td style={{ ...cell, padding: "9px 4px", textAlign: "center", fontSize: 14 }}>{r.played}</td>
                <td style={{ ...cell, padding: "9px 4px", textAlign: "center", fontSize: 14 }}>
                  <bdi dir="ltr">{r.goalDifference >= 0 ? `+${r.goalDifference}` : r.goalDifference}</bdi>
                </td>
                <td style={{ ...cell, padding: "9px 4px", textAlign: "center", fontWeight: 900, fontSize: leader ? 22 : 18, borderRadius: leader ? "0 22px 22px 0" : undefined }}>{r.points}</td>
              </tr>
              {lastQualifier && (
                <tr aria-hidden>
                  <td colSpan={6} style={{ padding: "4px 0 2px" }}>
                    <div className="flex items-center gap-2">
                      <span className="h-[3px] flex-1" style={{ background: "var(--orange)" }} />
                      <span className="u-label text-[10px]" style={{ color: "var(--orange)" }}>{t("Top 8 go through")}</span>
                      <span className="h-[3px] flex-1" style={{ background: "var(--orange)" }} />
                    </div>
                  </td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
