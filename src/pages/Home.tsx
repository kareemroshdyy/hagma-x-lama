import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { MatchCard } from "@/components/site/MatchCard";
import { PageShell, Section } from "@/components/site/PageShell";
import { VolumeFooter } from "@/components/site/VolumeFooter";
import { TeamCrest } from "@/components/crest";
import { PageLoader } from "@/components/site/PageLoader";
import { asset } from "@/lib/asset";
import { useLang } from "@/lib/i18n";
import { playerStats, standings, topScorers, type StandingRow } from "@/lib/compute";
import { lineupIndex, teamById, type Dataset } from "@/lib/dataset";
import { isSameDay, kickoffTime } from "@/lib/format";
import { buildMatchView, buildMatchViews, byKickoff } from "@/lib/views";

export default function Home() {
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;
  const rules = d.tournament.rules;

  const live = d.matches.filter((m) => m.status === "live").sort(byKickoff);
  const todayFixtures = d.matches
    .filter((m) => m.status === "scheduled" && isSameDay(m.kickoff))
    .sort(byKickoff);
  const upcoming = d.matches.filter((m) => m.status === "scheduled").sort(byKickoff);
  const results = d.matches
    .filter((m) => m.status === "finished")
    .sort((a, b) => new Date(b.kickoff).getTime() - new Date(a.kickoff).getTime())
    .slice(0, 4);

  const heroMatch = live[0] ?? todayFixtures[0] ?? upcoming[0] ?? results[0] ?? null;
  const heroView = heroMatch ? buildMatchView(d, heroMatch) : null;

  const laterTonight = (todayFixtures.length ? todayFixtures : upcoming).slice(0, 3);
  const tableA = standings("A", d.teams, d.matches, d.events, rules).slice(0, 5);
  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const scorers = topScorers(stats, d.players, d.teams, 1);
  const star = scorers[0];
  const news = [...d.articles].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.publishTime).getTime() - new Date(a.publishTime).getTime(),
  );
  const lead = news[0];

  return (
    <PageShell color="orange" lights cover={<Hero view={heroView} />} footer={<VolumeFooter />}>
      {laterTonight.length > 0 && (
        <Section title={todayFixtures.length ? "Later tonight" : "Up next"}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {buildMatchViews(d, laterTonight).map((v) => <MatchCard key={v.match.id} view={v} />)}
          </div>
        </Section>
      )}

      <section>
        <Link to="/play" className="hx-panel hx-panel-mustard block" style={{ textDecoration: "none" }}>
          <div className="flex items-center gap-2" style={{ marginBottom: 4 }}>
            <h2 style={{ margin: 0, font: "900 32px/38px var(--font-sans)", color: "var(--brick)" }}>
              {t("Call the score")}
            </h2>
            <span className="rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide"
              style={{ background: "var(--paper)", color: "var(--ink)", border: "2px solid var(--ink)" }}>
              {t("Coming soon")}
            </span>
          </div>
          <div style={{ fontWeight: 600, marginBottom: 14 }}>
            {t("Predict every scoreline and climb the fan leaderboard — opening this Ramadan.")}
          </div>
          <span className="hx-btn hx-btn-brick" style={{ width: "100%" }}>{t("See what's coming")}</span>
        </Link>
      </section>

      {results.length > 0 && (
        <Section title="Latest results" action={<Link to="/matches" className="font-bold" style={{ color: "var(--cream)" }}>{t("All")}</Link>}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {buildMatchViews(d, results).map((v) => <MatchCard key={v.match.id} view={v} />)}
          </div>
        </Section>
      )}

      <div className="grid gap-7 lg:grid-cols-2 lg:items-start">
      <Section title="Group A" action={<Link to="/table" className="font-bold" style={{ color: "var(--cream)" }}>{t("Full table")}</Link>}>
        <GroupTable rows={tableA} d={d} />
      </Section>

      {star && (
        <Section title="Star of the night">
          <Link to={`/player/${star.player.slug}`} className="hx-panel hx-panel-brick block"
            style={{ textDecoration: "none", padding: "20px 20px 0", overflow: "hidden" }}>
            <div className="flex items-end gap-4">
              <div style={{ width: 118, height: 160, flex: "none", border: "3px solid var(--ink)", borderBottom: 0, borderRadius: "60px 60px 0 0", background: "var(--orange)", color: "var(--ink)", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 600, textAlign: "center" }}>
                {t("Player photo")}
              </div>
              <div style={{ paddingBottom: 18 }}>
                <div style={{ fontWeight: 700, color: "var(--mustard)" }}>
                  {star.teamName}, {t("scorer")}
                </div>
                <div style={{ font: "900 32px/36px var(--font-sans)", color: "var(--paper)" }}>
                  {star.player.displayName}
                </div>
                <div className="flex items-center gap-2" style={{ fontWeight: 700 }}>
                  <b style={{ font: "900 64px/64px var(--font-sans)", color: "var(--orange)" }}>{star.goals}</b>
                  {t("goals")}
                </div>
              </div>
            </div>
          </Link>
        </Section>
      )}

      {lead && (
        <Section title="News" action={<Link to="/news" className="font-bold" style={{ color: "var(--cream)" }}>{t("All")}</Link>}>
          <Link to={`/news/${lead.slug}`} className="block"
            style={{ border: "3px solid var(--ink)", borderRadius: "var(--radius-panel)", overflow: "hidden", color: "var(--ink)", textDecoration: "none", background: `url(${asset("brand/graphics/pattern-cream.svg")}) center / 150px 150px`, paddingTop: 92 }}>
            <div style={{ background: "var(--paper)", borderTop: "3px solid var(--ink)", borderRadius: "30px 30px 0 0", padding: "18px 20px 20px" }}>
              <div style={{ font: "900 22px/28px var(--font-sans)", color: "var(--brick)" }}>{lead.title}</div>
              <div style={{ fontWeight: 600, marginTop: 4, textTransform: "capitalize" }}>{lead.category}</div>
            </div>
          </Link>
        </Section>
      )}
      </div>

      <div style={{ border: "3px dashed var(--ink)", borderRadius: 32, minHeight: 64, display: "grid", placeItems: "center", fontWeight: 700, background: "var(--paper)", color: "var(--ink)" }}>
        {t("MAIN SPONSOR")}
      </div>
    </PageShell>
  );
}

