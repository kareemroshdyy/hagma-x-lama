// Rules for a team registration. The page and the server both use this file,
// so a team that passes on the page is checked again the same way when it arrives.

export const MIN_PLAYERS = 6;
export const MAX_PLAYERS = 8;

export const POSITIONS = ["goalkeeper", "defender", "midfielder", "winger", "forward"] as const;
export type Position = (typeof POSITIONS)[number];

export type Player = {
  nameEn: string;
  nameAr: string;
  number: string;
  position: Position | "";
  /** On the page: a small JPG as a data address. On the server: "yes" when a photo arrived. */
  photo: string;
};

export type Registration = {
  teamEn: string;
  teamAr: string;
  /** The first player is the captain. */
  players: Player[];
  phone: string;
  email: string;
  consent: boolean;
};

export type ErrorCode =
  | "required"
  | "english"
  | "arabic"
  | "fullName"
  | "tooLong"
  | "duplicateName"
  | "duplicateNumber"
  | "number"
  | "position"
  | "photo"
  | "phone"
  | "email"
  | "consent"
  | "goalkeeper"
  | "playerCount";

/** Keys look like "teamEn", "phone" or "players.2.photo". */
export type Errors = Record<string, ErrorCode>;

export const emptyPlayer = (): Player => ({ nameEn: "", nameAr: "", number: "", position: "", photo: "" });

export const emptyRegistration = (): Registration => ({
  teamEn: "",
  teamAr: "",
  players: Array.from({ length: MIN_PLAYERS }, emptyPlayer),
  phone: "",
  email: "",
  consent: false,
});

export const clean = (text: string) => text.trim().replace(/\s+/g, " ");

/** Turns ٠١٢ and ۰۱۲ into 012, because Arabic phone keyboards type them. */
export const latinDigits = (text: string) =>
  text.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 15));

const ENGLISH_NAME = /^[A-Za-z][A-Za-z .'’-]*$/;
const ARABIC_NAME = /^[\u0621-\u064A\u064B-\u0652\u0670\u0671 .-]+$/;
const ENGLISH_TEAM = /^[A-Za-z0-9][A-Za-z0-9 .&'’-]*$/;
const ARABIC_TEAM = /^[\u0621-\u064A\u064B-\u0652\u0670\u06710-9٠-٩ .&-]+$/;

function checkText(value: string, pattern: RegExp, language: "english" | "arabic", max: number, fullName: boolean) {
  const text = clean(value);
  if (!text) return "required";
  if (!pattern.test(text)) return language;
  if (text.length > max) return "tooLong";
  if (fullName && !text.includes(" ")) return "fullName";
  return null;
}

export function validate(form: Registration): Errors {
  const errors: Errors = {};
  const set = (key: string, code: ErrorCode | null) => {
    if (code && !errors[key]) errors[key] = code;
  };

  set("teamEn", checkText(form.teamEn, ENGLISH_TEAM, "english", 24, false));
  set("teamAr", checkText(form.teamAr, ARABIC_TEAM, "arabic", 24, false));

  form.players.forEach((player, i) => {
    set(`players.${i}.photo`, player.photo ? null : "photo");
    set(`players.${i}.nameEn`, checkText(player.nameEn, ENGLISH_NAME, "english", 40, true));
    set(`players.${i}.nameAr`, checkText(player.nameAr, ARABIC_NAME, "arabic", 40, true));
    const number = latinDigits(player.number.trim());
    set(`players.${i}.number`, !number ? "required" : /^[1-9]\d?$/.test(number) ? null : "number");
    set(`players.${i}.position`, POSITIONS.includes(player.position as Position) ? null : "position");

    form.players.slice(0, i).forEach((other) => {
      const same = (a: string, b: string) => clean(a) !== "" && clean(a).toLowerCase() === clean(b).toLowerCase();
      if (same(player.nameEn, other.nameEn)) set(`players.${i}.nameEn`, "duplicateName");
      if (same(player.nameAr, other.nameAr)) set(`players.${i}.nameAr`, "duplicateName");
      if (number && Number(number) === Number(latinDigits(other.number.trim()))) set(`players.${i}.number`, "duplicateNumber");
    });
  });

  if (form.players.length < MIN_PLAYERS || form.players.length > MAX_PLAYERS) set("players", "playerCount");
  else if (form.players.every((p) => p.position) && !form.players.some((p) => p.position === "goalkeeper"))
    set("players", "goalkeeper");

  set("phone", !form.phone.trim() ? "required" : /^01[0125]\d{8}$/.test(phoneNumber(form.phone)) ? null : "phone");
  set("email", !form.email.trim() ? "required" : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim()) ? null : "email");
  set("consent", form.consent ? null : "consent");
  return errors;
}

/** Accepts 0100 123 4567, +20 100 123 4567 and Arabic digits. Returns 01001234567. */
export function phoneNumber(value: string) {
  const digits = latinDigits(value).replace(/[^\d]/g, "");
  return digits.replace(/^(?:00)?20(?=1\d{9}$)/, "0");
}
