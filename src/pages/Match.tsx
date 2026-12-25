import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { useAuth } from "@/lib/auth";
import { castVote } from "@/lib/fan-actions";
import { fetchMyVote, fetchPotmTally } from "@/lib/fan-queries";
import { Kit, ClothStrip, ClothSides } from "@/components/site/Kit";
import { BackButton } from "@/components/site/BackButton";
import { ShareCard } from "@/components/site/ShareCard";
import type { ShareData } from "@/lib/shareCard";
import { CardMark } from "@/components/ui";
import { Panel } from "@/components/site/web";
import { buildMatchView, byKickoff } from "@/lib/views";
import { avgRating } from "@/lib/insights";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { matchScore, playerMatchRating, playerStats, shootoutKicks, shootoutScore, shootoutWinner, standings, topScorers } from "@/lib/compute";
import { eventsForMatch, lineupIndex, lineupsForMatch, matchById, playerById, teamById, type Dataset } from "@/lib/dataset";
import { goalKindLabel, kickoffDay, kickoffTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { Lineup, MatchEvent, Match as MatchT, Player, Team } from "@/lib/types";

type Tab = "shootout" | "facts" | "lineup" | "stats" | "table";

export default function Match() {
  const { id = "" } = useParams();
  const { dataset: d } = useData();
  const { t } = useLang();
  const [tab, setTab] = useState<Tab | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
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

  const statusBadge = isLive ? <Badge live>{match.clockMinute != null ? `${match.clockMinute}'` : t("Live")}</Badge>
    : match.status === "finished" ? <Badge>{t("FT")}</Badge>
    : match.status === "scheduled" ? <Badge>{countdown(match.kickoff, t)}</Badge>
    : match.status === "walkover" ? <Badge>{t("Walkover")}</Badge>
    : match.status === "postponed" ? <Badge>{t("Postponed")}</Badge>
    : match.status === "abandoned" ? <Badge live>{t("Abandoned")}{match.clockMinute != null ? ` ${match.clockMinute}'` : ""}</Badge>
    : <Badge>{match.status}</Badge>;

  const canShare = played && headerScore != null;
  const shareData: ShareData | null = canShare ? {
    label: `${match.label}${match.group ? ` · ${t("Group")} ${match.group}` : ""}`,
    home: { id: home.id, slug: home.slug, name: home.name },
    away: { id: away.id, slug: away.slug, name: away.name },
    homeScore: headerScore.home, awayScore: headerScore.away,
    statusLine: isLive ? `LIVE ${match.clockMinute ?? ""}`.trim() : "FULL TIME",
    scorers: (() => {
      const by = new Map<string, number[]>();
      for (const e of events) { if (e.type !== "goal" || e.cancelled || !e.playerId) continue; const a = by.get(e.playerId) ?? []; if (e.minute != null) a.push(e.minute); by.set(e.playerId, a); }
      return [...by.entries()].map(([pid, mins]) => `${nameOf(pid)} ${mins.sort((x, y) => x - y).map((m) => `${m}'`).join(", ")}`.trim());
    })(),
  } : null;

  return (
    <div className="mx-auto w-full" style={{ maxWidth: 1280, padding: "20px 12px 48px" }}>
      <div className="mb-3"><BackButton /></div>
      {match.photo && <img src={match.photo} alt="" className="mb-3 w-full rounded-[20px]" style={{ aspectRatio: "16 / 9", objectFit: "cover" }} />}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-5">
        <div className="flex min-w-0 flex-col gap-4" style={{ flex: "999 1 640px" }}>
      {/* Scoreboard + attached tabs */}
      <div>
      <section className={`relative overflow-hidden rounded-t-[20px] ${special ? "rounded-b-[20px]" : ""}`} style={{ background: "var(--panel)" }}>
        {/* Phone header (WebMatch): cloth strip behind big crests */}
        <div className="lg:hidden">
          <ClothStrip home={home} away={away} />
          <div className="relative flex items-end justify-between" style={{ padding: "0 16px 12px" }}>
            <PhoneCrest team={home} />
            <div className="flex-1 text-center" style={{ paddingTop: 58 }}>
              {headerScore ? (
                <div dir="ltr" className="flex justify-center font-black" style={{ gap: 10, fontSize: 60, lineHeight: 1, letterSpacing: "-0.03em" }}><span>{headerScore.home}</span><span>-</span><span>{headerScore.away}</span></div>
              ) : (
                <div className="font-bold" style={{ fontSize: 28 }}>{kickoffTime(match.kickoff)}</div>
              )}
              <div className="mt-2 flex justify-center">{statusBadge}</div>
            </div>
            <PhoneCrest team={away} />
          </div>
        </div>
        {/* Laptop header: khayameya sides, team cards, big score (LapMatch) */}
        <div className="relative hidden overflow-hidden lg:block">
          <ClothSides home={home} away={away} />
          <div className="relative flex items-center" style={{ padding: "24px 28px", minHeight: 176 }}>
            <div className="flex flex-1 items-center gap-4"><LapTeamCard d={d} team={home} /></div>
            <div className="px-3 text-center">
              <div className="mb-2 flex justify-center">{statusBadge}</div>
              {headerScore ? (
                <div dir="ltr" className="flex justify-center font-black" style={{ gap: 13, fontSize: 84, lineHeight: 1, letterSpacing: "-0.03em" }}><span>{headerScore.home}</span><span style={{ color: "var(--muted-on-navy)" }}>-</span><span>{headerScore.away}</span></div>
              ) : (
                <div className="font-bold" style={{ fontSize: 28 }}>{kickoffTime(match.kickoff)}</div>
              )}
              <div className="mt-2 text-[14px]" style={{ color: "var(--muted-on-navy)" }}>{match.label}{match.group ? ` · ${t("Group")} ${match.group}` : ""}</div>
            </div>
            <div className="flex flex-1 flex-row-reverse items-center gap-4"><LapTeamCard d={d} team={away} /></div>
          </div>
        </div>
        {hasSO && soScore && (
          <div className="relative px-4 pb-3 text-center text-[13px]" style={{ color: "var(--muted-on-navy)" }}>
            {t("After extra time")}{soWinner ? <> · <span style={{ color: "var(--text)", fontWeight: 700 }}>{soWinner.name} {t("won")} {Math.max(soScore.home, soScore.away)}-{Math.min(soScore.home, soScore.away)} {t("on penalties")}</span></> : <> · {t("Shoot-out")} {soScore.home}-{soScore.away}</>}
          </div>
        )}
      </section>
      {!special && (
        <>
        <div className="flex items-center rounded-b-[20px] px-2 lg:px-2.5" style={{ background: "var(--panel)", borderTop: "1px solid var(--navy-line)" }}>
          {[...(hasSO ? [{ key: "shootout" as Tab, label: "Shoot-out" }] : []), { key: "facts" as Tab, label: "Facts" }, { key: "lineup" as Tab, label: "Lineup" }, { key: "stats" as Tab, label: "Stats" }, { key: "table" as Tab, label: "Table" }].map((tb) => {
            const on = activeTab === tb.key;
            return <button key={tb.key} onClick={() => setTab(tb.key)} aria-pressed={on} className="flex-1 lg:flex-none" style={{ minHeight: 48, padding: "0 10px", fontWeight: 700, fontSize: 15, whiteSpace: "nowrap", color: on ? "var(--text)" : "var(--muted-on-navy)", borderBottom: `4px solid ${on ? "var(--orange)" : "transparent"}`, borderTop: "4px solid transparent" }}>{t(tb.label)}</button>;
          })}
          <span className="ms-auto my-1.5 hidden items-center gap-2 lg:flex">
            {shareData && <button onClick={() => setShareOpen(true)} className="rounded-full px-4 py-2 text-sm font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{t("Share")}</button>}
            <Link to="/alerts" className="rounded-full px-4 py-2 text-sm font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{t("Follow match")}</Link>
          </span>
        </div>
        {/* Phone actions row */}
        <div className="mt-2 flex gap-2 lg:hidden">
          {shareData && <button onClick={() => setShareOpen(true)} className="flex-1 rounded-full py-2.5 text-sm font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{t("Share")}</button>}
          <Link to="/alerts" className="flex-1 rounded-full py-2.5 text-center text-sm font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{t("Follow match")}</Link>
        </div>
        </>
      )}
      </div>

      {special ? (
        <SpecialView d={d} match={match} home={home} away={away} />
      ) : (
        <>
          {activeTab === "shootout" && <ShootoutView d={d} match={match} home={home} away={away} />}
          {activeTab === "facts" && <Facts d={d} match={match} home={home} away={away} events={events} nameOf={nameOf} slugOf={slugOf} />}
          {activeTab === "lineup" && <LineupTab d={d} match={match} home={home} away={away} lineups={lineups} events={events} slugOf={slugOf} />}
          {activeTab === "stats" && <StatsTab d={d} match={match} home={home} away={away} events={events} score={score} />}
          {activeTab === "table" && <TableTab d={d} match={match} home={home} away={away} />}
        </>
      )}
        </div>

        <aside className="flex flex-col gap-4" style={{ flex: "1 1 290px" }}>
          <MatchSidebar d={d} match={match} home={home} away={away} events={events} nameOf={nameOf} slugOf={slugOf} />
        </aside>
      </div>
      {shareOpen && shareData && <ShareCard data={shareData} onClose={() => setShareOpen(false)} />}
    </div>
  );
}

function LapTeamCard({ d, team }: { d: Dataset; team: Team }) {
  return (
    <Link to={`/team/${team.slug}`} className="relative flex flex-col items-center gap-1.5 rounded-[20px]" style={{ color: "var(--text)", background: "var(--panel)", padding: "14px 18px", minWidth: 104 }}>
      <Kit team={team} size={72} />
      <b className="text-center font-black leading-tight" style={{ fontSize: 20 }}>{team.name}</b>
      <FormBulbs form={formOf(d, team.id)} />
    </Link>
  );
}

function PhoneCrest({ team }: { team: Team }) {
  return (
    <Link to={`/team/${team.slug}`} className="flex flex-col items-center gap-2" style={{ width: 96, color: "var(--text)", fontWeight: 700, fontSize: 16 }}>
      <span className="grid place-items-center" style={{ width: 72, height: 72, borderRadius: "50%", background: "var(--paper)", flex: "none" }}><Kit team={team} size={52} /></span>
      <span className="text-center leading-tight">{team.name}</span>
    </Link>
  );
}

function formOf(d: Dataset, teamId: string, n = 4): ("W" | "D" | "L")[] {
  return recentResults(d, teamId, n).map((m) => {
    const s = matchScore(m, d.events, d.tournament.rules);
    const my = m.homeTeamId === teamId ? s.home : s.away;
    const opp = m.homeTeamId === teamId ? s.away : s.home;
    return my > opp ? "W" : my < opp ? "L" : "D";
  }).reverse();
}
function FormBulbs({ form }: { form: ("W" | "D" | "L")[] }) {
  if (form.length === 0) return null;
  const col = { W: "#0a9a48", D: "#4f8099", L: "var(--live)" };
  return (
    <span className="flex gap-1">
      {form.map((r, i) => (
        <span key={i} className="grid place-items-center text-[10px] font-black" style={{ width: 18, height: 18, borderRadius: "50%", background: col[r], color: "#0d1214" }}>{r}</span>
      ))}
    </span>
  );
}
function Badge({ children, live }: { children: React.ReactNode; live?: boolean }) {
  return <span style={{ background: live ? "var(--live)" : "var(--raised)", color: "var(--text)", borderRadius: 13, padding: "3px 10px", fontWeight: 700, fontSize: 13 }}>{children}</span>;
}

/* ---- Facts ---- */
const HALF_MINUTES = 25; // six-a-side: two 25-minute halves

const GoalMark = (
  <svg width="20" height="20" viewBox="0 0 24 24" role="img" aria-label="Goal" style={{ flex: "none", display: "block" }}>
    <circle cx="12" cy="12" r="10.5" fill="#fffef2" stroke="#1c3447" strokeWidth="2" />
    <path d="M12 7l4.7 3.4-1.8 5.6H9.1l-1.8-5.6z" fill="#1c3447" />
    <path d="M12 7V2.5M16.7 10.4l4.4-1.4M14.9 16l2.7 3.7M9.1 16l-2.7 3.7M7.3 10.4L2.9 9" stroke="#1c3447" strokeWidth="1.8" />
  </svg>
);
function EventIcon({ type }: { type: MatchEvent["type"] }) {
  if (type === "goal") return GoalMark;
  if (type === "red_card") return <CardMark type="red" />;
  return <CardMark type="yellow" />;
}
const isShown = (e: MatchEvent) =>
  (e.type === "goal" && !e.cancelled) || e.type === "yellow_card" || e.type === "second_yellow" || e.type === "red_card";

function Facts({ d, match, home, away, events, nameOf, slugOf }: {
  d: Dataset; match: MatchT; home: Team; away: Team; events: MatchEvent[];
  nameOf: (id: string | null) => string; slugOf: (id: string | null) => string;
}) {
  const { t } = useLang();
  if (match.status === "scheduled") return <BeforeKickoff d={d} match={match} home={home} away={away} />;

  // running score after each counted goal (chronological)
  let h = 0, a = 0;
  const scoreAt = new Map<string, string>();
  for (const e of events) {
    if (e.type === "goal" && !e.cancelled) { if (e.teamId === home.id) h++; else a++; scoreAt.set(e.id, `${h} - ${a}`); }
  }

  const shown = events.filter(isShown);
  const firstHalf = shown.filter((e) => e.minute != null && (e.minute as number) <= HALF_MINUTES);
  const secondHalf = shown.filter((e) => e.minute == null || (e.minute as number) > HALF_MINUTES);
  const halves = [
    { key: "h1", label: t("First half"), evs: firstHalf },
    { key: "h2", label: t("Second half"), evs: secondHalf },
  ].filter((x) => x.evs.length > 0);

  const facts = worthKnowing(d, match, home, away, events, nameOf, t);

  if (shown.length === 0) return <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("No events yet.")}</p></Panel>;

  return (
    <div className="flex flex-col gap-4">
      {halves.map((half) => (
        <Panel key={half.key}>
          <h3 className="m-0 mb-3 font-black" style={{ fontSize: 18 }}>{half.label}</h3>
          <HalfTimeline events={half.evs} home={home} />
          <ol className="m-0 list-none p-0">
            {[...half.evs].sort((x, y) => (y.minute ?? 999) - (x.minute ?? 999)).map((e) => (
              <EventRow key={e.id} e={e} score={e.type === "goal" ? scoreAt.get(e.id) ?? null : null} home={home} nameOf={nameOf} slugOf={slugOf} />
            ))}
          </ol>
        </Panel>
      ))}
      {facts.length > 0 && (
        <Panel>
          <h3 className="m-0 mb-1 font-black" style={{ fontSize: 18 }}>{t("Worth knowing")}</h3>
          {facts.map((f, i) => (
            <p key={i} className="m-0 font-semibold" style={{ padding: "12px 0", borderTop: "1px solid var(--navy-line)" }}>{f}</p>
          ))}
        </Panel>
      )}
    </div>
  );
}

function HalfTimeline({ events, home }: { events: MatchEvent[]; home: Team }) {
  const pts = events.filter((e) => e.minute != null);
  if (pts.length === 0) return null;
  const fill = Math.min(100, (Math.max(...pts.map((e) => e.minute as number)) / HALF_MINUTES) * 100);
  return (
    <div aria-hidden className="relative" style={{ height: 84, margin: "4px 10px 8px" }}>
      <span className="absolute" style={{ insetInlineStart: 0, insetInlineEnd: 0, top: 40, height: 4, borderRadius: 2, background: "var(--raised)" }} />
      <span className="absolute" style={{ insetInlineStart: 0, width: `${fill}%`, top: 40, height: 4, borderRadius: 2, background: "var(--orange)" }} />
      {pts.map((e) => {
        const pct = Math.min(96, Math.max(2, ((e.minute as number) / HALF_MINUTES) * 100));
        const side = e.teamId === home.id ? { bottom: 46 } : { top: 48 };
        return <span key={e.id} className="absolute" style={{ insetInlineStart: `${pct}%`, transform: "translateX(-50%)", ...side }}><EventIcon type={e.type} /></span>;
      })}
    </div>
  );
}

function EventRow({ e, score, home, nameOf, slugOf }: {
  e: MatchEvent; score: string | null; home: Team;
  nameOf: (id: string | null) => string; slugOf: (id: string | null) => string;
}) {
  const { t } = useLang();
  const isHome = e.teamId === home.id;
  const detail = e.type === "goal"
    ? (e.assistPlayerId ? `${t("Assist by")} ${nameOf(e.assistPlayerId)}` : (goalKindLabel(e.goalKind) || t("No assist")))
    : (e.type === "red_card" ? t("Red card") : t("Yellow card"));
  return (
    <li className={`flex items-center gap-2.5 ${isHome ? "" : "flex-row-reverse"}`} style={{ minHeight: 62, borderTop: "1px solid var(--navy-line)" }}>
      <span className="grid place-items-center tnum font-bold" style={{ width: 40, height: 32, borderRadius: 16, background: "var(--raised)", fontSize: 14, flex: "none" }}>{e.minute != null ? `${e.minute}'` : "—"}</span>
      <EventIcon type={e.type} />
      <span className="min-w-0" style={{ flex: 1, textAlign: isHome ? "start" : "end" }}>
        <Link to={`/player/${slugOf(e.playerId)}`} className="font-bold" style={{ color: "var(--text)" }}>{nameOf(e.playerId)}</Link>
        {e.type === "goal" && score && <> <b className="tnum" style={{ color: "var(--orange)", fontWeight: 900, whiteSpace: "nowrap" }}>{score}</b></>}
        <span className="block text-sm" style={{ color: "var(--muted-on-navy)", lineHeight: "19px" }}>{detail}</span>
      </span>
      <span style={{ flex: ".35" }} />
    </li>
  );
}

function worthKnowing(d: Dataset, match: MatchT, home: Team, away: Team, events: MatchEvent[], nameOf: (id: string | null) => string, t: (s: string) => string): string[] {
  const out: string[] = [];
  const goals = new Map<string, number>();
  for (const e of events) if (e.type === "goal" && !e.cancelled && e.goalKind !== "own_goal" && e.playerId) goals.set(e.playerId, (goals.get(e.playerId) ?? 0) + 1);
  const top = [...goals.entries()].sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 2) out.push(`${nameOf(top[0])} — ${top[1]} ${t("goals tonight")}`);
  const met = d.matches.some((m) => m.id !== match.id && m.status === "finished" && ((m.homeTeamId === home.id && m.awayTeamId === away.id) || (m.homeTeamId === away.id && m.awayTeamId === home.id)));
  if (!met) out.push(t("This is the first meeting between the two teams."));
  else out.push(`${events.filter((e) => e.type === "goal" && !e.cancelled).length} ${t("goals in this match so far.")}`);
  return out;
}

/* ---- Sidebar (laptop right column / stacks on phone) ---- */
function MatchSidebar({ d, match, home, away, events, nameOf, slugOf }: {
  d: Dataset; match: MatchT; home: Team; away: Team; events: MatchEvent[];
  nameOf: (id: string | null) => string; slugOf: (id: string | null) => string;
}) {
  const { t } = useLang();
  const potm = playerOfTheMatch(d, match);
  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const topOf = (team: Team) => d.players.filter((p) => p.teamId === team.id)
    .map((p) => ({ p, s: stats.get(p.id) }))
    .sort((a, b) => (b.s?.goals ?? 0) - (a.s?.goals ?? 0) || (b.s?.assists ?? 0) - (a.s?.assists ?? 0))[0];
  const hTop = topOf(home), aTop = topOf(away);
  const alsoToday = d.matches
    .filter((m) => m.id !== match.id && new Date(m.kickoff).toLocaleDateString("en-CA") === new Date(match.kickoff).toLocaleDateString("en-CA"))
    .sort(byKickoff).slice(0, 4);

  return (
    <>
      <Panel>
        <h3 className="m-0 mb-2 font-black" style={{ fontSize: 16 }}>{t("Match info")}</h3>
        <InfoRow icon="clock" label={t("Kick-off")} value={`${kickoffDay(match.kickoff)}, ${kickoffTime(match.kickoff)}`} />
        <InfoRow icon="pin" label={t("Pitch")} value={match.pitch || "—"} />
        <InfoRow icon="whistle" label={t("Referee")} value={match.officialName || "—"} />
      </Panel>

      {hTop?.p && aTop?.p && (
        <Panel>
          <h3 className="m-0 mb-3 font-black" style={{ fontSize: 16 }}>{t("Top scorers")}</h3>
          <div className="mb-1 flex justify-between text-center font-bold">
            <Link to={`/player/${hTop.p.slug}`} className="grid w-[90px] justify-items-center gap-1" style={{ color: "var(--text)" }}>
              <span className="grid place-items-center" style={{ width: 56, height: 56, borderRadius: "50%", background: "var(--paper)" }}><Kit team={home} size={40} /></span>
              <span className="truncate text-sm">{hTop.p.displayName}</span>
            </Link>
            <Link to={`/player/${aTop.p.slug}`} className="grid w-[90px] justify-items-center gap-1" style={{ color: "var(--text)" }}>
              <span className="grid place-items-center" style={{ width: 56, height: 56, borderRadius: "50%", background: "var(--paper)" }}><Kit team={away} size={40} /></span>
              <span className="truncate text-sm">{aTop.p.displayName}</span>
            </Link>
          </div>
          <H2HRow h={hTop.s?.goals ?? 0} label={t("Goals")} a={aTop.s?.goals ?? 0} />
          <H2HRow h={hTop.s?.assists ?? 0} label={t("Assists")} a={aTop.s?.assists ?? 0} />
          <H2HRow h={avgRating(d, hTop.p).rating.toFixed(1)} label={t("Average rating")} a={avgRating(d, aTop.p).rating.toFixed(1)} />
        </Panel>
      )}

      {alsoToday.length > 0 && (
        <Panel pad={false}>
          <div className="flex items-center px-4 pt-4"><h3 className="m-0 font-black" style={{ fontSize: 16 }}>{t("Also tonight")}</h3><Link to="/matches" className="ms-auto text-sm font-bold" style={{ color: "var(--orange)" }}>{t("All")}</Link></div>
          <div className="mt-2">
            {alsoToday.map((m) => { const v = buildMatchView(d, m); return v ? (
              <Link key={m.id} to={`/match/${m.id}`} className="flex items-center gap-2 px-4 text-sm" style={{ minHeight: 44, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                <Kit team={v.home} size={22} /><span className="min-w-0 flex-1 truncate font-semibold">{v.home.shortName}<br />{v.away.shortName}</span><Kit team={v.away} size={22} />
                <b className="tnum w-12 text-end text-xs font-bold">{v.isLive ? t("Live") : v.showScore && v.score ? `${v.score.home}-${v.score.away}` : kickoffTime(m.kickoff)}</b>
              </Link>
            ) : null; })}
          </div>
        </Panel>
      )}

      {match.status === "finished"
        ? <PotmVote d={d} match={match} home={home} away={away} />
        : (
          <div className="rounded-[20px] p-[18px]" style={{ background: "var(--orange)", color: "var(--ink)" }}>
            <h3 className="m-0 mb-1 font-black" style={{ fontSize: 18 }}>{t("Player of the match")}</h3>
            {potm ? <p className="m-0 text-sm font-semibold">{nameOf(potm.playerId)} · {potm.rating.toFixed(1)}</p>
              : <p className="m-0 text-sm font-semibold">{t("Voting opens at full time and stays open for 30 minutes.")}</p>}
          </div>
        )}

      <div className="grid place-items-center text-sm font-bold" style={{ minHeight: 96, border: "2px dashed var(--sky)", borderRadius: 20, color: "var(--sky)" }}>{t("MAIN SPONSOR")}</div>
    </>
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
const INFO_ICON: Record<string, React.ReactNode> = {
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  pin: <><path d="M12 21s7-6.5 7-11.5a7 7 0 0 0-14 0C5 14.5 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  whistle: <><circle cx="9" cy="14" r="6" /><path d="M12 9h9v4h-6" /></>,
};
function InfoRow({ icon, label, value }: { icon?: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 py-2" style={{ minHeight: 48, borderTop: "1px solid var(--navy-line)" }}>
      {icon && <span style={{ color: "var(--orange)", flex: "none" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{INFO_ICON[icon]}</svg></span>}
      <span style={{ lineHeight: "19px" }}><span className="block text-xs" style={{ color: "var(--muted-on-navy)" }}>{label}</span><b className="font-semibold">{value}</b></span>
    </div>
  );
}
function H2HRow({ h, label, a }: { h: number | string; label: string; a: number | string }) {
  return (
    <div className="flex items-center justify-between" style={{ minHeight: 38, borderTop: "1px solid var(--navy-line)", padding: "0 4px" }}>
      <b className="tnum w-10 font-black">{h}</b>
      <span className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{label}</span>
      <b className="tnum w-10 text-end font-black">{a}</b>
    </div>
  );
}

/* ---- Lineup (pitch) ---- */
type LineMode = "rating" | "goals" | "assists";
const HOME_POS = [{ l: 8, t: 50 }, { l: 20, t: 25 }, { l: 20, t: 75 }, { l: 32, t: 27 }, { l: 32, t: 73 }, { l: 43.5, t: 50 }];
const AWAY_POS = [{ l: 92, t: 50 }, { l: 80, t: 25 }, { l: 80, t: 75 }, { l: 68, t: 27 }, { l: 68, t: 73 }, { l: 56.5, t: 50 }];
// Vertical pitch (phone): home attacks down from the top, away up from the bottom.
const HOME_POS_V = [{ l: 50, t: 8 }, { l: 72, t: 20 }, { l: 28, t: 20 }, { l: 79, t: 32 }, { l: 21, t: 32 }, { l: 50, t: 44 }];
const AWAY_POS_V = [{ l: 50, t: 92 }, { l: 72, t: 80 }, { l: 28, t: 80 }, { l: 79, t: 68 }, { l: 21, t: 68 }, { l: 50, t: 56 }];

function ratingColor(r: number): { bg: string; fg: string } {
  if (r >= 8) return { bg: "#f59c24", fg: "#1c3447" };
  if (r >= 7) return { bg: "#0a9a48", fg: "#04140b" };
  if (r >= 6) return { bg: "#edce51", fg: "#1c3447" };
  return { bg: "#ef5a49", fg: "#1c0a07" };
}

interface PlayerLine { player: Player; rating: number | null; goals: number; assists: number; yellow: number; red: number; gk: boolean; captain: boolean; }

function LineupTab({ d, match, home, away, lineups, events, slugOf }: {
  d: Dataset; match: MatchT; home: Team; away: Team; lineups: Lineup[]; events: MatchEvent[];
  slugOf: (id: string | null) => string;
}) {
  const { t } = useLang();
  const [mode, setMode] = useState<LineMode>("rating");
  const [sel, setSel] = useState<string | null>(null);

  const lineFor = (l: Lineup): PlayerLine | null => {
    const player = playerById(d, l.playerId);
    if (!player) return null;
    let goals = 0, assists = 0, yellow = 0, red = 0;
    for (const e of events) {
      if (e.type === "goal" && e.playerId === l.playerId && e.goalKind !== "own_goal") goals++;
      if (e.type === "goal" && e.assistPlayerId === l.playerId) assists++;
      if ((e.type === "yellow_card" || e.type === "second_yellow") && e.playerId === l.playerId) yellow++;
      if (e.type === "red_card" && e.playerId === l.playerId) red++;
    }
    const appeared = ["live", "finished", "walkover"].includes(match.status);
    return { player, rating: playerMatchRating(l.playerId, player, match, events, appeared), goals, assists, yellow, red, gk: l.isGoalkeeper, captain: l.isCaptain };
  };
  const starters = (team: Team) => lineups.filter((l) => l.teamId === team.id && l.role === "starter")
    .map(lineFor).filter((x): x is PlayerLine => !!x)
    .sort((a, b) => (b.gk ? 1 : 0) - (a.gk ? 1 : 0) || (a.player.shirtNumber ?? 99) - (b.player.shirtNumber ?? 99));
  const bench = (team: Team) => lineups.filter((l) => l.teamId === team.id && l.role !== "starter")
    .map(lineFor).filter((x): x is PlayerLine => !!x);

  if (lineups.length === 0) return <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Lineups appear once the official confirms them.")}</p></Panel>;

  const homeXI = starters(home), awayXI = starters(away);
  const selected = [...homeXI, ...awayXI].find((p) => p.player.id === sel)
    ?? [...homeXI, ...awayXI].filter((p) => p.rating != null).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0]
    ?? homeXI[0];

  return (
    <div className="flex flex-col gap-4">
      <Panel pad={false}>
        <div role="group" aria-label={t("Show on each player")} className="flex gap-1.5 p-3">
          {(["rating", "goals", "assists"] as LineMode[]).map((m) => (
            <button key={m} onClick={() => setMode(m)} className="rounded-full px-4 py-2 text-sm font-bold"
              style={{ background: mode === m ? "var(--orange)" : "var(--raised)", color: mode === m ? "var(--ink)" : "var(--text)" }}>
              {t(m === "rating" ? "Live rating" : m === "goals" ? "Goals" : "Assists")}
            </button>
          ))}
        </div>
        {/* team headers (laptop: side by side across the top) */}
        <div className="hidden items-start justify-between px-4 pb-2 lg:flex">
          <TeamLineHead d={d} team={home} />
          <TeamLineHead d={d} team={away} end />
        </div>

        {/* Laptop pitch (horizontal) */}
        <div className="relative hidden lg:block" style={{ height: 440, background: "#0b4a33", overflow: "hidden", borderRadius: "0 0 20px 20px" }}>
          <PitchLines />
          {homeXI.slice(0, 6).map((p, i) => <PitchPlayer key={p.player.id} line={p} team={home} pos={HOME_POS[i]} mode={mode} selected={selected?.player.id === p.player.id} onSelect={() => setSel(p.player.id)} />)}
          {awayXI.slice(0, 6).map((p, i) => <PitchPlayer key={p.player.id} line={p} team={away} pos={AWAY_POS[i]} mode={mode} selected={selected?.player.id === p.player.id} onSelect={() => setSel(p.player.id)} />)}
        </div>

        {/* Phone: vertical pitch (home attacks down, away up) */}
        <div className="lg:hidden">
          <div className="px-4 py-2"><TeamLineHead d={d} team={home} /></div>
          <div className="relative" style={{ height: 760, background: "#0b4a33", overflow: "hidden" }}>
            <VerticalPitchLines />
            {homeXI.slice(0, 6).map((p, i) => <PitchPlayer key={p.player.id} line={p} team={home} pos={HOME_POS_V[i]} mode={mode} selected={selected?.player.id === p.player.id} onSelect={() => setSel(p.player.id)} />)}
            {awayXI.slice(0, 6).map((p, i) => <PitchPlayer key={p.player.id} line={p} team={away} pos={AWAY_POS_V[i]} mode={mode} selected={selected?.player.id === p.player.id} onSelect={() => setSel(p.player.id)} />)}
          </div>
          <div className="px-4 py-2"><TeamLineHead d={d} team={away} /></div>
        </div>
      </Panel>

      {/* Selected player (laptop) */}
      {selected && (
        <Panel>
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid place-items-center" style={{ width: 64, height: 64, borderRadius: "50%", background: "var(--paper)", flex: "none" }}><Kit team={selected.player.teamId === home.id ? home : away} size={46} /></span>
            <div className="flex-1" style={{ minWidth: 150 }}>
              <div className="text-xl font-black">{selected.player.displayName}</div>
              <div className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Number")} {selected.player.shirtNumber} · {selected.player.position}{selected.captain ? ` · ${t("Captain")}` : ""} · {(selected.player.teamId === home.id ? home : away).name}</div>
            </div>
            <div className="flex flex-1 gap-2" style={{ maxWidth: 420 }}>
              <StatTile v={selected.rating != null ? selected.rating.toFixed(1) : "—"} l={t("Tonight")} hi />
              <StatTile v={selected.goals} l={t("Goals")} />
              <StatTile v={selected.assists} l={t("Assists")} />
            </div>
          </div>
          <Link to={`/player/${slugOf(selected.player.id)}`} className="mt-3 inline-block text-sm font-bold" style={{ color: "var(--orange)" }}>{t("Full profile")} →</Link>
        </Panel>
      )}

      {/* Bench */}
      <Panel>
        <h3 className="m-0 mb-1 font-black" style={{ fontSize: 16 }}>{t("On the bench")}</h3>
        <div className="grid gap-x-6 lg:grid-cols-2">
          {[home, away].map((team) => (
            <div key={team.id}>
              {bench(team).length === 0 && <p className="m-0 py-2 text-sm" style={{ color: "var(--muted-on-navy)" }}>—</p>}
              {bench(team).map((p) => (
                <Link key={p.player.id} to={`/player/${p.player.slug}`} className="flex items-center gap-2.5" style={{ minHeight: 44, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                  <Kit team={team} size={24} />
                  <b className="tnum w-6 text-center text-xs" style={{ color: "var(--muted-on-navy)" }}>{p.player.shirtNumber}</b>
                  <span className="flex-1 truncate text-sm font-semibold">{p.player.displayName}</span>
                  {p.red > 0 ? <span className="text-xs" style={{ color: "var(--muted-on-navy)" }}>{t("Sent off")}</span> : <span className="text-xs" style={{ color: "var(--muted-on-navy)" }}>{t("Substitute")}</span>}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function PitchLines() {
  return (
    <svg viewBox="0 0 680 420" preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full">
      <g fill="#0d5239"><rect x="0" width="68" height="420" /><rect x="136" width="68" height="420" /><rect x="272" width="68" height="420" /><rect x="408" width="68" height="420" /><rect x="544" width="68" height="420" /></g>
      <g fill="none" stroke="#fffef2" strokeOpacity=".45" strokeWidth="2.5"><rect x="14" y="14" width="652" height="392" /><path d="M340 14V406M14 130h80v160H14M666 130h-80v160h80" /><ellipse cx="340" cy="210" rx="44" ry="58" /></g>
    </svg>
  );
}
function VerticalPitchLines() {
  return (
    <svg viewBox="0 0 360 620" preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full">
      <g fill="#0d5239"><rect y="0" width="360" height="62" /><rect y="124" width="360" height="62" /><rect y="248" width="360" height="62" /><rect y="372" width="360" height="62" /><rect y="496" width="360" height="62" /></g>
      <g fill="none" stroke="#fffef2" strokeOpacity=".45" strokeWidth="2.5"><rect x="14" y="14" width="332" height="592" /><path d="M14 310H346M110 14v70h140V14M110 606v-70h140v70" /><ellipse cx="180" cy="310" rx="48" ry="37" /></g>
    </svg>
  );
}
const ORD = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
function TeamLineHead({ d, team, end }: { d: Dataset; team: Team; end?: boolean }) {
  const { t, lang } = useLang();
  const rank = team.group ? standings(team.group, d.teams, d.matches, d.events, d.tournament.rules).find((r) => r.teamId === team.id)?.rank : undefined;
  const ord = rank ? t(ORD[rank] ?? `#${rank}`) : "";
  const sub = rank ? `2-2-1${lang === "ar" ? "، " : ", "}${ord} ${t("in group")}` : "2-2-1";
  return (
    <div className={`flex items-center gap-2.5 font-bold ${end ? "flex-row-reverse text-end" : ""}`}>
      <Kit team={team} size={30} />
      <span className="min-w-0">{team.name}<span className="block truncate text-[13px] font-normal" style={{ color: "var(--muted-on-navy)" }}>{sub}</span></span>
    </div>
  );
}
function PitchPlayer({ line, team, pos, mode, selected, onSelect }: { line: PlayerLine; team: Team; pos: { l: number; t: number }; mode: LineMode; selected: boolean; onSelect: () => void }) {
  return (
    <button onClick={onSelect} className="absolute flex flex-col items-center" style={{ left: `${pos.l}%`, top: `${pos.t}%`, transform: "translate(-50%,-50%)", width: 92, color: "var(--text)" }}>
      <span className="relative block" style={{ width: 54, height: 54, padding: 3, borderRadius: 18, border: `3px solid ${selected ? "var(--orange)" : "transparent"}` }}>
        <Kit team={team} size={48} />
        <span aria-hidden className="absolute grid place-items-center" style={{ inset: "7px 0 0 0", fontWeight: 900, fontSize: 19, lineHeight: 1, color: "var(--text)", WebkitTextStroke: "5px #1c3447", paintOrder: "stroke fill" } as React.CSSProperties}>{line.player.shirtNumber}</span>
        <RatingPill line={line} mode={mode} corner />
        <span className="absolute left-1/2" style={{ bottom: -3, transform: "translateX(-50%)" }}><Markers line={line} /></span>
      </span>
      <span className="mt-1 truncate rounded-[9px] px-1.5 text-[13px] font-semibold" style={{ background: "#06291b", maxWidth: 92 }}>{line.player.displayName}{line.captain ? " (C)" : ""}</span>
    </button>
  );
}
function RatingPill({ line, mode, corner }: { line: PlayerLine; mode: LineMode; corner?: boolean }) {
  const val = mode === "goals" ? line.goals : mode === "assists" ? line.assists : line.rating;
  const show = mode === "rating" ? (line.rating != null ? line.rating.toFixed(1) : "—") : String(val ?? 0);
  const c = mode === "rating" && line.rating != null ? ratingColor(line.rating)
    : (val ?? 0) > 0 ? { bg: "var(--orange)", fg: "var(--ink)" } : { bg: "var(--raised)", fg: "var(--muted-on-navy)" };
  const cornerStyle = corner ? { position: "absolute" as const, top: -5, insetInlineStart: -13 } : {};
  return <span className="tnum rounded-full px-1.5 text-center text-[13px] font-bold" style={{ minWidth: 30, padding: "2px 6px", background: c.bg, color: c.fg, ...cornerStyle }}>{show}</span>;
}
function Markers({ line }: { line: PlayerLine }) {
  if (line.goals === 0 && line.assists === 0 && line.yellow === 0 && line.red === 0) return null;
  return (
    <span className="inline-flex items-center gap-0.5">
      {Array.from({ length: line.goals }).map((_, i) => (
        <svg key={`g${i}`} width="14" height="14" viewBox="0 0 24 24" role="img" aria-label="goal" style={{ display: "block" }}><circle cx="12" cy="12" r="10.5" fill="#fffef2" stroke="#1c3447" strokeWidth="2" /><path d="M12 7l4.7 3.4-1.8 5.6H9.1l-1.8-5.6z" fill="#1c3447" /></svg>
      ))}
      {line.assists > 0 && <span className="grid place-items-center rounded-full text-[9px] font-black" style={{ width: 14, height: 14, background: "var(--sky)", color: "var(--ink)" }}>A</span>}
      {line.yellow > 0 && <span aria-label="yellow" style={{ width: 9, height: 13, borderRadius: 2, background: "#edce51", display: "inline-block" }} />}
      {line.red > 0 && <span aria-label="red" style={{ width: 9, height: 13, borderRadius: 2, background: "var(--live)", display: "inline-block" }} />}
    </span>
  );
}
function StatTile({ v, l, hi }: { v: number | string; l: string; hi?: boolean }) {
  return <div className="flex-1 rounded-[14px] px-1.5 py-2 text-center text-[13px]" style={{ background: hi ? "var(--orange)" : "var(--raised)", color: hi ? "var(--ink)" : "var(--text)" }}><b className="block text-xl font-black">{v}</b>{l}</div>;
}

/* ---- Stats ---- */
function StatsTab({ d, match, home, away, events, score }: {
  d: Dataset; match: MatchT; home: Team; away: Team; events: MatchEvent[]; score: { home: number; away: number } | null;
}) {
  const { t } = useLang();
  const cnt = (tid: string, type: string) => events.filter((e) => e.teamId === tid && e.type === type && !e.cancelled).length;
  const assists = (tid: string) => events.filter((e) => e.teamId === tid && e.type === "goal" && !e.cancelled && e.assistPlayerId).length;
  const pens = (tid: string) => events.filter((e) => e.teamId === tid && e.type === "goal" && !e.cancelled && e.goalKind === "penalty").length;
  const tonight = [
    { label: "Goals", h: score?.home ?? 0, a: score?.away ?? 0 },
    { label: "Assists", h: assists(home.id), a: assists(away.id) },
    { label: "Penalty goals", h: pens(home.id), a: pens(away.id) },
    { label: "Yellow cards", h: cnt(home.id, "yellow_card"), a: cnt(away.id, "yellow_card") },
    { label: "Red cards", h: cnt(home.id, "red_card"), a: cnt(away.id, "red_card") },
  ];
  const table = match.group ? standings(match.group, d.teams, d.matches, d.events, d.tournament.rules) : [];
  const hRow = table.find((r) => r.teamId === home.id);
  const aRow = table.find((r) => r.teamId === away.id);
  const perMatch = (r?: { goalsFor: number; played: number }) => (r && r.played > 0 ? (r.goalsFor / r.played).toFixed(1) : "0");
  const tournament = hRow && aRow ? [
    { label: "Points", h: hRow.points, a: aRow.points },
    { label: "Goals scored", h: hRow.goalsFor, a: aRow.goalsFor },
    { label: "Goals conceded", h: hRow.goalsAgainst, a: aRow.goalsAgainst },
    { label: "Goals per match", h: perMatch(hRow), a: perMatch(aRow) },
  ] : [];
  const h2h = d.matches.filter((m) => m.id !== match.id && m.status === "finished" && ((m.homeTeamId === home.id && m.awayTeamId === away.id) || (m.homeTeamId === away.id && m.awayTeamId === home.id)));
  return (
    <>
      <StatBlock title={t("Tonight")} home={home} away={away} rows={tonight} note={t("From recorded events only — no possession, passes or expected goals.")} />
      {tournament.length > 0 && <StatBlock title={t("In the tournament")} home={home} away={away} rows={tournament} />}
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

function StatBlock({ title, home, away, rows, note }: {
  title: string; home: Team; away: Team;
  rows: { label: string; h: number | string; a: number | string }[]; note?: string;
}) {
  const { t } = useLang();
  return (
    <Panel>
      <h3 className="m-0 mb-3 font-black" style={{ fontSize: 16 }}>{title}</h3>
      <div className="mb-3 flex items-center justify-between text-sm font-bold">
        <span className="flex items-center gap-2"><Kit team={home} size={22} />{home.shortName}</span>
        <span className="flex items-center gap-2">{away.shortName}<Kit team={away} size={22} /></span>
      </div>
      {rows.map((r) => {
        const hn = Number(r.h), an = Number(r.a), tot = hn + an || 1;
        return (
          <div key={r.label} className="mb-2.5">
            <div className="mb-1 flex items-center justify-between text-xs"><b className="tnum">{r.h}</b><span style={{ color: "var(--muted-on-navy)" }}>{t(r.label)}</span><b className="tnum">{r.a}</b></div>
            <div className="flex h-2 overflow-hidden rounded-full" style={{ background: "var(--raised)" }}>
              <span style={{ width: `${(hn / tot) * 100}%`, background: "var(--orange)" }} />
              <span style={{ width: `${(an / tot) * 100}%`, background: "var(--sky)" }} />
            </div>
          </div>
        );
      })}
      {note && <p className="mt-2 text-[11px]" style={{ color: "var(--muted-on-navy)" }}>{note}</p>}
    </Panel>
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
