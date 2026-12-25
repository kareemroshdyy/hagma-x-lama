import { useState } from "react";
import { WebPage, Panel } from "@/components/site/web";
import { useLang } from "@/lib/i18n";

interface Row { name: string; number: string; position: string; }
const POSITIONS = ["Goalkeeper", "Defender", "Midfielder", "Forward"];
const blank = (): Row => ({ name: "", number: "", position: "Midfielder" });

export default function CaptainForm() {
  const { t } = useLang();
  const [team, setTeam] = useState("");
  const [email, setEmail] = useState("");
  const [players, setPlayers] = useState<Row[]>([blank(), blank()]);
  const [agree, setAgree] = useState(false);
  const [sent, setSent] = useState(false);

  const filled = players.filter((p) => p.name.trim());
  const ready = team.trim() && email.trim() && filled.length >= 4 && agree;
  const set = (i: number, k: keyof Row, v: string) => setPlayers((ps) => ps.map((p, j) => (j === i ? { ...p, [k]: v } : p)));

  if (sent) {
    return (
      <WebPage title="Register your team">
        <Panel>
          <h2 className="m-0 font-black" style={{ fontSize: 18 }}>{t("Sent for approval")}</h2>
          <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("The organizers will review your squad and get back to you by email.")}</p>
        </Panel>
      </WebPage>
    );
  }

  return (
    <WebPage title="Register your team" subtitle="For captains. The organizers approve every squad.">
      <Panel>
        <label className="block text-xs font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{t("Team name")}</label>
        <input value={team} onChange={(e) => setTeam(e.target.value)} className={inp} style={inpS} />
        <label className="mt-3 block text-xs font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{t("Captain email")}</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inp} style={inpS} placeholder="you@example.com" />
      </Panel>

      <Panel pad={false}>
        <h2 className="m-0 px-4 pt-4 font-black" style={{ fontSize: 16 }}>{t("Players")} · {filled.length} {t("of")} 8</h2>
        <div className="mt-2">
          {players.map((p, i) => (
            <div key={i} className="grid gap-2 px-4 py-2.5" style={{ gridTemplateColumns: "1fr 64px 120px", borderTop: "1px solid var(--navy-line)" }}>
              <input value={p.name} onChange={(e) => set(i, "name", e.target.value)} placeholder={t("Name")} className={inp} style={inpS} />
              <input value={p.number} onChange={(e) => set(i, "number", e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="#" inputMode="numeric" className={`${inp} text-center`} style={inpS} />
              <select value={p.position} onChange={(e) => set(i, "position", e.target.value)} className={inp} style={inpS}>
                {POSITIONS.map((pos) => <option key={pos} value={pos}>{t(pos)}</option>)}
              </select>
            </div>
          ))}
        </div>
        {players.length < 8 && (
          <button onClick={() => setPlayers((ps) => [...ps, blank()])} className="m-4 rounded-full px-4 py-2 text-sm font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>+ {t("Add player")}</button>
        )}
      </Panel>

      <label className="flex items-start gap-3 px-1 text-sm">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5" />
        <span style={{ color: "var(--muted-on-navy)" }}>{t("Every player agrees to their name, photo, number and position being public on the site. Emails are not.")}</span>
      </label>

      <button onClick={() => setSent(true)} disabled={!ready} className="rounded-full py-3.5 text-base font-black disabled:opacity-50" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Send for approval")}</button>
    </WebPage>
  );
}

const inp = "w-full rounded-[12px] px-3 py-2.5 text-sm outline-none";
const inpS = { background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" };
