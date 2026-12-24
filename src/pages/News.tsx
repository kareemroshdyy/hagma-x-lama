import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { EmptyState } from "@/components/ui";
import { PageShell } from "@/components/site/PageShell";
import { PageLoader } from "@/components/site/PageLoader";
import { relativeTime } from "@/lib/format";
import { asset } from "@/lib/asset";

export default function News() {
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const articles = [...d.articles].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.publishTime).getTime() - new Date(a.publishTime).getTime(),
  );

  return (
    <PageShell color="cream" title="News">
      {articles.length === 0 ? (
        <EmptyState title="No articles yet" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <Link key={a.id} to={`/news/${a.slug}`} className="block overflow-hidden"
              style={{ border: "3px solid var(--ink)", borderRadius: "var(--radius-panel)", color: "var(--ink)", textDecoration: "none" }}>
              <div className="h-28 w-full" style={{ background: `url(${asset("brand/graphics/pattern-cream.svg")}) center / 150px 150px, var(--cream)` }} />
              <div style={{ background: "var(--paper)", borderTop: "3px solid var(--ink)", padding: "16px 18px 18px" }}>
                <div className="flex items-center gap-2 text-[11px]" style={{ color: "var(--brick)", fontWeight: 700 }}>
                  {a.pinned && <span className="u-label" style={{ background: "var(--orange)", borderRadius: 6, padding: "2px 6px" }}>Pinned</span>}
                  <span className="u-label" style={{ textTransform: "capitalize" }}>{a.category}</span>
                  <span style={{ color: "var(--ink)", opacity: 0.6, fontWeight: 600 }}>{relativeTime(a.publishTime)}</span>
                </div>
                <h2 className="mt-1.5 leading-snug" style={{ font: "900 19px/24px var(--font-sans)", color: "var(--brick)" }}>{a.title}</h2>
                <p className="mt-1 line-clamp-2 text-sm" style={{ color: "var(--ink)" }}>{a.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </PageShell>
  );
}
