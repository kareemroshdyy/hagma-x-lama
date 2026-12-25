import { Link, useSearchParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { EmptyState } from "@/components/ui";
import { playerStats, topScorers } from "@/lib/compute";
import { lineupIndex, playerById, teamBySlug, teamById } from "@/lib/dataset";
import { dayKey, relativeTime } from "@/lib/format";
import { buildMatchView, byKickoff } from "@/lib/views";
import { useLang } from "@/lib/i18n";
import type { MatchView } from "@/lib/views";

export default function Matches() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const [params, setParams] = useSearchParams();
  if (!d) return <PageLoader />;

  const teamSlug = params.get("team") ?? "all";
  const teamId = teamSlug !== "all" ? teamBySlug(d, teamSlug)?.id : undefined;

  let matches = [...d.matches].sort(byKickoff);
  if (teamId) matches = matches.filter((m) => m.homeTeamId === teamId || m.awayTeamId === teamId);

  const byDay = new Map<string, typeof matches>();
  for (const m of matches) {
    const k = dayKey(m.kickoff);
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k)!.push(m);
  }

  const scorers = topScorers(playerStats(d.players, d.matches, d.events, lineupIndex(d)), d.players, d.teams, 5);
  const news = [...d.articles].sort((a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.publishTime).getTime() - new Date(a.publishTime).getTime()).slice(0, 3);

  const center = (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-bold">
        {t("Team")}
        <select value={teamSlug} onChange={(e) => { const n = new URLSearchParams(params); if (e.target.value === "all") n.delete("team"); else n.set("team", e.target.value); setParams(n, { replace: true }); }}
          style={{ minHeight: 48, borderRadius: 16, border: "1px solid var(--navy-line)", background: "var(--raised)", color: "var(--text)", padding: "0 14px", fontWeight: 700, fontSize: 15 }}>
          <option value="all">{t("All teams")}</option>
          {[...d.teams].sort((a, b) => a.name.localeCompare(b.name)).map((tm) => <option key={tm.id} value={tm.slug}>{tm.name}</option>)}
        </select>
      </label>
      {matches.length === 0 && <EmptyState title="No matches match this filter" hint="Try a different team." />}
      {[...byDay.entries()].map(([day, dayMatches]) => (
        <Panel key={day} pad={false}>
          <h3 className="m-0 font-bold" style={{ padding: "14px 16px", fontSize: 16 }}>{day}</h3>
          {dayMatches.map((m) => { const v = buildMatchView(d, m); return v ? <MatchRow key={m.id} view={v} /> : null; })}
        </Panel>
      ))}
    </div>
  );

  const sidebar = (
    <>
      {scorers.length > 0 && (
        <Panel pad={false}>
          <div className="flex items-center px-4 pt-4"><h3 className="m-0 font-black" style={{ fontSize: 16 }}>{t("Top scorers")}</h3><Link to="/stats" className="ms-auto text-sm font-bold" style={{ color: "var(--orange)" }}>{t("All")}</Link></div>
          <div className="mt-2">
            {scorers.map((s, i) => { const p = playerById(d, s.playerId); const tm = p ? teamById(d, p.teamId) : undefined; return (
              <Link key={s.playerId} to={`/player/${p?.slug ?? ""}`} className="flex items-center gap-2.5 px-4" style={{ minHeight: 44, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                <span className="tnum w-4 text-center text-xs font-black" style={{ color: "var(--muted-on-navy)" }}>{i + 1}</span>
                {tm && <Kit team={tm} size={22} />}
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p?.displayName}</span>
                <b className="tnum text-sm" style={{ color: "var(--orange)" }}>{s.goals}</b>
              </Link>
            ); })}
          </div>
        </Panel>
      )}
      {news.length > 0 && (
        <Panel pad={false}>
          <div className="flex items-center px-4 pt-4"><h3 className="m-0 font-black" style={{ fontSize: 16 }}>{t("News")}</h3><Link to="/news" className="ms-auto text-sm font-bold" style={{ color: "var(--orange)" }}>{t("More")}</Link></div>
          <div className="mt-2">
            {news.map((a) => (
              <Link key={a.id} to={`/news/${a.slug}`} className="block px-4 py-2.5 text-sm font-semibold" style={{ borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                {a.title}<span className="mt-0.5 block text-xs font-normal" style={{ color: "var(--muted-on-navy)" }}>{relativeTime(a.publishTime)}</span>
              </Link>
            ))}
          </div>
        </Panel>
      )}
    </>
  );

  return (
    <WebPage title="Matches" wide>
      <div className="lg:grid lg:items-start lg:gap-5" style={{ gridTemplateColumns: "minmax(0,1fr) 300px" }}>
        {center}
        <aside className="mt-4 flex flex-col gap-4 lg:mt-0">{sidebar}</aside>
      </div>
    </WebPage>
  );
}

function MatchRow({ view }: { view: MatchView }) {
  const { t } = useLang();
  const { match, home, away, score, statusLabel, isLive, showScore } = view;
  return (
    <Link to={`/match/${match.id}`} className="flex items-center gap-3" style={{ padding: "8px 14px", borderTop: "1px solid var(--navy-line)", color: "var(--text)", fontWeight: 600 }}>
      <span style={{ width: 58, flex: "none", fontSize: 13, fontWeight: 700 }}>
        {isLive ? <span style={{ background: "var(--live)", color: "var(--text)", borderRadius: 13, padding: "3px 8px", fontSize: 12, whiteSpace: "nowrap" }}>{t("Live")} {statusLabel}</span> : statusLabel}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2.5" style={{ minHeight: 34 }}><Kit team={home} size={26} /><span className="truncate">{home.name}</span>{showScore && score != null && <b className="ms-auto text-lg font-black" style={{ color: "var(--orange)" }}>{score.home}</b>}</span>
        <span className="flex items-center gap-2.5" style={{ minHeight: 34 }}><Kit team={away} size={26} /><span className="truncate">{away.name}</span>{showScore && score != null && <b className="ms-auto text-lg font-black" style={{ color: "var(--orange)" }}>{score.away}</b>}</span>
      </span>
    </Link>
  );
}
