import { Fragment, useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { FormDots } from "@/components/ui";
import { WebPage, Panel, GroupSwitch } from "@/components/site/web";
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
  const rowsFor = (g: "A" | "B") => standings(g, d.teams, d.matches, d.events, rules);

  return (
    <>
      {/* Phone */}
      <div className="lg:hidden">
        <WebPage title="Table">
          <GroupSwitch group={group} setGroup={setGroup} />
          <Panel pad={false}>
            <h3 className="m-0 font-bold" style={{ padding: "14px 16px", fontSize: 16 }}>{t("Group")} {group} {t("table")}</h3>
            <CompactTable d={d} rows={rowsFor(group)} />
          </Panel>
          <Link to="/scenarios" className="text-sm font-bold" style={{ color: "var(--orange)" }}>{t("What teams need")} →</Link>
        </WebPage>
      </div>

      {/* Laptop */}
      <div className="mx-auto hidden w-full lg:block" style={{ maxWidth: 1180, padding: "28px 16px" }}>
        <h1 className="m-0 font-black" style={{ fontSize: 34 }}>{t("Table")}</h1>
        <p className="mb-5 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Each team plays 4 group matches. Live scores are counted.")}</p>
        <div className="grid grid-cols-2 gap-5">
          {(["A", "B"] as const).map((g) => (
            <Panel key={g} pad={false}>
              <h3 className="m-0 font-bold" style={{ padding: "14px 16px", fontSize: 16 }}>{t("Group")} {g} {t("table")}</h3>
              <FullTable d={d} rows={rowsFor(g)} />
            </Panel>
          ))}
        </div>
      </div>
    </>
  );
}

function CompactTable({ d, rows }: { d: Dataset; rows: StandingRow[] }) {
  const { t } = useLang();
  return (
    <table className="w-full" style={{ borderCollapse: "collapse" }}>
      <thead><tr style={{ color: "var(--muted-on-navy)", fontSize: 12 }}>
        <th style={{ padding: "4px 6px", textAlign: "center", width: 30 }}>#</th>
        <th style={{ padding: "4px 6px", textAlign: "start" }}>{t("Team")}</th>
        <th style={{ padding: "4px 4px", textAlign: "center" }}>{t("P")}</th>
        <th style={{ padding: "4px 4px", textAlign: "center" }}>+/-</th>
        <th style={{ padding: "4px 4px", textAlign: "center" }}>{t("Form")}</th>
        <th style={{ padding: "4px 8px 4px 4px", textAlign: "center" }}>{t("Pts")}</th>
      </tr></thead>
      <tbody>{rows.map((r, i) => <Row key={r.teamId} d={d} r={r} i={i} rows={rows} compact />)}</tbody>
    </table>
  );
}

function FullTable({ d, rows }: { d: Dataset; rows: StandingRow[] }) {
  const { t } = useLang();
  return (
    <table className="w-full" style={{ borderCollapse: "collapse" }}>
      <thead><tr style={{ color: "var(--muted-on-navy)", fontSize: 12 }}>
        <th style={{ padding: "6px", textAlign: "center", width: 30 }}>#</th>
        <th style={{ padding: "6px", textAlign: "start" }}>{t("Team")}</th>
        {["P", "W", "D", "L"].map((h) => <th key={h} style={{ padding: "6px 4px", textAlign: "center" }}>{t(h)}</th>)}
        <th style={{ padding: "6px 4px", textAlign: "center" }}>+/-</th>
        <th style={{ padding: "6px 4px", textAlign: "center" }}>{t("Form")}</th>
        <th style={{ padding: "6px 10px 6px 4px", textAlign: "center" }}>{t("Pts")}</th>
      </tr></thead>
      <tbody>{rows.map((r, i) => <Row key={r.teamId} d={d} r={r} i={i} rows={rows} />)}</tbody>
    </table>
  );
}

function Row({ d, r, i, rows, compact = false }: { d: Dataset; r: StandingRow; i: number; rows: StandingRow[]; compact?: boolean }) {
  const { t } = useLang();
  const team = teamById(d, r.teamId)!;
  const lastQ = r.qualifies && !rows[i + 1]?.qualifies;
  const cols = compact ? 6 : 10;
  return (
    <Fragment>
      <tr style={{ borderTop: "1px solid var(--navy-line)" }}>
        <td style={{ padding: "8px 6px", textAlign: "center", fontWeight: 900, color: "var(--muted-on-navy)" }}>{r.rank}</td>
        <th scope="row" style={{ padding: "8px 6px", textAlign: "start", fontWeight: 700 }}>
          <Link to={`/team/${team.slug}`} className="flex items-center gap-2.5" style={{ color: "var(--text)" }}><Kit team={team} size={26} /><span className="truncate">{team.name}</span></Link>
        </th>
        <td style={{ padding: "8px 4px", textAlign: "center", fontSize: 14 }}>{r.played}</td>
        {!compact && <><td style={{ padding: "8px 4px", textAlign: "center", fontSize: 14 }}>{r.won}</td><td style={{ padding: "8px 4px", textAlign: "center", fontSize: 14 }}>{r.drawn}</td><td style={{ padding: "8px 4px", textAlign: "center", fontSize: 14 }}>{r.lost}</td></>}
        <td style={{ padding: "8px 4px", textAlign: "center", fontSize: 14 }}><bdi dir="ltr">{r.goalDifference >= 0 ? `+${r.goalDifference}` : r.goalDifference}</bdi></td>
        <td style={{ padding: "8px 4px", textAlign: "center" }}><FormDots form={r.form.slice(-2)} /></td>
        <td style={{ padding: "8px 10px 8px 4px", textAlign: "center", fontWeight: 900, fontSize: 17, color: "var(--orange)" }}>{r.points}</td>
      </tr>
      {lastQ && (
        <tr aria-hidden><td colSpan={cols} style={{ padding: 0 }}>
          <div className="flex items-center gap-2 px-3 py-1.5" style={{ background: "var(--raised)" }}>
            <span className="h-[2px] flex-1" style={{ background: "var(--orange)" }} />
            <span className="text-[11px] font-bold" style={{ color: "var(--orange)" }}>{t("Top 8 go to the round of 16")}</span>
            <span className="h-[2px] flex-1" style={{ background: "var(--orange)" }} />
          </div>
        </td></tr>
      )}
    </Fragment>
  );
}
