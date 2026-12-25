import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { useAuth } from "@/lib/auth";
import { castVote } from "@/lib/fan-actions";
import { fetchMyVote, fetchPotmTally } from "@/lib/fan-queries";
import { Kit } from "@/components/site/Kit";
import { CardMark } from "@/components/ui";
import { WebPage, Panel, Tabs } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { matchScore, playerMatchRating, shootoutKicks, shootoutScore, shootoutWinner, standings } from "@/lib/compute";
import { eventsForMatch, lineupsForMatch, matchById, playerById, teamById, type Dataset } from "@/lib/dataset";
import { goalKindLabel, kickoffDay, kickoffTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { Lineup, MatchEvent, Match as MatchT, Team } from "@/lib/types";

type Tab = "shootout" | "facts" | "lineup" | "stats" | "table";

export default function Match() {
  const { id = "" } = useParams();
  const { dataset: d } = useData();
  const { t } = useLang();
  const [tab, setTab] = useState<Tab | null>(null);
  const match = d ? matchById(d, id) : undefined;

  const events = useMemo(() => (d && match ? eventsForMatch(d, match.id) : []), [d, match]);
  if (!d) return <PageLoader />;
  if (!match) return <Placeholder title="Match not found" />;

  const home = teamById(d, match.homeTeamId)!;
  const away = teamById(d, match.awayTeamId)!;
  const lineups = lineupsForMatch(d, match.id);
  const played = ["live", "finished", "walkover"].includes(match.status);
  const score = played ? matchScore(match, d.events, d.tournament.rules) : null;
  const isLive = match.status === "live";
  const special = match.status === "postponed" || match.status === "abandoned" || match.status === "walkover";
  const eg = { home: events.filter((e) => e.type === "goal" && e.teamId === match.homeTeamId).length, away: events.filter((e) => e.type === "goal" && e.teamId === match.awayTeamId).length };
  const headerScore = score ?? (match.status === "abandoned" ? eg : null);
  const nameOf = (pid: string | null) => (pid ? playerById(d, pid)?.displayName ?? "" : "");
  const slugOf = (pid: string | null) => (pid ? playerById(d, pid)?.slug ?? "" : "");

  const soKicks = shootoutKicks(match.id, d.events);
  const hasSO = soKicks.length > 0;
  const soScore = hasSO ? shootoutScore(match, d.events) : null;
  const soWinnerId = hasSO ? shootoutWinner(match, d.events) : null;
  const soWinner = soWinnerId ? teamById(d, soWinnerId) : null;
  const activeTab: Tab = tab ?? (hasSO ? "shootout" : "facts");

  return (
    <WebPage>
      {/* Header */}
      <Panel>
        <div className="mb-1 text-center text-[13px]" style={{ color: "var(--muted-on-navy)" }}>
          {match.label}{match.group ? ` · ${t("Group")} ${match.group}` : ""}
        </div>
        <div className="grid items-end" style={{ gridTemplateColumns: "1fr auto 1fr" }}>
          <TeamCol team={home} />
          <div className="px-2 text-center">
            {headerScore ? (
              <div dir="ltr" className="font-black" style={{ fontSize: 44, lineHeight: 1 }}>{headerScore.home}<span style={{ color: "var(--muted-on-navy)", margin: "0 6px" }}>-</span>{headerScore.away}</div>
            ) : (
              <div className="font-bold" style={{ fontSize: 24 }}>{kickoffTime(match.kickoff)}</div>
            )}
            <div className="mt-1.5 flex justify-center">
              {isLive ? <Badge live>{match.clockMinute != null ? `${match.clockMinute}'` : t("Live")}</Badge>
                : match.status === "finished" ? <Badge>{t("FT")}</Badge>
                : match.status === "scheduled" ? <Badge>{countdown(match.kickoff, t)}</Badge>
                : match.status === "walkover" ? <Badge>{t("Walkover")}</Badge>
                : match.status === "postponed" ? <Badge>{t("Postponed")}</Badge>
                : match.status === "abandoned" ? <Badge live>{t("Abandoned")}{match.clockMinute != null ? ` ${match.clockMinute}'` : ""}</Badge>
                : <Badge>{match.status}</Badge>}
            </div>
          </div>
          <TeamCol team={away} />
        </div>
        {hasSO && soScore && (
          <div className="mt-2 text-center text-[13px]" style={{ color: "var(--muted-on-navy)" }}>
            {t("After extra time")}{soWinner ? <> · <span style={{ color: "var(--text)", fontWeight: 700 }}>{soWinner.name} {t("won")} {Math.max(soScore.home, soScore.away)}-{Math.min(soScore.home, soScore.away)} {t("on penalties")}</span></> : <> · {t("Shoot-out")} {soScore.home}-{soScore.away}</>}
          </div>
        )}
      </Panel>

      {special ? (
        <SpecialView d={d} match={match} home={home} away={away} />
      ) : (
        <>
          <Tabs<Tab> active={activeTab} onPick={setTab} tabs={[
            ...(hasSO ? [{ key: "shootout" as Tab, label: "Shoot-out" }] : []),
            { key: "facts", label: "Facts" }, { key: "lineup", label: "Lineup" },
            { key: "stats", label: "Stats" }, { key: "table", label: "Table" },
          ]} />

          {activeTab === "shootout" && <ShootoutView d={d} match={match} home={home} away={away} />}
          {activeTab === "facts" && <Facts d={d} match={match} home={home} away={away} events={events} nameOf={nameOf} slugOf={slugOf} />}
          {activeTab === "lineup" && <LineupTab d={d} home={home} away={away} lineups={lineups} nameOf={nameOf} slugOf={slugOf} />}
          {activeTab === "stats" && <StatsTab d={d} match={match} home={home} away={away} events={events} score={score} />}
          {activeTab === "table" && <TableTab d={d} match={match} home={home} away={away} />}
        </>
      )}
    </WebPage>
  );
}

function TeamCol({ team }: { team: Team }) {
  return (
    <Link to={`/team/${team.slug}`} className="flex flex-col items-center gap-2" style={{ color: "var(--text)" }}>
      <span className="grid place-items-center" style={{ width: 60, height: 60, borderRadius: "50%", background: "var(--paper)" }}><Kit team={team} size={42} /></span>
      <span className="text-center text-sm font-bold leading-tight">{team.name}</span>
    </Link>
  );
}
function Badge({ children, live }: { children: React.ReactNode; live?: boolean }) {
  return <span style={{ background: live ? "var(--live)" : "var(--raised)", color: "var(--text)", borderRadius: 13, padding: "3px 10px", fontWeight: 700, fontSize: 13 }}>{children}</span>;
}

/* ---- Facts ---- */
function Facts({ d, match, home, away, events, nameOf, slugOf }: {
  d: Dataset; match: MatchT; home: Team; away: Team; events: MatchEvent[];
  nameOf: (id: string | null) => string; slugOf: (id: string | null) => string;
}) {
  const { t } = useLang();
  if (match.status === "scheduled") return <BeforeKickoff d={d} match={match} home={home} away={away} />;
  // running score per goal
  let h = 0, a = 0;
  const scoreAt = new Map<string, string>();
  for (const e of events) {
    if (e.type === "goal") { if (e.teamId === home.id) h++; else a++; scoreAt.set(e.id, `${h} - ${a}`); }
  }
  const potm = playerOfTheMatch(d, match);

  return (
    <div className="lg:grid lg:items-start lg:gap-4" style={{ gridTemplateColumns: "1fr 320px" }}>
      <Panel pad={false}>
        <h3 className="m-0 font-bold" style={{ padding: "14px 16px 8px", fontSize: 16 }}>{t("Events")}</h3>
        {events.length === 0 ? (
          <p className="px-4 pb-4 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("No events yet.")}</p>
        ) : [...events].reverse().map((e) => (
          <div key={e.id} className="flex items-center gap-3 px-4" style={{ minHeight: 44, borderTop: "1px solid var(--navy-line)" }}>
            <span className="tnum w-8 text-center text-xs font-bold" style={{ color: "var(--muted-on-navy)" }}>{e.minute}&apos;</span>
            <span className="w-5 shrink-0 text-center">{e.type === "goal" ? "⚽" : e.type === "red_card" ? <CardMark type="red" /> : (e.type === "yellow_card" || e.type === "second_yellow") ? <CardMark type="yellow" /> : "•"}</span>
            <span className="min-w-0 flex-1 text-sm">
              <Link to={`/player/${slugOf(e.playerId)}`} className="font-bold" style={{ color: "var(--text)" }}>{nameOf(e.playerId)}</Link>
              {e.type === "goal" && e.assistPlayerId && <span style={{ color: "var(--muted-on-navy)" }}> · {t("Assist by")} {nameOf(e.assistPlayerId)}</span>}
              {e.type === "goal" && goalKindLabel(e.goalKind) && <span style={{ color: "var(--muted-on-navy)" }}> · {goalKindLabel(e.goalKind)}</span>}
            </span>
            {scoreAt.has(e.id) && <b className="tnum text-sm" style={{ color: "var(--orange)" }}>{scoreAt.get(e.id)}</b>}
          </div>
        ))}
      </Panel>

      <div className="mt-4 flex flex-col gap-4 lg:mt-0">
      <Panel>
        <h3 className="m-0 mb-2 font-bold" style={{ fontSize: 16 }}>{t("Match info")}</h3>
        <InfoRow label={t("Kick-off")} value={`${kickoffDay(match.kickoff)}, ${kickoffTime(match.kickoff)}`} />
        <InfoRow label={t("Pitch")} value={match.pitch || "—"} />
        <InfoRow label={t("Stage")} value={`${match.label}${match.group ? `, ${t("Group")} ${match.group}` : ""}`} />
      </Panel>

      <Panel>
        <h3 className="m-0 mb-2 font-bold" style={{ fontSize: 16 }}>{t("Player of the match")}</h3>
        {potm ? (
          <Link to={`/player/${slugOf(potm.playerId)}`} className="flex items-center gap-2" style={{ color: "var(--text)" }}>
            <span className="flex-1 font-bold">{nameOf(potm.playerId)}</span>
            <b className="rounded-full px-2 py-0.5 text-sm" style={{ background: "var(--orange)", color: "var(--ink)" }}>{potm.rating.toFixed(1)}</b>
          </Link>
        ) : (
          <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Voting opens at full time and stays open for 30 minutes.")}</p>
        )}
      </Panel>

      {match.status === "finished" && <PotmVote d={d} match={match} home={home} away={away} />}
      </div>
    </div>
  );
}

/* ---- Fans' player of the match (vote) ---- */
function PotmVote({ d, match, home, away }: { d: Dataset; match: MatchT; home: Team; away: Team }) {
  const { t } = useLang();
  const { user } = useAuth();
  const [tally, setTally] = useState<Record<string, number>>({});
  const [mine, setMine] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => { fetchPotmTally(match.id).then(setTally); }, [match.id]);
  useEffect(() => { if (user) fetchMyVote(user.id, match.id).then(setMine); }, [user, match.id]);

  const candidates = d.players.filter((p) => p.teamId === home.id || p.teamId === away.id)
    .sort((a, b) => (tally[b.id] ?? 0) - (tally[a.id] ?? 0) || (a.shirtNumber ?? 99) - (b.shirtNumber ?? 99));
  const total = Object.values(tally).reduce((n, v) => n + v, 0);

  const vote = async (playerId: string) => {
    if (!user) return;
    setBusy(playerId);
    const r = await castVote(user.id, match.id, playerId);
    setBusy(null);
    if (r.ok) { setMine(playerId); fetchPotmTally(match.id).then(setTally); }
  };

  return (
    <Panel>
      <div className="mb-1 flex items-center justify-between">
        <h3 className="m-0 font-bold" style={{ fontSize: 16 }}>{t("Fans' player of the match")}</h3>
        {total > 0 && <span className="text-xs font-bold" style={{ color: "var(--muted-on-navy)" }}>{total} {t("votes")}</span>}
      </div>
      {!user && <p className="m-0 mb-2 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Sign in to vote.")} <Link to="/join" className="font-bold" style={{ color: "var(--orange)" }}>{t("Join the game")}</Link></p>}
      {(open ? candidates : candidates.slice(0, 3)).map((p) => {
        const votes = tally[p.id] ?? 0;
        const pct = total > 0 ? Math.round((votes / total) * 100) : 0;
        const picked = mine === p.id;
        return (
          <button key={p.id} onClick={() => vote(p.id)} disabled={!user || busy != null}
            className="relative mt-1.5 flex w-full items-center gap-2 overflow-hidden rounded-[12px] px-3 py-2 text-start text-sm"
            style={{ background: picked ? "var(--orange)" : "var(--raised)", color: picked ? "var(--ink)" : "var(--text)" }}>
            {total > 0 && <span aria-hidden style={{ position: "absolute", insetInlineStart: 0, top: 0, bottom: 0, width: `${pct}%`, background: picked ? "rgba(0,0,0,.12)" : "rgba(245,156,36,.18)" }} />}
            <span className="relative flex-1 truncate font-semibold">{p.displayName}</span>
            {total > 0 && <span className="relative tnum text-xs font-black">{pct}%</span>}
          </button>
        );
      })}
      {!open && candidates.length > 3 && <button onClick={() => setOpen(true)} className="mt-2 text-xs font-bold" style={{ color: "var(--orange)" }}>{t("Show all players")}</button>}
    </Panel>
  );
}
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 text-sm" style={{ borderTop: "1px solid var(--navy-line)" }}>
      <span style={{ color: "var(--muted-on-navy)" }}>{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

/* ---- Lineup ---- */
function LineupTab({ d, home, away, lineups, nameOf, slugOf }: {
  d: Dataset; home: Team; away: Team; lineups: Lineup[];
  nameOf: (id: string | null) => string; slugOf: (id: string | null) => string;
}) {
  const { t } = useLang();
  if (lineups.length === 0) return <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Lineups appear once the official confirms them.")}</p></Panel>;
  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2">
      {[home, away].map((team) => (
        <Panel key={team.id} pad={false}>
          <div className="flex items-center gap-2 px-4 py-3"><Kit team={team} size={22} /><b>{team.name}</b></div>
          <div className="grid grid-cols-3 gap-2 px-3 pb-4 pt-2" style={{ background: `linear-gradient(var(--pitch),var(--pitch-stripe))` }}>
            {lineups.filter((l) => l.teamId === team.id && l.role === "starter").map((l) => (
              <Link key={l.playerId} to={`/player/${slugOf(l.playerId)}`} className="flex flex-col items-center gap-1 pt-2 text-center" style={{ color: "var(--text)" }}>
                <Kit team={team} size={40} />
                <span className="truncate text-[11px] font-bold" style={{ maxWidth: 88 }}>{nameOf(l.playerId)}</span>
                <span className="text-[10px]" style={{ color: "var(--muted-on-navy)" }}>{playerById(d, l.playerId)?.shirtNumber}{l.isGoalkeeper ? " · GK" : ""}{l.isCaptain ? " · C" : ""}</span>
              </Link>
            ))}
          </div>
        </Panel>
      ))}
    </div>
  );
}

