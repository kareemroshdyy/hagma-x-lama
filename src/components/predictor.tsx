"use client";

import { useState } from "react";
import Link from "next/link";
import { TeamCrest } from "./crest";
import type { Team } from "@/lib/types";

export interface PredictFixture {
  id: string;
  label: string;
  group: string | null;
  kickoffLabel: string;
  home: Pick<Team, "name" | "shortName" | "colors" | "logo">;
  away: Pick<Team, "name" | "shortName" | "colors" | "logo">;
}

export function Predictor({ fixtures }: { fixtures: PredictFixture[] }) {
  const [picks, setPicks] = useState<Record<string, [number, number]>>({});

  const set = (id: string, side: 0 | 1, delta: number) =>
    setPicks((p) => {
      const cur = p[id] ?? [0, 0];
      const next: [number, number] = [...cur] as [number, number];
      next[side] = Math.max(0, Math.min(20, next[side] + delta));
      return { ...p, [id]: next };
    });

  const made = Object.keys(picks).length;

  if (fixtures.length === 0) {
    return (
      <div className="rounded-[var(--radius)] border border-dashed border-border bg-surface/40 px-5 py-8 text-center text-sm text-text-faint">
        No open fixtures to predict right now. Check back before the next round.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {fixtures.map((f) => {
        const [h, a] = picks[f.id] ?? [0, 0];
        return (
          <div
            key={f.id}
            className="rounded-[var(--radius)] border border-border bg-surface p-3"
          >
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-text-faint">
              <span>
                {f.label}
                {f.group ? ` · Group ${f.group}` : ""}
              </span>
              <span>{f.kickoffLabel}</span>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <TeamPick team={f.home} />
              <div className="flex items-center gap-2">
                <Stepper value={h} onDown={() => set(f.id, 0, -1)} onUp={() => set(f.id, 0, 1)} />
                <span className="text-text-faint">:</span>
                <Stepper value={a} onDown={() => set(f.id, 1, -1)} onUp={() => set(f.id, 1, 1)} />
              </div>
              <TeamPick team={f.away} align="end" />
            </div>
          </div>
        );
      })}

      <div className="sticky bottom-[72px] rounded-[var(--radius)] border border-accent/30 bg-accent/10 p-3 text-center">
        <p className="text-sm font-medium text-text">
          {made} prediction{made === 1 ? "" : "s"} ready
        </p>
        <p className="mt-0.5 text-xs text-text-muted">
          Sign in to save your picks and climb the leaderboard.
        </p>
        <Link
          href="/account"
          className="mt-2 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink"
        >
          Sign in to play
        </Link>
      </div>
    </div>
  );
}

function TeamPick({
  team,
  align = "start",
}: {
  team: PredictFixture["home"];
  align?: "start" | "end";
}) {
  return (
    <div
      className={`flex items-center gap-2 ${align === "end" ? "flex-row-reverse" : ""}`}
    >
      <TeamCrest team={team} size={26} />
      <span className="truncate text-sm font-medium">{team.shortName}</span>
    </div>
  );
}

function Stepper({
  value,
  onUp,
  onDown,
}: {
  value: number;
  onUp: () => void;
  onDown: () => void;
}) {
  return (
    <div className="flex flex-col items-center">
      <button
        onClick={onUp}
        aria-label="Increase"
        className="flex h-6 w-9 items-center justify-center rounded-t-md bg-surface-2 text-text-muted hover:text-text"
      >
        +
      </button>
      <span className="flex h-8 w-9 items-center justify-center bg-bg-elevated text-lg font-bold tnum">
        {value}
      </span>
      <button
        onClick={onDown}
        aria-label="Decrease"
        className="flex h-6 w-9 items-center justify-center rounded-b-md bg-surface-2 text-text-muted hover:text-text"
      >
        −
      </button>
    </div>
  );
}
