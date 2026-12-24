import Link from "next/link";
import { TeamCrest } from "@/components/crest";
import { fetchTeamsWithCounts } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";

export default async function TeamsPage() {
  const teams = await fetchTeamsWithCounts();
  const groups = ["A", "B"] as const;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Teams</h1>
        <p className="mt-1 text-sm text-text-muted">
          {teams.length} teams. Squads carry across volumes.
        </p>
      </div>

      {groups.map((g) => (
        <section key={g}>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-faint">
            Group {g}
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {teams
              .filter((t) => t.team.group === g)
              .map(({ team, squadSize }) => (
                <Link
                  key={team.id}
                  href={`/team/${team.slug}`}
                  className="flex items-center gap-3 rounded-[var(--radius)] border border-border bg-surface p-3 hover:bg-surface-2/60"
                >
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
