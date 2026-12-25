import { useEffect, useState, type ReactNode } from "react";
import { Kit } from "@/components/site/Kit";
import { CardMark } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";
import type { ConsoleMatchData } from "@/lib/console-queries";
import type { GoalKind, MatchEvent, Player } from "@/lib/types";
import { flush, pendingForMatch } from "@/lib/offline";
import { isOrganizer } from "@/lib/roles";
import { fetchOfficials, type Official } from "@/lib/dashboard-queries";
import { assignOfficial } from "@/lib/dashboard-actions";
import {
  deleteEventOp, markSpecial, recordCard, recordGoal, recordShootoutKick, setPeriod, startMatch, submitMatch,
} from "@/lib/console-actions";

export function ConsoleMatch({ data, onReload }: { data: ConsoleMatchData; onReload: () => void }) {
  const { user } = useAuth();
  const { t } = useLang();
  const { match, home, away, homeSquad, awaySquad } = data;
  const [events, setEvents] = useState<MatchEvent[]>(() => data.events.filter((e) => !e.cancelled));
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [officials, setOfficials] = useState<Official[]>([]);
  const [handoverOpen, setHandoverOpen] = useState(false);
  const canHandover = !!user && (isOrganizer(user.role) || match.officialId === user.id);

  useEffect(() => setEvents(data.events.filter((e) => !e.cancelled)), [data.events]);
  useEffect(() => { if (canHandover) fetchOfficials().then(setOfficials); }, [canHandover]);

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
    const tmr = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tmr);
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
  const [statusSheet, setStatusSheet] = useState(false);
  const [soTaker, setSoTaker] = useState<string | null>(null);

  const soEvents = events.filter((e) => e.type === "penalty_shootout_goal" || e.type === "penalty_shootout_miss");
  const soHome = soEvents.filter((e) => e.type === "penalty_shootout_goal" && e.teamId === home.id).length;
  const soAway = soEvents.filter((e) => e.type === "penalty_shootout_goal" && e.teamId === away.id).length;
  const soNext = soEvents.length % 2 === 0 ? home : away;
  const soNextSquad = soNext.id === home.id ? homeSquad : awaySquad;
  const recordKick = async (scored: boolean) => {
    const taker = soTaker;
    setSoTaker(null);
    addEvents(await recordShootoutKick({ matchId: match.id, teamId: soNext.id, playerId: taker, scored }, user?.id ?? null));
  };

  const finished = match.status === "finished";
  const scheduled = match.status === "scheduled";
  const live = match.status === "live";
  const special = match.status === "postponed" || match.status === "abandoned" || match.status === "walkover";
  const notSynced = !online || pending > 0;
  const lastEvent = events[events.length - 1];

  return (
    <div className="flex flex-col gap-4">
      {notSynced && (
        <div className="flex items-center gap-2 rounded-[16px] px-3 py-2.5 text-xs font-bold" style={{ background: online ? "var(--raised)" : "var(--live)", color: "var(--text)" }}>
          <span>{online ? `${t("Syncing")} ${pending}…` : t("Offline — saved on this device")}</span>
          {pending > 0 && <span className="font-black" style={{ color: "var(--orange)" }}>{t("Not synced")}: {pending}</span>}
          {online && pending > 0 && <button onClick={() => flush().then(refreshPending)} className="ms-auto rounded-full px-3 py-1 font-bold" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Retry")}</button>}
        </div>
      )}
      {err && <div className="rounded-[16px] px-3 py-2.5 text-xs font-bold" style={{ background: "var(--live)", color: "var(--text)" }}>{err}</div>}

      {/* Scoreboard */}
      <div className="rounded-[20px] p-4" style={{ background: "var(--panel)" }}>
        <div className="mb-3 flex items-center justify-between text-[11px] font-bold" style={{ color: "var(--muted-on-navy)" }}>
          <span>{match.label}{match.group ? ` · ${t("Group")} ${match.group}` : ""}</span>
          <span>
            {live ? <span className="inline-flex items-center gap-1.5" style={{ color: "var(--orange)" }}><span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--live)" }} /> {t(periodLabel(match.period))} {minute}&apos;</span>
              : finished ? t("Full time") : scheduled ? t("Not started") : t(capitalize(match.status))}
          </span>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <ScoreTeam team={home} />
          <div className="tnum text-center text-4xl font-black leading-none">{homeGoals}<span className="mx-1" style={{ color: "var(--muted-on-navy)" }}>-</span>{awayGoals}</div>
          <ScoreTeam team={away} />
        </div>
      </div>

      {canHandover && !finished && !special && (
        <div className="flex items-center gap-2 rounded-[16px] px-3 py-2.5 text-xs" style={{ background: "var(--panel)", color: "var(--muted-on-navy)" }}>
          <span>{t("Official")}: <b style={{ color: "var(--text)" }}>{match.officialName || t("Nobody yet")}</b></span>
          <button onClick={() => setHandoverOpen(true)} className="ms-auto rounded-full px-3.5 py-1.5 font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{t("Hand over")}</button>
        </div>
      )}

      {scheduled && (
        <>
          <button onClick={() => control(() => startMatch(match.id, home.id, away.id))} disabled={busy} className="w-full rounded-full py-4 text-base font-black disabled:opacity-60" style={{ background: "var(--orange)", color: "var(--ink)" }}>
            {t("Kick off")}
          </button>
          <button onClick={() => setStatusSheet(true)} className="text-sm font-bold" style={{ color: "var(--muted-on-navy)" }}>{t("Match cannot be played")}</button>
        </>
      )}

      {live && match.period !== "penalties" && (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <BigButton onClick={() => setGoalFor("home")}>{t("Goal")} · {home.shortName}</BigButton>
            <BigButton onClick={() => setGoalFor("away")}>{t("Goal")} · {away.shortName}</BigButton>
            <SmallButton onClick={() => setCardFor("home")}>{t("Card")} · {home.shortName}</SmallButton>
            <SmallButton onClick={() => setCardFor("away")}>{t("Card")} · {away.shortName}</SmallButton>
          </div>
          <div className="flex flex-wrap gap-2">
            {match.period === "first_half" && <Chip onClick={() => control(() => setPeriod(match.id, "half_time"))}>{t("Half-time")}</Chip>}
            {match.period === "half_time" && <Chip onClick={() => control(() => setPeriod(match.id, "second_half"))}>{t("Start 2nd half")}</Chip>}
            {match.period !== "full_time" && <Chip onClick={() => control(() => setPeriod(match.id, "full_time"))}>{t("Full-time")}</Chip>}
            <Chip onClick={() => control(() => setPeriod(match.id, "penalties"))}>{t("To penalties")}</Chip>
            <Chip onClick={() => setStatusSheet(true)}>{t("Abandon")}</Chip>
          </div>
          {lastEvent && (
            <button onClick={() => removeEvent(lastEvent.id)} className="self-start rounded-full px-3.5 py-1.5 text-xs font-bold" style={{ background: "var(--raised)", color: "var(--muted-on-navy)" }}>
              {t("Undo")}: {t(eventWord(lastEvent.type))}{nameOf(lastEvent.playerId) ? `, ${nameOf(lastEvent.playerId)}` : ""}{lastEvent.minute != null ? `, ${lastEvent.minute}'` : ""}
            </button>
          )}
          {match.period === "full_time" && (
            <button onClick={() => control(() => submitMatch(match.id))} disabled={busy} className="w-full rounded-full py-4 text-base font-black disabled:opacity-60" style={{ background: "#1f7a3d", color: "var(--text)" }}>
              {t("Submit result")}
            </button>
          )}
        </>
      )}

      {live && match.period === "penalties" && (
        <>
          <div className="rounded-[20px] p-4 text-center" style={{ background: "var(--panel)" }}>
            <div className="text-[11px] font-bold" style={{ color: "var(--muted-on-navy)" }}>{t("Shoot-out")} — {t("Final score")} {homeGoals}-{awayGoals}, {t("kicks do not change it")}</div>
            <div className="mt-2 grid items-center" style={{ gridTemplateColumns: "1fr auto 1fr" }}>
              <span className="truncate text-sm font-bold">{home.shortName}</span>
              <span className="tnum px-3 text-3xl font-black" style={{ color: "var(--orange)" }}>{soHome}-{soAway}</span>
              <span className="truncate text-sm font-bold">{away.shortName}</span>
            </div>
          </div>
          <div className="text-sm font-black">{t("Next kick")}: {soNext.name} · {t("Kick")} {soEvents.length + 1}</div>
          <PlayerGrid players={soNextSquad} selected={soTaker} onSelect={(id) => setSoTaker(id === soTaker ? null : id)} />
          <div className="grid grid-cols-2 gap-2.5">
            <BigButton onClick={() => recordKick(true)}>{t("Scored")}</BigButton>
            <SmallButton onClick={() => recordKick(false)}>{t("Missed")}</SmallButton>
          </div>
          {lastEvent && (lastEvent.type === "penalty_shootout_goal" || lastEvent.type === "penalty_shootout_miss") && (
            <button onClick={() => removeEvent(lastEvent.id)} className="self-start rounded-full px-3.5 py-1.5 text-xs font-bold" style={{ background: "var(--raised)", color: "var(--muted-on-navy)" }}>
              {t("Undo")}: {lastEvent.teamId === home.id ? home.shortName : away.shortName}, {t(lastEvent.type === "penalty_shootout_goal" ? "Scored" : "Missed")}
            </button>
          )}
          <button onClick={() => control(() => submitMatch(match.id))} disabled={busy} className="w-full rounded-full py-4 text-base font-black disabled:opacity-60" style={{ background: "#1f7a3d", color: "var(--text)" }}>
            {t("Submit result")}
          </button>
        </>
      )}

      {finished && (
        <section>
          <div className="mb-2 rounded-[16px] px-3 py-2.5 text-xs" style={{ background: "var(--panel)", color: "var(--muted-on-navy)" }}>{t("Result submitted. Only an organizer can correct it now.")}</div>
          <h2 className="m-0 mb-2 text-base font-black">{t("Match report")}</h2>
          <div className="flex flex-col gap-1.5 rounded-[16px] p-4 text-sm" style={{ background: "var(--panel)" }}>
            <div className="font-black">{home.shortName} {homeGoals}-{awayGoals} {away.shortName}</div>
            {events.filter((e) => e.type === "goal").length === 0 ? (
              <span style={{ color: "var(--muted-on-navy)" }}>{t("No goals.")}</span>
            ) : events.filter((e) => e.type === "goal").map((e) => (
              <div key={e.id} className="flex items-center gap-2"><span className="tnum w-8 text-xs font-bold" style={{ color: "var(--muted-on-navy)" }}>{e.minute}&apos;</span><span className="flex-1">{nameOf(e.playerId)} <span className="text-[11px]" style={{ color: "var(--muted-on-navy)" }}>{e.teamId === home.id ? home.shortName : away.shortName}</span></span></div>
            ))}
            {events.some((e) => e.type === "yellow_card" || e.type === "red_card" || e.type === "second_yellow") && (
              <div className="mt-1 flex flex-wrap items-center gap-2" style={{ color: "var(--muted-on-navy)" }}>{t("Cards")}: {events.filter((e) => e.type !== "goal" && e.type.includes("card")).map((e) => <span key={e.id} className="inline-flex items-center gap-1">{eventIcon(e.type)} {nameOf(e.playerId)}</span>)}</div>
            )}
          </div>
        </section>
      )}
      {special && <div className="rounded-[16px] px-3 py-2.5 text-xs" style={{ background: "var(--panel)", color: "var(--muted-on-navy)" }}>{t(capitalize(match.status))}{match.statusReason ? ` — ${match.statusReason.replace(/^\[(home|away)\]\s*/i, "")}` : ""}</div>}

      {/* Timeline */}
      <section>
        <h2 className="m-0 mb-2 text-base font-black">{t("All events")}</h2>
        {events.length === 0 ? (
          <p className="rounded-[16px] px-3 py-6 text-center text-xs" style={{ background: "var(--panel)", color: "var(--muted-on-navy)" }}>{t("No events yet.")}</p>
        ) : (
          <ul className="overflow-hidden rounded-[16px]" style={{ background: "var(--panel)" }}>
            {[...events].reverse().map((e) => (
              <li key={e.id} className="flex items-center gap-2.5 px-3 py-2.5 text-sm" style={{ borderTop: "1px solid var(--navy-line)" }}>
                <span className="tnum w-8 shrink-0 text-xs font-bold" style={{ color: "var(--muted-on-navy)" }}>{e.minute}&apos;</span>
                <span className="w-5 shrink-0 text-center">{eventIcon(e.type)}</span>
                <span className="min-w-0 flex-1">
                  <span className="truncate font-semibold">{nameOf(e.playerId)}</span>
                  {e.type === "goal" && e.assistPlayerId && <span style={{ color: "var(--muted-on-navy)" }}> ({t("assist")} {nameOf(e.assistPlayerId)})</span>}
                  <span className="ms-1.5 text-[11px]" style={{ color: "var(--muted-on-navy)" }}>{e.teamId === home.id ? home.shortName : away.shortName}</span>
                </span>
                {!finished && !special && <button onClick={() => removeEvent(e.id)} className="rounded px-2 py-1 text-[11px] font-bold" style={{ color: "var(--live)" }}>{t("Delete")}</button>}
              </li>
            ))}
          </ul>
        )}
      </section>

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
      {statusSheet && (
        <StatusSheet
          home={home} away={away} live={live}
          onClose={() => setStatusSheet(false)}
          onSave={(status, reason, winner) => { setStatusSheet(false); control(() => markSpecial(match.id, status, reason, winner)); }}
        />
      )}
      {handoverOpen && (
        <HandoverSheet
          officials={officials} current={match.officialId ?? null}
          onClose={() => setHandoverOpen(false)}
          onSave={(id) => { setHandoverOpen(false); control(() => assignOfficial(match.id, id)); }}
        />
      )}
    </div>
  );
}

