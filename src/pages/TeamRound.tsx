import { useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { teamById } from "@/lib/dataset";
import { roundsWithResults, teamOfRound } from "@/lib/insights";
import { useLang } from "@/lib/i18n";

function ratingColor(r: number) {
  if (r >= 8) return { bg: "var(--orange)", fg: "var(--ink)" };
  if (r >= 7) return { bg: "#0a9a48", fg: "#04140b" };
  if (r >= 6) return { bg: "#edce51", fg: "var(--ink)" };
  return { bg: "var(--live)", fg: "var(--text)" };
}

export default function TeamRound() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const [round, setRound] = useState<number | null>(null);
  if (!d) return <PageLoader />;

  const rounds = roundsWithResults(d);
  const current = round ?? rounds[rounds.length - 1] ?? 1;
  const xi = teamOfRound(d, current);

  return (
    <WebPage title="Team of the round" subtitle={`The six best-rated players of round ${current}.`} wide>
      {rounds.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {rounds.map((r) => (
            <button key={r} onClick={() => setRound(r)} className="rounded-full px-4 py-1.5 text-xs font-bold"
              style={{ background: r === current ? "var(--orange)" : "var(--raised)", color: r === current ? "var(--ink)" : "var(--muted-on-navy)" }}>
              {t("Round")} {r}
            </button>
          ))}
        </div>
      )}

      {xi.length === 0 ? (
        <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("No results in this round yet.")}</p></Panel>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {xi.map((r) => {
            const team = teamById(d, r.player.teamId)!;
            const c = ratingColor(r.rating);
            return (
              <Link key={r.player.id} to={`/player/${r.player.slug}`} className="flex items-center gap-3 rounded-[16px] p-3" style={{ background: "var(--panel)", color: "var(--text)" }}>
                <span className="relative grid place-items-center" style={{ width: 48, height: 48, borderRadius: "50%", background: "var(--paper)", flex: "none" }}>
                  <Kit team={team} size={34} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{r.player.displayName}</span>
                  <span className="block truncate text-xs" style={{ color: "var(--muted-on-navy)" }}>{team.name} · {r.player.position}</span>
                </span>
                <b className="tnum rounded-full px-2 py-0.5 text-sm font-black" style={{ background: c.bg, color: c.fg }}>{r.rating.toFixed(1)}</b>
              </Link>
            );
          })}
        </div>
      )}
      <Link to="/rating-rules" className="text-sm font-bold" style={{ color: "var(--orange)" }}>{t("How ratings work")} →</Link>
    </WebPage>
  );
}
