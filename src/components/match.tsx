import Link from "next/link";
import type { MatchView } from "@/lib/views";
import { TeamCrest } from "./crest";
import { Pill } from "./ui";

/** Compact match row for lists (Matches, team pages, home sections). */
export function MatchRow({ view }: { view: MatchView }) {
  const { match, home, away, score, statusLabel, statusTone, isLive } = view;
  const homeWon = score && score.home > score.away;
  const awayWon = score && score.away > score.home;
  return (
    <Link
      href={`/match/${match.id}`}
      className="flex items-center gap-3 px-3 py-2.5 hover:bg-surface-2/60 transition-colors"
    >
      <div className="w-12 shrink-0 text-center">
        {isLive ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-live">
            <span className="live-dot" />
            {statusLabel}
          </span>
        ) : (
          <span className="text-[11px] font-semibold text-text-faint tnum">
            {statusLabel}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <TeamLine
          crest={<TeamCrest team={home} size={22} />}
          name={home.name}
          dim={!!score && !homeWon && !awayWon ? false : !!score && !homeWon}
          bold={!!homeWon}
        />
        <TeamLine
          crest={<TeamCrest team={away} size={22} />}
          name={away.name}
          dim={!!score && !awayWon && !homeWon ? false : !!score && !awayWon}
          bold={!!awayWon}
        />
      </div>

      {score ? (
        <div className="flex flex-col items-center gap-1.5 text-base font-bold tnum">
          <span className={homeWon ? "text-text" : "text-text-muted"}>
            {score.home}
          </span>
          <span className={awayWon ? "text-text" : "text-text-muted"}>
            {score.away}
          </span>
        </div>
      ) : (
        <div className="text-text-faint">
          <ChevronRight />
        </div>
      )}
    </Link>
  );
}

function TeamLine({
  crest,
  name,
  dim,
  bold,
}: {
  crest: React.ReactNode;
  name: string;
  dim: boolean;
  bold: boolean;
}) {
  return (
    <div className="flex items-center gap-2 min-w-0">
      {crest}
      <span
        className={`truncate text-sm ${
          bold ? "font-semibold text-text" : dim ? "text-text-muted" : "text-text"
        }`}
      >
        {name}
      </span>
    </div>
  );
}

/** Large featured card used for the top live/next match on Home. */
export function FeaturedMatch({ view }: { view: MatchView }) {
  const { match, home, away, score, statusLabel, isLive } = view;
  return (
    <Link
      href={`/match/${match.id}`}
      className="brand-step block rounded-[var(--radius)] bg-gradient-to-br from-surface to-bg-elevated p-4 shadow-[var(--shadow)] ring-1 ring-border"
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-text-faint">
          {match.label}
          {match.group ? ` · Group ${match.group}` : ""}
        </span>
        {isLive ? (
          <Pill tone="live">
            <span className="live-dot" /> LIVE {statusLabel}
          </Pill>
        ) : (
          <Pill tone="muted">{statusLabel}</Pill>
        )}
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <TeamBig team={home} align="end" />
        <div className="px-2 text-center">
          {score ? (
            <div className="text-3xl font-extrabold tnum leading-none">
              {score.home}
              <span className="mx-1.5 text-text-faint">-</span>
              {score.away}
            </div>
          ) : (
            <div className="text-xl font-bold text-text-muted tnum">
              {statusLabel}
            </div>
          )}
        </div>
        <TeamBig team={away} align="start" />
      </div>
    </Link>
  );
}

function TeamBig({
  team,
  align,
}: {
  team: MatchView["home"];
  align: "start" | "end";
}) {
  return (
    <div
      className={`flex flex-col items-center gap-2 ${
        align === "end" ? "sm:items-end" : "sm:items-start"
      }`}
    >
      <TeamCrest team={team} size={44} />
      <span className="text-center text-sm font-semibold leading-tight">
        {team.name}
      </span>
    </div>
  );
}

function ChevronRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
