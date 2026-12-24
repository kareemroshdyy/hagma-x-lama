import { useEffect, useMemo, useState } from "react";
import { TeamCrest } from "@/components/crest";
import { CardMark } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import type { ConsoleMatchData } from "@/lib/console-queries";
import type { GoalKind, MatchEvent, Player } from "@/lib/types";
import { flush, pendingForMatch } from "@/lib/offline";
import {
  deleteEventOp, markSpecial, recordCard, recordGoal, setPeriod, startMatch, submitMatch,
} from "@/lib/console-actions";

export function ConsoleMatch({ data, onReload }: { data: ConsoleMatchData; onReload: () => void }) {
  const { user } = useAuth();
  const { match, home, away, homeSquad, awaySquad } = data;
  const [events, setEvents] = useState<MatchEvent[]>(() => data.events.filter((e) => !e.cancelled));
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setEvents(data.events.filter((e) => !e.cancelled)), [data.events]);

  const refreshPending = () => pendingForMatch(match.id).then(setPending);
  useEffect(() => { refreshPending(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const on = async () => { setOnline(true); await flush(); await refreshPending(); onReload(); };
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const homeGoals = events.filter((e) => e.type === "goal" && e.teamId === home.id).length;
  const awayGoals = events.filter((e) => e.type === "goal" && e.teamId === away.id).length;

  const [now, setNow] = useState(() => Date.now());
  const running = match.status === "live" && (match.period === "first_half" || match.period === "second_half");
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);
  const minute = running ? Math.max(0, Math.floor((now - new Date(match.kickoff).getTime()) / 60000)) : match.clockMinute ?? 0;

  const nameOf = (id: string | null) => (id ? [...homeSquad, ...awaySquad].find((p) => p.id === id)?.displayName ?? "" : "");

  const control = async (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setErr(null); setBusy(true);
    const r = await fn();
    setBusy(false);
    if (!r.ok) setErr(r.error ?? "Something went wrong");
    else onReload();
  };
  const addEvents = async (evs: MatchEvent[]) => {
    setEvents((p) => [...p, ...evs]);
    await refreshPending();
    await flush();
    await refreshPending();
  };
  const removeEvent = async (id: string) => {
    setEvents((p) => p.filter((e) => e.id !== id));
    await deleteEventOp(match.id, id);
    await flush();
    await refreshPending();
  };

  const [goalFor, setGoalFor] = useState<"home" | "away" | null>(null);
  const [cardFor, setCardFor] = useState<"home" | "away" | null>(null);

  const finished = match.status === "finished";
  const scheduled = match.status === "scheduled";
  const live = match.status === "live";
  const notSynced = !online || pending > 0;

  return (
    <div className="space-y-4">
      {notSynced && (
        <div className="flex items-center justify-between rounded-[18px] border-[3px] border-ink bg-mustard px-3 py-2.5 text-xs font-bold text-ink">
          <span>{online ? `Syncing ${pending} event${pending === 1 ? "" : "s"}…` : "Offline — recording saved on this device"}</span>
          {pending > 0 && <span className="font-black">Not synced: {pending}</span>}
        </div>
      )}
      {err && <div className="rounded-[18px] border-[3px] border-ink bg-loss px-3 py-2.5 text-xs font-bold text-ink">{err}</div>}

      {/* Scoreboard */}
      <div className="rounded-[30px] border-[3px] border-ink bg-surface p-4">
        <div className="u-label mb-3 flex items-center justify-between text-[11px] text-text-faint">
          <span>{match.label}{match.group ? ` · Group ${match.group}` : ""}</span>
          <span>
            {live ? <span className="inline-flex items-center gap-1 text-live"><span className="live-dot" /> {periodLabel(match.period)} {minute}&apos;</span>
              : finished ? "Full time" : scheduled ? "Not started" : match.status}
          </span>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <ScoreTeam team={home} />
          <div className="tnum text-center text-4xl font-extrabold leading-none">{homeGoals}<span className="mx-1 text-text-faint">-</span>{awayGoals}</div>
          <ScoreTeam team={away} />
        </div>
      </div>

      {scheduled && (
        <button onClick={() => control(() => startMatch(match.id, home.id, away.id))} disabled={busy} className="hx-btn hx-btn-orange w-full disabled:opacity-60">
          Kick off
        </button>
      )}

      {live && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <BigButton label={`Goal · ${home.shortName}`} onClick={() => setGoalFor("home")} />
            <BigButton label={`Goal · ${away.shortName}`} onClick={() => setGoalFor("away")} />
            <SmallButton label={`Card · ${home.shortName}`} onClick={() => setCardFor("home")} />
            <SmallButton label={`Card · ${away.shortName}`} onClick={() => setCardFor("away")} />
          </div>
          <div className="flex flex-wrap gap-2">
            {match.period === "first_half" && <Chip onClick={() => control(() => setPeriod(match.id, "half_time"))}>Half-time</Chip>}
            {match.period === "half_time" && <Chip onClick={() => control(() => setPeriod(match.id, "second_half"))}>Start 2nd half</Chip>}
            <Chip onClick={() => control(() => setPeriod(match.id, "full_time"))}>Full-time</Chip>
          </div>
          {match.period === "full_time" && (
            <button onClick={() => control(() => submitMatch(match.id))} disabled={busy} className="hx-btn w-full text-paper disabled:opacity-60" style={{ background: "var(--win)" }}>
              Submit result
            </button>
          )}
        </>
      )}

      {finished && <div className="rounded-[18px] border-2 border-navy-line px-3 py-2.5 text-xs text-text-muted">Result submitted. Only an organizer can correct it now.</div>}

      {/* Timeline */}
      <section>
        <h2 className="hx-h mb-2" style={{ fontSize: 18 }}>Events</h2>
        {events.length === 0 ? (
          <p className="rounded-[18px] border-[3px] border-dashed border-navy-line px-3 py-6 text-center text-xs text-text-muted">No events yet.</p>
        ) : (
          <ul className="divide-y divide-navy-line rounded-[24px] border-2 border-navy-line bg-surface">
            {[...events].reverse().map((e) => (
              <li key={e.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                <span className="tnum w-8 shrink-0 text-xs font-semibold text-text-faint">{e.minute}&apos;</span>
                <span className="w-6 shrink-0 text-center">{eventIcon(e.type)}</span>
                <span className="min-w-0 flex-1">
                  <span className="truncate font-medium">{nameOf(e.playerId)}</span>
                  {e.type === "goal" && e.assistPlayerId && <span className="text-text-faint"> (assist {nameOf(e.assistPlayerId)})</span>}
                  <span className="ml-1 text-[11px] text-text-faint">{e.teamId === home.id ? home.shortName : away.shortName}</span>
                </span>
                {!finished && <button onClick={() => removeEvent(e.id)} className="rounded px-2 py-1 text-[11px] text-loss hover:bg-loss/10">Delete</button>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {scheduled && (
        <details className="rounded-[var(--radius)] border border-border bg-surface px-3 py-2 text-sm">
          <summary className="cursor-pointer text-xs font-semibold text-text-muted">Match can&apos;t be played?</summary>
          <div className="mt-2 flex flex-wrap gap-2">
            <Chip onClick={() => control(() => markSpecial(match.id, "postponed", "Postponed by official"))}>Postpone</Chip>
            <Chip onClick={() => control(() => markSpecial(match.id, "walkover", "Walkover"))}>Walkover</Chip>
          </div>
        </details>
      )}

      {goalFor && (
        <GoalModal
          team={goalFor === "home" ? home : away}
          squad={goalFor === "home" ? homeSquad : awaySquad}
          oppSquad={goalFor === "home" ? awaySquad : homeSquad}
          defaultMinute={minute}
          onClose={() => setGoalFor(null)}
          onConfirm={async (playerId, assistId, kind, min) => {
            const teamId = goalFor === "home" ? home.id : away.id;
            setGoalFor(null);
            addEvents(await recordGoal({ matchId: match.id, teamId, playerId, assistPlayerId: assistId, goalKind: kind, minute: min }, user?.id ?? null));
          }}
        />
      )}
      {cardFor && (
        <CardModal
          team={cardFor === "home" ? home : away}
          squad={cardFor === "home" ? homeSquad : awaySquad}
          defaultMinute={minute}
          onClose={() => setCardFor(null)}
          onConfirm={async (playerId, card, min) => {
            const teamId = cardFor === "home" ? home.id : away.id;
            const priorYellows = events.filter((e) => e.playerId === playerId && e.type === "yellow_card").length;
            setCardFor(null);
            addEvents(await recordCard({ matchId: match.id, teamId, playerId, card, minute: min, priorYellows }, user?.id ?? null));
          }}
        />
      )}
    </div>
  );
}

// --- bits -------------------------------------------------------------------
function ScoreTeam({ team }: { team: ConsoleMatchData["home"] }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <TeamCrest team={team} size={48} />
      <span className="text-center text-sm font-semibold leading-tight">{team.name}</span>
    </div>
  );
}
function BigButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <button onClick={onClick} className="rounded-[24px] border-[3px] border-ink bg-orange py-4 text-sm font-black text-ink">{label}</button>;
}
function SmallButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <button onClick={onClick} className="rounded-[24px] border-[3px] border-ink bg-paper py-2.5 text-xs font-bold text-ink">{label}</button>;
}
function Chip({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className="rounded-full border-2 border-navy-line px-3.5 py-1.5 text-xs font-bold text-text hover:bg-navy-line">{children}</button>;
}

function GoalModal({ team, squad, oppSquad, defaultMinute, onClose, onConfirm }: {
  team: ConsoleMatchData["home"]; squad: Player[]; oppSquad: Player[]; defaultMinute: number;
  onClose: () => void; onConfirm: (playerId: string | null, assistId: string | null, kind: GoalKind, minute: number) => void;
}) {
  const [kind, setKind] = useState<GoalKind>("open_play");
  const [scorer, setScorer] = useState<string | null>(null);
  const [assist, setAssist] = useState<string | null>(null);
  const [min, setMin] = useState(defaultMinute);
  const pickFrom = kind === "own_goal" ? oppSquad : squad;
  return (
    <Modal title={`Goal · ${team.name}`} onClose={onClose}>
      <Field label="Type">
        <div className="flex flex-wrap gap-1.5">
          {(["open_play", "penalty", "free_kick", "own_goal"] as GoalKind[]).map((k) => (
            <Toggle key={k} on={kind === k} onClick={() => { setKind(k); setScorer(null); setAssist(null); }}>
              {k === "open_play" ? "Open play" : k === "free_kick" ? "Free kick" : k === "own_goal" ? "Own goal" : "Penalty"}
            </Toggle>
          ))}
        </div>
      </Field>
      <Field label={kind === "own_goal" ? "Scored by (opponent)" : "Scorer"}><PlayerGrid players={pickFrom} selected={scorer} onSelect={setScorer} /></Field>
      {kind !== "own_goal" && kind !== "penalty" && (
        <Field label="Assist (optional)"><PlayerGrid players={squad.filter((p) => p.id !== scorer)} selected={assist} onSelect={(id) => setAssist(id === assist ? null : id)} /></Field>
      )}
      <MinuteField min={min} setMin={setMin} />
      <ConfirmRow disabled={!scorer} onConfirm={() => onConfirm(scorer, assist, kind, min)} onClose={onClose} />
    </Modal>
  );
}
function CardModal({ team, squad, defaultMinute, onClose, onConfirm }: {
  team: ConsoleMatchData["home"]; squad: Player[]; defaultMinute: number;
  onClose: () => void; onConfirm: (playerId: string, card: "yellow_card" | "red_card", minute: number) => void;
}) {
  const [card, setCard] = useState<"yellow_card" | "red_card">("yellow_card");
  const [player, setPlayer] = useState<string | null>(null);
  const [min, setMin] = useState(defaultMinute);
  return (
    <Modal title={`Card · ${team.name}`} onClose={onClose}>
      <Field label="Card">
        <div className="flex gap-1.5">
          <Toggle on={card === "yellow_card"} onClick={() => setCard("yellow_card")}><CardMark type="yellow" /> Yellow</Toggle>
          <Toggle on={card === "red_card"} onClick={() => setCard("red_card")}><CardMark type="red" /> Red</Toggle>
        </div>
      </Field>
      <Field label="Player"><PlayerGrid players={squad} selected={player} onSelect={setPlayer} /></Field>
      <MinuteField min={min} setMin={setMin} />
      <ConfirmRow disabled={!player} onConfirm={() => player && onConfirm(player, card, min)} onClose={onClose} />
    </Modal>
  );
}
function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-[30px] border-[3px] border-ink bg-bg-elevated p-4 sm:rounded-[30px]" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-3 text-lg font-black text-accent">{title}</h3>
        <div className="space-y-3">{children}</div>
      </div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><div className="u-label mb-1.5 text-[11px] text-text-faint">{label}</div>{children}</div>;
}
function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-xs font-bold ${on ? "border-ink bg-orange text-ink" : "border-navy-line bg-transparent text-text-muted"}`}>{children}</button>;
}
function PlayerGrid({ players, selected, onSelect }: { players: Player[]; selected: string | null; onSelect: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {players.map((p) => (
        <button key={p.id} onClick={() => onSelect(p.id)} className={`flex items-center gap-2 rounded-[16px] border-2 px-2.5 py-2 text-left text-sm ${selected === p.id ? "border-ink bg-orange text-ink font-bold" : "border-navy-line bg-transparent text-text"}`}>
          <span className="tnum w-5 text-center text-xs font-black opacity-70">{p.shirtNumber}</span>
          <span className="truncate">{p.displayName}</span>
        </button>
      ))}
    </div>
  );
}
function MinuteField({ min, setMin }: { min: number; setMin: (n: number) => void }) {
  return (
    <Field label="Minute">
      <div className="flex items-center gap-2">
        <button onClick={() => setMin(Math.max(0, min - 1))} className="hx-step">−</button>
        <input type="number" value={min} onChange={(e) => setMin(Math.max(0, Number(e.target.value)))} className="tnum h-12 w-16 rounded-[16px] border-2 border-navy-line bg-transparent text-center text-base font-bold" />
        <button onClick={() => setMin(min + 1)} className="hx-step">+</button>
      </div>
    </Field>
  );
}
function ConfirmRow({ disabled, onConfirm, onClose }: { disabled: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <div className="flex gap-2 pt-1">
      <button onClick={onClose} className="flex-1 rounded-[24px] border-2 border-navy-line py-3 text-sm font-bold text-text-muted">Cancel</button>
      <button onClick={onConfirm} disabled={disabled} className="flex-1 rounded-[24px] border-[3px] border-ink bg-orange py-3 text-sm font-black text-ink disabled:opacity-50">Record</button>
    </div>
  );
}
function periodLabel(p: string): string {
  return { first_half: "1st", half_time: "HT", second_half: "2nd", extra_time: "ET", penalties: "PENS", full_time: "FT", pre: "" }[p] ?? "";
}
function eventIcon(type: string) {
  if (type === "goal") return <span title="Goal">⚽</span>;
  if (type === "red_card") return <CardMark type="red" />;
  if (type === "yellow_card" || type === "second_yellow") return <CardMark type="yellow" />;
  return <span className="text-text-faint">•</span>;
}