function HandoverSheet({ officials, current, onClose, onSave }: {
  officials: Official[]; current: string | null; onClose: () => void; onSave: (id: string | null) => void;
}) {
  const { t } = useLang();
  const [pick, setPick] = useState<string | null>(current);
  return (
    <Modal title={t("Hand over the match")} onClose={onClose}>
      <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Pass recording to another official. They take over from the next event.")}</p>
      <div className="flex flex-col gap-1.5">
        <button onClick={() => setPick(null)} className="rounded-[14px] px-3 py-2.5 text-start text-sm font-bold" style={{ background: pick === null ? "var(--orange)" : "var(--raised)", color: pick === null ? "var(--ink)" : "var(--muted-on-navy)" }}>{t("Nobody yet")}</button>
        {officials.map((o) => (
          <button key={o.id} onClick={() => setPick(o.id)} className="rounded-[14px] px-3 py-2.5 text-start text-sm font-bold" style={{ background: pick === o.id ? "var(--orange)" : "var(--raised)", color: pick === o.id ? "var(--ink)" : "var(--text)" }}>{o.name}</button>
        ))}
      </div>
      <ConfirmRow disabled={pick === current} confirmLabel={t("Hand over")} onConfirm={() => onSave(pick)} onClose={onClose} />
    </Modal>
  );
}

