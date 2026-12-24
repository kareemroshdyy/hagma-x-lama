import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Seal } from "@/components/site/Seal";
import { MatchCard } from "@/components/site/MatchCard";
import { TeamCrest } from "@/components/crest";
import { Card, EmptyState, FormDots, SectionTitle } from "@/components/ui";
import { PageLoader } from "@/components/site/PageLoader";
import { playerStats, standings, topScorers } from "@/lib/compute";
import { lineupIndex, teamById } from "@/lib/dataset";
import { isSameDay, relativeTime } from "@/lib/format";
import { buildMatchView, buildMatchViews, byKickoff } from "@/lib/views";

export default function Home() {
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const rules = d.tournament.rules;

  const live = d.matches.filter((m) => m.status === "live").sort(byKickoff);
  const todayFixtures = d.matches
    .filter((m) => m.status === "scheduled" && isSameDay(m.kickoff))
    .sort(byKickoff);
  const results = d.matches
    .filter((m) => m.status === "finished")
    .sort((a, b) => new Date(b.kickoff).getTime() - new Date(a.kickoff).getTime())
    .slice(0, 4);

  const heroMatch = live[0] ?? todayFixtures[0] ?? null;
  const heroView = heroMatch ? buildMatchView(d, heroMatch) : null;

  const tableA = standings("A", d.teams, d.matches, d.events, rules).slice(0, 4);
  const tableB = standings("B", d.teams, d.matches, d.events, rules).slice(0, 4);
  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const scorers = topScorers(stats, d.players, d.teams, 5);
  const news = [...d.articles].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.publishTime).getTime() - new Date(a.publishTime).getTime(),
  );

  return (
    <div>
      {/* Hero */}
      <section className="grid items-center gap-8 py-6 md:grid-cols-[1.1fr_0.9fr] md:py-10">
        <div>
          <p className="u-label text-xs text-accent-text">Ramadan six-a-side · Volume 2</p>
          <h1 className="display mt-3 text-5xl sm:text-6xl md:text-7xl">
            Football<br />brings us<br />together.
          </h1>
          <p className="mt-5 max-w-md text-base text-text-muted">
            Live scores, tables, player stats and fan games for Hagma x Lama — every night of
            Ramadan, after Taraweeh.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/matches" className="rounded-full bg-accent px-5 py-3 text-sm font-bold text-accent-ink">
              See the matches
            </Link>
            <Link to="/play" className="rounded-full border border-line-strong px-5 py-3 text-sm font-bold text-text hover:bg-surface-2">
              Play predictions
            </Link>
          </div>
        </div>

        <div className="mx-auto w-full max-w-sm">
          <Seal>
            {heroView ? (
              <Link to={`/match/${heroView.match.id}`} className="flex flex-col items-center gap-2 text-[color:var(--accent-ink)]">
                <span className="u-label text-[10px] opacity-80">
                  {heroView.isLive ? `LIVE · ${heroView.statusLabel}` : "Next up"}
                </span>
                <div className="flex items-center gap-2">
                  <TeamCrest team={heroView.home} size={34} />
                  <span className="tnum text-2xl font-black">
                    {heroView.score ? `${heroView.score.home}-${heroView.score.away}` : "vs"}
                  </span>
                  <TeamCrest team={heroView.away} size={34} />
                </div>
                <span className="text-[11px] font-semibold">
                  {heroView.home.shortName} — {heroView.away.shortName}
                </span>
              </Link>
            ) : (
              <span className="text-[color:var(--accent-ink)] font-black">
                VOLUME 2
              </span>
            )}
          </Seal>
        </div>
      </section>

      {/* String-lights divider */}
      <img src="/brand/graphics/string-lights.svg" alt="" className="pointer-events-none mx-auto h-8 w-full max-w-3xl opacity-90" />

      {live.length > 0 && (
        <section>
          <SectionTitle href="/matches">Live now</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            {buildMatchViews(d, live).map((v) => <MatchCard key={v.match.id} view={v} />)}
          </div>
        </section>
      )}

      {todayFixtures.length > 0 && (
        <section>
          <SectionTitle href="/matches">Today&apos;s fixtures</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            {buildMatchViews(d, todayFixtures).map((v) => <MatchCard key={v.match.id} view={v} />)}
          </div>
        </section>
      )}

      <section>
        <SectionTitle href="/matches">Latest results</SectionTitle>
        {results.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {buildMatchViews(d, results).map((v) => <MatchCard key={v.match.id} view={v} />)}
          </div>
        ) : (
          <EmptyState title="No results yet" hint="Results appear here as matches finish." />
        )}
      </section>

      <section>
        <SectionTitle href="/table">Top of the table</SectionTitle>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <MiniTable group="A" rows={tableA} d={d} />
          <MiniTable group="B" rows={tableB} d={d} />
        </div>
      </section>

      <section>
        <SectionTitle href="/stats">Top scorers</SectionTitle>
        {scorers.length > 0 ? (
          <Card>
            <div className="divide-y divide-border">
              {scorers.map((s, i) => (
                <Link key={s.playerId} to={`/player/${s.player.slug}`} className="flex items-center gap-3 px-3 py-2.5 hover:bg-surface-2/60">
                  <span className="tnum w-5 text-center text-xs font-bold text-text-faint">{i + 1}</span>
                  <TeamCrest team={teamById(d, s.player.teamId)!} size={22} />
                  <span className="flex-1 truncate text-sm font-medium">{s.player.displayName}</span>
                  <span className="text-xs text-text-faint">{s.teamName}</span>
                  <span className="tnum w-6 text-right text-sm font-bold">{s.goals}</span>
                </Link>
              ))}
            </div>
          </Card>
        ) : (
          <EmptyState title="Rankings start after kick-off" />
        )}
      </section>

      <section className="mb-4">
        <SectionTitle href="/news">News</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-3">
          {news.slice(0, 3).map((a) => (
            <Link key={a.id} to={`/news/${a.slug}`} className="block overflow-hidden rounded-[var(--radius)] border border-border bg-surface hover:border-line-strong">
              <div className="h-24 w-full" style={{ background: "linear-gradient(135deg, var(--surface-2), var(--bg-elevated))" }} />
              <div className="p-3.5">
                <div className="flex items-center gap-2 text-[11px] text-text-faint">
                  <span className="u-label rounded bg-surface-2 px-1.5 py-0.5 text-[10px]">{a.category}</span>
                  <span>{relativeTime(a.publishTime)}</span>
                </div>
                <h3 className="mt-1.5 text-sm font-semibold leading-snug">{a.title}</h3>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function MiniTable({ group, rows, d }: { group: string; rows: ReturnType<typeof standings>; d: Parameters<typeof teamById>[0] }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-3 py-2 u-label text-xs text-text-muted">Group {group}</div>
      <table className="w-full text-sm">
        <tbody>
          {rows.map((r) => {
            const team = teamById(d, r.teamId)!;
            return (
              <tr key={r.teamId} className="border-b border-border last:border-0">
                <td className="tnum w-6 py-2 pl-3 pr-1 text-xs text-text-faint">{r.rank}</td>
                <td className="py-2 pr-2">
                  <Link to={`/team/${team.slug}`} className="flex items-center gap-2">
                    <TeamCrest team={team} size={20} />
                    <span className="truncate text-[13px]">{team.shortName}</span>
                    {r.qualifies && <span className="h-1.5 w-1.5 rounded-full bg-accent" title="Qualification place" />}
                  </Link>
                </td>
                <td className="py-2 pr-1 text-right"><FormDots form={r.form.slice(-3)} /></td>
                <td className="tnum w-8 py-2 pr-3 text-right font-bold">{r.points}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
