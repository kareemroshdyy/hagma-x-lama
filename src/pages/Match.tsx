import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { Jersey } from "@/components/site/Jersey";
import { Card, CardMark, Pill } from "@/components/ui";
import { PageShell } from "@/components/site/PageShell";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { matchScore, playerMatchRating, standings, type StandingRow } from "@/lib/compute";
import {
  eventsForMatch,
  lineupsForMatch,
  matchById,
  playerById,
  teamById,
  type Dataset,
} from "@/lib/dataset";
import { goalKindLabel, kickoffDay, kickoffTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { Lineup, MatchEvent, Team } from "@/lib/types";

type TabKey = "facts" | "lineup" | "stats" | "table";

export default function Match() {
  const { id = "" } = useParams();
  const { dataset: d } = useData();
  const { t } = useLang();
  const [tab, setTab] = useState<TabKey>("facts");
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

  return (
    <PageShell color="navy" width="reading">
      {/* Scoreboard header (always visible) */}
      <Card className="p-4">
        <div className="u-label mb-3 flex items-center justify-between text-[11px] text-text-muted">
          <span>{match.label}{match.group ? ` · ${t("Group")} ${match.group}` : ""}</span>
          <span>{match.pitch}</span>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <HeaderTeam team={home} />
          <div className="text-center">
            {score ? (
              <div dir="ltr" className="tnum text-4xl font-black leading-none">{score.home}<span className="mx-1 text-text-faint">-</span>{score.away}</div>
            ) : (
              <div className="tnum text-2xl font-bold">{kickoffTime(match.kickoff)}</div>
            )}
            <div className="mt-2 flex justify-center">
              {match.status === "live" ? (
                <Pill tone="live"><span className="live-dot" />{match.clockMinute != null ? `${match.clockMinute}'` : t("Live")}</Pill>
              ) : match.status === "finished" ? (
                <Pill tone="muted">{t("FT")}</Pill>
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

      {/* Tabs */}
      <Tabs tab={tab} setTab={setTab} />

      {tab === "facts" && (
        <FactsTab match={match} potm={potm} nameOf={nameOf} slugOf={slugOf} home={home} events={events} />
      )}
      {tab === "lineup" && <LineupTab d={d} home={home} away={away} lineups={lineups} slugOf={slugOf} nameOf={nameOf} />}
      {tab === "stats" && <StatsTab d={d} match={match} home={home} away={away} events={events} score={score} />}
      {tab === "table" && <TableTab d={d} match={match} home={home} away={away} />}
    </PageShell>
  );
}

function Tabs({ tab, setTab }: { tab: TabKey; setTab: (t: TabKey) => void }) {
  const { t } = useLang();
  const items: { key: TabKey; label: string }[] = [
    { key: "facts", label: "Facts" },
    { key: "lineup", label: "Lineup" },
    { key: "stats", label: "Stats" },
    { key: "table", label: "Table" },
  ];
  return (
    <div className="flex gap-2" role="tablist">
      {items.map((it) => {
        const on = it.key === tab;
        return (
          <button
            key={it.key}
            role="tab"
            aria-selected={on}
            onClick={() => setTab(it.key)}
            className={`flex-1 rounded-full border-2 py-2 text-sm font-bold ${on ? "border-ink bg-orange text-ink" : "border-navy-line bg-transparent text-text-muted"}`}
          >
            {t(it.label)}
          </button>
        );
      })}
    </div>
  );
}

/* ---- Facts tab: match facts + newest-first timeline + POTM ------------- */
function FactsTab({ match, potm, nameOf, slugOf, home, events }: {
  match: ReturnType<typeof matchById>; potm: { playerId: string; rating: number } | null;
  nameOf: (id: string | null) => string; slugOf: (id: string | null) => string;
  home: Team; events: MatchEvent[];
}) {
  const { t } = useLang();
  if (!match) return null;
  return (
    <>
      <Card className="flex flex-wrap gap-x-6 gap-y-1 p-3 text-sm">
        <span className="text-text-muted">{kickoffDay(match.kickoff)} · {kickoffTime(match.kickoff)}</span>
        {match.pitch && <span className="text-text-muted">{match.pitch}</span>}
      </Card>

      {potm && (
        <Card className="flex items-center gap-3 p-3">
          <span className="u-label text-[11px] text-text-muted">{t("Player of the match")}</span>
          <Link to={`/player/${slugOf(potm.playerId)}`} className="ms-auto flex items-center gap-2 text-sm font-bold">
            {nameOf(potm.playerId)}
            <span className="tnum rounded-full border-2 border-ink bg-orange px-1.5 py-0.5 text-xs font-black text-ink">{potm.rating.toFixed(1)}</span>
          </Link>
        </Card>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="hx-h" style={{ fontSize: 18 }}>{t("Events")}</h2>
        {events.length === 0 ? (
          <p className="rounded-[18px] border-[3px] border-dashed border-navy-line px-3 py-6 text-center text-xs text-text-muted">{t("No events yet.")}</p>
        ) : (
          <Card className="p-2">
            <ol>
              {[...events].reverse().map((e) => <TimelineRow key={e.id} event={e} isHome={e.teamId === home.id} nameOf={nameOf} slugOf={slugOf} />)}
            </ol>
          </Card>
        )}
      </section>
    </>
  );
}

/* ---- Lineup tab: pitch of shirts + bench ------------------------------- */
function LineupTab({ d, home, away, lineups, slugOf, nameOf }: {
  d: Dataset; home: Team; away: Team; lineups: Lineup[];
  slugOf: (id: string | null) => string; nameOf: (id: string | null) => string;
}) {
  const { t } = useLang();
  if (lineups.length === 0) {
    return (
      <p className="rounded-[24px] border-[3px] border-dashed border-navy-line px-5 py-10 text-center text-sm text-text-muted">
        {t("Lineups appear once the official confirms them.")}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <TeamPitch d={d} team={home} lineups={lineups.filter((l) => l.teamId === home.id)} slugOf={slugOf} nameOf={nameOf} />
      <TeamPitch d={d} team={away} lineups={lineups.filter((l) => l.teamId === away.id)} slugOf={slugOf} nameOf={nameOf} />
    </div>
  );
}

function TeamPitch({ d, team, lineups, slugOf, nameOf }: {
  d: Dataset; team: Team; lineups: Lineup[]; slugOf: (id: string | null) => string; nameOf: (id: string | null) => string;
}) {
  const { t } = useLang();
  const starters = lineups.filter((l) => l.role === "starter");
  const subs = lineups.filter((l) => l.role === "substitute");
  const shirtNo = (pid: string) => playerById(d, pid)?.shirtNumber ?? "";
  return (
    <div className="overflow-hidden rounded-[24px] border-2 border-navy-line">
      <div className="flex items-center gap-2 border-b-2 border-navy-line px-3 py-2">
        <TeamCrest team={team} size={22} />
        <span className="text-sm font-bold">{team.name}</span>
      </div>
      <div
        className="grid grid-cols-3 gap-3 p-4"
        style={{ background: `color-mix(in srgb, var(--win) 16%, var(--navy))` }}
      >
        {starters.map((l) => (
          <Link key={l.playerId} to={`/player/${slugOf(l.playerId)}`} className="flex flex-col items-center gap-1 text-center">
            <Jersey primary={team.colors.primary} secondary={team.colors.secondary} number={shirtNo(l.playerId)} size={46} outline />
            <span className="truncate text-[11px] font-bold leading-tight" style={{ maxWidth: 84 }}>{nameOf(l.playerId)}</span>
            <span className="flex gap-1">
              {l.isGoalkeeper && <Badge>GK</Badge>}
              {l.isCaptain && <Badge>C</Badge>}
            </span>
          </Link>
        ))}
      </div>
      {subs.length > 0 && (
        <div className="px-3 py-2">
          <div className="u-label mb-1 text-[10px] text-text-muted">{t("Substitutes")}</div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {subs.map((l) => (
              <Link key={l.playerId} to={`/player/${slugOf(l.playerId)}`} className="text-text-muted hover:text-text">
                <span className="tnum font-bold">{shirtNo(l.playerId)}</span> {nameOf(l.playerId)}{l.isGoalkeeper ? " (GK)" : ""}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---- Stats tab: tonight's totals + earlier meetings -------------------- */
function StatsTab({ d, match, home, away, events, score }: {
  d: Dataset; match: NonNullable<ReturnType<typeof matchById>>; home: Team; away: Team;
  events: MatchEvent[]; score: { home: number; away: number } | null;
}) {
  const { t } = useLang();
  const count = (teamId: string, type: string) => events.filter((e) => e.teamId === teamId && e.type === type).length;
  const rows = [
    { label: "Goals", h: score?.home ?? 0, a: score?.away ?? 0 },
    { label: "Yellow cards", h: count(home.id, "yellow_card"), a: count(away.id, "yellow_card") },
    { label: "Red cards", h: count(home.id, "red_card"), a: count(away.id, "red_card") },
  ];
  const h2h = d.matches.filter(
    (m) => m.id !== match.id && m.status === "finished" &&
      ((m.homeTeamId === home.id && m.awayTeamId === away.id) || (m.homeTeamId === away.id && m.awayTeamId === home.id)),
  );
  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between text-sm font-bold">
          <span className="flex items-center gap-2"><TeamCrest team={home} size={22} />{home.shortName}</span>
          <span className="text-text-muted">{t("Tonight")}</span>
          <span className="flex items-center gap-2">{away.shortName}<TeamCrest team={away} size={22} /></span>
        </div>
        <div className="flex flex-col gap-2.5">
          {rows.map((r) => <StatBar key={r.label} label={t(r.label)} h={r.h} a={r.a} />)}
        </div>
        <p className="mt-3 text-[11px] text-text-muted">{t("From recorded events only — no possession, passes or expected goals.")}</p>
      </Card>

      {h2h.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="hx-h" style={{ fontSize: 18 }}>{t("Earlier meetings")}</h2>
          <Card className="divide-y divide-border">
            {h2h.map((m) => {
              const s = matchScore(m, d.events, d.tournament.rules);
              const mh = teamById(d, m.homeTeamId)!, ma = teamById(d, m.awayTeamId)!;
              return (
                <Link key={m.id} to={`/match/${m.id}`} className="flex items-center justify-between px-3 py-2 text-sm hover:bg-surface-2/60">
                  <span className="text-text-muted">{kickoffDay(m.kickoff)}</span>
                  <span className="tnum font-bold" dir="ltr">{mh.shortName} {s.home}-{s.away} {ma.shortName}</span>
                </Link>
              );
            })}
          </Card>
        </section>
      )}
    </div>
  );
}

function StatBar({ label, h, a }: { label: string; h: number; a: number }) {
  const total = h + a || 1;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <b className="tnum">{h}</b>
        <span className="text-text-muted">{label}</span>
        <b className="tnum">{a}</b>
      </div>
      <div className="flex h-2 overflow-hidden rounded-full bg-navy-line">
        <span style={{ width: `${(h / total) * 100}%`, background: "var(--orange)" }} />
        <span style={{ width: `${(a / total) * 100}%`, background: "var(--sky)" }} />
      </div>
    </div>
  );
}

/* ---- Table tab: the match's group standings ---------------------------- */
function TableTab({ d, match, home, away }: {
  d: Dataset; match: NonNullable<ReturnType<typeof matchById>>; home: Team; away: Team;
}) {
  const { t } = useLang();
  if (!match.group) {
    return (
      <p className="rounded-[24px] border-[3px] border-dashed border-navy-line px-5 py-10 text-center text-sm text-text-muted">
        {t("Knockout match — no group table.")}
      </p>
    );
  }
  const rows = standings(match.group, d.teams, d.matches, d.events, d.tournament.rules);
  const here = new Set([home.id, away.id]);
  return (
    <section className="flex flex-col gap-3">
      <h2 className="hx-h">{t("Group")} {match.group}</h2>
      <table className="w-full" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
        <thead>
          <tr style={{ color: "var(--muted-on-navy)", fontSize: 13 }}>
            <th style={{ width: "12%", padding: "6px 4px", textAlign: "center" }}>#</th>
            <th style={{ width: "48%", padding: "6px 4px", textAlign: "start" }}>{t("Team")}</th>
            <th style={{ width: "10%", padding: "6px 4px" }}>{t("P")}</th>
            <th style={{ width: "14%", padding: "6px 4px" }}>{t("GD")}</th>
            <th style={{ width: "16%", padding: "6px 4px" }}>{t("Pts")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r: StandingRow) => {
            const team = teamById(d, r.teamId)!;
            const mine = here.has(r.teamId);
            const cell = mine
              ? { background: "var(--orange)", color: "var(--ink)" }
              : { color: "var(--paper)", borderBottom: "2px solid var(--navy-line)" };
            return (
              <tr key={r.teamId}>
                <td style={{ ...cell, padding: "10px 4px", textAlign: "center", fontWeight: 900, borderRadius: mine ? "22px 0 0 22px" : undefined }}>{r.rank}</td>
                <th scope="row" style={{ ...cell, padding: "10px 4px", textAlign: "start", fontWeight: 700 }}>
                  <Link to={`/team/${team.slug}`} className="flex items-center gap-2.5" style={{ color: "inherit" }}>
                    <TeamCrest team={team} size={26} />
                    <span className="truncate" style={{ fontSize: 14 }}>{team.name}</span>
                  </Link>
                </th>
                <td style={{ ...cell, padding: "10px 4px", textAlign: "center", fontSize: 14 }}>{r.played}</td>
                <td style={{ ...cell, padding: "10px 4px", textAlign: "center", fontSize: 14 }}>
                  <bdi dir="ltr">{r.goalDifference >= 0 ? `+${r.goalDifference}` : r.goalDifference}</bdi>
                </td>
                <td style={{ ...cell, padding: "10px 4px", textAlign: "center", fontWeight: 900, borderRadius: mine ? "0 22px 22px 0" : undefined }}>{r.points}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

/* ---- shared bits ------------------------------------------------------- */
function HeaderTeam({ team }: { team: Team | undefined }) {
  if (!team) return null;
  return (
    <Link to={`/team/${team.slug}`} className="flex flex-col items-center gap-2">
      <TeamCrest team={team} size={52} />
      <span className="text-center text-sm font-bold leading-tight">{team.name}</span>
    </Link>
  );
}
function ScorerCol({ goals, nameOf, align }: { goals: MatchEvent[]; nameOf: (id: string | null) => string; align: "left" | "right" }) {
  return (
    <ul className={`space-y-1 ${align === "right" ? "text-end" : "text-start"}`}>
      {goals.map((g) => (
        <li key={g.id} className="text-text-muted">
          <span className="font-bold text-text">{nameOf(g.playerId)}</span>{" "}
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
    <li className={`flex items-center gap-2 px-2 py-1.5 text-sm ${isHome ? "flex-row" : "flex-row-reverse text-end"}`}>
      <span className="tnum w-8 shrink-0 text-center text-xs font-bold text-text-faint">{event.minute}&apos;</span>
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0 flex-1">
        {event.type === "goal" ? (
          <>
            <Link to={`/player/${slugOf(event.playerId)}`} className="font-bold">{nameOf(event.playerId)}</Link>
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
function Badge({ children }: { children: React.ReactNode }) {
  return <span className="rounded bg-navy-line px-1.5 py-0.5 text-[10px] font-black text-paper">{children}</span>;
}
function GoalIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-label="Goal">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 7.5l3.2 2.3-1.2 3.7h-4L8.8 9.8 12 7.5z" fill="currentColor" />
    </svg>
  );
}
