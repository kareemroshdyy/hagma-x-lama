import Link from "next/link";
import { TeamCrest } from "@/components/crest";
import { getSessionUser } from "@/lib/auth";
import { isOrganizer } from "@/lib/roles";
import { fetchAssignedMatches } from "@/lib/console-data";
import { kickoffDay, kickoffTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ConsoleHome() {
  const user = (await getSessionUser())!;
  const matches = await fetchAssignedMatches(user.id, isOrganizer(user.role));

  const live = matches.filter((m) => m.match.status === "live");
  const upcoming = matches.filter((m) => m.match.status === "scheduled");
  const done = matches.filter((m) =>
    ["finished", "walkover", "abandoned", "postponed"].includes(m.match.status),
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">Your matches</h1>
        <p className="mt-1 text-sm text-text-muted">
          {isOrganizer(user.role)
            ? "Every match in the tournament."
            : "Only the matches assigned to you appear here."}
        </p>
      </div>

      {matches.length === 0 && (
        <div className="rounded-[var(--radius)] border border-dashed border-border px-5 py-10 text-center text-sm text-text-faint">
          No matches assigned to you yet.
        </div>
      )}

      {live.length > 0 && <Section title="Live" items={live} tone="live" />}
      {upcoming.length > 0 && <Section title="Up next" items={upcoming} />}
      {done.length > 0 && <Section title="Completed" items={done} dim />}
    </div>
  );
}

function Section({
  title,
  items,
  tone,
  dim,
}: {
  title: string;
  items: Awaited<ReturnType<typeof fetchAssignedMatches>>;
  tone?: "live";
  dim?: boolean;
}) {
  return (
    <section>
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-faint">
        {title}
      </h2>
      <div className="space-y-2">
        {items.map(({ match, home, away }) => (
          <Link
            key={match.id}
            href={`/console/match/${match.id}`}
            className={`block rounded-[var(--radius)] border border-border bg-surface p-3 hover:bg-surface-2/60 ${dim ? "opacity-70" : ""}`}
          >
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-text-faint">
              <span>{match.label}{match.group ? ` · Group ${match.group}` : ""}</span>
              {tone === "live" ? (
                <span className="inline-flex items-center gap-1 text-live">
                  <span className="live-dot" /> LIVE
                </span>
              ) : (
                <span>{kickoffDay(match.kickoff)} {kickoffTime(match.kickoff)}</span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <TeamSide team={home} />
              <span className="px-2 text-xs text-text-faint">vs</span>
              <TeamSide team={away} end />
            </div>
            <div className="mt-2 text-[11px] text-text-faint">{match.pitch}</div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function TeamSide({
  team,
  end,
}: {
  team: { name: string; shortName: string; colors: { primary: string; secondary: string }; logo: string | null };
  end?: boolean;
}) {
  return (
    <div className={`flex flex-1 items-center gap-2 ${end ? "flex-row-reverse" : ""}`}>
      <TeamCrest team={team} size={28} />
      <span className="truncate text-sm font-semibold">{team.name}</span>
    </div>
  );
}
