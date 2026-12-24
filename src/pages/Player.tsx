import { Link, useParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { Card, CardMark } from "@/components/ui";
import { PageShell } from "@/components/site/PageShell";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { matchScore, playerMatchRating, playerStats } from "@/lib/compute";
import { lineupIndex, playerBySlug, teamById } from "@/lib/dataset";
import { kickoffDay } from "@/lib/format";

export default function Player() {
  const { slug = "" } = useParams();
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const player = playerBySlug(d, slug);
  if (!player || !player.publicProfile) return <Placeholder title="Player not found" />;

  const team = teamById(d, player.teamId);
  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d)).get(player.id)!;
  const idx = lineupIndex(d);

  const log = d.matches
    .filter((m) => (m.status === "finished" || m.status === "live") && idx.get(m.id)?.has(player.id))
    .sort((a, b) => new Date(b.kickoff).getTime() - new Date(a.kickoff).getTime())
    .map((m) => {
      const isHome = m.homeTeamId === player.teamId;
      const opp = teamById(d, isHome ? m.awayTeamId : m.homeTeamId)!;
      const s = matchScore(m, d.events, d.tournament.rules);
      const ev = d.events.filter((e) => e.matchId === m.id && !e.cancelled);
      const goals = ev.filter((e) => e.type === "goal" && e.playerId === player.id && e.goalKind !== "own_goal").length;
      const assists = ev.filter((e) => e.type === "goal" && e.assistPlayerId === player.id).length;
      const yellow = ev.some((e) => e.playerId === player.id && e.type === "yellow_card");
      const red = ev.some((e) => e.playerId === player.id && e.type === "red_card");
      const rating = playerMatchRating(player.id, player, m, d.events, true);
      return { m, opp, mine: isHome ? s.home : s.away, theirs: isHome ? s.away : s.home, goals, assists, yellow, red, rating };
    });

  const suspended = stats.redCards > 0 || stats.yellowCards >= d.tournament.rules.yellowsForSuspension;

  const eyebrow = `${team ? team.name + " · " : ""}#${player.shirtNumber} · ${player.position}`;

  return (
    <PageShell
      color="mustard"
      width="reading"
      title={player.displayName}
      eyebrow={eyebrow}
      cover={<div style={{ paddingTop: 6 }}><Avatar name={player.displayName} /></div>}
    >
      {suspended && (
        <div className="flex items-center gap-2 rounded-[var(--radius)] border border-warn/30 bg-warn/10 px-3 py-2.5 text-sm text-warn">
          <CardMark type={stats.redCards > 0 ? "red" : "yellow"} /> Suspension pending — misses the next match.
        </div>
      )}

      <Card className="grid grid-cols-3 gap-2 p-3 text-center sm:grid-cols-6">
        <Stat label="Apps" value={stats.appearances} /><Stat label="Goals" value={stats.goals} /><Stat label="Assists" value={stats.assists} /><Stat label="G+A" value={stats.goalsPlusAssists} />
        {player.position === "GK" && <Stat label="Clean sheets" value={stats.cleanSheets} />}
        <Stat label="Cards" value={`${stats.yellowCards}Y ${stats.redCards}R`} />
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="hx-h">Match by match</h2>
        {log.length === 0 ? (
          <Card className="px-3 py-6 text-center text-sm text-text-faint">No appearances yet.</Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="divide-y divide-border">
              {log.map(({ m, opp, mine, theirs, goals, assists, yellow, red, rating }) => (
                <Link key={m.id} to={`/match/${m.id}`} className="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-surface-2/60">
                  <TeamCrest team={opp} size={22} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate">vs {opp.shortName}</div>
                    <div className="text-[11px] text-text-faint">{kickoffDay(m.kickoff)}</div>
                  </div>
                  <span className="tnum font-semibold">{mine}-{theirs}</span>
                  <div className="flex w-20 items-center justify-end gap-1 text-xs text-text-muted">
                    {goals > 0 && <span title="Goals">⚽{goals}</span>}
                    {assists > 0 && <span title="Assists">A{assists}</span>}
                    {yellow && <CardMark type="yellow" />}{red && <CardMark type="red" />}
                  </div>
                  {rating != null && <span className="tnum w-9 rounded bg-accent/15 px-1 py-0.5 text-center text-xs font-bold text-accent-text">{rating.toFixed(1)}</span>}
                </Link>
              ))}
            </div>
          </Card>
        )}
      </section>
    </PageShell>
  );
}

function Avatar({ name }: { name: string }) {
  const initials = name.split(" ").map((n) => n[0]).slice(0, 2).join("");
  return (
    <span className="grid place-items-center rounded-full" style={{ width: 72, height: 72, background: "var(--paper)", color: "var(--ink)", border: "3px solid var(--ink)", font: "900 24px/1 var(--font-sans)" }}>
      {initials}
    </span>
  );
}
function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="tnum text-lg font-bold">{value}</div>
      <div className="u-label text-[10px] text-text-faint">{label}</div>
    </div>
  );
}
