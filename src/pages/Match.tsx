import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { CardMark } from "@/components/ui";
import { WebPage, Panel, Tabs } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { matchScore, playerMatchRating, standings } from "@/lib/compute";
import { eventsForMatch, lineupsForMatch, matchById, playerById, teamById, type Dataset } from "@/lib/dataset";
import { goalKindLabel, kickoffDay, kickoffTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { Lineup, MatchEvent, Match as MatchT, Team } from "@/lib/types";

type Tab = "facts" | "lineup" | "stats" | "table";

export default function Match() {
  const { id = "" } = useParams();
  const { dataset: d } = useData();
  const { t } = useLang();
  const [tab, setTab] = useState<Tab>("facts");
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
  const nameOf = (pid: string | null) => (pid ? playerById(d, pid)?.displayName ?? "" : "");
  const slugOf = (pid: string | null) => (pid ? playerById(d, pid)?.slug ?? "" : "");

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
            {score ? (
              <div dir="ltr" className="font-black" style={{ fontSize: 44, lineHeight: 1 }}>{score.home}<span style={{ color: "var(--muted-on-navy)", margin: "0 6px" }}>-</span>{score.away}</div>
            ) : (
              <div className="font-bold" style={{ fontSize: 24 }}>{kickoffTime(match.kickoff)}</div>
            )}
            <div className="mt-1.5 flex justify-center">
              {isLive ? <Badge live>{match.clockMinute != null ? `${match.clockMinute}'` : t("Live")}</Badge>
                : match.status === "finished" ? <Badge>{t("FT")}</Badge>
                : match.status === "scheduled" ? <Badge>{kickoffDay(match.kickoff)}</Badge>
                : <Badge>{match.status}</Badge>}
            </div>
          </div>
          <TeamCol team={away} />
        </div>
      </Panel>

      <Tabs<Tab> active={tab} onPick={setTab} tabs={[
        { key: "facts", label: "Facts" }, { key: "lineup", label: "Lineup" },
        { key: "stats", label: "Stats" }, { key: "table", label: "Table" },
      ]} />

      {tab === "facts" && <Facts d={d} match={match} home={home} events={events} nameOf={nameOf} slugOf={slugOf} />}
      {tab === "lineup" && <LineupTab d={d} home={home} away={away} lineups={lineups} nameOf={nameOf} slugOf={slugOf} />}
      {tab === "stats" && <StatsTab d={d} match={match} home={home} away={away} events={events} score={score} />}
      {tab === "table" && <TableTab d={d} match={match} home={home} away={away} />}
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
function Facts({ d, match, home, events, nameOf, slugOf }: {
  d: Dataset; match: MatchT; home: Team; events: MatchEvent[];
  nameOf: (id: string | null) => string; slugOf: (id: string | null) => string;
}) {
  const { t } = useLang();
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
      </div>
    </div>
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
