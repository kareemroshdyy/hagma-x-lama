import { useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { teamById } from "@/lib/dataset";
import { roundsWithResults, teamOfRound } from "@/lib/insights";
import { useLang } from "@/lib/i18n";

// 1-2-2-1 up the pitch: forward (best) at the top, keeper at the bottom.
const POS = [
  { l: 50, t: 7 },
  { l: 24, t: 30 }, { l: 76, t: 30 },
  { l: 24, t: 56 }, { l: 76, t: 56 },
  { l: 50, t: 80 },
];

export default function TeamRound() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const [round, setRound] = useState<number | null>(null);
  if (!d) return <PageLoader />;

  const rounds = roundsWithResults(d);
  const current = round ?? rounds[rounds.length - 1] ?? 1;
  const xi = [...teamOfRound(d, current)].sort((a, b) => b.rating - a.rating).slice(0, 6);

  return (
    <WebPage title="Team of the round" subtitle={`The six best-rated players of round ${current}.`}>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-5">
        {rounds.length > 1 && (
          <div className="flex gap-1 overflow-x-auto" style={{ borderBottom: "1px solid var(--navy-line)" }}>
            {rounds.map((r) => {
              const on = r === current;
              return <button key={r} onClick={() => setRound(r)} className="flex-1 whitespace-nowrap px-2 font-bold" style={{ minHeight: 46, fontSize: 15, color: on ? "var(--text)" : "var(--muted-on-navy)", borderBottom: `4px solid ${on ? "var(--orange)" : "transparent"}` }}>{t("Round")} {r}</button>;
            })}
          </div>
        )}

        {xi.length === 0 ? (
          <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("No results in this round yet.")}</p></Panel>
        ) : (
          <div className="relative overflow-hidden rounded-[20px]" style={{ height: 520, background: "var(--pitch)" }}>
            <svg viewBox="0 0 358 500" preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full">
              <g fill="var(--pitch-stripe)"><path d="M0 0h358v62H0zM0 124h358v62H0zM0 248h358v62H0zM0 372h358v62H0z" /></g>
              <g fill="none" stroke="#fffef2" strokeOpacity=".5" strokeWidth="2"><rect x="10" y="10" width="338" height="480" /><path d="M10 250h338M99 490v-70h160v70M99 10v70h160V10" /><ellipse cx="179" cy="250" rx="46" ry="36" /></g>
            </svg>
            {xi.map((r, i) => {
              const team = teamById(d, r.player.teamId)!;
              const pos = POS[i] ?? POS[POS.length - 1];
              return (
                <Link key={r.player.id} to={`/player/${r.player.slug}`} className="absolute flex flex-col items-center gap-1 text-center" style={{ left: `${pos.l}%`, top: `${pos.t}%`, transform: "translate(-50%,-50%)", width: 96, color: "var(--text)" }}>
                  <Kit team={team} size={46} />
                  <span className="truncate text-sm font-bold" style={{ maxWidth: 96 }}>{r.player.displayName}</span>
                  <span className="tnum rounded-[11px] px-2 py-0.5 text-sm font-bold" style={{ background: "var(--mustard)", color: "var(--ink)" }}>{r.rating.toFixed(1)}</span>
                </Link>
              );
            })}
          </div>
        )}

        <Link to="/rating-rules" className="inline-flex min-h-[50px] items-center justify-center rounded-full px-5 text-base font-bold" style={{ border: "2px solid var(--sky)", color: "var(--text)" }}>{t("How ratings work")}</Link>
      </div>
    </WebPage>
  );
}
