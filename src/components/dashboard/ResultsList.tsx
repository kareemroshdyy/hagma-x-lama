"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TeamCrest } from "@/components/crest";
import { reopenMatch } from "@/app/dashboard/actions";

export interface ResultRow {
  matchId: string;
  label: string;
  group: string | null;
  status: string;
  home: { name: string; shortName: string; colors: { primary: string; secondary: string }; logo: string | null };
  away: { name: string; shortName: string; colors: { primary: string; secondary: string }; logo: string | null };
  homeScore: number;
  awayScore: number;
}

export function ResultsList({ rows }: { rows: ResultRow[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  const reopen = (matchId: string) =>
    start(async () => {
      setErr(null);
      const r = await reopenMatch(matchId);
      if (!r.ok) setErr(r.error ?? "Failed");
      else router.push(`/console/match/${matchId}`);
    });

  if (rows.length === 0)
    return (
      <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-sm text-text-faint">
        No played matches yet.
      </p>
    );

  return (
    <div className="space-y-2">
      {err && <div className="rounded-md bg-loss/15 px-3 py-2 text-xs text-loss">{err}</div>}
      {rows.map((r) => (
        <div key={r.matchId} className="rounded-[var(--radius)] border border-border bg-surface p-3">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-text-faint">
            <span>{r.label}{r.group ? ` · Group ${r.group}` : ""}</span>
            <span className={r.status === "live" ? "text-live" : ""}>
              {r.status === "live" ? "LIVE" : "Full time"}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex flex-1 items-center gap-2">
              <TeamCrest team={r.home} size={24} />
              <span className="truncate text-sm font-medium">{r.home.name}</span>
            </div>
            <span className="text-lg font-bold tnum">{r.homeScore}-{r.awayScore}</span>
            <div className="flex flex-1 items-center justify-end gap-2">
              <span className="truncate text-sm font-medium">{r.away.name}</span>
              <TeamCrest team={r.away} size={24} />
            </div>
          </div>
          <div className="mt-2.5 flex justify-end gap-2">
            <Link
              href={`/console/match/${r.matchId}`}
              className="rounded-md border border-line-strong bg-surface-2 px-3 py-1.5 text-xs font-semibold"
            >
              Open in console
            </Link>
            {r.status === "finished" && (
              <button
                onClick={() => reopen(r.matchId)}
                disabled={pending}
                className="rounded-md bg-accent px-3 py-1.5 text-xs font-bold text-accent-ink disabled:opacity-60"
              >
                Reopen to correct
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
