import { WebPage, Panel } from "@/components/site/web";
import { RATING_WEIGHTS } from "@/lib/compute";
import { useLang } from "@/lib/i18n";

const ROWS: { label: string; v: number }[] = [
  { label: "Goal", v: RATING_WEIGHTS.goal },
  { label: "Clean sheet, goalkeeper", v: RATING_WEIGHTS.clean_sheet_gk },
  { label: "Penalty saved", v: RATING_WEIGHTS.penalty_saved },
  { label: "Assist", v: RATING_WEIGHTS.assist },
  { label: "Team wins", v: RATING_WEIGHTS.team_win },
  { label: "Goal conceded, goalkeeper", v: RATING_WEIGHTS.goal_conceded_gk },
  { label: "Yellow card", v: RATING_WEIGHTS.yellow_card },
  { label: "Penalty missed", v: RATING_WEIGHTS.penalty_missed },
  { label: "Own goal", v: RATING_WEIGHTS.own_goal },
  { label: "Red card", v: RATING_WEIGHTS.red_card },
];
const fmt = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}`;

export default function RatingRules() {
  const { t } = useLang();
  return (
    <WebPage title="How ratings work" subtitle="Everyone who plays starts at 6.0. The result stays between 1.0 and 10.0.">
      <Panel pad={false}>
        <div className="flex items-center justify-between px-4 py-2.5 text-[11px] font-black uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>
          <span>{t("Event")}</span><span>{t("Points")}</span>
        </div>
        {ROWS.map((r) => (
          <div key={r.label} className="flex items-center justify-between px-4 py-2.5 text-sm" style={{ borderTop: "1px solid var(--navy-line)" }}>
            <span>{t(r.label)}</span>
            <b className="tnum" style={{ color: r.v >= 0 ? "#6fd79a" : "var(--live)" }}>{fmt(r.v)}</b>
          </div>
        ))}
      </Panel>

      <Panel>
        <h2 className="m-0 mb-1 font-black" style={{ fontSize: 16 }}>{t("Worked example")}</h2>
        <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Two goals, one assist and a win.")}</p>
        <p className="tnum m-0 mt-2 font-black" style={{ fontSize: 18 }}>6.0 + 2.0 + 0.7 + 0.3 = <span style={{ color: "var(--orange)" }}>9.0</span></p>
      </Panel>

      <Panel>
        <h2 className="m-0 mb-1 font-black" style={{ fontSize: 16 }}>{t("What ratings miss")}</h2>
        <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Tackles and passes are not recorded, so ratings favour players who score.")}</p>
      </Panel>
    </WebPage>
  );
}
