"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { TeamCrest } from "@/components/crest";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { assignOfficial } from "@/app/dashboard/actions";
import type { FixtureRow } from "@/lib/dashboard-data";
import type { Official } from "@/lib/dashboard-data";

export function FixturesTable({
  fixtures,
  officials,
}: {
  fixtures: FixtureRow[];
  officials: Official[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  const onAssign = (matchId: string, value: string) =>
    start(async () => {
      setErr(null);
      const r = await assignOfficial(matchId, value || null);
      if (!r.ok) setErr(r.error ?? "Failed");
      router.refresh();
    });

  return (
    <div className="space-y-2">
      {err && <div className="rounded-md bg-loss/15 px-3 py-2 text-xs text-loss">{err}</div>}
      {fixtures.map(({ match, home, away, conflict }) => (
        <div
          key={match.id}
          className={`rounded-[var(--radius)] border bg-surface p-3 ${conflict ? "border-warn/50" : "border-border"}`}
        >
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-text-faint">
            <span>{match.label}{match.group ? ` · Group ${match.group}` : ""} · {match.pitch}</span>
            <span>{kickoffDay(match.kickoff)} {kickoffTime(match.kickoff)}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center gap-2">
              <TeamCrest team={home} size={24} />
              <span className="truncate text-sm font-medium">{home.name}</span>
            </div>
            <span className="text-xs text-text-faint">vs</span>
            <div className="flex flex-1 items-center justify-end gap-2">
              <span className="truncate text-sm font-medium">{away.name}</span>
              <TeamCrest team={away} size={24} />
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <label className="text-[11px] font-semibold text-text-muted">Official</label>
            <select
              defaultValue={match.officialId ?? ""}
              onChange={(e) => onAssign(match.id, e.target.value)}
              disabled={pending || match.status !== "scheduled"}
              className="rounded-md border border-line-strong bg-surface-2 px-2.5 py-1.5 text-sm outline-none disabled:opacity-60"
            >
              <option value="">— Unassigned —</option>
              {officials.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </div>
          {conflict && (
            <p className="mt-2 rounded bg-warn/10 px-2 py-1 text-[11px] text-warn">
              ⚠ Double-booked: a team, pitch or official clashes at this kick-off.
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
