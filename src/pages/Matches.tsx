import { Link, useSearchParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { EmptyState } from "@/components/ui";
import { teamBySlug } from "@/lib/dataset";
import { dayKey } from "@/lib/format";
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

  return (
    <WebPage title="Matches">
      <label className="flex flex-col gap-1 text-sm font-bold" style={{ color: "var(--cream)" }}>
        {t("Team")}
        <select value={teamSlug} onChange={(e) => { const n = new URLSearchParams(params); e.target.value === "all" ? n.delete("team") : n.set("team", e.target.value); setParams(n, { replace: true }); }}
          style={{ minHeight: 48, borderRadius: 16, border: "1px solid var(--navy-line)", background: "var(--raised)", color: "var(--text)", padding: "0 14px", fontWeight: 700, fontSize: 15 }}>
          <option value="all">{t("All teams")}</option>
          {[...d.teams].sort((a, b) => a.name.localeCompare(b.name)).map((tm) => <option key={tm.id} value={tm.slug}>{tm.name}</option>)}
        </select>
      </label>

      {matches.length === 0 && <EmptyState title="No matches match this filter" hint="Try a different team." />}

      {[...byDay.entries()].map(([day, dayMatches]) => (
        <Panel key={day} pad={false}>
          <h3 className="m-0 font-bold" style={{ padding: "14px 16px", fontSize: 16 }}>{day}</h3>
          {dayMatches.map((m) => {
            const v = buildMatchView(d, m);
            return v ? <MatchRow key={m.id} view={v} /> : null;
          })}
        </Panel>
      ))}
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
