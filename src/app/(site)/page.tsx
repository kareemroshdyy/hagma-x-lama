import Link from "next/link";
import { FeaturedMatch, MatchRow } from "@/components/match";
import { TeamCrest } from "@/components/crest";
import { Card, EmptyState, FormDots, SectionTitle } from "@/components/ui";
import {
  playerStats,
  standings,
  topScorers,
} from "@/lib/compute";
import { getDataset, lineupIndex, teamById } from "@/lib/data";
import { isSameDay, relativeTime } from "@/lib/format";
import { buildMatchViews, byKickoff } from "@/lib/views";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const d = await getDataset();
  const rules = d.tournament.rules;

  const live = d.matches
    .filter((m) => m.status === "live")
    .sort(byKickoff);
  const todayFixtures = d.matches
    .filter((m) => m.status === "scheduled" && isSameDay(m.kickoff))
    .sort(byKickoff);
  const latestResults = d.matches
    .filter((m) => m.status === "finished")
    .sort((a, b) => new Date(b.kickoff).getTime() - new Date(a.kickoff).getTime())
    .slice(0, 5);

  const tableA = standings("A", d.teams, d.matches, d.events, rules).slice(0, 3);
  const tableB = standings("B", d.teams, d.matches, d.events, rules).slice(0, 3);

  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const scorers = topScorers(stats, d.players, d.teams, 5);

  const leadNews = [...d.articles].sort(
    (a, b) =>
      Number(b.pinned) - Number(a.pinned) ||
      new Date(b.publishTime).getTime() - new Date(a.publishTime).getTime(),
  );

  const liveViews = buildMatchViews(d, live);
  const todayViews = buildMatchViews(d, todayFixtures);
  const resultViews = buildMatchViews(d, latestResults);

  return (
    <div>
      {/* Live */}
      {liveViews.length > 0 ? (
        <section>
          <SectionTitle>Live now</SectionTitle>
          <div className="space-y-3">
            {liveViews.map((v) => (
              <FeaturedMatch key={v.match.id} view={v} />
            ))}
          </div>
        </section>
      ) : todayViews.length > 0 ? (
        <section>
          <SectionTitle>Next up</SectionTitle>
          <FeaturedMatch view={todayViews[0]} />
        </section>
      ) : null}

      {/* Today's fixtures */}
      {todayViews.length > 0 && (
        <section>
          <SectionTitle href="/matches">Today&apos;s fixtures</SectionTitle>
          <Card>
            <div className="divide-y divide-border">
              {todayViews.map((v) => (
                <MatchRow key={v.match.id} view={v} />
              ))}
            </div>
          </Card>
        </section>
      )}

      {/* Latest results */}
      <section>
        <SectionTitle href="/matches">Latest results</SectionTitle>
        {resultViews.length > 0 ? (
          <Card>
            <div className="divide-y divide-border">
              {resultViews.map((v) => (
                <MatchRow key={v.match.id} view={v} />
              ))}
            </div>
          </Card>
        ) : (
          <EmptyState
            title="No results yet"
            hint="Results appear here as soon as matches finish."
          />
        )}
      </section>

      {/* Top of the table */}
      <section>
        <SectionTitle href="/table">Top of the table</SectionTitle>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <MiniTable group="A" rows={tableA} teams={d.teams} />
          <MiniTable group="B" rows={tableB} teams={d.teams} />
        </div>
      </section>

      {/* Top scorers */}
      <section>
        <SectionTitle href="/stats">Top scorers</SectionTitle>
        {scorers.length > 0 ? (
          <Card>
            <div className="divide-y divide-border">
              {scorers.map((s, i) => (
                <Link
                  key={s.playerId}
                  href={`/player/${s.player.slug}`}
                  className="flex items-center gap-3 px-3 py-2.5 hover:bg-surface-2/60"
                >
                  <span className="w-5 text-center text-xs font-bold text-text-faint tnum">
                    {i + 1}
                  </span>
                  <TeamCrest team={teamById(d, s.player.teamId)!} size={22} />
                  <span className="flex-1 truncate text-sm font-medium">
                    {s.player.displayName}
                  </span>
                  <span className="text-xs text-text-faint">{s.teamName}</span>
                  <span className="w-6 text-right text-sm font-bold tnum">
                    {s.goals}
                  </span>
                </Link>
              ))}
            </div>
          </Card>
        ) : (
          <EmptyState title="Rankings start after kick-off" />
        )}
      </section>

      {/* Lead news */}
      <section className="mb-4">
        <SectionTitle href="/news">News</SectionTitle>
        <div className="space-y-2">
          {leadNews.slice(0, 3).map((a) => (
            <Link
              key={a.id}
              href={`/news/${a.slug}`}
              className="block rounded-[var(--radius)] border border-border bg-surface p-3.5 hover:bg-surface-2/60"
            >
              <div className="flex items-center gap-2 text-[11px] text-text-faint">
                <span className="rounded bg-surface-2 px-1.5 py-0.5 font-semibold uppercase tracking-wide">
                  {a.category}
                </span>
                <span>{relativeTime(a.publishTime)}</span>
              </div>
              <h3 className="mt-1.5 text-sm font-semibold leading-snug">
                {a.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-text-muted">
                {a.excerpt}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function MiniTable({
  group,
  rows,
  teams,
}: {
  group: string;
  rows: ReturnType<typeof standings>;
  teams: Parameters<typeof teamById>[0]["teams"];
}) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
        Group {group}
      </div>
      <table className="w-full text-sm">
        <tbody>
          {rows.map((r) => {
            const team = teams.find((t) => t.id === r.teamId)!;
            return (
              <tr key={r.teamId} className="border-b border-border last:border-0">
                <td className="py-2 pl-3 pr-1 w-6 text-xs text-text-faint tnum">
                  {r.rank}
                </td>
                <td className="py-2 pr-2">
                  <Link
                    href={`/team/${team.slug}`}
                    className="flex items-center gap-2"
                  >
                    <TeamCrest team={team} size={20} />
                    <span className="truncate text-[13px]">{team.shortName}</span>
                    {r.qualifies && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-accent"
                        title="Qualification place"
                      />
                    )}
                  </Link>
                </td>
                <td className="py-2 pr-1 text-right">
                  <FormDots form={r.form.slice(-3)} />
                </td>
                <td className="py-2 pr-3 w-8 text-right font-bold tnum">
                  {r.points}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
