import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { useAuth } from "@/lib/auth";
import { teamById } from "@/lib/dataset";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { byKickoff } from "@/lib/views";
import { useLang } from "@/lib/i18n";
import { fetchMyPredictions, type PredictionRow } from "@/lib/fan-queries";
import { savePrediction } from "@/lib/fan-actions";
import type { Match, Team } from "@/lib/types";

const POINTS = [
  { label: "Exact score", pts: "5" },
  { label: "Right winner & goal difference", pts: "3" },
  { label: "Right winner only", pts: "2" },
  { label: "Wrong result", pts: "0" },
];

export default function Play() {
  const { dataset: d } = useData();
  const { user } = useAuth();
  const { t } = useLang();
  const [preds, setPreds] = useState<Record<string, PredictionRow>>({});

  useEffect(() => { if (user) fetchMyPredictions(user.id).then(setPreds); }, [user]);
  if (!d) return <PageLoader />;

  const open = d.matches.filter((m) => m.status === "scheduled").sort(byKickoff).slice(0, 8);
  const myPoints = Object.values(preds).reduce((n, p) => n + (p.points ?? 0), 0);

  return (
    <WebPage title="Play" subtitle="Free to play · no stakes." wide>
      {!user && (
        <Panel>
          <h2 className="m-0 text-lg font-black">{t("Call the score")}</h2>
          <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Predict every scoreline, vote for the player of the match, and climb the fan leaderboard.")}</p>
          <Link to="/join" className="mt-3 inline-block rounded-full px-5 py-2.5 text-sm font-black" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Join the game")}</Link>
        </Panel>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="m-0 text-base font-black">{t("Score predictions")}</h2>
          <Link to="/leaderboard" className="text-sm font-bold" style={{ color: "var(--orange)" }}>{t("Leaderboard")} →</Link>
        </div>
        {user && <p className="mb-2 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Your points so far")}: <b style={{ color: "var(--text)" }}>{myPoints}</b></p>}
        {open.length === 0 ? (
          <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("No open fixtures right now. Check back before the next round.")}</p></Panel>
        ) : (
          <div className="grid gap-2.5 lg:grid-cols-2">
            {open.map((m) => (
              <PredRow key={m.id} d={d} match={m} saved={preds[m.id]} canEdit={!!user}
                onSaved={(row) => setPreds((p) => ({ ...p, [m.id]: row }))} userId={user?.id ?? null} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-base font-black">{t("How points work")}</h2>
        <Panel pad={false}>
          {POINTS.map((p) => (
            <div key={p.label} className="flex items-center justify-between px-4 py-2.5 text-sm" style={{ borderTop: "1px solid var(--navy-line)" }}>
              <span style={{ color: "var(--muted-on-navy)" }}>{t(p.label)}</span>
              <span className="tnum text-lg font-black">{p.pts}</span>
            </div>
          ))}
        </Panel>
      </section>
    </WebPage>
  );
}

function PredRow({ d, match, saved, canEdit, onSaved, userId }: {
  d: ReturnType<typeof useData>["dataset"]; match: Match; saved?: PredictionRow; canEdit: boolean;
  onSaved: (row: PredictionRow) => void; userId: string | null;
}) {
  const { t } = useLang();
  const home = teamById(d!, match.homeTeamId)!;
  const away = teamById(d!, match.awayTeamId)!;
  const [h, setH] = useState(saved?.home ?? 0);
  const [a, setA] = useState(saved?.away ?? 0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const locked = new Date(match.kickoff).getTime() <= Date.now();
  const dirty = !saved || saved.home !== h || saved.away !== a;

  const save = async () => {
    if (!userId) return;
    setErr(null); setBusy(true);
    const r = await savePrediction(userId, match.id, h, a);
    setBusy(false);
    if (!r.ok) setErr(r.error ?? "Could not save"); else onSaved({ matchId: match.id, home: h, away: a, points: null });
  };

  return (
    <Panel>
      <div className="mb-2 flex items-center justify-between text-[11px] font-bold" style={{ color: "var(--muted-on-navy)" }}>
        <span>{match.label}{match.group ? ` · ${t("Group")} ${match.group}` : ""}</span>
        <span>{kickoffDay(match.kickoff)} {kickoffTime(match.kickoff)}</span>
      </div>
      <div className="grid items-center gap-2" style={{ gridTemplateColumns: "1fr auto 1fr" }}>
        <TeamSide team={home} />
        <div className="flex items-center gap-1.5">
          <Stepper value={h} set={setH} disabled={!canEdit || locked} />
          <span style={{ color: "var(--muted-on-navy)" }}>-</span>
          <Stepper value={a} set={setA} disabled={!canEdit || locked} />
        </div>
        <TeamSide team={away} end />
      </div>
      {err && <p className="mt-2 text-xs font-bold" style={{ color: "var(--live)" }}>{err}</p>}
      <div className="mt-2 flex items-center justify-end gap-3">
        {saved?.points != null && <span className="text-xs font-bold" style={{ color: "var(--orange)" }}>+{saved.points} {t("pts")}</span>}
        {locked ? <span className="text-xs font-bold" style={{ color: "var(--muted-on-navy)" }}>{t("Locked at kick-off")}</span>
          : canEdit ? <button onClick={save} disabled={busy || !dirty} className="rounded-full px-4 py-1.5 text-xs font-black disabled:opacity-50" style={{ background: "var(--orange)", color: "var(--ink)" }}>{busy ? t("Saving…") : saved ? t("Update") : t("Save")}</button>
            : <Link to="/join" className="text-xs font-bold" style={{ color: "var(--orange)" }}>{t("Sign in to predict")}</Link>}
      </div>
    </Panel>
  );
}

function TeamSide({ team, end }: { team: Team; end?: boolean }) {
  return <div className={`flex items-center gap-2 ${end ? "flex-row-reverse" : ""}`}><Kit team={team} size={24} /><span className="truncate text-sm font-bold">{team.shortName}</span></div>;
}
function Stepper({ value, set, disabled }: { value: number; set: (n: number) => void; disabled?: boolean }) {
  if (disabled) return <span className="tnum grid h-9 w-9 place-items-center rounded-[12px] text-lg font-black" style={{ background: "var(--raised)" }}>{value}</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <button onClick={() => set(Math.max(0, value - 1))} className="grid h-8 w-8 place-items-center rounded-full text-base font-black" style={{ background: "var(--raised)", color: "var(--text)" }}>−</button>
      <span className="tnum w-6 text-center text-lg font-black">{value}</span>
      <button onClick={() => set(Math.min(99, value + 1))} className="grid h-8 w-8 place-items-center rounded-full text-base font-black" style={{ background: "var(--raised)", color: "var(--text)" }}>+</button>
    </span>
  );
}
