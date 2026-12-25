import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { teamById } from "@/lib/dataset";
import { useLang } from "@/lib/i18n";
import { loadFan, saveFan } from "@/lib/fan-games";
import type { Match, Team } from "@/lib/types";

const STAGES: { key: string; label: string }[] = [
  { key: "r16", label: "Round of 16" },
  { key: "quarter", label: "Quarter-finals" },
  { key: "semi", label: "Semi-finals" },
  { key: "final", label: "Final" },
];

export default function BracketChallenge() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const [picks, setPicks] = useState<Record<string, string>>(() => loadFan().bracket);
  const [tab, setTab] = useState<string | null>(null);

  const byStage = useMemo(() => {
    const m: Record<string, Match[]> = {};
    if (d) for (const match of d.matches) {
      if (["r16", "quarter", "semi", "final"].includes(match.stage)) (m[match.stage] ??= []).push(match);
    }
    return m;
  }, [d]);
  if (!d) return <PageLoader />;

  const rounds = STAGES.filter((s) => (byStage[s.key]?.length ?? 0) > 0);
  const active = tab ?? rounds[0]?.key ?? "semi";
  const matches = byStage[active] ?? [];

  const pick = (matchId: string, teamId: string) => {
    const next = { ...picks, [matchId]: teamId };
    setPicks(next);
    const s = loadFan(); saveFan({ ...s, bracket: next });
  };

  return (
    <WebPage title="Bracket challenge" subtitle="Pick who goes through in every knockout tie.">
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
        <Link to="/play" className="inline-block text-sm font-bold" style={{ color: "var(--orange)" }}>← {t("Play")}</Link>

        {rounds.length > 1 && (
          <div className="flex gap-1 overflow-x-auto" style={{ borderBottom: "1px solid var(--navy-line)" }}>
            {rounds.map((s) => {
              const on = active === s.key;
              return <button key={s.key} onClick={() => setTab(s.key)} className="flex-1 whitespace-nowrap px-2 font-bold" style={{ minHeight: 46, fontSize: 15, color: on ? "var(--text)" : "var(--muted-on-navy)", borderBottom: `4px solid ${on ? "var(--orange)" : "transparent"}` }}>{t(s.label)}</button>;
            })}
          </div>
        )}

        {matches.length === 0 ? (
          <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("This round fills in once the draw is made.")}</p></Panel>
        ) : matches.map((m, i) => {
          const home = teamById(d, m.homeTeamId), away = teamById(d, m.awayTeamId);
          if (!home || !away) return null;
          return (
            <section key={m.id} className="flex flex-col gap-1.5">
              <b className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Match")} {i + 1}</b>
              <div className="grid grid-cols-2 gap-2.5">
                <PickButton team={home} picked={picks[m.id] === home.id} onClick={() => pick(m.id, home.id)} />
                <PickButton team={away} picked={picks[m.id] === away.id} onClick={() => pick(m.id, away.id)} />
              </div>
            </section>
          );
        })}

        <Panel>
          <b className="font-bold">{t("Locks at the first knockout match")}</b>
          <p className="m-0 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("You only pick who goes through — judged on the score before any shoot-out.")}</p>
        </Panel>
      </div>
    </WebPage>
  );
}

function PickButton({ team, picked, onClick }: { team: Team; picked: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={picked} className="flex items-center gap-2.5 px-3.5 text-start font-semibold" style={{ minHeight: 56, borderRadius: 20, background: "var(--panel)", color: "var(--text)", border: `3px solid ${picked ? "var(--orange)" : "var(--navy-line)"}` }}>
      <Kit team={team} size={32} /><span className="truncate">{team.name}</span>
    </button>
  );
}
