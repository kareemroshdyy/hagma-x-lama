import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { WebPage, Panel } from "@/components/site/web";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";
import { fetchLeaderboard } from "@/lib/fan-queries";
import { useFan } from "@/lib/fan-store";
import { type League } from "@/lib/fan-games";

const code = () => Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");

export default function Leagues() {
  const { user } = useAuth();
  const { t } = useLang();
  const { store, update } = useFan();
  const [leagues, setLeagues] = useState<League[]>(store.leagues);
  useEffect(() => { setLeagues(store.leagues); }, [store.leagues]);
  const [name, setName] = useState("");
  const [join, setJoin] = useState("");
  const [points, setPoints] = useState(0);

  useEffect(() => { if (user) fetchLeaderboard().then((r) => { const i = r.findIndex((x) => x.userId === user.id); setPoints(i >= 0 ? r[i].points : 0); }); }, [user]);
  const persist = (next: League[]) => { setLeagues(next); update({ leagues: next }); };

  const create = () => { if (!name.trim()) return; persist([...leagues, { name: name.trim(), code: code(), founder: true }]); setName(""); };
  const joinLeague = () => { const c = join.trim().toUpperCase(); if (!c) return; if (leagues.some((l) => l.code === c)) { setJoin(""); return; } persist([...leagues, { name: t("Friends league"), code: c, founder: false }]); setJoin(""); };

  return (
    <WebPage title="My leagues" subtitle="Play the predictions game in a private table with friends.">
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
        <div className="flex gap-1" style={{ borderBottom: "1px solid var(--navy-line)" }}>
          <Link to="/leaderboard" className="flex-1 whitespace-nowrap px-2 text-center font-bold" style={{ minHeight: 46, lineHeight: "46px", color: "var(--muted-on-navy)", borderBottom: "4px solid transparent" }}>{t("Everyone")}</Link>
          <span className="flex-1 whitespace-nowrap px-2 text-center font-bold" style={{ minHeight: 46, lineHeight: "46px", color: "var(--text)", borderBottom: "4px solid var(--orange)" }}>{t("My leagues")}</span>
        </div>

        {leagues.length === 0 && <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("No leagues yet. Create one and share the code, or join with a friend's code.")}</p></Panel>}

        {leagues.map((l) => (
          <section key={l.code} className="flex flex-col gap-3">
            <h2 className="m-0 text-xl font-black">{l.name}</h2>
            <Panel pad={false}>
              <div className="flex items-center px-4 py-3 text-xs font-bold" style={{ color: "var(--muted-on-navy)" }}><span className="w-8 text-center">#</span><span className="flex-1">{t("Fan")}</span><span className="w-16 text-end">{t("Points")}</span></div>
              <div className="flex items-center px-4 py-3" style={{ borderTop: "1px solid var(--navy-line)", boxShadow: "inset 4px 0 0 var(--orange)" }}><span className="w-8 text-center font-bold">1</span><span className="flex-1 font-semibold">{t("You")}</span><b className="tnum w-16 text-end" style={{ fontSize: 17 }}>{points}</b></div>
            </Panel>
            <div className="rounded-[24px] p-5" style={{ background: "var(--cream)", color: "var(--ink)" }}>
              <div className="font-semibold">{t("Invite code")}</div>
              <div dir="ltr" className="font-black" style={{ fontSize: 34, lineHeight: "44px", letterSpacing: 3 }}>{l.code}</div>
            </div>
            <button onClick={() => navigator.clipboard?.writeText(l.code).catch(() => {})} className="inline-flex min-h-[50px] items-center justify-center rounded-full px-5 text-base font-bold" style={{ border: "2px solid var(--sky)", color: "var(--text)" }}>{t("Share the code")}</button>
          </section>
        ))}

        <section className="flex flex-col gap-3">
          <h2 className="m-0 text-xl font-black">{t("Join a league")}</h2>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("Code from a friend")}
            <input value={join} onChange={(e) => setJoin(e.target.value)} className="w-full rounded-[16px] px-4 text-base font-normal uppercase" style={{ minHeight: 50, background: "var(--raised)", color: "var(--text)", border: "2px solid var(--sky)" }} />
          </label>
          <button onClick={joinLeague} className="inline-flex min-h-[50px] items-center justify-center rounded-full px-5 text-base font-bold" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Join league")}</button>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="m-0 text-xl font-black">{t("Create a league")}</h2>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">{t("League name")}
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-[16px] px-4 text-base font-normal" style={{ minHeight: 50, background: "var(--raised)", color: "var(--text)", border: "2px solid var(--sky)" }} />
          </label>
          <button onClick={create} className="inline-flex min-h-[50px] items-center justify-center rounded-full px-5 text-base font-bold" style={{ border: "2px solid var(--sky)", color: "var(--text)" }}>{t("Create a league")}</button>
        </section>
      </div>
    </WebPage>
  );
}