function Hero({ view }: { view: ReturnType<typeof buildMatchView> }) {
  if (!view) {
    return (
      <div style={{ padding: "28px 0 48px", textAlign: "center" }}>
        <div className="u-label" style={{ fontSize: 13 }}>Ramadan six-a-side</div>
        <div className="display" style={{ fontSize: 72, lineHeight: 0.9, textTransform: "uppercase", marginTop: 6 }}>Volume 2</div>
      </div>
    );
  }
  const { t } = useLang();
  const { match, home, away, score, statusLabel, isLive, showScore } = view;
  return (
    <Link to={`/match/${match.id}`} style={{ display: "block", color: "var(--ink)", textDecoration: "none", padding: "16px 0 0" }}>
      <div className="flex items-center justify-center gap-2.5" style={{ fontWeight: 700 }}>
        {isLive && <span className="live-badge">{t("Live")} {statusLabel}</span>}
        {match.label}
        {match.group ? `, ${t("Group")} ${match.group}` : ""}
      </div>
      <div dir="ltr" className="grid" style={{ gridTemplateColumns: "1fr 1fr", marginTop: 14, maxWidth: 440, marginInline: "auto" }}>
        <TeamColumn team={home} />
        <TeamColumn team={away} />
      </div>
      <div dir="ltr" className="flex justify-center" style={{ gap: 16, paddingBottom: 34, fontWeight: 900, letterSpacing: "-0.04em", fontSize: "clamp(84px, 40vw, 156px)", lineHeight: 0.97 }}>
        {showScore && score ? (
          <><span>{score.home}</span><span>-</span><span>{score.away}</span></>
        ) : (
          <span style={{ fontSize: "clamp(40px, 16vw, 72px)", padding: "28px 0" }}>{kickoffTime(match.kickoff)}</span>
        )}
      </div>
    </Link>
  );
}

function TeamColumn({ team }: { team: { name: string } & Parameters<typeof TeamCrest>[0]["team"] }) {
  return (
    <div className="flex flex-col items-center gap-1.5" style={{ fontWeight: 900, fontSize: 20 }}>
      <TeamCrest team={team} size={64} />
      {team.name}
    </div>
  );
}

function GroupTable({ rows, d }: { rows: StandingRow[]; d: Dataset }) {
  const { t } = useLang();
  return (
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
        {rows.map((r, i) => {
          const team = teamById(d, r.teamId)!;
          const leader = i === 0;
          const cell = leader
            ? { background: "var(--orange)", color: "var(--ink)" }
            : { color: "var(--paper)", borderBottom: "2px solid var(--navy-line)" };
          return (
            <tr key={r.teamId}>
              <td style={{ ...cell, padding: "10px 4px", textAlign: "center", fontWeight: 900, fontSize: leader ? 24 : 16, borderRadius: leader ? "26px 0 0 26px" : undefined }}>{r.rank}</td>
              <th scope="row" style={{ ...cell, padding: "10px 4px", textAlign: "start", fontWeight: 700 }}>
                <Link to={`/team/${team.slug}`} className="flex items-center gap-2.5" style={{ color: "inherit" }}>
                  <TeamCrest team={team} size={leader ? 40 : 32} />
                  <span className="truncate" style={{ fontSize: leader ? 18 : 15 }}>{team.name}</span>
                </Link>
              </th>
              <td style={{ ...cell, padding: "10px 4px", textAlign: "center", fontSize: 15 }}>{r.played}</td>
              <td style={{ ...cell, padding: "10px 4px", textAlign: "center", fontSize: 15 }}>
                <bdi dir="ltr">{r.goalDifference >= 0 ? `+${r.goalDifference}` : r.goalDifference}</bdi>
              </td>
              <td style={{ ...cell, padding: "10px 4px", textAlign: "center", fontWeight: 900, fontSize: leader ? 28 : 20, borderRadius: leader ? "0 26px 26px 0" : undefined }}>{r.points}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
