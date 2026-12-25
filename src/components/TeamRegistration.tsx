"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  POSITIONS,
  clean,
  emptyPlayer,
  emptyRegistration,
  latinDigits,
  validate,
  type ErrorCode,
  type Player,
  type Position,
  type Registration,
} from "../lib/registration";
import { preparePhoto, toBlob, type PhotoError } from "../lib/photo";
import { ERRORS, POSITION_NAMES, POSITION_SHORT, TEXT, type Lang } from "./registration-text";
import "./team-registration.css";

export type SendResult = { ok: true; reference: string } | { ok: false; reason: "nameTaken" | "closed" | "failed" };

type Props = {
  lang?: Lang;
  /** Shown under the title, for example "Sun 10 Jan, 23:59". */
  deadline?: string;
  privacyHref?: string;
  matchesHref?: string;
  /** Replaces the normal sending. Used by the preview. */
  onSend?: (form: Registration) => Promise<SendResult>;
  /** Start from this team instead of the saved draft. */
  initial?: Partial<{ form: Registration; showErrors: boolean; reference: string }>;
};

const DRAFT = "hxl-team-draft";

export async function sendToServer(form: Registration): Promise<SendResult> {
  const body = new FormData();
  const players = form.players.map((p) => ({ ...p, photo: "" }));
  body.set("data", JSON.stringify({ ...form, players }));
  form.players.forEach((p, i) => body.set(`photo-${i}`, toBlob(p.photo), `${i}.jpg`));
  try {
    const response = await fetch("/api/register", { method: "POST", body });
    return (await response.json()) as SendResult;
  } catch {
    return { ok: false, reason: "failed" };
  }
}

