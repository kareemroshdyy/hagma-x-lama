import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { WebPage, Panel } from "@/components/site/web";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";
import { fetchLeaderboard } from "@/lib/fan-queries";
import { loadFan } from "@/lib/fan-games";

export default function Play() {
  const { user } = useAuth();
  const { t } = useLang();
  const [rank, setRank] = useState<{ points: number; place: number; total: number } | null>(null);
  const [leagues, setLeagues] = useState(0);

  useEffect(() => { setLeagues(loadFan().leagues.length); }, []);
  useEffect(() => {
    if (!user) return;
    fetchLeaderboard().then((rows) => {
      const i = rows.findIndex((r) => r.userId === user.id);
      setRank({ points: i >= 0 ? rows[i].points : 0, place: i >= 0 ? i + 1 : 0, total: rows.length });
    });
  }, [user]);

  return (
    <WebPage title="Play" subtitle="Free to enter. No money, no stakes.">
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
        {/* Points + rank hero */}
        <div className="rounded-[24px] p-6" style={{ background: "var(--orange)", color: "var(--ink)" }}>
          <div className="flex items-center gap-3">
            <div>
              <div className="font-semibold">{t("Your points")}</div>
              <div className="font-black" style={{ fontSize: 52, lineHeight: "60px" }}>{rank?.points ?? 0}</div>
            </div>
            {rank && rank.place > 0 && <b className="ms-auto font-black" style={{ fontSize: 24 }}>{t("Rank")} {rank.place}</b>}
          </div>
        </div>

        {!user && (
          <Panel>
            <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Sign in to play, save your picks and climb the leaderboard.")}</p>
            <Link to="/join" className="mt-3 inline-block rounded-full px-5 py-2.5 text-sm font-black" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Join the game")}</Link>
          </Panel>
        )}

        <Link to="/predictions" className="inline-flex min-h-[50px] items-center justify-center rounded-full px-5 text-base font-bold" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Predict tonight's match")}</Link>

        <Panel pad={false}>
          <GameRow to="/leaderboard" title={t("Leaderboard")} sub={rank && rank.place > 0 ? `${t("You are")} ${rank.place} ${t("of")} ${rank.total}` : t("See the full ranking")} />
          <GameRow to="/leagues" title={t("Private leagues")} sub={leagues > 0 ? `${leagues} ${leagues === 1 ? t("league") : t("leagues")}` : t("Play against friends")} />
          <GameRow to="/bracket-challenge" title={t("Bracket challenge")} sub={t("Pick every knockout winner")} />
          <GameRow to="/fantasy" title={t("Knockout fantasy")} sub={t("Pick six players")} />
          <GameRow to="/votes" title={t("Votes")} sub={t("Player of the match, goal of the round")} />
          <GameRow to="/supporters" title={t("Supporter battle")} sub={t("Which fans predict best")} />
          <GameRow to="/badges" title={t("Badges and streaks")} sub={t("Collect them as you play")} />
        </Panel>

        <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Prizes come only from the organizers or sponsors.")}</p>
      </div>
    </WebPage>
  );
}

function GameRow({ to, title, sub }: { to: string; title: string; sub: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 px-4" style={{ minHeight: 58, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
      <span className="min-w-0 flex-1">
        <b className="block">{title}</b>
        <span className="block text-sm" style={{ color: "var(--muted-on-navy)" }}>{sub}</span>
      </span>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="3" aria-hidden className="shrink-0 rtl:scale-x-[-1]"><path d="M8 4l8 8-8 8" /></svg>
    </Link>
  );
}
