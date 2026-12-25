import { Link, useSearchParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { teamById } from "@/lib/dataset";
import { relativeTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";

export default function Search() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const setQ = (v: string) => { const n = new URLSearchParams(params); if (v) n.set("q", v); else n.delete("q"); setParams(n, { replace: true }); };

  const query = q.trim().toLowerCase();
  const ready = query.length >= 2;
  const match = (s: string | undefined | null) => (s ?? "").toLowerCase().includes(query);

  const teams = ready && d ? d.teams.filter((tm) => match(tm.name) || match(tm.shortName)).slice(0, 8) : [];
  const players = ready && d ? d.players.filter((p) => match(p.displayName)).slice(0, 12) : [];
  const news = ready && d ? d.articles.filter((a) => match(a.title) || match(a.excerpt)).slice(0, 6) : [];

  return (
    <WebPage title="Search">
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        {t("Team, player or story")}
        <input
          autoFocus value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("Team, player or story")}
          className="w-full rounded-[16px] px-3.5 text-base font-normal" style={{ minHeight: 50, background: "var(--raised)", color: "var(--text)", border: "2px solid var(--sky)" }}
        />
      </label>

      {!ready ? (
        <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Type at least two letters.")}</p></Panel>
      ) : (
        <>
          <Section title={t("Players")} empty={players.length === 0 ? `${t("No player matches")} “${q}”.` : null}>
            {players.map((p) => { const tm = d ? teamById(d, p.teamId) : null; return (
              <Link key={p.id} to={`/player/${p.slug}`} className="flex items-center gap-3 px-4" style={{ minHeight: 50, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                {tm && <Kit team={tm} size={26} />}
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.displayName}</span><span className="block truncate text-xs" style={{ color: "var(--muted-on-navy)" }}>{tm?.name}{p.shirtNumber ? ` · ${t("Number")} ${p.shirtNumber}` : ""}</span></span>
              </Link>
            ); })}
          </Section>

          <Section title={t("News")} empty={news.length === 0 ? `${t("No story matches")} “${q}”.` : null}>
            {news.map((a) => (
              <Link key={a.id} to={`/news/${a.slug}`} className="block px-4 py-3" style={{ borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                <span className="block font-semibold">{a.title}</span>
                <span className="block text-xs" style={{ color: "var(--muted-on-navy)" }}>{t(a.category)} · {relativeTime(a.publishTime)}</span>
              </Link>
            ))}
          </Section>

          <Section title={t("Teams")} empty={teams.length === 0 ? `${t("No team matches")} “${q}”.` : null}>
            {teams.map((tm) => (
              <Link key={tm.id} to={`/team/${tm.slug}`} className="flex items-center gap-3 px-4" style={{ minHeight: 50, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                <Kit team={tm} size={26} /><span className="flex-1 truncate font-semibold">{tm.name}</span>
                {tm.group && <span className="text-xs" style={{ color: "var(--muted-on-navy)" }}>{t("Group")} {tm.group}</span>}
              </Link>
            ))}
          </Section>
        </>
      )}
    </WebPage>
  );
}

function Section({ title, empty, children }: { title: string; empty: string | null; children: React.ReactNode }) {
  return (
    <Panel pad={false}>
      <h2 className="m-0 px-4 pt-4 font-black" style={{ fontSize: 16 }}>{title}</h2>
      {empty
        ? <p className="px-4 pb-4 pt-2 text-sm" style={{ color: "var(--muted-on-navy)" }}>{empty}</p>
        : <div className="mt-1">{children}</div>}
    </Panel>
  );
}
