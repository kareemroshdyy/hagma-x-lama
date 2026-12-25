import { useMemo, useState } from "react";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { playerStats } from "@/lib/compute";
import { lineupIndex, playerById, teamById } from "@/lib/dataset";
import { avgRating } from "@/lib/insights";
import { useLang } from "@/lib/i18n";

export default function Compare() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const roster = useMemo(() => (d ? [...d.players].sort((a, b) => a.displayName.localeCompare(b.displayName)) : []), [d]);
  const [aId, setA] = useState("");
  const [bId, setB] = useState("");
  if (!d) return <PageLoader />;

  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const a = aId || roster[0]?.id || "";
  const b = bId || roster[1]?.id || "";
  const pa = playerById(d, a), pb = playerById(d, b);
  const sa = stats.get(a), sb = stats.get(b);

  const rows: { label: string; a: number | string; b: number | string; an: number; bn: number }[] = pa && pb ? [
    { label: t("Goals"), a: sa?.goals ?? 0, b: sb?.goals ?? 0, an: sa?.goals ?? 0, bn: sb?.goals ?? 0 },
    { label: t("Assists"), a: sa?.assists ?? 0, b: sb?.assists ?? 0, an: sa?.assists ?? 0, bn: sb?.assists ?? 0 },
    { label: t("Matches"), a: sa?.appearances ?? 0, b: sb?.appearances ?? 0, an: sa?.appearances ?? 0, bn: sb?.appearances ?? 0 },
    { label: t("Average rating"), a: avgRating(d, pa).rating.toFixed(1), b: avgRating(d, pb).rating.toFixed(1), an: avgRating(d, pa).rating, bn: avgRating(d, pb).rating },
    { label: t("Yellow cards"), a: sa?.yellowCards ?? 0, b: sb?.yellowCards ?? 0, an: -(sa?.yellowCards ?? 0), bn: -(sb?.yellowCards ?? 0) },
  ] : [];

  return (
    <WebPage title="Compare">
      <div className="grid grid-cols-2 gap-3">
        <PlayerPicker d={d} label={t("First player")} roster={roster} value={a} onChange={setA} />
        <PlayerPicker d={d} label={t("Second player")} roster={roster} value={b} onChange={setB} />
      </div>

      {pa && pb && (
        <Panel pad={false}>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-4 text-center font-black">
            <Head d={d} pid={a} />
            <span style={{ color: "var(--muted-on-navy)" }}>{t("vs")}</span>
            <Head d={d} pid={b} />
          </div>
          {rows.map((r) => (
            <div key={r.label} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4" style={{ minHeight: 46, borderTop: "1px solid var(--navy-line)" }}>
              <b className="tnum text-lg" style={{ color: r.an > r.bn ? "var(--orange)" : "var(--text)", textAlign: "start" }}>{r.a}</b>
              <span className="text-xs" style={{ color: "var(--muted-on-navy)" }}>{r.label}</span>
              <b className="tnum text-lg" style={{ color: r.bn > r.an ? "var(--orange)" : "var(--text)", textAlign: "end" }}>{r.b}</b>
            </div>
          ))}
        </Panel>
      )}
    </WebPage>
  );
}

function PlayerPicker({ d, label, roster, value, onChange }: { d: NonNullable<ReturnType<typeof useData>["dataset"]>; label: string; roster: NonNullable<ReturnType<typeof useData>["dataset"]>["players"]; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-12 w-full rounded-[12px] px-3 text-sm" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }}>
        {roster.map((p) => <option key={p.id} value={p.id}>{p.displayName} · {teamById(d, p.teamId)?.shortName}</option>)}
      </select>
    </label>
  );
}

function Head({ d, pid }: { d: NonNullable<ReturnType<typeof useData>["dataset"]>; pid: string }) {
  const p = playerById(d, pid)!; const team = teamById(d, p.teamId)!;
  return (
    <span className="grid justify-items-center gap-1">
      <span className="grid place-items-center" style={{ width: 56, height: 56, borderRadius: "50%", background: "var(--paper)" }}><Kit team={team} size={40} /></span>
      <span className="truncate text-sm">{p.displayName}</span>
    </span>
  );
}