/* ---- Stats ---- */
function StatsTab({ d, match, home, away, events, score }: {
  d: Dataset; match: MatchT; home: Team; away: Team; events: MatchEvent[]; score: { home: number; away: number } | null;
}) {
  const { t } = useLang();
  const c = (tid: string, type: string) => events.filter((e) => e.teamId === tid && e.type === type).length;
  const rows = [
    { label: "Goals", h: score?.home ?? 0, a: score?.away ?? 0 },
    { label: "Yellow cards", h: c(home.id, "yellow_card"), a: c(away.id, "yellow_card") },
    { label: "Red cards", h: c(home.id, "red_card"), a: c(away.id, "red_card") },
  ];
  const h2h = d.matches.filter((m) => m.id !== match.id && m.status === "finished" && ((m.homeTeamId === home.id && m.awayTeamId === away.id) || (m.homeTeamId === away.id && m.awayTeamId === home.id)));
  return (
    <>
      <Panel>
        <div className="mb-3 flex items-center justify-between text-sm font-bold">
          <span className="flex items-center gap-2"><Kit team={home} size={22} />{home.shortName}</span>
          <span className="flex items-center gap-2">{away.shortName}<Kit team={away} size={22} /></span>
        </div>
        {rows.map((r) => (
          <div key={r.label} className="mb-2.5">
            <div className="mb-1 flex items-center justify-between text-xs"><b className="tnum">{r.h}</b><span style={{ color: "var(--muted-on-navy)" }}>{t(r.label)}</span><b className="tnum">{r.a}</b></div>
            <div className="flex h-2 overflow-hidden rounded-full" style={{ background: "var(--raised)" }}>
              <span style={{ width: `${(r.h / (r.h + r.a || 1)) * 100}%`, background: "var(--orange)" }} />
              <span style={{ width: `${(r.a / (r.h + r.a || 1)) * 100}%`, background: "var(--sky)" }} />
            </div>
          </div>
        ))}
        <p className="mt-2 text-[11px]" style={{ color: "var(--muted-on-navy)" }}>{t("From recorded events only — no possession, passes or expected goals.")}</p>
      </Panel>
      {h2h.length > 0 && (
        <Panel pad={false}>
          <h3 className="m-0 font-bold" style={{ padding: "14px 16px 8px", fontSize: 16 }}>{t("Earlier meetings")}</h3>
          {h2h.map((m) => {
            const s = matchScore(m, d.events, d.tournament.rules);
            const mh = teamById(d, m.homeTeamId)!, ma = teamById(d, m.awayTeamId)!;
            return (
              <Link key={m.id} to={`/match/${m.id}`} className="flex items-center justify-between px-4 text-sm" style={{ minHeight: 44, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                <span style={{ color: "var(--muted-on-navy)" }}>{kickoffDay(m.kickoff)}</span>
                <span className="tnum font-bold" dir="ltr">{mh.shortName} {s.home}-{s.away} {ma.shortName}</span>
              </Link>
            );
          })}
        </Panel>
      )}
    </>
  );
}

/* ---- Table ---- */
function TableTab({ d, match, home, away }: { d: Dataset; match: MatchT; home: Team; away: Team }) {
  const { t } = useLang();
  if (!match.group) return <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Knockout match — no group table.")}</p></Panel>;
  const rows = standings(match.group, d.teams, d.matches, d.events, d.tournament.rules);
  const here = new Set([home.id, away.id]);
  return (
    <Panel pad={false}>
      <h3 className="m-0 font-bold" style={{ padding: "14px 16px 8px", fontSize: 16 }}>{t("Group")} {match.group}</h3>
      {rows.map((r) => {
        const team = teamById(d, r.teamId)!;
        const mine = here.has(r.teamId);
        return (
          <Link key={r.teamId} to={`/team/${team.slug}`} className="flex items-center gap-2.5 px-4" style={{ minHeight: 44, borderTop: "1px solid var(--navy-line)", color: "var(--text)", background: mine ? "var(--raised)" : undefined }}>
            <span className="w-5 text-center text-xs font-bold" style={{ color: "var(--muted-on-navy)" }}>{r.rank}</span>
            <Kit team={team} size={26} />
            <span className="flex-1 truncate font-semibold">{team.name}</span>
            <b className="font-black" style={{ color: "var(--orange)" }}>{r.points}</b>
          </Link>
        );
      })}
    </Panel>
  );
}

function countdown(iso: string, t: (s: string) => string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return t("Kick-off");
  const days = Math.floor(ms / 86400000);
  if (days >= 1) return `${t("Kick-off in")} ${days} ${days === 1 ? t("day") : t("days")}`;
  const hrs = Math.floor(ms / 3600000);
  if (hrs >= 1) return `${t("Kick-off in")} ${hrs}h`;
  return `${t("Kick-off in")} ${Math.max(1, Math.floor(ms / 60000))}m`;
}

function recentResults(d: Dataset, teamId: string, limit = 3): MatchT[] {
  return d.matches
    .filter((m) => (m.homeTeamId === teamId || m.awayTeamId === teamId) && ["finished", "live", "walkover"].includes(m.status))
    .sort((a, b) => new Date(b.kickoff).getTime() - new Date(a.kickoff).getTime())
    .slice(0, limit);
}

function BeforeKickoff({ d, match, home, away }: { d: Dataset; match: MatchT; home: Team; away: Team }) {
  const { t } = useLang();
  return (
    <>
      <Panel>
        <h3 className="m-0 mb-1 font-black" style={{ fontSize: 18 }}>{t("Who wins?")}</h3>
        <p className="m-0 mb-3 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Predict the score before kick-off. An exact score is worth 5 points.")}</p>
        <Link to="/play" className="inline-block rounded-full px-5 py-2.5 text-sm font-bold" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Predict the score")}</Link>
      </Panel>

      <Panel pad={false}>
        <h3 className="m-0 font-bold" style={{ padding: "14px 16px 6px", fontSize: 16 }}>{t("Matches so far")}</h3>
        {[home, away].map((team) => (
          <div key={team.id}>
            <div className="flex items-center gap-2 px-4 pb-1 pt-2" style={{ color: "var(--muted-on-navy)" }}><Kit team={team} size={20} /><b className="text-sm" style={{ color: "var(--text)" }}>{team.name}</b></div>
            {recentResults(d, team.id).map((m) => {
              const s = matchScore(m, d.events, d.tournament.rules);
              const isHome = m.homeTeamId === team.id;
              const opp = teamById(d, isHome ? m.awayTeamId : m.homeTeamId)!;
              const mine = isHome ? s.home : s.away, theirs = isHome ? s.away : s.home;
              const res = mine > theirs ? "W" : mine < theirs ? "L" : "D";
              return (
                <Link key={m.id} to={`/match/${m.id}`} className="flex items-center gap-2.5 px-4" style={{ minHeight: 42, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                  <Kit team={opp} size={22} /><span className="flex-1 truncate text-sm">{opp.name}</span>
                  <span className="tnum text-sm font-bold" dir="ltr">{mine}-{theirs}</span>
                  <span className={res === "W" ? "bulb bulb-w" : res === "D" ? "bulb bulb-d" : "bulb bulb-l"}>{res}</span>
                </Link>
              );
            })}
            {recentResults(d, team.id).length === 0 && <p className="px-4 py-2 text-sm" style={{ color: "var(--muted-on-navy)", borderTop: "1px solid var(--navy-line)" }}>{t("No matches yet.")}</p>}
          </div>
        ))}
      </Panel>

      <Panel>
        <h3 className="m-0 mb-2 font-bold" style={{ fontSize: 16 }}>{t("Match info")}</h3>
        <InfoRow label={t("Kick-off")} value={`${kickoffDay(match.kickoff)}, ${kickoffTime(match.kickoff)}`} />
        <InfoRow label={t("Pitch")} value={match.pitch || "—"} />
        <InfoRow label={t("Stage")} value={`${match.label}${match.group ? `, ${t("Group")} ${match.group}` : ""}`} />
      </Panel>
    </>
  );
}

/* ---- Shoot-out ---- */
function ShootoutView({ d, match, home, away }: { d: Dataset; match: MatchT; home: Team; away: Team }) {
  const { t } = useLang();
  const kicks = shootoutKicks(match.id, d.events);
  const s = shootoutScore(match, d.events);
  const winnerId = shootoutWinner(match, d.events);
  const winner = winnerId ? teamById(d, winnerId) : null;
  const homeKicks = kicks.filter((k) => k.teamId === home.id);
  const awayKicks = kicks.filter((k) => k.teamId === away.id);
  const rows = Math.max(homeKicks.length, awayKicks.length);
  const nameOf = (pid: string | null) => (pid ? playerById(d, pid)?.displayName ?? "" : "");

  return (
    <>
      {winner && (
        <Panel>
          <div className="text-base font-black">{winner.name} {t("win the shoot-out")}</div>
          <div dir="ltr" className="tnum mt-1 text-2xl font-black" style={{ color: "var(--orange)" }}>{Math.max(s.home, s.away)}<span style={{ color: "var(--muted-on-navy)", margin: "0 6px" }}>-</span>{Math.min(s.home, s.away)}</div>
        </Panel>
      )}
      <Panel pad={false}>
        <div className="grid items-center px-4 py-3 text-center text-sm font-black" style={{ gridTemplateColumns: "1fr auto 1fr", borderBottom: "1px solid var(--navy-line)" }}>
          <div className="flex items-center justify-center gap-2"><Kit team={home} size={22} /><span className="truncate">{home.shortName}</span></div>
          <span className="tnum px-3" style={{ color: "var(--orange)" }}>{s.home}-{s.away}</span>
          <div className="flex items-center justify-center gap-2"><Kit team={away} size={22} /><span className="truncate">{away.shortName}</span></div>
        </div>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="grid items-center px-4 py-2" style={{ gridTemplateColumns: "1fr auto 1fr", borderTop: i ? "1px solid var(--navy-line)" : undefined }}>
            <KickCell kick={homeKicks[i]} name={nameOf(homeKicks[i]?.playerId)} align="end" t={t} />
            <span className="tnum px-3 text-xs font-bold" style={{ color: "var(--muted-on-navy)" }}>{i + 1}</span>
            <KickCell kick={awayKicks[i]} name={nameOf(awayKicks[i]?.playerId)} align="start" t={t} />
          </div>
        ))}
      </Panel>
      <p className="m-0 px-1 text-[12px]" style={{ color: "var(--muted-on-navy)" }}>{t("Shoot-out goals decide the winner. They do not count in the match score or the scorer lists.")}</p>
    </>
  );
}
function KickCell({ kick, name, align, t }: { kick: MatchEvent | undefined; name: string; align: "start" | "end"; t: (s: string) => string }) {
  if (!kick) return <span />;
  const scored = kick.type === "penalty_shootout_goal";
  return (
    <span className={`flex items-center gap-2 ${align === "end" ? "flex-row-reverse text-end" : "text-start"}`}>
      <span aria-hidden style={{ width: 18, height: 18, borderRadius: "50%", flex: "none", display: "grid", placeItems: "center", background: scored ? "rgba(31,122,61,.3)" : "var(--raised)", color: scored ? "#6fd79a" : "var(--muted-on-navy)", fontSize: 11, fontWeight: 900 }}>{scored ? "✓" : "✕"}</span>
      <span className="min-w-0 truncate text-sm">{name || (scored ? t("Scored") : t("Missed"))}</span>
    </span>
  );
}

