import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { matchScore, playerStats, standings } from "@/lib/compute";
import { lineupIndex, playerById, teamById } from "@/lib/dataset";
import { allRated } from "@/lib/insights";
import { finishedFinal } from "@/pages/Champion";
import { useLang } from "@/lib/i18n";
import type { Match } from "@/lib/types";

export default function History() {
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;

  const final = finishedFinal(d);
  const champ = final ? (() => { const s = matchScore(final, d.events, d.tournament.rules); const w = s.home >= s.away ? final.homeTeamId : final.awayTeamId; return { team: teamById(d, w)!, final, s }; })() : null;

  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const lines = [...stats.values()];
  const rated = allRated(d);
  const topGoals = [...lines].sort((a, b) => b.goals - a.goals)[0];
  const topAssist = [...lines].sort((a, b) => b.assists - a.assists)[0];
  const bestGK = rated.filter((r) => r.player.position === "GK").sort((a, b) => b.rating - a.rating)[0];
  const bestPlayer = [...rated].sort((a, b) => b.rating - a.rating)[0];
  const fair = [
    ...(d.teams.some((x) => x.group === "A") ? standings("A", d.teams, d.matches, d.events, d.tournament.rules) : []),
    ...(d.teams.some((x) => x.group === "B") ? standings("B", d.teams, d.matches, d.events, d.tournament.rules) : []),
  ].sort((a, b) => a.cardPoints - b.cardPoints)[0];

  const finished = d.matches.filter((m) => m.status === "finished");
  const withScore = finished.map((m) => ({ m, s: matchScore(m, d.events, d.tournament.rules) }));
  const biggest = [...withScore].filter((x) => Math.abs(x.s.home - x.s.away) > 0).sort((a, b) => Math.abs(b.s.home - b.s.away) - Math.abs(a.s.home - a.s.away))[0];
  const mostGoals = [...withScore].sort((a, b) => (b.s.home + b.s.away) - (a.s.home + a.s.away))[0];

  const nm = (pid?: string) => (pid ? playerById(d, pid)?.displayName ?? "" : "");
  const tn = (tid?: string) => (tid ? teamById(d, tid)?.name ?? "" : "");

  return (
    <WebPage title="History" subtitle="Every volume, kept for good." wide>
      <Panel>
        <h2 className="m-0 font-black" style={{ fontSize: 18 }}>{d.tournament.name}</h2>
        {champ ? (
          <div className="mt-2 flex items-center gap-3">
            <span className="grid place-items-center" style={{ width: 48, height: 48, borderRadius: "50%", background: "var(--paper)" }}><Kit team={champ.team} size={34} /></span>
            <div>
              <div className="font-black">{champ.team.name}, {t("champions")}</div>
              <div className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Final")}: {teamById(d, champ.final.homeTeamId)?.shortName} {champ.s.home}-{champ.s.away} {teamById(d, champ.final.awayTeamId)?.shortName}</div>
            </div>
          </div>
        ) : <p className="m-0 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Still being played — the champion is crowned after the final.")}</p>}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel pad={false}>
          <h2 className="m-0 px-4 pt-4 font-black" style={{ fontSize: 16 }}>{t("Awards")}</h2>
          <div className="mt-2">
            {topGoals?.goals > 0 && <Award label={t("Golden boot")} who={nm(topGoals.playerId)} detail={`${topGoals.goals} ${t("goals")}`} />}
            {topAssist?.assists > 0 && <Award label={t("Top assister")} who={nm(topAssist.playerId)} detail={`${topAssist.assists} ${t("assists")}`} />}
            {bestGK && <Award label={t("Best goalkeeper")} who={bestGK.player.displayName} detail={bestGK.rating.toFixed(1)} />}
            {bestPlayer && <Award label={t("Best player")} who={bestPlayer.player.displayName} detail={bestPlayer.rating.toFixed(1)} />}
            {fair && <Award label={t("Fair play team")} who={tn(fair.teamId)} detail={`${fair.cardPoints} ${t("card points")}`} />}
          </div>
        </Panel>

        <Panel pad={false}>
          <h2 className="m-0 px-4 pt-4 font-black" style={{ fontSize: 16 }}>{t("Records")}</h2>
          <div className="mt-2">
            {biggest && <Record label={t("Biggest win")} m={biggest.m} d={d} value={`${Math.abs(biggest.s.home - biggest.s.away)} ${t("goals")}`} score={`${biggest.s.home}-${biggest.s.away}`} />}
            {mostGoals && <Record label={t("Most goals in a match")} m={mostGoals.m} d={d} value={`${mostGoals.s.home + mostGoals.s.away}`} score={`${mostGoals.s.home}-${mostGoals.s.away}`} />}
            {finished.length === 0 && <p className="px-4 pb-4 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Records appear as matches are played.")}</p>}
          </div>
        </Panel>
      </div>

      <Panel>
        <h2 className="m-0 mb-1 font-black" style={{ fontSize: 16 }}>{t("Volume 1")}</h2>
        <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Results were not recorded, so records begin with Volume 2.")}</p>
      </Panel>
    </WebPage>
  );
}

function Award({ label, who, detail }: { label: string; who: string; detail: string }) {
  return (
    <div className="flex items-center gap-3 px-4" style={{ minHeight: 48, borderTop: "1px solid var(--navy-line)" }}>
      <span className="w-32 shrink-0 text-xs font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{label}</span>
      <span className="flex-1 truncate text-sm font-semibold">{who}</span>
      <b className="text-sm" style={{ color: "var(--orange)" }}>{detail}</b>
    </div>
  );
}
function Record({ label, m, d, value, score }: { label: string; m: Match; d: NonNullable<ReturnType<typeof useData>["dataset"]>; value: string; score: string }) {
  const home = teamById(d, m.homeTeamId)!, away = teamById(d, m.awayTeamId)!;
  return (
    <Link to={`/match/${m.id}`} className="flex items-center gap-3 px-4" style={{ minHeight: 52, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{label}</span>
        <span className="block truncate text-sm font-semibold">{home.shortName} {score} {away.shortName}</span>
      </span>
      <b className="text-sm" style={{ color: "var(--orange)" }}>{value}</b>
    </Link>
  );
}
