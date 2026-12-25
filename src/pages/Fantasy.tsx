import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { teamById } from "@/lib/dataset";
import { useLang } from "@/lib/i18n";
import { loadFan, saveFan, playerCosts, FANTASY_BUDGET, FANTASY_SIZE, FANTASY_MAX_PER_TEAM, FANTASY_POINTS, type Squad } from "@/lib/fan-games";

export default function Fantasy() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const [squad, setSquad] = useState<Squad>(() => loadFan().squad);
  const [savedMsg, setSavedMsg] = useState(false);
  const [q, setQ] = useState("");
  const costs = useMemo(() => (d ? playerCosts(d) : new Map<string, number>()), [d]);
  if (!d) return <PageLoader />;

  const spent = squad.players.reduce((n, id) => n + (costs.get(id) ?? 0), 0);
  const left = FANTASY_BUDGET - spent;
  const perTeam = (teamId: string) => squad.players.filter((id) => d.players.find((p) => p.id === id)?.teamId === teamId).length;

  const add = (id: string) => {
    if (squad.players.includes(id) || squad.players.length >= FANTASY_SIZE) return;
    const p = d.players.find((x) => x.id === id); if (!p) return;
    if ((costs.get(id) ?? 0) > left) return;
    if (perTeam(p.teamId) >= FANTASY_MAX_PER_TEAM) return;
    setSquad((s) => ({ ...s, players: [...s.players, id] })); setSavedMsg(false);
  };
  const remove = (id: string) => setSquad((s) => ({ players: s.players.filter((x) => x !== id), captain: s.captain === id ? null : s.captain }));
  const save = () => { saveFan({ ...loadFan(), squad }); setSavedMsg(true); };

  const pool = d.players
    .filter((p) => !squad.players.includes(p.id))
    .filter((p) => !q || p.displayName.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (costs.get(b.id) ?? 0) - (costs.get(a.id) ?? 0))
    .slice(0, 40);

  return (
    <WebPage title="My six" subtitle="Pick six players for the knockouts. Captain scores double.">
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
        <Link to="/play" className="inline-block text-sm font-bold" style={{ color: "var(--orange)" }}>← {t("Play")}</Link>

        <div className="grid grid-cols-3 gap-2">
          <Tile v={FANTASY_BUDGET} l={t("Budget")} />
          <Tile v={left} l={t("Credits left")} hi={left < 0} />
          <Tile v={`${squad.players.length}/${FANTASY_SIZE}`} l={t("Players")} />
        </div>

        {/* Selected squad */}
        <Panel pad={false}>
          <h2 className="m-0 px-4 pt-4 font-black" style={{ fontSize: 16 }}>{t("Your six")}</h2>
          {squad.players.length === 0 && <p className="px-4 pb-4 pt-2 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Add players from the list below.")}</p>}
          {squad.players.map((id) => {
            const p = d.players.find((x) => x.id === id)!; const team = teamById(d, p.teamId)!;
            const cap = squad.captain === id;
            return (
              <div key={id} className="flex items-center gap-2.5 px-4" style={{ minHeight: 56, borderTop: "1px solid var(--navy-line)" }}>
                <Kit team={team} size={30} />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.displayName}{cap ? " (C)" : ""}</span><span className="block text-xs" style={{ color: "var(--muted-on-navy)" }}>{team.name}</span></span>
                <span className="tnum rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: "var(--mustard)", color: "var(--ink)" }}>{costs.get(id)}</span>
                <button onClick={() => setSquad((s) => ({ ...s, captain: id }))} className="rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: cap ? "var(--orange)" : "var(--raised)", color: cap ? "var(--ink)" : "var(--text)" }}>{t("Captain")}</button>
                <button onClick={() => remove(id)} aria-label={t("Remove")} className="grid h-7 w-7 place-items-center rounded-full text-sm font-black" style={{ background: "var(--raised)", color: "var(--text)" }}>×</button>
              </div>
            );
          })}
          <div className="flex items-center gap-3 px-4 py-3" style={{ borderTop: "1px solid var(--navy-line)" }}>
            <span className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Captain points count double. At most two players from one team.")}</span>
            <button onClick={save} disabled={squad.players.length !== FANTASY_SIZE} className="ms-auto shrink-0 rounded-full px-5 py-2.5 text-sm font-black disabled:opacity-50" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Save my six")}</button>
          </div>
          {savedMsg && <p className="px-4 pb-3 text-sm font-bold" style={{ color: "#6fd79a" }}>{t("Saved")}</p>}
        </Panel>

        {/* Picker */}
        <Panel pad={false}>
          <div className="p-4 pb-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search players")} className="w-full rounded-[16px] px-4 text-base" style={{ minHeight: 48, background: "var(--raised)", color: "var(--text)", border: "2px solid var(--sky)" }} /></div>
          {pool.map((p) => {
            const team = teamById(d, p.teamId)!; const cost = costs.get(p.id) ?? 0;
            const blocked = squad.players.length >= FANTASY_SIZE || cost > left || perTeam(p.teamId) >= FANTASY_MAX_PER_TEAM;
            return (
              <div key={p.id} className="flex items-center gap-2.5 px-4" style={{ minHeight: 52, borderTop: "1px solid var(--navy-line)" }}>
                <Kit team={team} size={26} />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{p.displayName}</span><span className="block text-xs" style={{ color: "var(--muted-on-navy)" }}>{team.name} · {p.position}</span></span>
                <span className="tnum rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: "var(--mustard)", color: "var(--ink)" }}>{cost}</span>
                <button onClick={() => add(p.id)} disabled={blocked} className="rounded-full px-3 py-1 text-xs font-black disabled:opacity-40" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Add")}</button>
              </div>
            );
          })}
        </Panel>

        {/* Points */}
        <section>
          <h2 className="mb-2 text-base font-black">{t("How points work")}</h2>
          <Panel pad={false}>
            <div className="flex px-4 py-2 text-xs font-bold" style={{ color: "var(--muted-on-navy)" }}><span className="flex-1">{t("Event")}</span><span className="w-16 text-center">{t("Outfield")}</span><span className="w-16 text-center">{t("Keeper")}</span></div>
            {FANTASY_POINTS.map((r) => (
              <div key={r.label} className="flex items-center px-4 py-2 text-sm" style={{ borderTop: "1px solid var(--navy-line)" }}>
                <span className="flex-1 font-semibold">{t(r.label)}</span>
                <span dir="ltr" className="tnum w-16 text-center">{r.out}</span>
                <span dir="ltr" className="tnum w-16 text-center">{r.gk}</span>
              </div>
            ))}
          </Panel>
        </section>
      </div>
    </WebPage>
  );
}

function Tile({ v, l, hi }: { v: number | string; l: string; hi?: boolean }) {
  return <div className="rounded-[20px] p-3 text-center" style={{ background: "var(--panel)" }}><b className="block font-black" style={{ fontSize: 28, color: hi ? "var(--live)" : "var(--text)" }}>{v}</b><span className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{l}</span></div>;
}
