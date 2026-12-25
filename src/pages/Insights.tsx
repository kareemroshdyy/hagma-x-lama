import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { matchScore } from "@/lib/compute";
import { teamById } from "@/lib/dataset";
import { goalInvolvement, goalTiming, matchFacts, TIMING_LABELS } from "@/lib/insights";
import { useLang } from "@/lib/i18n";
import type { Team } from "@/lib/types";

const FINISHED = (s: string) => s === "finished" || s === "walkover";

function formOf(d: NonNullable<ReturnType<typeof useData>["dataset"]>, teamId: string): ("W" | "D" | "L")[] {
  return d.matches.filter((m) => FINISHED(m.status) && (m.homeTeamId === teamId || m.awayTeamId === teamId))
    .sort((a, b) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime())
    .slice(-4)
    .map((m) => { const s = matchScore(m, d.events, d.tournament.rules); const my = m.homeTeamId === teamId ? s.home : s.away, op = m.homeTeamId === teamId ? s.away : s.home; return my > op ? "W" : my < op ? "L" : "D"; });
}

export default function Insights() {
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;

  const teamsWithForm = d.teams.map((tm) => ({ tm, form: formOf(d, tm.id) })).filter((x) => x.form.length > 0).slice(0, 6);
  const facts = matchFacts(d);
  const scored = goalTiming(d);
  const maxBucket = Math.max(1, ...scored);
  const involvement = goalInvolvement(d, 6);

  return (
    <WebPage title="Insights" subtitle="Made only from goals, cards, lineups and results." wide>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel pad={false}>
          <h2 className="m-0 px-4 pt-4 font-black" style={{ fontSize: 16 }}>{t("Form")}</h2>
          <div className="mt-2">
            {teamsWithForm.map(({ tm, form }) => (
              <Link key={tm.id} to={`/team/${tm.slug}`} className="flex items-center gap-2.5 px-4" style={{ minHeight: 44, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                <Kit team={tm} size={22} /><span className="min-w-0 flex-1 truncate text-sm font-semibold">{tm.name}</span>
                <Bulbs form={form} />
              </Link>
            ))}
          </div>
        </Panel>

        <Panel pad={false}>
          <h2 className="m-0 px-4 pt-4 font-black" style={{ fontSize: 16 }}>{t("Match facts")}</h2>
          <div className="mt-2">
            {facts.length === 0 && <p className="px-4 pb-4 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Facts appear as matches are played.")}</p>}
            {facts.map((f) => { const tm = teamById(d, f.teamId) as Team; return (
              <Link key={f.teamId} to={`/team/${tm.slug}`} className="flex items-center gap-2.5 px-4" style={{ minHeight: 44, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                <Kit team={tm} size={22} /><span className="w-24 shrink-0 truncate text-sm font-semibold">{tm.name}</span>
                <span className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{t(f.fact)}</span>
              </Link>
            ); })}
          </div>
        </Panel>

        <Panel>
          <h2 className="m-0 mb-3 font-black" style={{ fontSize: 16 }}>{t("Goal timing")}</h2>
          <div className="flex items-end gap-2" style={{ height: 120 }}>
            {scored.map((n, i) => (
              <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1" style={{ height: "100%" }}>
                <span className="tnum text-xs font-bold">{n}</span>
                <span className="w-full rounded-t-[6px]" style={{ height: `${(n / maxBucket) * 88}%`, minHeight: 3, background: "var(--orange)" }} />
                <span className="text-[10px]" style={{ color: "var(--muted-on-navy)" }}>{TIMING_LABELS[i]}</span>
              </div>
            ))}
          </div>
          <p className="m-0 mt-2 text-[12px]" style={{ color: "var(--muted-on-navy)" }}>{t("Goals scored by minute.")}</p>
        </Panel>

        <Panel pad={false}>
          <h2 className="m-0 px-4 pt-4 font-black" style={{ fontSize: 16 }}>{t("Goal involvement")}</h2>
          <div className="mt-2">
            {involvement.map((r) => { const tm = teamById(d, r.player.teamId) as Team; return (
              <Link key={r.player.id} to={`/player/${r.player.slug}`} className="relative flex items-center gap-2.5 overflow-hidden px-4" style={{ minHeight: 44, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                <span aria-hidden style={{ position: "absolute", insetInlineStart: 0, top: 0, bottom: 0, width: `${r.pct}%`, background: "rgba(245,156,36,.14)" }} />
                <Kit team={tm} size={22} /><span className="relative min-w-0 flex-1 truncate text-sm font-semibold">{r.player.displayName}</span>
                <b className="relative tnum text-sm" style={{ color: "var(--orange)" }}>{r.pct}%</b>
              </Link>
            ); })}
          </div>
          <p className="m-0 px-4 py-2.5 text-[12px]" style={{ color: "var(--muted-on-navy)" }}>{t("Share of the team's goals scored or assisted.")}</p>
        </Panel>
      </div>
    </WebPage>
  );
}

function Bulbs({ form }: { form: ("W" | "D" | "L")[] }) {
  const col = { W: "#0a9a48", D: "#4f8099", L: "var(--live)" };
  return <span className="flex gap-1">{form.map((r, i) => <span key={i} className="grid place-items-center text-[10px] font-black" style={{ width: 18, height: 18, borderRadius: "50%", background: col[r], color: "#0d1214" }}>{r}</span>)}</span>;
}
