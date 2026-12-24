import { Link } from "react-router-dom";
import { TeamCrest } from "@/components/crest";
import { Pill } from "@/components/ui";
import type { MatchView } from "@/lib/views";

export function MatchCard({ view }: { view: MatchView }) {
  const { match, home, away, score, statusLabel, isLive, showScore } = view;
  const isDraw = !!score && score.home === score.away;
  const homeWon = !!score && score.home > score.away;
  const awayWon = !!score && score.away > score.home;

  return (
    <Link
      to={`/match/${match.id}`}
      className="block rounded-[var(--radius)] border border-border bg-surface p-3.5 transition-colors hover:border-line-strong hover:bg-surface-2/50"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <span className="u-label text-[10px] text-text-faint">
          {match.label}
          {match.group ? ` · Grp ${match.group}` : ""}
        </span>
        {isLive ? (
          <Pill tone="live">
            <span className="live-dot" /> {statusLabel}
          </Pill>
        ) : showScore ? (
          <Pill tone="muted">FT</Pill>
        ) : (
          <Pill tone="muted">{statusLabel}</Pill>
        )}
      </div>

      <Row team={home} score={score?.home} bold={homeWon} muted={!!score && !homeWon && !isDraw} />
      <div className="my-1.5 h-px bg-border/60" />
      <Row team={away} score={score?.away} bold={awayWon} muted={!!score && !awayWon && !isDraw} />
    </Link>
  );
}

function Row({
  team,
  score,
  bold,
  muted,
}: {
  team: MatchView["home"];
  score?: number;
  bold: boolean;
  muted: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <TeamCrest team={team} size={26} />
      <span className={`flex-1 truncate text-sm ${bold ? "font-bold text-text" : muted ? "text-text-muted" : "font-medium text-text"}`}>
        {team.name}
      </span>
      {score != null && (
        <span className={`tnum text-lg ${bold ? "font-extrabold text-text" : "font-bold text-text-muted"}`}>
          {score}
        </span>
      )}
    </div>
  );
}
