import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { useAuth } from "@/lib/auth";
import { playerById, teamById } from "@/lib/dataset";
import { useLang } from "@/lib/i18n";
import { castVote } from "@/lib/fan-actions";
import { fetchMyVote } from "@/lib/fan-queries";
import { loadFan, saveFan } from "@/lib/fan-games";
import { byKickoff } from "@/lib/views";

export default function Votes() {
  const { dataset: d } = useData();
  const { user } = useAuth();
  const { t } = useLang();
  const [mine, setMine] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [gotr, setGotr] = useState<string | null>(() => loadFan().gotr["latest"] ?? null);

  const match = useMemo(() => { const arr = d?.matches.filter((m) => m.status === "finished").sort(byKickoff) ?? []; return arr[arr.length - 1]; }, [d]);
  useEffect(() => { if (user && match) fetchMyVote(user.id, match.id).then(setMine); }, [user, match]);
  if (!d) return <PageLoader />;

  const home = match ? teamById(d, match.homeTeamId) : null;
  const away = match ? teamById(d, match.awayTeamId) : null;
  const goalsBy = (pid: string) => d.events.filter((e) => e.matchId === match?.id && e.type === "goal" && !e.cancelled && e.playerId === pid).length;
  const candidates = match ? d.players
    .filter((p) => p.teamId === match.homeTeamId || p.teamId === match.awayTeamId)
    .map((p) => ({ p, g: goalsBy(p.id), a: d.events.filter((e) => e.matchId === match.id && e.type === "goal" && e.assistPlayerId === p.id).length }))
    .filter((x) => x.g > 0 || x.a > 0)
    .sort((x, y) => (y.g + y.a) - (x.g + x.a)).slice(0, 6) : [];

  const vote = async () => { if (user && match && pick) { const r = await castVote(user.id, match.id, pick); if (r.ok) setMine(pick); } };

  const roundGoals = match ? d.events.filter((e) => e.type === "goal" && !e.cancelled && e.playerId)
    .filter((e) => { const m = d.matches.find((x) => x.id === e.matchId); return m && m.status === "finished" && m.round === match.round; })
    .slice(0, 6) : [];
  const pickGoal = (id: string) => { setGotr(id); const s = loadFan(); saveFan({ ...s, gotr: { ...s.gotr, latest: id } }); };

  return (
    <WebPage title="Votes" subtitle="Have your say on the night's best.">
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6">
        <Link to="/play" className="inline-block text-sm font-bold" style={{ color: "var(--orange)" }}>← {t("Play")}</Link>

        <section className="flex flex-col gap-3">
          <h2 className="m-0 text-xl font-black">{t("Player of the match")}</h2>
          {!match ? <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Voting opens at full time.")}</p></Panel> : (
            <>
              <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }} dir="ltr">{home?.shortName} {candidates.length ? "" : ""}{" "}{match.label}</p>
              {candidates.map(({ p, g, a }) => {
                const team = teamById(d, p.teamId)!; const on = (pick ?? mine) === p.id;
                return (
                  <button key={p.id} onClick={() => setPick(p.id)} aria-pressed={on} disabled={!!mine} className="flex w-full items-center gap-3 px-3.5 text-start" style={{ minHeight: 56, borderRadius: 20, background: "var(--panel)", color: "var(--text)", border: `3px solid ${on ? "var(--orange)" : "var(--navy-line)"}`, opacity: mine && !on ? 0.6 : 1 }}>
                    <Kit team={team} size={32} />
                    <span className="min-w-0 flex-1"><span className="block font-semibold">{p.displayName}</span><span className="block text-sm" style={{ color: "var(--muted-on-navy)" }}>{[g ? `${g} ${g === 1 ? t("goal") : t("goals")}` : "", a ? `${a} ${a === 1 ? t("assist") : t("assists")}` : ""].filter(Boolean).join(" · ")}</span></span>
                  </button>
                );
              })}
              {mine ? <p className="m-0 text-sm font-bold" style={{ color: "#6fd79a" }}>{t("Thanks — your vote is in.")}</p>
                : user ? <button onClick={vote} disabled={!pick} className="inline-flex min-h-[50px] items-center justify-center rounded-full px-5 text-base font-bold disabled:opacity-50" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Vote")}</button>
                : <Link to="/join" className="inline-flex min-h-[50px] items-center justify-center rounded-full px-5 text-base font-bold" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Join the game")}</Link>}
              <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("One vote per account.")}</p>
            </>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="m-0 text-xl font-black">{t("Goal of the round")}</h2>
          {roundGoals.length === 0 ? <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Goals appear here once the round is played.")}</p></Panel> : roundGoals.map((e) => {
            const scorer = e.playerId ? playerById(d, e.playerId) : null; const m = d.matches.find((x) => x.id === e.matchId);
            const opp = m ? teamById(d, scorer?.teamId === m.homeTeamId ? m.awayTeamId : m.homeTeamId) : null;
            const on = gotr === e.id;
            return (
              <button key={e.id} onClick={() => pickGoal(e.id)} aria-pressed={on} className="w-full px-3.5 py-3 text-start font-semibold" style={{ borderRadius: 20, background: "var(--panel)", color: "var(--text)", border: `3px solid ${on ? "var(--orange)" : "var(--navy-line)"}` }}>
                <div className="mb-2.5 grid w-full place-items-center text-sm" style={{ aspectRatio: "16/9", borderRadius: 14, background: "var(--raised)", color: "var(--muted-on-navy)" }}>{t("Clip")}</div>
                {scorer?.displayName} {t("against")} {opp?.shortName}
              </button>
            );
          })}
        </section>
      </div>
    </WebPage>
  );
}
