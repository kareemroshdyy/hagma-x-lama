import { Link, useParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { Jersey } from "@/components/site/Jersey";
import { MatchCard } from "@/components/site/MatchCard";
import { Card, EmptyState, FormDots } from "@/components/ui";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { playerStats, standings } from "@/lib/compute";
import { lineupIndex, teamBySlug } from "@/lib/dataset";
import { buildMatchViews, byKickoff } from "@/lib/views";

export default function Team() {
  const { slug = "" } = useParams();
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const team = teamBySlug(d, slug);
  if (!team) return <Placeholder title="Team not found" />;

  const squad = d.players.filter((p) => p.teamId === team.id).sort((a, b) => (a.shirtNumber ?? 99) - (b.shirtNumber ?? 99));
  const fixtures = d.matches.filter((m) => m.homeTeamId === team.id || m.awayTeamId === team.id).sort(byKickoff);
  const upcoming = fixtures.filter((m) => m.status === "scheduled");
  const played = fixtures.filter((m) => m.status === "finished" || m.status === "live");
  const row = team.group ? standings(team.group, d.teams, d.matches, d.events, d.tournament.rules).find((r) => r.teamId === team.id) : undefined;
  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const topScorer = squad.map((p) => ({ p, g: stats.get(p.id)?.goals ?? 0 })).sort((a, b) => b.g - a.g)[0];

  return (
    <div className="space-y-4 py-2">
      <div className="flex items-center gap-3 px-1">
        <TeamCrest team={team} size={56} />
        <div>
          <h1 className="display text-3xl">{team.name}</h1>
          <p className="text-sm text-text-muted">
            {team.group ? `Group ${team.group}` : "Knockouts"}
            {row && <> · <span className="tnum">{row.points} pts</span> · #{row.rank}</>}
          </p>
        </div>
      </div>

      {row && (
        <Card className="p-3">
          <div className="grid grid-cols-4 gap-2 text-center sm:grid-cols-7">
            <Stat label="P" value={row.played} /><Stat label="W" value={row.won} /><Stat label="D" value={row.drawn} /><Stat label="L" value={row.lost} />
            <Stat label="GF" value={row.goalsFor} /><Stat label="GA" value={row.goalsAgainst} />
            <Stat label="GD" value={`${row.goalDifference > 0 ? "+" : ""}${row.goalDifference}`} />
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <span className="text-xs text-text-muted">Form</span><FormDots form={row.form} />
          </div>
          {topScorer && topScorer.g > 0 && (
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-text-muted">Top scorer</span>
              <Link to={`/player/${topScorer.p.slug}`} className="text-sm font-semibold">{topScorer.p.displayName} <span className="tnum text-text-faint">({topScorer.g})</span></Link>
            </div>
          )}
        </Card>
      )}

      {played.length > 0 && (
        <Section title="Results"><div className="grid gap-3 sm:grid-cols-2">{buildMatchViews(d, played).map((v) => <MatchCard key={v.match.id} view={v} />)}</div></Section>
      )}
      {upcoming.length > 0 && (
        <Section title="Fixtures"><div className="grid gap-3 sm:grid-cols-2">{buildMatchViews(d, upcoming).map((v) => <MatchCard key={v.match.id} view={v} />)}</div></Section>
      )}

      <Section title="Squad">
        {squad.length === 0 ? (
          <EmptyState title="Squad not announced yet" />
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {squad.map((p) => (
              <Link key={p.id} to={`/player/${p.slug}`} className="flex items-center gap-3 rounded-[var(--radius)] border border-border bg-surface p-2.5 hover:bg-surface-2/60">
                <Jersey primary={team.colors.primary} secondary={team.colors.secondary} number={p.shirtNumber} size={40} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{p.displayName}</div>
                  <div className="text-[11px] text-text-faint">{p.position}</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="u-label px-1 pb-1.5 text-xs text-text-faint">{title}</h2>
      {children}
    </section>
  );
}
function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="tnum text-lg font-bold">{value}</div>
      <div className="u-label text-[10px] text-text-faint">{label}</div>
    </div>
  );
}
