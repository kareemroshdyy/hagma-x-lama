import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { matchScore } from "@/lib/compute";
import { teamById, playerById } from "@/lib/dataset";
import { byKickoff } from "@/lib/views";
import { asset } from "@/lib/asset";
import { useLang } from "@/lib/i18n";

const TILE = `url(${asset("brand/graphics/pattern-navy.svg")}) center / 90px 90px, var(--raised)`;

export default function Media() {
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;

  const played = d.matches.filter((m) => m.status === "finished").sort((a, b) => -byKickoff(a, b)).slice(0, 5);

  return (
    <WebPage title="Photos and clips" subtitle="Added by the organizers after each match." wide>
      {played.length === 0 ? (
        <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Photos appear here once matches are played.")}</p></Panel>
      ) : (
        played.map((m) => {
          const home = teamById(d, m.homeTeamId)!, away = teamById(d, m.awayTeamId)!;
          const s = matchScore(m, d.events, d.tournament.rules);
          const scorers = d.events.filter((e) => e.matchId === m.id && e.type === "goal" && !e.cancelled && e.playerId)
            .map((e) => playerById(d, e.playerId!)?.displayName).filter(Boolean).slice(0, 3);
          return (
            <Panel key={m.id}>
              <div className="mb-3 flex items-center justify-between">
                <Link to={`/match/${m.id}`} className="font-black" style={{ color: "var(--text)" }}>{home.shortName} {s.home}-{s.away} {away.shortName}</Link>
                <span className="text-xs" style={{ color: "var(--muted-on-navy)" }}>{m.label}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="rounded-[12px]" style={{ aspectRatio: "4 / 3", background: TILE }} aria-label={t("Photo")} />
                ))}
              </div>
              {scorers.length > 0 && <p className="m-0 mt-2 text-xs" style={{ color: "var(--muted-on-navy)" }}>{t("Shown")}: {scorers.join(", ")}</p>}
            </Panel>
          );
        })
      )}
    </WebPage>
  );
}
