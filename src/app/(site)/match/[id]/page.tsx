import Link from "next/link";
import { notFound } from "next/navigation";
import { TeamCrest } from "@/components/crest";
import { Card, CardMark, Pill } from "@/components/ui";
import { matchScore, playerMatchRating } from "@/lib/compute";
import {
  eventsForMatch,
  getDataset,
  lineupsForMatch,
  matchById,
  playerById,
  teamById,
} from "@/lib/data";
import { goalKindLabel, kickoffDay, kickoffTime } from "@/lib/format";
import type { MatchEvent } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function MatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const d = await getDataset();
  const match = matchById(d, id);
  if (!match) notFound();

  const home = teamById(d, match.homeTeamId)!;
  const away = teamById(d, match.awayTeamId)!;
  const events = eventsForMatch(d, match.id);
  const lineups = lineupsForMatch(d, match.id);
  const played =
    match.status === "live" ||
    match.status === "finished" ||
    match.status === "walkover";
  const score = played ? matchScore(match, d.events, d.tournament.rules) : null;

  const goals = events.filter((e) => e.type === "goal");
  const nameOf = (pid: string | null) =>
    pid ? playerById(d, pid)?.displayName ?? "" : "";
  const slugOf = (pid: string | null) =>
    pid ? playerById(d, pid)?.slug ?? "" : "";

  // Player of the match: highest rating among those who appeared (finished only)
  let potm: { playerId: string; rating: number } | null = null;
  if (match.status === "finished") {
    for (const l of lineups) {
      const pl = playerById(d, l.playerId);
      if (!pl) continue;
      const r = playerMatchRating(pl.id, pl, match, d.events, true);
      if (r != null && (!potm || r > potm.rating))
        potm = { playerId: pl.id, rating: r };
    }
  }

  // Head-to-head: previous finished meetings
  const h2h = d.matches.filter(
    (m) =>
      m.id !== match.id &&
      m.status === "finished" &&
      ((m.homeTeamId === home.id && m.awayTeamId === away.id) ||
        (m.homeTeamId === away.id && m.awayTeamId === home.id)),
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-text-faint">
          <span>
            {match.label}
            {match.group ? ` · Group ${match.group}` : ""}
          </span>
          <span>{match.pitch}</span>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <HeaderTeam team={home} />
          <div className="text-center">
            {score ? (
              <div className="text-4xl font-extrabold tnum leading-none">
                {score.home}
                <span className="mx-1 text-text-faint">-</span>
                {score.away}
              </div>
            ) : (
              <div className="text-2xl font-bold tnum">
                {kickoffTime(match.kickoff)}
              </div>
            )}
            <div className="mt-2 flex justify-center">
              {match.status === "live" ? (
                <Pill tone="live">
                  <span className="live-dot" />
                  {match.clockMinute != null ? `${match.clockMinute}'` : "LIVE"}
                </Pill>
              ) : match.status === "finished" ? (
                <Pill tone="muted">Full time</Pill>
              ) : match.status === "scheduled" ? (
                <Pill tone="muted">{kickoffDay(match.kickoff)}</Pill>
              ) : (
                <Pill tone="warn">{match.status}</Pill>
              )}
            </div>
          </div>
          <HeaderTeam team={away} />
        </div>

        {/* scorers under the score */}
        {goals.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3 text-xs">
            <ScorerCol
              goals={goals.filter((g) => g.teamId === home.id)}
              nameOf={nameOf}
              align="left"
            />
            <ScorerCol
              goals={goals.filter((g) => g.teamId === away.id)}
              nameOf={nameOf}
              align="right"
            />
          </div>
        )}
      </Card>

      {/* Player of the match */}
      {potm && (
        <Card className="flex items-center gap-3 p-3">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-text-faint">
            Player of the match
          </span>
          <Link
            href={`/player/${slugOf(potm.playerId)}`}
            className="ml-auto flex items-center gap-2 text-sm font-semibold"
          >
            {nameOf(potm.playerId)}
            <span className="rounded bg-accent/15 px-1.5 py-0.5 text-xs font-bold text-accent tnum">
              {potm.rating.toFixed(1)}
            </span>
          </Link>
        </Card>
      )}

      {/* Timeline */}
      {events.length > 0 && (
        <section>
          <h2 className="px-1 pb-2 text-sm font-semibold uppercase tracking-wide text-text-muted">
            Timeline
          </h2>
          <Card className="p-2">
            <ol className="relative">
              {events.map((e) => (
                <TimelineRow
                  key={e.id}
                  event={e}
                  isHome={e.teamId === home.id}
                  nameOf={nameOf}
                  slugOf={slugOf}
                />
              ))}
            </ol>
          </Card>
        </section>
      )}

      {/* Lineups */}
      {lineups.length > 0 && (
        <section>
          <h2 className="px-1 pb-2 text-sm font-semibold uppercase tracking-wide text-text-muted">
            Lineups
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <LineupCol
              teamName={home.name}
              lineups={lineups.filter((l) => l.teamId === home.id)}
              nameOf={nameOf}
              slugOf={slugOf}
            />
            <LineupCol
              teamName={away.name}
              lineups={lineups.filter((l) => l.teamId === away.id)}
              nameOf={nameOf}
              slugOf={slugOf}
            />
          </div>
        </section>
      )}

      {/* Head-to-head */}
      {h2h.length > 0 && (
        <section>
          <h2 className="px-1 pb-2 text-sm font-semibold uppercase tracking-wide text-text-muted">
            Head-to-head
          </h2>
          <Card className="divide-y divide-border">
            {h2h.map((m) => {
              const s = matchScore(m, d.events, d.tournament.rules);
              const mh = teamById(d, m.homeTeamId)!;
              const ma = teamById(d, m.awayTeamId)!;
              return (
                <Link
                  key={m.id}
                  href={`/match/${m.id}`}
                  className="flex items-center justify-between px-3 py-2 text-sm hover:bg-surface-2/60"
                >
                  <span className="text-text-muted">{kickoffDay(m.kickoff)}</span>
                  <span className="font-medium tnum">
                    {mh.shortName} {s.home}-{s.away} {ma.shortName}
                  </span>
                </Link>
              );
            })}
          </Card>
        </section>
      )}
    </div>
  );
}

