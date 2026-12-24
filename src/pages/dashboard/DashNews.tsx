import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageLoader } from "@/components/site/PageLoader";
import { relativeTime } from "@/lib/format";
import { deleteArticle, setArticleStatus, togglePin } from "@/lib/dashboard-actions";
import { fetchArticles } from "@/lib/dashboard-queries";
import type { Article } from "@/lib/types";

export function DashNews() {
  const [articles, setArticles] = useState<Article[] | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => fetchArticles().then(setArticles);
  useEffect(() => { load(); }, []);
  if (!articles) return <PageLoader />;

  const run = async (fn: () => Promise<unknown>) => { setBusy(true); await fn(); await load(); setBusy(false); };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="display text-3xl uppercase text-accent">News</h1>
          <p className="mt-1 text-sm text-text-muted">Write, publish and pin articles.</p>
        </div>
        <Link to="/dashboard/news/new" className="rounded-full border-2 border-ink bg-accent px-4 py-2 text-sm font-black text-ink">Write news</Link>
      </div>
      {articles.length === 0 ? (
        <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-sm text-text-faint">No articles yet.</p>
      ) : (
        <div className="space-y-2">
          {articles.map((a) => (
            <div key={a.id} className="rounded-[var(--radius)] border border-border bg-surface p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-text-faint">
                    <StatusBadge status={a.status} />
                    {a.pinned && <span className="rounded bg-accent/15 px-1.5 py-0.5 font-semibold text-accent-text">Pinned</span>}
                    <span className="uppercase tracking-wide">{a.category}</span>
                    <span>· {relativeTime(a.publishTime)}</span>
                  </div>
                  <h3 className="mt-1 truncate text-sm font-semibold">{a.title}</h3>
                  <p className="mt-0.5 line-clamp-1 text-xs text-text-muted">{a.excerpt}</p>
                </div>
                <Link to={`/dashboard/news/${a.id}`} className="shrink-0 rounded-md border border-line-strong bg-surface-2 px-2.5 py-1.5 text-xs font-semibold">Edit</Link>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2 border-t border-border pt-2.5">
                {a.status !== "published"
                  ? <Btn onClick={() => run(() => setArticleStatus(a.id, "published"))} disabled={busy} primary>Publish</Btn>
                  : <Btn onClick={() => run(() => setArticleStatus(a.id, "draft"))} disabled={busy}>Unpublish</Btn>}
                <Btn onClick={() => run(() => togglePin(a.id, !a.pinned))} disabled={busy}>{a.pinned ? "Unpin" : "Pin"}</Btn>
                {a.status === "published" && <Link to={`/news/${a.slug}`} className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-text-muted hover:text-accent-text">View</Link>}
                <Btn onClick={() => { if (confirm("Delete this article?")) run(() => deleteArticle(a.id)); }} disabled={busy} danger>Delete</Btn>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = { published: "bg-win/15 text-win", scheduled: "bg-warn/15 text-warn", draft: "bg-surface-2 text-text-muted" };
  return <span className={`rounded px-1.5 py-0.5 font-semibold ${map[status] ?? ""}`}>{status}</span>;
}
function Btn({ children, onClick, disabled, primary, danger }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; primary?: boolean; danger?: boolean }) {
  const cls = primary ? "bg-accent text-accent-ink" : danger ? "text-loss hover:bg-loss/10" : "bg-surface-2 text-text-muted hover:text-text";
  return <button onClick={onClick} disabled={disabled} className={`rounded-md px-2.5 py-1.5 text-xs font-semibold disabled:opacity-60 ${cls}`}>{children}</button>;
}