function SpecialView({ d, match, home, away }: { d: Dataset; match: MatchT; home: Team; away: Team }) {
  const { t } = useLang();
  const score = matchScore(match, d.events, d.tournament.rules);
  const winner = score.home >= score.away ? home : away;
  const headline = match.status === "walkover" ? `${winner.name} ${t("win by walkover")}`
    : match.status === "abandoned" ? `${t("Stopped in minute")} ${match.clockMinute ?? "—"}`
    : t("Postponed");
  const blocks: { title: string; body: string }[] = match.status === "walkover"
    ? [{ title: "Goals", body: "They count for the team, but not for any player." }, { title: "Table", body: "The winner gets three points and three goals." }, { title: "Predictions", body: "No points are given for a match that was not played." }]
    : match.status === "abandoned"
    ? [{ title: "What happens next", body: "The organizers decide whether it continues or is played again." }, { title: "Table", body: "The score does not count until they decide." }, { title: "Your prediction", body: "It stays saved until the decision." }]
    : [{ title: "New date", body: "The organizers will announce it here and send an alert." }, { title: "Your prediction", body: "It is saved. You can change it until the new kick-off." }, { title: "Table", body: "Nothing changes until the match is played." }];
  return (
    <>
      <Panel>
        <h3 className="m-0 font-black" style={{ fontSize: 20 }}>{headline}</h3>
        {match.statusReason && <p className="m-0 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{match.statusReason.replace(/^\[(home|away)\]\s*/i, "")}</p>}
      </Panel>
      {blocks.map((b) => (
        <Panel key={b.title}>
          <h3 className="m-0 mb-1 font-bold" style={{ fontSize: 16 }}>{t(b.title)}</h3>
          <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t(b.body)}</p>
        </Panel>
      ))}
      <Panel>
        <h3 className="m-0 mb-2 font-bold" style={{ fontSize: 16 }}>{t("Match info")}</h3>
        <InfoRow label={t("Kick-off")} value={`${kickoffDay(match.kickoff)}, ${kickoffTime(match.kickoff)}`} />
        <InfoRow label={t("Pitch")} value={match.pitch || "—"} />
        <InfoRow label={t("Stage")} value={`${match.label}${match.group ? `, ${t("Group")} ${match.group}` : ""}`} />
      </Panel>
    </>
  );
}

function playerOfTheMatch(d: Dataset, match: MatchT): { playerId: string; rating: number } | null {
  if (match.status !== "finished") return null;
  let best: { playerId: string; rating: number } | null = null;
  for (const l of lineupsForMatch(d, match.id)) {
    const pl = playerById(d, l.playerId);
    if (!pl) continue;
    const r = playerMatchRating(pl.id, pl, match, d.events, true);
    if (r != null && (!best || r > best.rating)) best = { playerId: pl.id, rating: r };
  }
  return best;
}