function HeaderTeam({ team }: { team: ReturnType<typeof teamById> }) {
  if (!team) return null;
  return (
    <Link href={`/team/${team.slug}`} className="flex flex-col items-center gap-2">
      <TeamCrest team={team} size={52} />
      <span className="text-center text-sm font-semibold leading-tight">
        {team.name}
      </span>
    </Link>
  );
}

function ScorerCol({
  goals,
  nameOf,
  align,
}: {
  goals: MatchEvent[];
  nameOf: (id: string | null) => string;
  align: "left" | "right";
}) {
  return (
    <ul className={`space-y-1 ${align === "right" ? "text-right" : "text-left"}`}>
      {goals.map((g) => (
        <li key={g.id} className="text-text-muted">
          <span className="font-medium text-text">{nameOf(g.playerId)}</span>{" "}
          <span className="text-text-faint tnum">{g.minute}&apos;</span>{" "}
          {goalKindLabel(g.goalKind) && (
            <span className="text-text-faint">({goalKindLabel(g.goalKind)})</span>
          )}
        </li>
      ))}
    </ul>
  );
}

function TimelineRow({
  event,
  isHome,
  nameOf,
  slugOf,
}: {
  event: MatchEvent;
  isHome: boolean;
  nameOf: (id: string | null) => string;
  slugOf: (id: string | null) => string;
}) {
  const icon = () => {
    switch (event.type) {
      case "goal":
        return <GoalIcon />;
      case "yellow_card":
      case "second_yellow":
        return <CardMark type="yellow" />;
      case "red_card":
        return <CardMark type="red" />;
      default:
        return <span className="text-text-faint">•</span>;
    }
  };
  const label = () => {
    if (event.type === "goal") {
      const assist = event.assistPlayerId
        ? ` (assist ${nameOf(event.assistPlayerId)})`
        : "";
      return (
        <>
          <Link href={`/player/${slugOf(event.playerId)}`} className="font-semibold">
            {nameOf(event.playerId)}
          </Link>
          {goalKindLabel(event.goalKind) && (
            <span className="text-text-faint"> {goalKindLabel(event.goalKind)}</span>
          )}
          <span className="text-text-muted">{assist}</span>
        </>
      );
    }
    return <span className="text-text-muted">{nameOf(event.playerId)}</span>;
  };
  return (
    <li
      className={`flex items-center gap-2 px-2 py-1.5 text-sm ${
        isHome ? "flex-row" : "flex-row-reverse text-right"
      }`}
    >
      <span className="w-8 shrink-0 text-center text-xs font-semibold text-text-faint tnum">
        {event.minute}&apos;
      </span>
      <span className="shrink-0">{icon()}</span>
      <span className="min-w-0 flex-1">{label()}</span>
    </li>
  );
}

function LineupCol({
  teamName,
  lineups,
  nameOf,
  slugOf,
}: {
  teamName: string;
  lineups: ReturnType<typeof lineupsForMatch>;
  nameOf: (id: string | null) => string;
  slugOf: (id: string | null) => string;
}) {
  const starters = lineups.filter((l) => l.role === "starter");
  const subs = lineups.filter((l) => l.role === "substitute");
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
        {teamName}
      </div>
      <ul className="divide-y divide-border">
        {starters.map((l) => (
          <li key={l.playerId} className="flex items-center gap-2 px-3 py-2 text-sm">
            <Link href={`/player/${slugOf(l.playerId)}`} className="flex-1 truncate">
              {nameOf(l.playerId)}
            </Link>
            {l.isGoalkeeper && <Badge>GK</Badge>}
            {l.isCaptain && <Badge>C</Badge>}
          </li>
        ))}
      </ul>
      {subs.length > 0 && (
        <>
          <div className="border-y border-border bg-surface-2/40 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-text-faint">
            Substitutes
          </div>
          <ul className="divide-y divide-border">
            {subs.map((l) => (
              <li
                key={l.playerId}
                className="flex items-center gap-2 px-3 py-2 text-sm text-text-muted"
              >
                <Link href={`/player/${slugOf(l.playerId)}`} className="flex-1 truncate">
                  {nameOf(l.playerId)}
                </Link>
                {l.isGoalkeeper && <Badge>GK</Badge>}
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold text-text-muted">
      {children}
    </span>
  );
}

function GoalIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-label="Goal">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 7.5l3.2 2.3-1.2 3.7h-4L8.8 9.8 12 7.5z"
        fill="currentColor"
      />
    </svg>
  );
}
