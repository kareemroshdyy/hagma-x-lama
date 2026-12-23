import Link from "next/link";
import { notFound } from "next/navigation";
import { TeamCrest } from "@/components/crest";
import { Card, CardMark } from "@/components/ui";
import {
  matchScore,
  playerMatchRating,
  playerStats,
} from "@/lib/compute";
import {
  getDataset,
  lineupIndex,
  playerBySlug,
  teamById,
} from "@/lib/data";
import { kickoffDay } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PlayerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const d = await getDataset();
  const player = playerBySlug(d, slug);
  if (!player || !player.publicProfile) notFound();

  const team = teamById(d, player.teamId);
  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d)).get(
    player.id,
  )!;
  const idx = lineupIndex(d);

  // Match-by-match log
  const log = d.matches
    .filter(
      (m) =>
        (m.status === "finished" || m.status === "live") &&
        idx.get(m.id)?.has(player.id),
    )
    .sort((a, b) => new Date(b.kickoff).getTime() - new Date(a.kickoff).getTime())
    .map((m) => {
      const isHome = m.homeTeamId === player.teamId;
      const opp = teamById(d, isHome ? m.awayTeamId : m.homeTeamId)!;
      const s = matchScore(m, d.events, d.tournament.rules);
      const mine = isHome ? s.home : s.away;
      const theirs = isHome ? s.away : s.home;
      const ev = d.events.filter((e) => e.matchId === m.id && !e.cancelled);
      const goals = ev.filter(
        (e) => e.type === "goal" && e.playerId === player.id && e.goalKind !== "own_goal",
      ).length;
      const assists = ev.filter(
        (e) => e.type === "goal" && e.assistPlayerId === player.id,
      ).length;
      const yellow = ev.some(
        (e) => e.playerId === player.id && e.type === "yellow_card",
      );
      const red = ev.some(
        (e) => e.playerId === player.id && e.type === "red_card",
      );
      const rating = playerMatchRating(player.id, player, m, d.events, true);
      return { m, opp, mine, theirs, goals, assists, yellow, red, rating };
    });

  // Suspension status (derived): any red, or >= configured yellows.
  const suspended =
    stats.redCards > 0 ||
    stats.yellowCards >= d.tournament.rules.yellowsForSuspension;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 px-1 pt-2">
        <Avatar name={player.displayName} photo={player.photo} />
        <div>
          <h1 className="text-xl font-bold">{player.displayName}</h1>
          <p className="text-sm text-text-muted">
            {team && (
              <Link href={`/team/${team.slug}`} className="inline-flex items-center gap-1.5">
                <TeamCrest team={team} size={18} /> {team.name}
              </Link>
            )}
            {" · "}#{player.shirtNumber} · {player.position}
          </p>
        </div>
      </div>

      {suspended && (
        <div className="flex items-center gap-2 rounded-[var(--radius)] border border-warn/30 bg-warn/10 px-3 py-2.5 text-sm text-warn">
          <CardMark type={stats.redCards > 0 ? "red" : "yellow"} />
          Suspension pending — misses the next match.
        </div>
      )}

      {/* totals */}
      <Card className="grid grid-cols-3 gap-2 p-3 text-center sm:grid-cols-6">
        <Stat label="Apps" value={stats.appearances} />
        <Stat label="Goals" value={stats.goals} />
        <Stat label="Assists" value={stats.assists} />
        <Stat label="G+A" value={stats.goalsPlusAssists} />
        {player.position === "GK" && (
          <Stat label="Clean sheets" value={stats.cleanSheets} />
        )}
        <Stat label="Cards" value={`${stats.yellowCards}Y ${stats.redCards}R`} />
      </Card>

      {/* match log */}
      <section>
        <h2 className="px-1 pb-1.5 text-xs font-semibold uppercase tracking-wide text-text-faint">
          Match by match
        </h2>
        {log.length === 0 ? (
          <Card className="px-3 py-6 text-center text-sm text-text-faint">
            No appearances yet.
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="divide-y divide-border">
              {log.map(({ m, opp, mine, theirs, goals, assists, yellow, red, rating }) => (
                <Link
                  key={m.id}
                  href={`/match/${m.id}`}
                  className="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-surface-2/60"
                >
                  <TeamCrest team={opp} size={22} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate">vs {opp.shortName}</div>
                    <div className="text-[11px] text-text-faint">
                      {kickoffDay(m.kickoff)}
                    </div>
                  </div>
                  <span className="font-semibold tnum">
                    {mine}-{theirs}
                  </span>
                  <div className="flex w-20 items-center justify-end gap-1 text-xs text-text-muted">
                    {goals > 0 && <span title="Goals">⚽{goals}</span>}
                    {assists > 0 && <span title="Assists">A{assists}</span>}
                    {yellow && <CardMark type="yellow" />}
                    {red && <CardMark type="red" />}
                  </div>
                  {rating != null && (
                    <span className="w-9 rounded bg-accent/15 px-1 py-0.5 text-center text-xs font-bold text-accent tnum">
                      {rating.toFixed(1)}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}

function Avatar({ name, photo }: { name: string; photo: string | null }) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={photo}
        alt=""
        className="h-16 w-16 rounded-full object-cover"
      />
    );
  }
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");
  return (
    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-2 text-xl font-bold text-text-muted">
      {initials}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="text-lg font-bold tnum">{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-text-faint">
        {label}
      </div>
    </div>
  );
}