export default function TeamRegistration({
  lang = "en",
  deadline,
  privacyHref = "/privacy",
  matchesHref = "/",
  onSend = sendToServer,
  initial,
}: Props) {
  const t = TEXT[lang];
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState<Registration>(initial?.form ?? emptyRegistration);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [showAll, setShowAll] = useState(initial?.showErrors ?? false);
  const [photoState, setPhotoState] = useState<Record<number, "opening" | PhotoError>>({});
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<"" | "nameTaken" | "closed" | "failed">("");
  const [reference, setReference] = useState(initial?.reference ?? "");
  const [asking, setAsking] = useState(false);
  const [draftReady, setDraftReady] = useState(false);

  // Keep the work on this device, so a closed page or a dead battery loses nothing.
  useEffect(() => {
    if (!initial) {
      try {
        const saved = localStorage.getItem(DRAFT);
        if (saved) setForm({ ...emptyRegistration(), ...JSON.parse(saved) });
      } catch {}
    }
    setDraftReady(true);
  }, [initial]);
  useEffect(() => {
    if (!draftReady || initial || reference) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT, JSON.stringify(form));
      } catch {}
    }, 400);
    return () => clearTimeout(timer);
  }, [form, draftReady, initial, reference]);

  const errors = useMemo(() => validate(form), [form]);
  const left = (i: number) => Object.keys(errors).filter((k) => k.startsWith(`players.${i}.`)).length;
  const readyCount = form.players.filter((_, i) => left(i) === 0).length;
  const visible = (key: string): ErrorCode | undefined => (showAll || touched[key] ? errors[key] : undefined);
  const touch = (key: string) => setTouched((old) => ({ ...old, [key]: true }));

  const update = (change: Partial<Registration>) => {
    setProblem("");
    setForm((old) => ({ ...old, ...change }));
  };
  const updatePlayer = (i: number, change: Partial<Player>) => {
    setForm((old) => ({ ...old, players: old.players.map((p, n) => (n === i ? { ...p, ...change } : p)) }));
  };

  const go = (selector: string) =>
    requestAnimationFrame(() => {
      const target = root.current?.querySelector<HTMLElement>(selector);
      target?.focus({ preventScroll: true });
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      target?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    });

  /** Phone only: the strip of players at the bottom of the screen. */
  const goToPlayer = (i: number) => {
    const slot = root.current?.querySelector<HTMLElement>(`[data-slot="${i}"]`);
    slot?.querySelector("input")?.focus({ preventScroll: true });
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    slot?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  };
  const goToNext = () => {
    const next = firstError(errors, form.players.length);
    if (next === "players") touch(next);
    if (next) go(`[data-field="${next}"]`);
  };
  /** The "next" key on a phone keyboard moves to the next box, and never sends the team by accident. */
  const nextBox = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    const boxes = Array.from(root.current?.querySelectorAll<HTMLInputElement>(".hxl-field input") ?? []);
    const next = boxes[boxes.indexOf(event.currentTarget) + 1];
    if (next) next.focus();
    else event.currentTarget.blur();
  };

  const addPlayer = () => {
    if (form.players.length >= MAX_PLAYERS) return;
    update({ players: [...form.players, emptyPlayer()] });
    go(`[data-field="players.${form.players.length}.nameEn"]`);
  };
  const removePlayer = (i: number) => {
    update({ players: form.players.filter((_, n) => n !== i) });
    setTouched({});
    setPhotoState({});
  };

  const choosePhoto = async (i: number, file?: File) => {
    if (!file) return;
    setPhotoState((old) => ({ ...old, [i]: "opening" }));
    try {
      const photo = await preparePhoto(file);
      updatePlayer(i, { photo });
      setPhotoState(({ [i]: _, ...rest }) => rest);
    } catch (reason) {
      setPhotoState((old) => ({ ...old, [i]: reason === "photoSmall" ? "photoSmall" : "photoType" }));
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setProblem("");
    const first = firstError(errors, form.players.length);
    if (first) {
      setShowAll(true);
      go(`[data-field="${first}"]`);
      return;
    }
    setSending(true);
    const result = await onSend(form).catch((): SendResult => ({ ok: false, reason: "failed" }));
    setSending(false);
    if (result.ok) {
      try {
        localStorage.removeItem(DRAFT);
      } catch {}
      setReference(result.reference);
      root.current?.scrollIntoView({ block: "start" });
    } else {
      setProblem(result.reason);
      if (result.reason === "nameTaken") go('[data-field="teamEn"]');
    }
  };

  const startAgain = () => {
    setAsking(false);
    try {
      localStorage.removeItem(DRAFT);
    } catch {}
    setForm(emptyRegistration());
    setTouched({});
    setShowAll(false);
    setPhotoState({});
  };

  /** One text box with its label and message. */
  const field = (
    key: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
    extra: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => {
    const code = visible(key);
    return (
      <div className="hxl-field">
        <label htmlFor={`${id}-${key}`}>{label}</label>
        <input
          id={`${id}-${key}`}
          data-field={key}
          value={value}
          aria-invalid={!!code}
          aria-describedby={code ? `${id}-${key}-error` : undefined}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => value && touch(key)}
          onKeyDown={nextBox}
          enterKeyHint="next"
          autoComplete="off"
          {...extra}
        />
        {code && (
          <p className="hxl-error" id={`${id}-${key}-error`}>
            {code === "required" && key.endsWith(".number") ? t.numberMissing : ERRORS[code][lang]}
          </p>
        )}
      </div>
    );
  };

  const teamName = clean(lang === "ar" ? form.teamAr : form.teamEn);
  const page = { className: "hxl-reg", lang, dir: lang === "ar" ? "rtl" : "ltr", ref: root } as const;

  if (reference)
    return (
      <div {...page}>
        <header className="hxl-cover">
          <div className="hxl-title-block" role="status">
            <h1>{t.sentTitle}</h1>
            <p>{t.sentText(teamName)}</p>
            <p className="hxl-reference">
              {t.reference} <b dir="ltr">{reference}</b>
            </p>
          </div>
          <img src="/footer/logo-night.webp" alt="" width={840} height={750} />
        </header>
        <div className="hxl-album hxl-album--sent">
          <h2 className="hxl-team-title">{teamName}</h2>
          <ol className="hxl-slots hxl-slots--done">
            {form.players.map((player, i) => (
              <li key={i} data-position={player.position}>
                <div className="hxl-sticker is-stuck">
                  <img src={player.photo} alt="" />
                  <b className="hxl-shirt-number">{player.number}</b>
                </div>
                <h3>{clean(lang === "ar" ? player.nameAr : player.nameEn)}</h3>
                <p>
                  {player.position && POSITION_NAMES[player.position][lang]}
                  {i === 0 && <strong>{t.captain}</strong>}
                </p>
              </li>
            ))}
          </ol>
          <a className="hxl-send-button" href={matchesHref}>
            {t.sentLink}
          </a>
        </div>
      </div>
    );

  const count = Object.keys(errors).length;
  return (
    <div {...page}>
      <header className="hxl-cover">
        <div className="hxl-title-block">
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
          {deadline && (
            <p className="hxl-deadline">
              {t.deadline}: {deadline}
            </p>
          )}
        </div>
        <img src="/footer/logo-night.webp" alt="" width={840} height={750} />
      </header>

      <form className="hxl-album" onSubmit={submit} noValidate>
        <div className="hxl-squad-part">
          <div className="hxl-team">
            {field("teamEn", t.teamEn, form.teamEn, (teamEn) => update({ teamEn }), { lang: "en", dir: "ltr", maxLength: 40 })}
            {field("teamAr", t.teamAr, form.teamAr, (teamAr) => update({ teamAr }), { lang: "ar", dir: "rtl", maxLength: 40 })}
            {problem === "nameTaken" && (
              <p className="hxl-error" role="alert">
                {t.nameTaken}
              </p>
            )}
          </div>

          <div className="hxl-squad-title">
            <h2>{t.squad}</h2>
            <span aria-live="polite">{t.ready(readyCount, form.players.length)}</span>
          </div>
          <ol className="hxl-slots">
            {form.players.map((player, i) => {
              const photoCode = photoState[i];
              const photoError = photoCode && photoCode !== "opening" ? photoCode : visible(`players.${i}.photo`);
              const positionError = visible(`players.${i}.position`);
              const role = i === 0 ? t.captain : t.player(i + 1);
              return (
                <li key={i} data-slot={i} data-position={player.position} aria-label={role}>
                  <div className="hxl-slot-title">
                    <h3>{role}</h3>
                    {i > 0 && form.players.length > MIN_PLAYERS && (
                      <button type="button" onClick={() => removePlayer(i)} aria-label={`${t.remove}: ${role}`}>
                        {t.remove}
                      </button>
                    )}
                  </div>
                  <div className="hxl-photo">
                    <label className={["hxl-sticker", player.photo && "is-stuck", photoError && "is-wrong"].filter(Boolean).join(" ")}>
                      <input
                        type="file"
                        accept="image/*"
                        data-field={`players.${i}.photo`}
                        aria-describedby={photoError ? `${id}-photo-${i}` : undefined}
                        onChange={(e) => {
                          choosePhoto(i, e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                      {player.photo ? <img src={player.photo} alt="" /> : <Silhouette />}
                      <span>{photoCode === "opening" ? t.opening : player.photo ? t.changePhoto : t.addPhoto}</span>
                    </label>
                    {photoError && (
                      <p className="hxl-error" id={`${id}-photo-${i}`}>
                        {ERRORS[photoError][lang]}
                      </p>
                    )}
                  </div>
                  <div className="hxl-names">
                    {field(`players.${i}.nameEn`, t.nameEn, player.nameEn, (nameEn) => updatePlayer(i, { nameEn }), {
                      lang: "en",
                      dir: "ltr",
                      maxLength: 60,
                    })}
                    {field(`players.${i}.nameAr`, t.nameAr, player.nameAr, (nameAr) => updatePlayer(i, { nameAr }), {
                      lang: "ar",
                      dir: "rtl",
                      maxLength: 60,
                    })}
                  </div>
                  <div className="hxl-role">
                    {field(
                      `players.${i}.number`,
                      t.number,
                      player.number,
                      (v) => updatePlayer(i, { number: latinDigits(v).replace(/\D/g, "").slice(0, 2) }),
                      { inputMode: "numeric", dir: "ltr" },
                    )}
                    <fieldset className={positionError ? "is-wrong" : undefined} aria-describedby={positionError ? `${id}-position-${i}` : undefined}>
                      <legend>
                        {t.position}
                        {player.position && <>: {POSITION_NAMES[player.position][lang]}</>}
                      </legend>
                      <div className="hxl-positions">
                        {POSITIONS.map((position, n) => (
                          <label key={position}>
                            <input
                              type="radio"
                              name={`${id}-position-${i}`}
                              aria-label={POSITION_NAMES[position][lang]}
                              data-field={n === 0 ? `players.${i}.position` : undefined}
                              checked={player.position === position}
                              onChange={() => updatePlayer(i, { position })}
                            />
                            <span aria-hidden="true">{POSITION_SHORT[position][lang]}</span>
                          </label>
                        ))}
                      </div>
                      {positionError && (
                        <p className="hxl-error" id={`${id}-position-${i}`}>
                          {ERRORS.position[lang]}
                        </p>
                      )}
                    </fieldset>
                  </div>
                </li>
              );
            })}
            {Array.from({ length: MAX_PLAYERS - form.players.length }, (_, n) => (
              <li key={`empty-${n}`} className="hxl-empty">
                <button type="button" onClick={addPlayer}>
                  <b>{form.players.length + n + 1}</b>
                  <span>{t.add}</span>
                  <small>{t.optional}</small>
                </button>
              </li>
            ))}
          </ol>
          {visible("players") && (
            <p className="hxl-error hxl-error--big" tabIndex={-1} data-field="players">
              {ERRORS[errors.players][lang]}
            </p>
          )}

          <div className="hxl-strip" role="group" aria-label={t.squad}>
            <ol>
              {form.players.map((player, i) => {
                const done = left(i) === 0;
                const wrong = showAll && !done;
                return (
                  <li key={i}>
                    <button
                      type="button"
                      className={done ? "is-done" : wrong ? "is-wrong" : undefined}
                      aria-label={`${i === 0 ? t.captain : t.player(i + 1)}: ${done ? t.stripDone : t.stripLeft}`}
                      onClick={() => goToPlayer(i)}
                    >
                      {player.photo ? <img src={player.photo} alt="" /> : i + 1}
                    </button>
                  </li>
                );
              })}
            </ol>
            {count > 0 ? (
              <button type="button" className="hxl-strip-next" onClick={goToNext}>
                {t.next}
              </button>
            ) : (
              <button type="submit" className="hxl-strip-next" disabled={sending}>
                {sending ? t.sending : t.sendShort}
              </button>
            )}
          </div>
        </div>

        <div className="hxl-back-page">
          <section>
            <h2>{t.contact}</h2>
            <div className="hxl-contact-fields">
              {field("phone", t.phone, form.phone, (phone) => update({ phone }), { type: "tel", autoComplete: "tel", dir: "ltr", maxLength: 20 })}
              {field("email", t.email, form.email, (email) => update({ email }), {
                type: "email",
                autoComplete: "email",
                dir: "ltr",
                maxLength: 120,
              })}
            </div>
            <label className="hxl-consent">
              <input
                type="checkbox"
                data-field="consent"
                checked={form.consent}
                aria-invalid={!!visible("consent")}
                aria-describedby={visible("consent") ? `${id}-consent-error` : undefined}
                onChange={(e) => update({ consent: e.target.checked })}
              />
              <span>{t.consent}</span>
            </label>
            {visible("consent") && (
              <p className="hxl-error" id={`${id}-consent-error`}>
                {ERRORS.consent[lang]}
              </p>
            )}
            <a href={privacyHref} target="_blank">
              {t.privacy}
            </a>
          </section>
          <section>
            <button className="hxl-send-button" type="submit" disabled={sending}>
              {sending ? t.sending : t.send}
            </button>
            <div role="alert">
              {showAll && count > 0 && <p className="hxl-error hxl-error--big">{t.fix(count)}</p>}
              {(problem === "failed" || problem === "closed") && <p className="hxl-error hxl-error--big">{t[problem]}</p>}
            </div>
            <p>
              {asking ? t.clearAsk : t.saved}{" "}
              {asking ? (
                <>
                  <button type="button" onClick={startAgain}>
                    {t.clearYes}
                  </button>{" "}
                  <button type="button" onClick={() => setAsking(false)}>
                    {t.clearNo}
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setAsking(true)}>
                  {t.clear}
                </button>
              )}
            </p>
          </section>
        </div>
      </form>
    </div>
  );
}

/** The order things appear on the page, so we always jump to the first problem. */
function firstError(errors: Record<string, ErrorCode>, players: number) {
  const order = ["teamEn", "teamAr"];
  for (let i = 0; i < players; i++) for (const f of ["photo", "nameEn", "nameAr", "number", "position"]) order.push(`players.${i}.${f}`);
  return [...order, "players", "phone", "email", "consent"].find((key) => errors[key]);
}

/** The printed shape under every empty sticker place. */
const Silhouette = () => (
  <svg viewBox="0 0 80 100" aria-hidden="true">
    <path d="M40 18c9 0 15 7 15 17 0 7-3 13-7 16v6c14 3 24 11 26 43H6c2-32 12-40 26-43v-6c-4-3-7-9-7-16 0-10 6-17 15-17z" fill="currentColor" />
  </svg>
);
