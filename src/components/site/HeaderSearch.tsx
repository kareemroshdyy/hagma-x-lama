import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { teamById } from "@/lib/dataset";
import { useLang } from "@/lib/i18n";

const Magnifier = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></svg>
);

/** Header search: type and a list drops down in place; clicking a result goes
 *  straight to it (no separate search page needed). */
export function HeaderSearch() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const query = q.trim().toLowerCase();
  const ready = query.length >= 1 && !!d;
  const results = useMemo(() => {
    if (!ready || !d) return { teams: [], players: [], news: [] };
    const m = (s?: string | null) => (s ?? "").toLowerCase().includes(query);
    return {
      players: d.players.filter((p) => m(p.displayName)).slice(0, 6),
      teams: d.teams.filter((tm) => m(tm.name) || m(tm.shortName)).slice(0, 4),
      news: d.articles.filter((a) => m(a.title) || m(a.excerpt)).slice(0, 3),
    };
  }, [ready, d, query]);
  const total = results.players.length + results.teams.length + results.news.length;

  const go = (to: string) => { setQ(""); setFocus(false); setMobileOpen(false); nav(to); };
  const keepFocus = (e: React.MouseEvent) => e.preventDefault();

  const Dropdown = (
    <div className="no-scrollbar absolute z-50 mt-1 w-full overflow-y-auto rounded-[16px]" style={{ background: "var(--panel)", border: "1px solid var(--navy-line)", maxHeight: 380 }}>
      {total === 0 ? (
        <p className="m-0 p-4 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Nothing matches")} “{q}”.</p>
      ) : (
        <>
          {results.players.map((p) => { const tm = d ? teamById(d, p.teamId) : null; return (
            <button key={p.id} onMouseDown={keepFocus} onClick={() => go(`/player/${p.slug}`)} className="flex w-full items-center gap-3 px-4 text-start" style={{ minHeight: 48, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
              {tm && <Kit team={tm} size={24} />}
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{p.displayName}</span><span className="block truncate text-xs" style={{ color: "var(--muted-on-navy)" }}>{tm?.name}</span></span>
            </button>
          ); })}
          {results.teams.map((tm) => (
            <button key={tm.id} onMouseDown={keepFocus} onClick={() => go(`/team/${tm.slug}`)} className="flex w-full items-center gap-3 px-4 text-start" style={{ minHeight: 48, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
              <Kit team={tm} size={24} /><span className="flex-1 truncate text-sm font-semibold">{tm.name}</span>
            </button>
          ))}
          {results.news.map((a) => (
            <button key={a.id} onMouseDown={keepFocus} onClick={() => go(`/news/${a.slug}`)} className="block w-full px-4 py-2 text-start text-sm font-semibold" style={{ minHeight: 44, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>{a.title}</button>
          ))}
          <button onMouseDown={keepFocus} onClick={() => go(`/search?q=${encodeURIComponent(q)}`)} className="block w-full px-4 py-2.5 text-start text-sm font-bold" style={{ borderTop: "1px solid var(--navy-line)", color: "var(--orange)" }}>{t("See all results")} →</button>
        </>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop: inline search box with dropdown */}
      <div className="relative hidden lg:block" style={{ flex: "0 1 230px", minWidth: 180, marginInlineStart: "auto" }}>
        <label className="flex items-center gap-2 rounded-full px-3.5" style={{ minHeight: 40, background: "var(--paper)", color: "var(--ink)" }}>
          <Magnifier />
          <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} placeholder={t("Team or player")} className="w-full bg-transparent text-sm outline-none" style={{ color: "var(--ink)" }} />
        </label>
        {ready && focus && Dropdown}
      </div>

      {/* Mobile: icon that opens a search sheet with the same dropdown */}
      <button onClick={() => setMobileOpen(true)} aria-label={t("Search")} className="grid h-11 w-11 place-items-center lg:hidden" style={{ color: "var(--ink)" }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></svg>
      </button>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" style={{ background: "rgba(0,0,0,.5)" }} onClick={() => setMobileOpen(false)}>
          <div className="p-3" style={{ background: "var(--orange)" }} onClick={(e) => e.stopPropagation()}>
            <div className="relative">
              <label className="flex items-center gap-2 rounded-full px-3.5" style={{ minHeight: 44, background: "var(--paper)", color: "var(--ink)" }}>
                <Magnifier />
                <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Team, player or story")} className="w-full bg-transparent text-base outline-none" style={{ color: "var(--ink)" }} />
                <button onClick={() => setMobileOpen(false)} aria-label={t("Close")} className="shrink-0 font-black">✕</button>
              </label>
              {ready && Dropdown}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
