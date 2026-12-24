import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { TeamCrest } from "@/components/crest";
import { PageLoader } from "@/components/site/PageLoader";
import { fetchTeamsWithCounts } from "@/lib/dashboard-queries";

export function Teams() {
  const [teams, setTeams] = useState<Awaited<ReturnType<typeof fetchTeamsWithCounts>> | null>(null);
  useEffect(() => { fetchTeamsWithCounts().then(setTeams); }, []);
  if (!teams) return <PageLoader />;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="display text-3xl uppercase text-accent">Teams</h1>
        <p className="mt-1 text-sm text-text-muted">{teams.length} teams. Squads carry across volumes.</p>
      </div>
      {(["A", "B"] as const).map((g) => (
        <section key={g}>
          <h2 className="u-label mb-2 text-xs text-text-faint">Group {g}</h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {teams.filter((t) => t.team.group === g).map(({ team, squadSize }) => (
              <Link key={team.id} to={`/team/${team.slug}`} className="flex items-center gap-3 rounded-[var(--radius)] border border-border bg-surface p-3 hover:bg-surface-2/60">
                <TeamCrest team={team} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{team.name}</div>
                  <div className="text-[11px] text-text-faint">{team.shortName}</div>
                </div>
                <span className="text-xs text-text-muted">{squadSize} players</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
