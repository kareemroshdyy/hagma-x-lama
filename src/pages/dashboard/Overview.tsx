import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { PageLoader } from "@/components/site/PageLoader";
import { fetchOverview } from "@/lib/dashboard-queries";
import { standings, playerStats, topScorers } from "@/lib/compute";
import { teamById, lineupIndex } from "@/lib/dataset";
import { byKickoff } from "@/lib/views";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { DashPage, DashCard, GhostBtn, Chip } from "./dash";

/* ---- small inline icons (24px, stroke) ---- */
const I = ({ d: dd }: { d: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={dd} /></svg>
);
const ICON = {
  teams: "M7 4h10l-2 3 2 2-2 11H9L7 9l2-2z",
  players: "M16 11a4 4 0 1 0-8 0M4 20a8 8 0 0 1 16 0",
  calendar: "M4 7h16v13H4zM8 3v4M16 3v4M4 11h16",
  ball: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7l4 3-1.5 5h-5L8 10z",
  live: "M12 12v.01M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9 9 0 0 0 0 13M18.5 5.5a9 9 0 0 1 0 13",
  bell: "M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 20a2 2 0 0 0 4 0",
};

function StatTile({ label, value, icon, tone, href }: { label: string; value: ReactNode; icon: keyof typeof ICON; tone?: "live" | "warn"; href: string }) {
  const accent = tone === "live" ? "var(--live)" : tone === "warn" ? "var(--orange)" : "var(--sky)";
  return (
    <Link to={href} className="flex items-center justify-between gap-2 rounded-[16px] p-3.5" style={{ background: "var(--panel)" }}>
      <div className="min-w-0">
        <div className="truncate text-[11px] font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{label}</div>
        <div className="tnum mt-0.5 text-2xl font-black leading-none" style={{ color: tone ? accent : "var(--text)" }}>{value}</div>
      </div>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px]" style={{ background: accent, color: tone === "live" ? "var(--text)" : "var(--ink)" }}><I d={ICON[icon]} /></span>
    </Link>
  );
}

function SectionCard({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <DashCard>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="m-0 text-base font-black">{title}</h2>
        {action}
      </div>
      {children}
    </DashCard>
  );
}

