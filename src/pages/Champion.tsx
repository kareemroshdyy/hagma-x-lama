import { Link } from "react-router-dom";
import type { Team } from "@/lib/types";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { matchScore, playerStats, standings, topScorers, type PlayerStatLine } from "@/lib/compute";
import { lineupIndex, playerById, teamById, type Dataset } from "@/lib/dataset";
import { kickoffDay } from "@/lib/format";
import { useLang } from "@/lib/i18n";

/** Finished Final? */
export function finishedFinal(d: Dataset) {
  return d.matches.find((m) => m.stage === "final" && (m.status === "finished" || m.status === "walkover")) ?? null;
}

export default function Champion() {
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;
  const final = finishedFinal(d);

  if (!final) {
    return (
      <div className="mx-auto w-full max-w-[440px] lg:max-w-[760px]" style={{ padding: "24px 12px" }}>
        <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("The champion appears here once the final is played.")}</p></Panel>
      </div>
    );
  }

  const s = matchScore(final, d.events, d.tournament.rules);
  const home = teamById(d, final.homeTeamId)!, away = teamById(d, final.awayTeamId)!;
  const winner = s.home >= s.away ? home : away;

  const path = d.matches
    .filter((m) => m.stage !== "group" && (m.status === "finished" || m.status === "walkover") && (m.homeTeamId === winner.id || m.awayTeamId === winner.id))
    .sort((a, b) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime());

  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const lines = [...stats.values()];
  const boot = topScorers(stats, d.players, d.teams, 1)[0];
  const assist = [...lines].sort((a, b) => b.assists - a.assists).find((l) => l.assists > 0);
  const gk = [...lines].filter((l) => playerById(d, l.playerId)?.position === "GK").sort((a, b) => b.cleanSheets - a.cleanSheets).find((l) => l.cleanSheets > 0);
  const best = [...lines].sort((a, b) => b.goalsPlusAssists - a.goalsPlusAssists).find((l) => l.goalsPlusAssists > 0);
  const fair = [...standings("A", d.teams, d.matches, d.events, d.tournament.rules), ...standings("B", d.teams, d.matches, d.events, d.tournament.rules)]
    .sort((a, b) => a.cardPoints - b.cardPoints)[0];

  const finalScorers = d.events.filter((e) => e.matchId === final.id && e.type === "goal" && !e.cancelled);

  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-col gap-4 lg:max-w-[760px] lg:gap-5" style={{ padding: "20px 12px 28px" }}>
      {/* Hero */}
      <section className="rounded-[20px] p-6 text-center" style={{ background: "var(--panel)" }}>
        <div className="u-label text-xs" style={{ color: "var(--orange)" }}>{t("Champions of Volume 2")}</div>
        <span className="mx-auto my-3 grid place-items-center" style={{ width: 96, height: 96, borderRadius: "50%", background: "var(--paper)" }}><Kit team={winner} size={70} /></span>
        <div className="font-black" style={{ fontSize: 34, lineHeight: 1.05 }}>{winner.name}</div>
        <div className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>Ramadan 2027</div>
      </section>

      {/* The final */}
      <Panel>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="m-0 text-lg font-black">{t("The final")}</h2>
          <Link to="/bracket" className="text-sm font-bold" style={{ color: "var(--orange)" }}>{t("Bracket")}</Link>
        </div>
        <div className="grid items-center gap-2 text-center" style={{ gridTemplateColumns: "1fr auto 1fr" }}>
          <div className="flex flex-col items-center gap-1"><Kit team={home} size={38} /><span className="text-sm font-bold">{home.shortName}</span></div>
          <div dir="ltr" className="font-black" style={{ fontSize: 34 }}>{s.home}<span style={{ color: "var(--muted-on-navy)", margin: "0 6px" }}>-</span>{s.away}</div>
          <div className="flex flex-col items-center gap-1"><Kit team={away} size={38} /><span className="text-sm font-bold">{away.shortName}</span></div>
        </div>
        <div className="mt-2 text-center text-[13px]" style={{ color: "var(--muted-on-navy)" }}>{kickoffDay(final.kickoff)}</div>
        {finalScorers.length > 0 && (
          <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[13px]">
            {finalScorers.map((e) => <span key={e.id}>{(e.playerId ? playerById(d, e.playerId)?.displayName : "") ?? ""} {e.minute}&apos;</span>)}
          </div>
        )}
      </Panel>

      {/* Winner's path */}
      {path.length > 0 && (
        <Panel pad={false}>
          <h2 className="m-0 font-black" style={{ padding: "16px 16px 8px", fontSize: 18 }}>{t("How")} {winner.name} {t("won it")}</h2>
          {path.map((m) => {
            const ps = matchScore(m, d.events, d.tournament.rules);
            const isHome = m.homeTeamId === winner.id;
            const opp = teamById(d, isHome ? m.awayTeamId : m.homeTeamId)!;
            return (
              <Link key={m.id} to={`/match/${m.id}`} className="flex items-center gap-3 px-4" style={{ minHeight: 48, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                <span className="w-24 shrink-0 text-xs font-bold" style={{ color: "var(--muted-on-navy)" }}>{m.label}</span>
                <Kit team={opp} size={24} /><span className="flex-1 truncate text-sm">{opp.name}</span>
                <b className="tnum" dir="ltr">{isHome ? ps.home : ps.away}-{isHome ? ps.away : ps.home}</b>
              </Link>
            );
          })}
        </Panel>
      )}

      {/* Awards */}
      <Panel pad={false}>
        <div className="flex items-center px-4 pt-4">
          <h2 className="m-0 text-lg font-black">{t("Awards")}</h2>
          <Link to="/stats" className="ms-auto text-sm font-bold" style={{ color: "var(--orange)" }}>{t("All")}</Link>
        </div>
        <div className="mt-2">
          {boot && <AwardRow d={d} label={t("Golden boot")} line={boot} value={boot.goals} />}
          {assist && <AwardRow d={d} label={t("Top assister")} line={assist} value={assist.assists} />}
          {gk && <AwardRow d={d} label={t("Best goalkeeper")} line={gk} value={gk.cleanSheets} />}
          {best && <AwardRow d={d} label={t("Best player")} line={best} value={best.goalsPlusAssists} />}
          {fair && <TeamAwardRow team={teamById(d, fair.teamId)!} label={t("Fair play team")} />}
        </div>
      </Panel>

      <Panel>
        <h2 className="m-0 mb-1 text-base font-black">{t("Best predictor")}</h2>
        <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Opens when the fan prediction game launches.")}</p>
      </Panel>
    </div>
  );
}

function AwardRow({ d, label, line, value }: { d: Dataset; label: string; line: PlayerStatLine; value: number }) {
  const p = playerById(d, line.playerId)!;
  const team = teamById(d, p.teamId)!;
  return (
    <Link to={`/player/${p.slug}`} className="flex items-center gap-2.5 px-4" style={{ minHeight: 50, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
      <Kit team={team} size={28} />
      <span className="min-w-0 flex-1"><span className="block text-xs" style={{ color: "var(--muted-on-navy)" }}>{label}</span><span className="truncate font-semibold">{p.displayName}</span></span>
      <b className="text-lg font-black" style={{ color: "var(--orange)" }}>{value}</b>
    </Link>
  );
}
function TeamAwardRow({ team, label }: { team: Team; label: string }) {
  return (
    <Link to={`/team/${team.slug}`} className="flex items-center gap-2.5 px-4" style={{ minHeight: 50, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
      <Kit team={team} size={28} />
      <span className="min-w-0 flex-1"><span className="block text-xs" style={{ color: "var(--muted-on-navy)" }}>{label}</span><span className="truncate font-semibold">{team.name}</span></span>
    </Link>
  );
}
