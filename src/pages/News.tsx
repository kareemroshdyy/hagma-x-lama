import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { EmptyState } from "@/components/ui";
import { PageLoader } from "@/components/site/PageLoader";
import { relativeTime } from "@/lib/format";

export default function News() {
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const articles = [...d.articles].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.publishTime).getTime() - new Date(a.publishTime).getTime(),
  );

  return (
    <div className="space-y-4">
      <h1 className="display mt-2 text-4xl">News</h1>
      {articles.length === 0 ? (
        <EmptyState title="No articles yet" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {articles.map((a) => (
            <Link key={a.id} to={`/news/${a.slug}`} className="block overflow-hidden rounded-[var(--radius)] border border-border bg-surface hover:border-line-strong">
              <div className="h-32 w-full" style={{ background: "linear-gradient(135deg, var(--surface-2), var(--bg-elevated))" }} />
              <div className="p-3.5">
                <div className="flex items-center gap-2 text-[11px] text-text-faint">
                  {a.pinned && <span className="u-label rounded bg-accent/15 px-1.5 py-0.5 text-[10px] text-accent-text">Pinned</span>}
                  <span className="u-label rounded bg-surface-2 px-1.5 py-0.5 text-[10px]">{a.category}</span>
                  <span>{relativeTime(a.publishTime)}</span>
                </div>
                <h2 className="mt-1.5 text-base font-semibold leading-snug">{a.title}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-text-muted">{a.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
