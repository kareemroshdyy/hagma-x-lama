import Link from "next/link";
import { notFound } from "next/navigation";
import { TeamCrest } from "@/components/crest";
import { MatchRow } from "@/components/match";
import { Card, EmptyState, FormDots } from "@/components/ui";
import { playerStats, standings } from "@/lib/compute";
import { getDataset, lineupIndex, teamBySlug } from "@/lib/data";
import { buildMatchViews, byKickoff } from "@/lib/views";

export const dynamic = "force-dynamic";

export default async function TeamPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const d = await getDataset();
  const team = teamBySlug(d, slug);
  if (!team) notFound();

  const squad = d.players
    .filter((p) => p.teamId === team.id)
    .sort((a, b) => (a.shirtNumber ?? 99) - (b.shirtNumber ?? 99));

  const fixtures = d.matches
    .filter((m) => m.homeTeamId === team.id || m.awayTeamId === team.id)
    .sort(byKickoff);
  const upcoming = fixtures.filter((m) => m.status === "scheduled");
  const played = fixtures.filter(
    (m) => m.status === "finished" || m.status === "live",
  );

  const row = team.group
    ? standings(team.group, d.teams, d.matches, d.events, d.tournament.rules).find(
        (r) => r.teamId === team.id,
      )
    : undefined;

  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const topScorer = squad
    .map((p) => ({ p, g: stats.get(p.id)?.goals ?? 0 }))
    .sort((a, b) => b.g - a.g)[0];

  return (
    <div className="space-y-4">
      {/* header */}
      <div className="flex items-center gap-3 px-1 pt-2">
        <TeamCrest team={team} size={56} />
        <div>
          <h1 className="text-xl font-bold">{team.name}</h1>
          <p className="text-sm text-text-muted">
            {team.group ? `Group ${team.group}` : "Knockouts"}
            {row && (
              <>
                {" · "}
                <span className="tnum">{row.points} pts</span> · #{row.rank}
              </>
            )}
          </p>
        </div>
      </div>

      {row && (
        <Card className="p-3">
          <div className="grid grid-cols-4 gap-2 text-center sm:grid-cols-7">
            <Stat label="P" value={row.played} />
            <Stat label="W" value={row.won} />
            <Stat label="D" value={row.drawn} />
            <Stat label="L" value={row.lost} />
            <Stat label="GF" value={row.goalsFor} />
            <Stat label="GA" value={row.goalsAgainst} />
            <Stat
              label="GD"
              value={`${row.goalDifference > 0 ? "+" : ""}${row.goalDifference}`}
            />
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <span className="text-xs text-text-muted">Form</span>
            <FormDots form={row.form} />
          </div>
          {topScorer && topScorer.g > 0 && (
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-text-muted">Top scorer</span>
              <Link href={`/player/${topScorer.p.slug}`} className="text-sm font-semibold">
                {topScorer.p.displayName}{" "}
                <span className="text-text-faint tnum">({topScorer.g})</span>
              </Link>
            </div>
          )}
        </Card>
      )}

      {played.length > 0 && (
        <section>
          <h2 className="px-1 pb-1.5 text-xs font-semibold uppercase tracking-wide text-text-faint">
            Results
          </h2>
          <Card>
            <div className="divide-y divide-border">
              {buildMatchViews(d, played).map((v) => (
                <MatchRow key={v.match.id} view={v} />
              ))}
            </div>
          </Card>
        </section>
      )}

      {upcoming.length > 0 && (
        <section>
          <h2 className="px-1 pb-1.5 text-xs font-semibold uppercase tracking-wide text-text-faint">
            Fixtures
          </h2>
          <Card>
            <div className="divide-y divide-border">
              {buildMatchViews(d, upcoming).map((v) => (
                <MatchRow key={v.match.id} view={v} />
              ))}
            </div>
          </Card>
        </section>
      )}

      <section>
        <h2 className="px-1 pb-1.5 text-xs font-semibold uppercase tracking-wide text-text-faint">
          Squad
        </h2>
        {squad.length === 0 ? (
          <EmptyState title="Squad not announced yet" />
        ) : (
          <Card>
            <ul className="divide-y divide-border">
              {squad.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/player/${p.slug}`}
                    className="flex items-center gap-3 px-3 py-2.5 hover:bg-surface-2/60"
                  >
                    <span className="w-6 text-center text-sm font-bold text-text-faint tnum">
                      {p.shirtNumber}
                    </span>
                    <span className="flex-1 truncate text-sm font-medium">
                      {p.displayName}
                    </span>
                    <span className="text-xs text-text-faint">{p.position}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="text-lg font-bold tnum">{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-text-faint">
        {label}
      </div>
    </div>
  );
}