// --- bits -------------------------------------------------------------------
function ScoreTeam({ team }: { team: ConsoleMatchData["home"] }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <Kit team={team} size={44} />
      <span className="text-center text-sm font-bold leading-tight">{team.name}</span>
    </div>
  );
}
function BigButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className="rounded-[18px] py-5 text-base font-black" style={{ background: "var(--orange)", color: "var(--ink)" }}>{children}</button>;
}
function SmallButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className="rounded-[18px] py-3 text-sm font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{children}</button>;
}
function Chip({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className="rounded-full px-4 py-2 text-xs font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{children}</button>;
}

function GoalModal({ team, squad, oppSquad, defaultMinute, onClose, onConfirm }: {
  team: ConsoleMatchData["home"]; squad: Player[]; oppSquad: Player[]; defaultMinute: number;
  onClose: () => void; onConfirm: (playerId: string | null, assistId: string | null, kind: GoalKind, minute: number) => void;
}) {
  const { t } = useLang();
  const [kind, setKind] = useState<GoalKind>("open_play");
  const [scorer, setScorer] = useState<string | null>(null);
  const [assist, setAssist] = useState<string | null>(null);
  const [min, setMin] = useState(defaultMinute);
  const pickFrom = kind === "own_goal" ? oppSquad : squad;
  return (
    <Modal title={`${t("Who scored?")} · ${team.name}`} onClose={onClose}>
      <Field label={t("Type")}>
        <div className="flex flex-wrap gap-1.5">
          {(["open_play", "penalty", "free_kick", "own_goal"] as GoalKind[]).map((k) => (
            <Toggle key={k} on={kind === k} onClick={() => { setKind(k); setScorer(null); setAssist(null); }}>
              {t(k === "open_play" ? "Open play" : k === "free_kick" ? "Free kick" : k === "own_goal" ? "Own goal" : "Penalty")}
            </Toggle>
          ))}
        </div>
      </Field>
      <Field label={kind === "own_goal" ? t("Scored by (opponent)") : t("Scorer")}><PlayerGrid players={pickFrom} selected={scorer} onSelect={setScorer} /></Field>
      {kind !== "own_goal" && kind !== "penalty" && (
        <Field label={t("Assist (optional)")}><PlayerGrid players={squad.filter((p) => p.id !== scorer)} selected={assist} onSelect={(id) => setAssist(id === assist ? null : id)} /></Field>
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
  const { t } = useLang();
  const [card, setCard] = useState<"yellow_card" | "red_card">("yellow_card");
  const [player, setPlayer] = useState<string | null>(null);
  const [min, setMin] = useState(defaultMinute);
  return (
    <Modal title={`${t("Who gets the card?")} · ${team.name}`} onClose={onClose}>
      <Field label={t("Card")}>
        <div className="flex gap-1.5">
          <Toggle on={card === "yellow_card"} onClick={() => setCard("yellow_card")}><CardMark type="yellow" /> {t("Yellow")}</Toggle>
          <Toggle on={card === "red_card"} onClick={() => setCard("red_card")}><CardMark type="red" /> {t("Red")}</Toggle>
        </div>
      </Field>
      <Field label={t("Player")}><PlayerGrid players={squad} selected={player} onSelect={setPlayer} /></Field>
      <MinuteField min={min} setMin={setMin} />
      <ConfirmRow disabled={!player} onConfirm={() => player && onConfirm(player, card, min)} onClose={onClose} />
    </Modal>
  );
}
function StatusSheet({ home, away, live, onClose, onSave }: {
  home: ConsoleMatchData["home"]; away: ConsoleMatchData["away"]; live: boolean;
  onClose: () => void; onSave: (status: "postponed" | "abandoned" | "walkover", reason: string, winner?: "home" | "away") => void;
}) {
  const { t } = useLang();
  const options = (live ? ["abandoned", "postponed", "walkover"] : ["postponed", "abandoned", "walkover"]) as ("postponed" | "abandoned" | "walkover")[];
  const [status, setStatus] = useState<"postponed" | "abandoned" | "walkover">(options[0]);
  const [winner, setWinner] = useState<"home" | "away">("home");
  const [reason, setReason] = useState("");
  const blurb: Record<string, string> = {
    postponed: t("Play later. Predictions open again."),
    abandoned: t("Started, but could not finish."),
    walkover: t("3-0, with no goals credited to players."),
  };
  return (
    <Modal title={t("Why is it not played?")} onClose={onClose}>
      <div className="flex flex-col gap-2">
        {options.map((s) => (
          <button key={s} onClick={() => setStatus(s)} className="rounded-[16px] p-3 text-start" style={{ background: status === s ? "var(--orange)" : "var(--raised)", color: status === s ? "var(--ink)" : "var(--text)" }}>
            <div className="text-sm font-black">{t(capitalize(s))}</div>
            <div className="text-xs" style={{ color: status === s ? "var(--ink)" : "var(--muted-on-navy)" }}>{blurb[s]}</div>
          </button>
        ))}
      </div>
      {status === "walkover" && (
        <Field label={t("Winner, for a walkover")}>
          <div className="flex gap-1.5">
            <Toggle on={winner === "home"} onClick={() => setWinner("home")}>{home.name}</Toggle>
            <Toggle on={winner === "away"} onClick={() => setWinner("away")}>{away.name}</Toggle>
          </div>
        </Field>
      )}
      <Field label={t("Reason, needed")}>
        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("What happened")} className="h-12 w-full rounded-[16px] px-3 text-sm" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }} />
      </Field>
      <ConfirmRow disabled={!reason.trim()} confirmLabel={t("Save status")} onConfirm={() => onSave(status, reason.trim(), winner)} onClose={onClose} />
    </Modal>
  );
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" style={{ background: "rgba(0,0,0,.6)" }} onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-[24px] p-4 sm:rounded-[24px]" style={{ background: "var(--panel)" }} onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-3 text-lg font-black">{title}</h3>
        <div className="flex flex-col gap-3">{children}</div>
      </div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div><div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{label}</div>{children}</div>;
}
function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return <button onClick={onClick} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold" style={{ background: on ? "var(--orange)" : "var(--raised)", color: on ? "var(--ink)" : "var(--muted-on-navy)" }}>{children}</button>;
}
function PlayerGrid({ players, selected, onSelect }: { players: Player[]; selected: string | null; onSelect: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {players.map((p) => (
        <button key={p.id} onClick={() => onSelect(p.id)} className="flex items-center gap-2 rounded-[14px] px-2.5 py-2.5 text-start text-sm" style={{ background: selected === p.id ? "var(--orange)" : "var(--raised)", color: selected === p.id ? "var(--ink)" : "var(--text)", fontWeight: selected === p.id ? 700 : 400 }}>
          <span className="tnum w-5 text-center text-xs font-black opacity-70">{p.shirtNumber}</span>
          <span className="truncate">{p.displayName}</span>
        </button>
      ))}
    </div>
  );
}
function MinuteField({ min, setMin }: { min: number; setMin: (n: number) => void }) {
  const { t } = useLang();
  return (
    <Field label={t("Minute")}>
      <div className="flex items-center gap-2">
        <StepBtn onClick={() => setMin(Math.max(0, min - 1))}>−</StepBtn>
        <input type="number" value={min} onChange={(e) => setMin(Math.max(0, Number(e.target.value)))} className="tnum h-12 w-16 rounded-[14px] text-center text-base font-bold" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }} />
        <StepBtn onClick={() => setMin(min + 1)}>+</StepBtn>
      </div>
    </Field>
  );
}
function StepBtn({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className="grid h-12 w-12 place-items-center rounded-[14px] text-xl font-black" style={{ background: "var(--raised)", color: "var(--text)" }}>{children}</button>;
}
function ConfirmRow({ disabled, onConfirm, onClose, confirmLabel }: { disabled: boolean; onConfirm: () => void; onClose: () => void; confirmLabel?: string }) {
  const { t } = useLang();
  return (
    <div className="flex gap-2 pt-1">
      <button onClick={onClose} className="flex-1 rounded-full py-3 text-sm font-bold" style={{ background: "var(--raised)", color: "var(--muted-on-navy)" }}>{t("Cancel")}</button>
      <button onClick={onConfirm} disabled={disabled} className="flex-1 rounded-full py-3 text-sm font-black disabled:opacity-50" style={{ background: "var(--orange)", color: "var(--ink)" }}>{confirmLabel ?? t("Record")}</button>
    </div>
  );
}
function capitalize(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }
function periodLabel(p: string): string {
  return { first_half: "First half", half_time: "Half-time", second_half: "Second half", extra_time: "Extra time", penalties: "Penalties", full_time: "Full time", pre: "" }[p] ?? "";
}
function eventWord(type: string): string {
  if (type === "goal") return "goal";
  if (type === "red_card") return "red card";
  if (type === "yellow_card" || type === "second_yellow") return "yellow card";
  return "event";
}
function eventIcon(type: string) {
  if (type === "goal") return (
    <svg width="16" height="16" viewBox="0 0 24 24" role="img" aria-label="Goal" style={{ display: "block" }}>
      <circle cx="12" cy="12" r="10.5" fill="#fffef2" stroke="#1c3447" strokeWidth="2" />
      <path d="M12 7l4.7 3.4-1.8 5.6H9.1l-1.8-5.6z" fill="#1c3447" />
    </svg>
  );
  if (type === "red_card") return <CardMark type="red" />;
  if (type === "yellow_card" || type === "second_yellow") return <CardMark type="yellow" />;
  return <span style={{ color: "var(--muted-on-navy)" }}>•</span>;
}
