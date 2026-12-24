import { Fragment, useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { FormDots } from "@/components/ui";
import { WebPage, Panel, GroupSwitch } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { standings } from "@/lib/compute";
import { teamById } from "@/lib/dataset";
import { useLang } from "@/lib/i18n";

export default function Table() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const [group, setGroup] = useState<"A" | "B">("A");
  if (!d) return <PageLoader />;
  const rows = standings(group, d.teams, d.matches, d.events, d.tournament.rules);

  return (
    <WebPage title="Table">
      <GroupSwitch group={group} setGroup={setGroup} />
      <Panel pad={false}>
        <h3 className="m-0 font-bold" style={{ padding: "14px 16px", fontSize: 16 }}>{t("Group")} {group} {t("table")}</h3>
        <table className="w-full" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ color: "var(--muted-on-navy)", fontSize: 12 }}>
              <th style={{ padding: "4px 6px", textAlign: "center", width: 30 }}>#</th>
              <th style={{ padding: "4px 6px", textAlign: "start" }}>{t("Team")}</th>
              <th style={{ padding: "4px 4px", textAlign: "center" }}>{t("P")}</th>
              <th style={{ padding: "4px 4px", textAlign: "center" }}>+/-</th>
              <th style={{ padding: "4px 4px", textAlign: "center" }}>{t("Form")}</th>
              <th style={{ padding: "4px 8px 4px 4px", textAlign: "center" }}>{t("Pts")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const team = teamById(d, r.teamId)!;
              const lastQ = r.qualifies && !rows[i + 1]?.qualifies;
              return (
                <Fragment key={r.teamId}>
                  <tr style={{ borderTop: "1px solid var(--navy-line)" }}>
                    <td style={{ padding: "8px 6px", textAlign: "center", fontWeight: 900, color: "var(--muted-on-navy)" }}>{r.rank}</td>
                    <th scope="row" style={{ padding: "8px 6px", textAlign: "start", fontWeight: 700 }}>
                      <Link to={`/team/${team.slug}`} className="flex items-center gap-2.5" style={{ color: "var(--text)" }}>
                        <Kit team={team} size={26} />
                        <span className="truncate">{team.name}</span>
                      </Link>
                    </th>
                    <td style={{ padding: "8px 4px", textAlign: "center", fontSize: 14 }}>{r.played}</td>
                    <td style={{ padding: "8px 4px", textAlign: "center", fontSize: 14 }}><bdi dir="ltr">{r.goalDifference >= 0 ? `+${r.goalDifference}` : r.goalDifference}</bdi></td>
                    <td style={{ padding: "8px 4px", textAlign: "center" }}><FormDots form={r.form.slice(-2)} /></td>
                    <td style={{ padding: "8px 8px 8px 4px", textAlign: "center", fontWeight: 900, fontSize: 17, color: "var(--orange)" }}>{r.points}</td>
                  </tr>
                  {lastQ && (
                    <tr aria-hidden>
                      <td colSpan={6} style={{ padding: 0 }}>
                        <div className="flex items-center gap-2 px-3 py-1.5" style={{ background: "var(--raised)" }}>
                          <span className="h-[2px] flex-1" style={{ background: "var(--orange)" }} />
                          <span className="text-[11px] font-bold" style={{ color: "var(--orange)" }}>{t("Top 8 go to the round of 16")}</span>
                          <span className="h-[2px] flex-1" style={{ background: "var(--orange)" }} />
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </WebPage>
  );
}
