import { useState } from "react";
import { Link } from "react-router-dom";
import type { Team } from "@/lib/types";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import Champion, { finishedFinal } from "@/pages/Champion";
import { PageLoader } from "@/components/site/PageLoader";
import { asset } from "@/lib/asset";
import { playerStats, topScorers } from "@/lib/compute";
import { lineupIndex, teamById, type Dataset } from "@/lib/dataset";
import { kickoffTime } from "@/lib/format";

const isoDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA");
import { buildMatchView, byKickoff } from "@/lib/views";
import { useLang } from "@/lib/i18n";
import type { MatchView } from "@/lib/views";

export default function Home() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const [day, setDay] = useState<string | null>(null);
  if (!d) return <PageLoader />;
  if (finishedFinal(d)) return <Champion />;

  const all = [...d.matches].sort(byKickoff);

  const days = [...new Set(all.map((m) => isoDay(m.kickoff)))];
  const liveDay = all.find((m) => m.status === "live");
  const focusKey = day ?? (liveDay ? isoDay(liveDay.kickoff) : days[0]);
  const focusIdx = Math.max(0, days.indexOf(focusKey ?? ""));
  const windowDays = days.slice(Math.max(0, focusIdx - 2), Math.max(0, focusIdx - 2) + 5);

  const dayMatches = all.filter((m) => isoDay(m.kickoff) === focusKey);
  const live = dayMatches.filter((m) => m.status === "live");
  const later = dayMatches.filter((m) => m.status === "scheduled");
  const done = dayMatches.filter((m) => ["finished", "walkover"].includes(m.status));

  const heroMatch = live[0] ?? later[0] ?? done[0] ?? all.find((m) => m.status === "live") ?? all[0];
  const heroView = heroMatch ? buildMatchView(d, heroMatch) : null;

  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const scorers = topScorers(stats, d.players, d.teams, 4);
  const news = [...d.articles].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.publishTime).getTime() - new Date(a.publishTime).getTime(),
  )[0];

  return (
    <>
    <div className="mx-auto flex w-full max-w-[440px] flex-col gap-4 lg:hidden" style={{ padding: "16px 12px 28px" }}>
      {heroView && <Hero view={heroView} />}

      {windowDays.length > 1 && (
        <div role="group" className="flex gap-1.5">
          {windowDays.map((k) => {
            const on = k === focusKey;
            const [wd, dd] = dayLabel(k);
            return (
              <button key={k} aria-pressed={on} onClick={() => setDay(k)}
                className="flex-1 rounded-[16px]" style={{ minHeight: 58, background: on ? "var(--orange)" : "var(--raised)", color: on ? "var(--ink)" : "var(--text)", fontWeight: 600, fontSize: 13 }}>
                {wd}<br /><b style={{ fontSize: 19, fontWeight: 900 }}>{dd}</b>
              </button>
            );
          })}
        </div>
      )}

      {live.length > 0 && <MatchPanel d={d} title={t("Live now")} matches={live} />}
      {later.length > 0 && <MatchPanel d={d} title={t("Later tonight")} matches={later} />}
      {live.length === 0 && later.length === 0 && done.length > 0 && <MatchPanel d={d} title={t("Results")} matches={done} />}

      <Link to="/account" className="flex items-center gap-3 rounded-[20px] p-4" style={{ background: "var(--cream)", color: "var(--ink)", textDecoration: "none" }}>
        <img src={asset("brand/logos/full-badge.svg")} alt="" style={{ width: 62, height: 56 }} />
        <div className="flex-1 text-sm font-semibold">{t("Get goal alerts for your team.")}</div>
        <span className="rounded-full px-4 py-2.5 text-sm font-bold" style={{ background: "var(--ink)", color: "var(--text)" }}>{t("Add the app")}</span>
      </Link>

      {scorers.length > 0 && (
        <section className="rounded-[20px] p-4" style={{ background: "var(--panel)" }}>
          <Head title={t("Top scorers")} to="/stats" label={t("All")} />
          {scorers.map((s) => {
            const team = teamById(d, s.player.teamId)!;
            return (
              <Link key={s.playerId} to={`/player/${s.player.slug}`} className="flex items-center gap-2.5" style={{ minHeight: 52, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                <Kit team={team} size={30} />
                <span className="flex-1 font-semibold leading-tight">{s.player.displayName}
                  <span className="block text-[13px] font-normal" style={{ color: "var(--muted-on-navy)" }}>{s.teamName}</span>
                </span>
                <b className="text-xl font-black">{s.goals}</b>
              </Link>
            );
          })}
        </section>
      )}

      {news && (
        <section className="rounded-[20px] p-4" style={{ background: "var(--panel)" }}>
          <Head title={t("News")} to="/news" label={t("More")} />
          <Link to={`/news/${news.slug}`} style={{ color: "var(--text)" }}>
            <span aria-hidden style={{ display: "block", height: 104, borderRadius: 14, background: `url(${asset("brand/graphics/pattern-navy.svg")}) center / 130px 130px`, marginBottom: 10 }} />
            <b className="block text-base font-bold leading-snug">{news.title}</b>
          </Link>
        </section>
      )}

      <div className="grid place-items-center text-sm font-bold" style={{ minHeight: 96, border: "2px dashed var(--sky)", borderRadius: 20, color: "var(--sky)" }}>
        {t("MAIN SPONSOR")}
      </div>
    </div>

    {/* Desktop (laptop) layout */}
    <div className="mx-auto hidden w-full lg:block" style={{ maxWidth: 1280, padding: "24px 16px 8px" }}>
      <div className="grid gap-5" style={{ gridTemplateColumns: "260px minmax(0,1fr) 320px" }}>
        <aside className="flex flex-col gap-4">
          <section className="rounded-[20px] p-4" style={{ background: "var(--panel)" }}>
            <h2 className="m-0 mb-2 text-base font-black">{t("Tournament")}</h2>
            <SideLink to="/table" label={t("Groups A and B")} />
            <SideLink to="/bracket" label={t("Round of 16")} />
            <SideLink to="/stats" label={t("Player stats")} />
            <SideLink to="/team-of-the-round" label={t("Team of the round")} />
            <SideLink to="/awards" label={t("Awards")} />
            <SideLink to="/insights" label={t("Insights")} />
            <SideLink to="/scenarios" label={t("What teams need")} />
            <SideLink to="/news" label={t("News")} />
          </section>
          <div className="grid place-items-center text-sm font-bold" style={{ minHeight: 120, border: "2px dashed var(--sky)", borderRadius: 20, color: "var(--sky)" }}>{t("MAIN SPONSOR")}</div>
        </aside>

        <div className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <h1 className="m-0 font-black" style={{ fontSize: 32 }}>{t("Matches")}</h1>
            <span className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Cairo time")}</span>
          </div>
          {windowDays.length > 1 && (
            <div className="flex gap-2">
              {windowDays.map((k) => {
                const on = k === focusKey; const [wd, dd] = dayLabel(k);
                return <button key={k} onClick={() => setDay(k)} className="flex-1 rounded-[16px]" style={{ minHeight: 56, background: on ? "var(--orange)" : "var(--raised)", color: on ? "var(--ink)" : "var(--text)", fontWeight: 600, fontSize: 13 }}>{wd}<br /><b style={{ fontSize: 19, fontWeight: 900 }}>{dd}</b></button>;
              })}
            </div>
          )}
          {live.length > 0 && <MatchPanel d={d} title={t("Live now")} matches={live} />}
          {later.length > 0 && <MatchPanel d={d} title={t("Later tonight")} matches={later} />}
          {live.length === 0 && later.length === 0 && done.length > 0 && <MatchPanel d={d} title={t("Results")} matches={done} />}
        </div>

        <aside className="flex flex-col gap-4">
          {scorers.length > 0 && (
            <section className="rounded-[20px] p-4" style={{ background: "var(--panel)" }}>
              <Head title={t("Top scorers")} to="/stats" label={t("All")} />
              {scorers.map((s) => { const team = teamById(d, s.player.teamId)!; return (
                <Link key={s.playerId} to={`/player/${s.player.slug}`} className="flex items-center gap-2.5" style={{ minHeight: 52, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                  <Kit team={team} size={30} />
                  <span className="flex-1 font-semibold leading-tight">{s.player.displayName}<span className="block text-[13px] font-normal" style={{ color: "var(--muted-on-navy)" }}>{s.teamName}</span></span>
                  <b className="text-xl font-black">{s.goals}</b>
                </Link>
              ); })}
            </section>
          )}
          {news && (
            <section className="rounded-[20px] p-4" style={{ background: "var(--panel)" }}>
              <Head title={t("News")} to="/news" label={t("More")} />
              <Link to={`/news/${news.slug}`} style={{ color: "var(--text)" }}>
                <span aria-hidden style={{ display: "block", height: 104, borderRadius: 14, background: `url(${asset("brand/graphics/pattern-navy.svg")}) center / 130px 130px`, marginBottom: 10 }} />
                <b className="block text-base font-bold leading-snug">{news.title}</b>
              </Link>
            </section>
          )}
        </aside>
      </div>
    </div>
    </>
  );
}

function SideLink({ to, label }: { to: string; label: string }) {
  return <Link to={to} className="block rounded-[12px] px-2 py-2 text-sm font-bold hover:bg-[var(--raised)]" style={{ color: "var(--text)" }}>{label}</Link>;
}

function Hero({ view }: { view: MatchView }) {
  const { t } = useLang();
  const { match, home, away, score, statusLabel, isLive, showScore } = view;
  return (
    <Link to={`/match/${match.id}`} className="block overflow-hidden rounded-[20px]" style={{ color: "var(--text)" }}>
      <section style={{ background: "var(--panel)" }}>
        <div aria-hidden style={{ height: 36, background: `linear-gradient(90deg, ${home.colors.primary} 0 50%, ${away.colors.primary} 50% 100%)`, opacity: 0.5 }} />
        <div className="flex items-end justify-between" style={{ padding: "0 16px 14px", marginTop: -14 }}>
          <KitCircle team={home} name={home.shortName} />
          <div className="flex-1 pt-8 text-center">
            <span dir="ltr" className="flex justify-center gap-2.5" style={{ fontWeight: 900, fontSize: 56, lineHeight: 1, letterSpacing: "-0.03em" }}>
              {showScore && score ? <><span>{score.home}</span><span>-</span><span>{score.away}</span></> : <span style={{ fontSize: 30 }}>{kickoffTime(match.kickoff)}</span>}
            </span>
            {isLive && (
              <div className="mt-2 flex justify-center">
                <span style={{ background: "var(--live)", color: "var(--text)", borderRadius: 13, padding: "3px 10px", fontWeight: 700, fontSize: 13 }}>{t("Live")} {statusLabel}</span>
              </div>
            )}
          </div>
          <KitCircle team={away} name={away.shortName} />
        </div>
      </section>
      <span className="block text-center font-bold" style={{ background: "var(--raised)", padding: 13 }}>{t("See the lineup and events")}</span>
    </Link>
  );
}

function KitCircle({ team, name }: { team: Team; name: string }) {
  return (
    <div className="flex flex-col items-center gap-2" style={{ width: 96, fontWeight: 700, fontSize: 16 }}>
      <span className="grid place-items-center" style={{ width: 72, height: 72, borderRadius: "50%", background: "var(--paper)", flex: "none" }}>
        <Kit team={team} size={52} />
      </span>
      {name}
    </div>
  );
}

function MatchPanel({ d, title, matches }: { d: Dataset; title: string; matches: Dataset["matches"] }) {
  return (
    <section className="overflow-hidden rounded-[20px]" style={{ background: "var(--panel)" }}>
      <h3 className="m-0 font-bold" style={{ padding: "14px 16px", fontSize: 16 }}>{title}</h3>
      {matches.map((m) => {
        const v = buildMatchView(d, m);
        return v ? <MatchRow key={m.id} view={v} /> : null;
      })}
    </section>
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
        <TeamLine team={home} score={score?.home} show={showScore} />
        <TeamLine team={away} score={score?.away} show={showScore} />
      </span>
    </Link>
  );
}

function TeamLine({ team, score, show }: { team: Team; score?: number; show: boolean }) {
  return (
    <span className="flex items-center gap-2.5" style={{ minHeight: 34 }}>
      <Kit team={team} size={26} />
      <span className="truncate">{team.name}</span>
      {show && score != null && <b className="ms-auto text-lg font-black" style={{ color: "var(--orange)" }}>{score}</b>}
    </span>
  );
}

function Head({ title, to, label }: { title: string; to: string; label: string }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <h2 className="m-0 text-lg font-black">{title}</h2>
      <Link to={to} className="ms-auto text-sm font-bold" style={{ color: "var(--orange)" }}>{label}</Link>
    </div>
  );
}

function dayLabel(key: string): [string, string] {
  const dt = new Date(key);
  if (isNaN(dt.getTime())) return ["", key];
  return [dt.toLocaleDateString("en-US", { weekday: "short" }), String(dt.getDate())];
}
