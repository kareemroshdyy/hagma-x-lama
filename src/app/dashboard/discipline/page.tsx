import { CardMark } from "@/components/ui";
import { fetchDiscipline } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";

export default async function DisciplinePage() {
  const rows = await fetchDiscipline();
  const suspended = rows.filter((r) => r.suspendedNext);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Discipline</h1>
        <p className="mt-1 text-sm text-text-muted">
          Suspensions are listed automatically from cards — a red card, or two
          yellows in different matches, means a one-match ban.
        </p>
      </div>

      {suspended.length > 0 && (
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-warn">
            Suspended for the next match
          </h2>
          <div className="overflow-hidden rounded-[var(--radius)] border border-warn/40 bg-surface">
            {suspended.map((r) => (
              <Row key={r.playerId} r={r} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-faint">
          All cards
        </h2>
        {rows.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-sm text-text-faint">
            No cards recorded yet.
          </p>
        ) : (
          <div className="overflow-hidden rounded-[var(--radius)] border border-border bg-surface">
            {rows.map((r) => (
              <Row key={r.playerId} r={r} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Row({ r }: { r: Awaited<ReturnType<typeof fetchDiscipline>>[number] }) {
  return (
    <div className="flex items-center gap-3 border-b border-border px-3 py-2.5 text-sm last:border-0">
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{r.playerName}</div>
        <div className="truncate text-[11px] text-text-faint">{r.teamName}</div>
      </div>
      <span className="flex items-center gap-1 text-xs text-text-muted">
        <CardMark type="yellow" /> {r.yellows}
      </span>
      <span className="flex items-center gap-1 text-xs text-text-muted">
        <CardMark type="red" /> {r.reds}
      </span>
      {r.suspendedNext && (
        <span className="rounded bg-warn/15 px-2 py-0.5 text-[11px] font-semibold text-warn">
          Suspended
        </span>
      )}
    </div>
  );
}
