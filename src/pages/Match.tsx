import { Link, useParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { Card, CardMark, Pill } from "@/components/ui";
import { PageShell } from "@/components/site/PageShell";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { matchScore, playerMatchRating } from "@/lib/compute";
import {
  eventsForMatch,
  lineupsForMatch,
  matchById,
  playerById,
  teamById,
  type Dataset,
} from "@/lib/dataset";
import { goalKindLabel, kickoffDay, kickoffTime } from "@/lib/format";
import type { MatchEvent } from "@/lib/types";

export default function Match() {
  const { id = "" } = useParams();
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const match = matchById(d, id);
  if (!match) return <Placeholder title="Match not found" />;

  const home = teamById(d, match.homeTeamId)!;
  const away = teamById(d, match.awayTeamId)!;
  const events = eventsForMatch(d, match.id);
  const lineups = lineupsForMatch(d, match.id);
  const played = match.status === "live" || match.status === "finished" || match.status === "walkover";
  const score = played ? matchScore(match, d.events, d.tournament.rules) : null;
  const goals = events.filter((e) => e.type === "goal");
  const nameOf = (pid: string | null) => (pid ? playerById(d, pid)?.displayName ?? "" : "");
  const slugOf = (pid: string | null) => (pid ? playerById(d, pid)?.slug ?? "" : "");

  let potm: { playerId: string; rating: number } | null = null;
  if (match.status === "finished") {
    for (const l of lineups) {
      const pl = playerById(d, l.playerId);
      if (!pl) continue;
      const r = playerMatchRating(pl.id, pl, match, d.events, true);
      if (r != null && (!potm || r > potm.rating)) potm = { playerId: pl.id, rating: r };
    }
  }

  const h2h = d.matches.filter(
    (m) => m.id !== match.id && m.status === "finished" &&
      ((m.homeTeamId === home.id && m.awayTeamId === away.id) || (m.homeTeamId === away.id && m.awayTeamId === home.id)),
  );

  return (
    <PageShell color="navy" width="reading">
      {/* Header */}
      <Card className="p-4">
        <div className="u-label mb-3 flex items-center justify-between text-[11px] text-text-faint">
          <span>{match.label}{match.group ? ` · Group ${match.group}` : ""}</span>
          <span>{match.pitch}</span>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <HeaderTeam team={home} />
          <div className="text-center">
            {score ? (
              <div className="tnum text-4xl font-extrabold leading-none">{score.home}<span className="mx-1 text-text-faint">-</span>{score.away}</div>
            ) : (
              <div className="tnum text-2xl font-bold">{kickoffTime(match.kickoff)}</div>
            )}
            <div className="mt-2 flex justify-center">
              {match.status === "live" ? (
                <Pill tone="live"><span className="live-dot" />{match.clockMinute != null ? `${match.clockMinute}'` : "LIVE"}</Pill>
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

        {goals.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3 text-xs">
            <ScorerCol goals={goals.filter((g) => g.teamId === home.id)} nameOf={nameOf} align="left" />
            <ScorerCol goals={goals.filter((g) => g.teamId === away.id)} nameOf={nameOf} align="right" />
          </div>
        )}
      </Card>

      {potm && (
        <Card className="flex items-center gap-3 p-3">
          <span className="u-label text-[11px] text-text-faint">Player of the match</span>
          <Link to={`/player/${slugOf(potm.playerId)}`} className="ml-auto flex items-center gap-2 text-sm font-semibold">
            {nameOf(potm.playerId)}
            <span className="tnum rounded bg-accent/15 px-1.5 py-0.5 text-xs font-bold text-accent-text">{potm.rating.toFixed(1)}</span>
          </Link>
        </Card>
      )}

      {events.length > 0 && (
        <section>
          <h2 className="u-label px-1 pb-2 text-sm text-text-muted">Timeline</h2>
          <Card className="p-2">
            <ol>
              {events.map((e) => <TimelineRow key={e.id} event={e} isHome={e.teamId === home.id} nameOf={nameOf} slugOf={slugOf} />)}
            </ol>
          </Card>
        </section>
      )}

      {lineups.length > 0 && (
        <section>
          <h2 className="u-label px-1 pb-2 text-sm text-text-muted">Lineups</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <LineupCol teamName={home.name} lineups={lineups.filter((l) => l.teamId === home.id)} nameOf={nameOf} slugOf={slugOf} />
            <LineupCol teamName={away.name} lineups={lineups.filter((l) => l.teamId === away.id)} nameOf={nameOf} slugOf={slugOf} />
          </div>
        </section>
      )}

      {h2h.length > 0 && (
        <section>
          <h2 className="u-label px-1 pb-2 text-sm text-text-muted">Head-to-head</h2>
          <Card className="divide-y divide-border">
            {h2h.map((m) => {
              const s = matchScore(m, d.events, d.tournament.rules);
              const mh = teamById(d, m.homeTeamId)!, ma = teamById(d, m.awayTeamId)!;
              return (
                <Link key={m.id} to={`/match/${m.id}`} className="flex items-center justify-between px-3 py-2 text-sm hover:bg-surface-2/60">
                  <span className="text-text-muted">{kickoffDay(m.kickoff)}</span>
                  <span className="tnum font-medium">{mh.shortName} {s.home}-{s.away} {ma.shortName}</span>
                </Link>
              );
            })}
          </Card>
        </section>
      )}
    </PageShell>
  );
}

function HeaderTeam({ team }: { team: ReturnType<typeof teamById> }) {
  if (!team) return null;
  return (
    <Link to={`/team/${team.slug}`} className="flex flex-col items-center gap-2">
      <TeamCrest team={team} size={52} />
      <span className="text-center text-sm font-semibold leading-tight">{team.name}</span>
    </Link>
  );
}
function ScorerCol({ goals, nameOf, align }: { goals: MatchEvent[]; nameOf: (id: string | null) => string; align: "left" | "right" }) {
  return (
    <ul className={`space-y-1 ${align === "right" ? "text-right" : "text-left"}`}>
      {goals.map((g) => (
        <li key={g.id} className="text-text-muted">
          <span className="font-medium text-text">{nameOf(g.playerId)}</span>{" "}
          <span className="tnum text-text-faint">{g.minute}&apos;</span>{" "}
          {goalKindLabel(g.goalKind) && <span className="text-text-faint">({goalKindLabel(g.goalKind)})</span>}
        </li>
      ))}
    </ul>
  );
}
function TimelineRow({ event, isHome, nameOf, slugOf }: { event: MatchEvent; isHome: boolean; nameOf: (id: string | null) => string; slugOf: (id: string | null) => string }) {
  const icon = event.type === "goal" ? <GoalIcon /> : event.type === "red_card" ? <CardMark type="red" /> : (event.type === "yellow_card" || event.type === "second_yellow") ? <CardMark type="yellow" /> : <span className="text-text-faint">•</span>;
  return (
    <li className={`flex items-center gap-2 px-2 py-1.5 text-sm ${isHome ? "flex-row" : "flex-row-reverse text-right"}`}>
      <span className="tnum w-8 shrink-0 text-center text-xs font-semibold text-text-faint">{event.minute}&apos;</span>
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0 flex-1">
        {event.type === "goal" ? (
          <>
            <Link to={`/player/${slugOf(event.playerId)}`} className="font-semibold">{nameOf(event.playerId)}</Link>
            {goalKindLabel(event.goalKind) && <span className="text-text-faint"> {goalKindLabel(event.goalKind)}</span>}
            {event.assistPlayerId && <span className="text-text-muted"> (assist {nameOf(event.assistPlayerId)})</span>}
          </>
        ) : (
          <span className="text-text-muted">{nameOf(event.playerId)}</span>
        )}
      </span>
    </li>
  );
}
function LineupCol({ teamName, lineups, nameOf, slugOf }: { teamName: string; lineups: ReturnType<typeof lineupsForMatch>; nameOf: (id: string | null) => string; slugOf: (id: string | null) => string }) {
  const starters = lineups.filter((l) => l.role === "starter");
  const subs = lineups.filter((l) => l.role === "substitute");
  return (
    <Card className="overflow-hidden">
      <div className="u-label border-b border-border px-3 py-2 text-xs text-text-muted">{teamName}</div>
      <ul className="divide-y divide-border">
        {starters.map((l) => (
          <li key={l.playerId} className="flex items-center gap-2 px-3 py-2 text-sm">
            <Link to={`/player/${slugOf(l.playerId)}`} className="flex-1 truncate">{nameOf(l.playerId)}</Link>
            {l.isGoalkeeper && <Badge>GK</Badge>}{l.isCaptain && <Badge>C</Badge>}
          </li>
        ))}
      </ul>
      {subs.length > 0 && (
        <>
          <div className="u-label border-y border-border bg-surface-2/40 px-3 py-1 text-[10px] text-text-faint">Substitutes</div>
          <ul className="divide-y divide-border">
            {subs.map((l) => (
              <li key={l.playerId} className="flex items-center gap-2 px-3 py-2 text-sm text-text-muted">
                <Link to={`/player/${slugOf(l.playerId)}`} className="flex-1 truncate">{nameOf(l.playerId)}</Link>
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
  return <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold text-text-muted">{children}</span>;
}
function GoalIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-label="Goal">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 7.5l3.2 2.3-1.2 3.7h-4L8.8 9.8 12 7.5z" fill="currentColor" />
    </svg>
  );
}