export function Overview() {
  const { dataset: d } = useData();
  const [o, setO] = useState<Awaited<ReturnType<typeof fetchOverview>> | null>(null);
  useEffect(() => { fetchOverview().then(setO); }, []);

  const derived = useMemo(() => {
    if (!d) return null;
    const goals = new Map<string, Map<string, number>>();
    let totalGoals = 0;
    for (const e of d.events) if (e.type === "goal" && !e.cancelled) {
      totalGoals++;
      const mm = goals.get(e.matchId) ?? new Map<string, number>();
      mm.set(e.teamId, (mm.get(e.teamId) ?? 0) + 1); goals.set(e.matchId, mm);
    }
    const score = (mId: string, tId: string) => goals.get(mId)?.get(tId) ?? 0;
    const sorted = [...d.matches].sort(byKickoff);
    const now = Date.now();
    const liveMatches = sorted.filter((m) => m.status === "live");
    const nextMatches = sorted.filter((m) => m.status === "scheduled" && new Date(m.kickoff).getTime() >= now).slice(0, 4);
    const results = sorted.filter((m) => m.status === "finished").reverse().slice(0, 5);
    const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
    const scorers = topScorers(stats, d.players, d.teams, 6);
    const leaders = (["A", "B"] as const).map((g) => ({ g, rows: standings(g, d.teams, d.matches, d.events, d.tournament.rules).slice(0, 3) }));
    const played = d.matches.filter((m) => m.status === "finished").length;
    // Goals per matchday (group rounds).
    const grp = d.matches.filter((m) => m.stage === "group");
    const maxRound = grp.reduce((n, m) => Math.max(n, m.round), 0);
    const matchRound = new Map(grp.map((m) => [m.id, m.round]));
    const perRound = new Map<number, number>();
    for (const e of d.events) if (e.type === "goal" && !e.cancelled) { const r = matchRound.get(e.matchId); if (r) perRound.set(r, (perRound.get(r) ?? 0) + 1); }
    const chart = Array.from({ length: maxRound }, (_, i) => ({ round: i + 1, goals: perRound.get(i + 1) ?? 0 }));
    const chartMax = Math.max(1, ...chart.map((c) => c.goals));
    return { score, liveMatches, nextMatches, results, scorers, leaders, totalGoals, played, chart, chartMax };
  }, [d]);

  if (!d || !derived || !o) return <PageLoader />;
  const needs = o.unassigned + o.suspensions + o.draftNews;

  const MatchRow = ({ m, right }: { m: typeof derived.results[number]; right: ReactNode }) => {
    const h = teamById(d, m.homeTeamId), a = teamById(d, m.awayTeamId);
    return (
      <Link to={`/match/${m.id}`} className="flex items-center gap-2 py-2" style={{ borderTop: "1px solid var(--navy-line)" }}>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm font-semibold">{h && <Kit team={h} size={20} />}<span className="truncate">{h?.name ?? "TBD"}</span></div>
          <div className="mt-1 flex items-center gap-2 text-sm font-semibold">{a && <Kit team={a} size={20} />}<span className="truncate">{a?.name ?? "TBD"}</span></div>
        </div>
        {right}
      </Link>
    );
  };

  return (
    <DashPage title="Today" subtitle={needs > 0 ? `${needs} thing${needs === 1 ? "" : "s"} need you.` : "Everything is up to date."}>
      {/* KPI tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Teams" value={d.teams.length} icon="teams" href="/dashboard/teams" />
        <StatTile label="Players" value={d.players.length} icon="players" href="/dashboard/squad" />
        <StatTile label="Played" value={derived.played} icon="calendar" href="/dashboard/results" />
        <StatTile label="Goals" value={derived.totalGoals} icon="ball" href="/dashboard/results" />
        <StatTile label="Live now" value={o.live} icon="live" tone={o.live > 0 ? "live" : undefined} href="/dashboard/results" />
        <StatTile label="Need you" value={needs} icon="bell" tone={needs > 0 ? "warn" : undefined} href="/dashboard/fixtures" />
      </div>

      {/* Attention strip */}
      {needs > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-[16px] p-3" style={{ background: "var(--panel)", borderInlineStart: "3px solid var(--orange)" }}>
          <span className="text-sm font-bold">Needs attention:</span>
          {o.unassigned > 0 && <GhostBtn to="/dashboard/fixtures">{o.unassigned} without an official</GhostBtn>}
          {o.suspensions > 0 && <GhostBtn to="/dashboard/discipline">{o.suspensions} suspended</GhostBtn>}
          {o.draftNews > 0 && <GhostBtn to="/dashboard/news">{o.draftNews} news in drafts</GhostBtn>}
        </div>
      )}

      {/* Goals per matchday */}
      <SectionCard title="Goals per matchday" action={<span className="text-xs" style={{ color: "var(--muted-on-navy)" }}>{derived.totalGoals} total</span>}>
        <div className="flex items-end gap-2" style={{ minHeight: 130 }}>
          {derived.chart.map((c) => {
            const h = Math.max(3, Math.round((c.goals / derived.chartMax) * 110));
            return (
              <div key={c.round} className="flex flex-1 flex-col items-center justify-end gap-1">
                <span className="tnum text-xs font-bold">{c.goals}</span>
                <div title={`Matchday ${c.round}: ${c.goals} goals`} style={{ height: h, width: "100%", maxWidth: 44, background: "var(--orange)", borderRadius: "6px 6px 0 0" }} />
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 flex gap-2">
          {derived.chart.map((c) => <div key={c.round} className="flex-1 text-center text-[11px] font-bold" style={{ color: "var(--muted-on-navy)" }}>MD{c.round}</div>)}
        </div>
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Left: live/next + results (span 2) */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <SectionCard title="Live & next" action={<Link to="/dashboard/fixtures" className="text-xs font-bold" style={{ color: "var(--orange)" }}>All fixtures →</Link>}>
            {derived.liveMatches.length === 0 && derived.nextMatches.length === 0 ? (
              <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>No live or upcoming matches.</p>
            ) : (
              <>
                {derived.liveMatches.map((m) => (
                  <MatchRow key={m.id} m={m} right={<div className="text-end"><div className="tnum text-base font-black">{derived.score(m.id, m.homeTeamId)}–{derived.score(m.id, m.awayTeamId)}</div><Chip tone="live">Live</Chip></div>} />
                ))}
                {derived.nextMatches.map((m) => (
                  <MatchRow key={m.id} m={m} right={<div className="whitespace-nowrap text-end text-xs" style={{ color: "var(--muted-on-navy)" }}>{kickoffDay(m.kickoff)}<br />{kickoffTime(m.kickoff)}</div>} />
                ))}
              </>
            )}
          </SectionCard>

          <SectionCard title="Latest results" action={<Link to="/dashboard/results" className="text-xs font-bold" style={{ color: "var(--orange)" }}>All →</Link>}>
            {derived.results.length === 0 ? (
              <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>No results yet.</p>
            ) : derived.results.map((m) => (
              <MatchRow key={m.id} m={m} right={<div className="tnum text-base font-black">{derived.score(m.id, m.homeTeamId)}–{derived.score(m.id, m.awayTeamId)}</div>} />
            ))}
          </SectionCard>
        </div>

        {/* Right rail */}
        <div className="flex flex-col gap-4">
          <SectionCard title="Top scorers" action={<Link to="/stats" className="text-xs font-bold" style={{ color: "var(--orange)" }}>Stats →</Link>}>
            {derived.scorers.length === 0 ? (
              <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>No goals yet.</p>
            ) : derived.scorers.map((s, i) => (
              <div key={s.playerId} className="flex items-center gap-2 py-1.5" style={{ borderTop: i ? "1px solid var(--navy-line)" : undefined }}>
                <span className="tnum w-4 text-sm font-black" style={{ color: "var(--muted-on-navy)" }}>{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{s.player.displayName}</span>
                <span className="text-xs" style={{ color: "var(--muted-on-navy)" }}>{s.teamName}</span>
                <span className="tnum w-5 text-end text-sm font-black" style={{ color: "var(--orange)" }}>{s.goals}</span>
              </div>
            ))}
          </SectionCard>

          <SectionCard title="Group leaders" action={<Link to="/table" className="text-xs font-bold" style={{ color: "var(--orange)" }}>Table →</Link>}>
            {derived.leaders.map(({ g, rows }) => (
              <div key={g} className="mb-2 last:mb-0">
                <div className="mb-1 text-[11px] font-black uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>Group {g}</div>
                {rows.map((r, i) => { const t = teamById(d, r.teamId); return (
                  <div key={r.teamId} className="flex items-center gap-2 py-1">
                    <span className="tnum w-4 text-sm font-black" style={{ color: "var(--muted-on-navy)" }}>{i + 1}</span>
                    {t && <Kit team={t} size={18} />}
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{t?.name}</span>
                    <span className="tnum text-sm font-black" style={{ color: "var(--orange)" }}>{r.points}</span>
                  </div>
                ); })}
              </div>
            ))}
          </SectionCard>

          <SectionCard title="Quick actions">
            <div className="flex flex-wrap gap-2">
              <GhostBtn to="/dashboard/fixtures">Assign officials</GhostBtn>
              <GhostBtn to="/dashboard/news/new">Write news</GhostBtn>
              <GhostBtn to="/dashboard/results">Correct a result</GhostBtn>
              <GhostBtn to="/dashboard/discipline">Discipline</GhostBtn>
            </div>
          </SectionCard>
        </div>
      </div>
    </DashPage>
  );
}
