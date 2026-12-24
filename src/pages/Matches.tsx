import { Link, useSearchParams } from "react-router-dom";
import type { CSSProperties } from "react";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { MatchCard } from "@/components/site/MatchCard";
import { PageShell } from "@/components/site/PageShell";
import { PatternBand } from "@/components/site/PatternBand";
import { PageLoader } from "@/components/site/PageLoader";
import { EmptyState } from "@/components/ui";
import { teamBySlug } from "@/lib/dataset";
import { dayKey, isSameDay } from "@/lib/format";
import { buildMatchView, buildMatchViews, byKickoff } from "@/lib/views";
import { useLang } from "@/lib/i18n";

export default function Matches() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const [params, setParams] = useSearchParams();
  if (!d) return <PageLoader />;

  const teamSlug = params.get("team") ?? "all";
  const round = params.get("round") ?? "all";
  const teamId = teamSlug !== "all" ? teamBySlug(d, teamSlug)?.id : undefined;
  const rounds = [...new Set(d.matches.map((m) => m.label))];

  let matches = [...d.matches].sort(byKickoff);
  if (teamId) matches = matches.filter((m) => m.homeTeamId === teamId || m.awayTeamId === teamId);
  if (round !== "all") matches = matches.filter((m) => m.label === round);

  const today = matches.filter((m) => isSameDay(m.kickoff));
  const liveToday = today.find((m) => m.status === "live");
  const liveView = liveToday ? buildMatchView(d, liveToday) : null;
  const todayRest = today.filter((m) => m.id !== liveToday?.id);

  const laterDays = new Map<string, typeof matches>();
  for (const m of matches) {
    if (isSameDay(m.kickoff)) continue;
    const key = dayKey(m.kickoff);
    if (!laterDays.has(key)) laterDays.set(key, []);
    laterDays.get(key)!.push(m);
  }

  const setFilter = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v === "all") next.delete(k);
    else next.set(k, v);
    setParams(next, { replace: true });
  };

  const selectStyle: CSSProperties = {
    width: "100%", minHeight: 48, borderRadius: 24, border: "3px solid var(--sky)",
    background: "var(--navy)", color: "var(--paper)", padding: "0 14px", fontWeight: 700, fontSize: 15,
  };

  return (
    <PageShell color="sky" titleBig title="Matches" footer={<PatternBand pattern="sky" />}>
      {/* Filters */}
      <div className="grid grid-cols-2 gap-3">
        <label className="flex min-w-0 flex-col gap-1 text-sm font-bold" style={{ color: "var(--cream)" }}>
          {t("Team")}
          <select value={teamSlug} onChange={(e) => setFilter("team", e.target.value)} style={selectStyle}>
            <option value="all">{t("All teams")}</option>
            {[...d.teams].sort((a, b) => a.name.localeCompare(b.name)).map((tm) => (
              <option key={tm.id} value={tm.slug}>{tm.name}</option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-bold" style={{ color: "var(--cream)" }}>
          {t("Round")}
          <select value={round} onChange={(e) => setFilter("round", e.target.value)} style={selectStyle}>
            <option value="all">{t("All rounds")}</option>
            {rounds.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
      </div>

      {matches.length === 0 && (
        <EmptyState title="No matches match this filter" hint="Try a different team or round." />
      )}

      {/* Tonight */}
      {today.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="hx-h">{t("Tonight")}</h2>
          {liveView && <FeaturedLive view={liveView} />}
          {todayRest.map((m) => {
            const v = buildMatchView(d, m);
            return v ? <MatchCard key={m.id} view={v} /> : null;
          })}
        </section>
      )}

      {/* Later days */}
      {[...laterDays.entries()].map(([day, dayMatches]) => (
        <section key={day} className="flex flex-col gap-3">
          <h2 className="hx-h">{day}</h2>
          {buildMatchViews(d, dayMatches).map((v) => <MatchCard key={v.match.id} view={v} />)}
        </section>
      ))}
    </PageShell>
  );
}

function FeaturedLive({ view }: { view: NonNullable<ReturnType<typeof buildMatchView>> }) {
  const { t } = useLang();
  const { match, home, away, score, statusLabel } = view;
  return (
    <Link to={`/match/${match.id}`} className="hx-panel hx-panel-orange block" style={{ textDecoration: "none", padding: "16px 18px" }}>
      <div className="flex items-center justify-between text-[15px] font-bold">
        <span className="live-badge">{t("Live")} {statusLabel}</span>
        {match.label}{match.group ? ` · ${t("Group")} ${match.group}` : ""}
      </div>
      <div className="mt-2 grid items-center text-center font-bold" style={{ gridTemplateColumns: "76px 1fr 76px" }}>
        <div className="flex flex-col items-center gap-1"><TeamCrest team={home} size={50} />{home.shortName}</div>
        <div dir="ltr" className="flex justify-center gap-2" style={{ fontWeight: 900, fontSize: "clamp(56px, 22vw, 84px)", lineHeight: 1, letterSpacing: "-0.04em" }}>
          <span>{score?.home ?? 0}</span><span>-</span><span>{score?.away ?? 0}</span>
        </div>
        <div className="flex flex-col items-center gap-1"><TeamCrest team={away} size={50} />{away.shortName}</div>
      </div>
    </Link>
  );
}
