import { Link, useParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { matchScore, playerMatchRating, playerStats } from "@/lib/compute";
import { lineupIndex, playerBySlug, teamById } from "@/lib/dataset";
import { kickoffDay } from "@/lib/format";
import { useLang } from "@/lib/i18n";

export default function Player() {
  const { slug = "" } = useParams();
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;
  const player = playerBySlug(d, slug);
  if (!player || !player.publicProfile) return <Placeholder title="Player not found" />;
  const team = teamById(d, player.teamId);
  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d)).get(player.id)!;
  const idx = lineupIndex(d);

  const log = d.matches
    .filter((m) => ["finished", "live"].includes(m.status) && idx.get(m.id)?.has(player.id))
    .sort((a, b) => new Date(b.kickoff).getTime() - new Date(a.kickoff).getTime())
    .map((m) => {
      const isHome = m.homeTeamId === player.teamId;
      const opp = teamById(d, isHome ? m.awayTeamId : m.homeTeamId)!;
      const s = matchScore(m, d.events, d.tournament.rules);
      const ev = d.events.filter((e) => e.matchId === m.id && !e.cancelled);
      const goals = ev.filter((e) => e.type === "goal" && e.playerId === player.id && e.goalKind !== "own_goal").length;
      const assists = ev.filter((e) => e.type === "goal" && e.assistPlayerId === player.id).length;
      const rating = playerMatchRating(player.id, player, m, d.events, true);
      return { m, opp, mine: isHome ? s.home : s.away, theirs: isHome ? s.away : s.home, goals, assists, rating, live: m.status === "live" };
    });

  const ratings = log.map((l) => l.rating).filter((r): r is number => r != null);
  const avg = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length) : null;

  return (
    <WebPage>
      <Panel>
        <div className="flex items-center gap-3">
          <span className="grid place-items-center" style={{ width: 64, height: 80, borderRadius: 14, background: "var(--paper)", flex: "none" }}>{team && <Kit team={team} size={46} />}</span>
          <div className="min-w-0 flex-1">
            <div className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{team?.name}{player.shirtNumber ? `, ${t("number")} ${player.shirtNumber}` : ""}</div>
            <div className="truncate text-xl font-black">{player.displayName}</div>
            <div className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{player.position}</div>
          </div>
          <Link to="/account" className="rounded-full px-4 py-2 text-sm font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{t("Follow")}</Link>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2">
          <Tile v={stats.appearances} l={t("Matches")} />
          <Tile v={stats.goals} l={t("Goals")} />
          <Tile v={stats.assists} l={t("Assists")} />
          <Tile v={avg != null ? avg.toFixed(1) : "—"} l={t("Rating")} />
        </div>
      </Panel>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5">
      {log.length > 0 && (
        <Panel pad={false}>
          <h3 className="m-0 font-bold" style={{ padding: "14px 16px", fontSize: 16 }}>{t("Match by match")}</h3>
          {log.map(({ m, opp, mine, theirs, goals, assists, rating, live }) => (
            <Link key={m.id} to={`/match/${m.id}`} className="flex items-center gap-3 px-4" style={{ minHeight: 52, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
              <Kit team={opp} size={26} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold" dir="ltr">{opp.shortName}, {mine}-{theirs}{live ? ` · ${t("Live")}` : ""}</div>
                <div className="text-[12px]" style={{ color: "var(--muted-on-navy)" }}>
                  {goals > 0 ? `${goals} ${t("Goals")}` : ""}{goals > 0 && assists > 0 ? " · " : ""}{assists > 0 ? `${assists} ${t("Assists")}` : ""}{goals === 0 && assists === 0 ? t("Appeared") : ""}
                </div>
              </div>
              {rating != null && <b className="rounded-full px-2 py-0.5 text-sm" style={{ background: "var(--raised)", color: "var(--text)" }}>{rating.toFixed(1)}</b>}
            </Link>
          ))}
        </Panel>
      )}

      <Panel>
        <h3 className="m-0 mb-1 font-bold" style={{ fontSize: 16 }}>{t("Goal involvement")}</h3>
        <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>
          {stats.goals + stats.assists > 0
            ? `${player.displayName}: ${stats.goals} ${t("Goals")}, ${stats.assists} ${t("Assists")}.`
            : t("No goals or assists yet.")}
          {" "}
          {stats.redCards === 0 && stats.yellowCards === 0 ? t("No cards, no suspension.") : ""}
        </p>
      </Panel>
      </div>
    </WebPage>
  );
}

function Tile({ v, l }: { v: number | string; l: string }) {
  return <div className="rounded-[14px] py-2.5 text-center" style={{ background: "var(--raised)" }}><div className="tnum text-xl font-black">{v}</div><div className="text-[10px]" style={{ color: "var(--muted-on-navy)" }}>{l}</div></div>;
}
