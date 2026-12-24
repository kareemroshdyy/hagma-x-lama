import { Link } from "react-router-dom";
import { TeamCrest } from "@/components/crest";
import { useLang } from "@/lib/i18n";
import type { MatchView } from "@/lib/views";

export function MatchCard({ view }: { view: MatchView }) {
  const { t } = useLang();
  const { match, home, away, score, statusLabel, isLive, showScore } = view;
  const homeWon = !!score && score.home > score.away;
  const awayWon = !!score && score.away > score.home;
  const timeSmall = statusLabel.length > 5;

  return (
    <Link to={`/match/${match.id}`} className="hx-pill">
      <span
        className={`hx-pill-time${isLive ? " is-live" : ""}`}
        style={timeSmall ? { fontSize: 15 } : undefined}
      >
        {isLive && <span className="live-dot" style={{ background: "var(--paper)", marginInlineEnd: 6 }} />}
        {t(statusLabel)}
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-1.5" style={{ color: "var(--ink)" }}>
        {(match.label || match.group) && (
          <span className="u-label" style={{ fontSize: 10, color: "var(--ink)", opacity: 0.6 }}>
            {match.label}
            {match.group ? ` · ${t("Group")} ${match.group}` : ""}
          </span>
        )}
        <TeamLine team={home} score={score?.home} show={showScore} win={homeWon} />
        <TeamLine team={away} score={score?.away} show={showScore} win={awayWon} />
      </span>
    </Link>
  );
}

function TeamLine({
  team,
  score,
  show,
  win,
}: {
  team: MatchView["home"];
  score?: number;
  show: boolean;
  win: boolean;
}) {
  return (
    <span className="flex items-center gap-2.5">
      <TeamCrest team={team} size={30} />
      <span className="min-w-0 flex-1 truncate" style={{ fontWeight: win ? 900 : 700, fontSize: 15, opacity: show && !win ? 0.72 : 1 }}>
        {team.name}
      </span>
      {show && score != null && (
        <b style={{ font: "900 22px/1 var(--font-sans)", minWidth: 22, textAlign: "center", opacity: win ? 1 : 0.72 }}>
          {score}
        </b>
      )}
    </span>
  );
}
