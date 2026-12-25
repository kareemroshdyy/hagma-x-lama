import TeamRegistration, { type SendResult } from "@/components/TeamRegistration";
import { latinDigits, type Registration } from "@/lib/registration";
import { toBlob } from "@/lib/photo";
import { supabase } from "@/lib/supabase";
import { useLang } from "@/lib/i18n";

const BUCKET = "player-photos";

/** No server: upload each photo to Supabase storage, then call the RPC that
 *  saves the team + players together. Mirrors the old /api/register route. */
async function submitRegistration(form: Registration): Promise<SendResult> {
  const folder = crypto.randomUUID();
  const paths = form.players.map((_, i) => `${folder}/${i + 1}.jpg`);
  try {
    const uploads = await Promise.all(
      form.players.map((p, i) => supabase.storage.from(BUCKET).upload(paths[i], toBlob(p.photo), { contentType: "image/jpeg", upsert: false })),
    );
    if (uploads.some((u) => u.error)) return { ok: false, reason: "failed" };

    const payload = {
      teamEn: form.teamEn, teamAr: form.teamAr, phone: form.phone, email: form.email, consent: form.consent,
      players: form.players.map((p, i) => ({ nameEn: p.nameEn, nameAr: p.nameAr, number: Number(latinDigits(p.number)), position: p.position, photo: paths[i] })),
    };
    const { data, error } = await supabase.rpc("submit_team_registration", { payload });
    if (error) return error.code === "23505" ? { ok: false, reason: "nameTaken" } : { ok: false, reason: "failed" };
    return { ok: true, reference: data as string };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

export default function Register() {
  const { lang } = useLang();
  return <TeamRegistration lang={lang === "ar" ? "ar" : "en"} onSend={submitRegistration} privacyHref="/privacy" matchesHref="/" />;
}
