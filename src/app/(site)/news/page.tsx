import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { getDataset } from "@/lib/data";
import { relativeTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function NewsPage() {
  const d = await getDataset();
  const articles = [...d.articles].sort(
    (a, b) =>
      Number(b.pinned) - Number(a.pinned) ||
      new Date(b.publishTime).getTime() - new Date(a.publishTime).getTime(),
  );

  return (
    <div className="space-y-3">
      <h1 className="px-1 pt-1 text-xl font-bold">News</h1>
      {articles.length === 0 ? (
        <EmptyState title="No articles yet" />
      ) : (
        <div className="space-y-2.5">
          {articles.map((a) => (
            <Link
              key={a.id}
              href={`/news/${a.slug}`}
              className="block overflow-hidden rounded-[var(--radius)] border border-border bg-surface hover:bg-surface-2/60"
            >
              <div
                className="h-28 w-full"
                style={{
                  background:
                    "linear-gradient(135deg, var(--surface-2), var(--bg-elevated))",
                }}
              />
              <div className="p-3.5">
                <div className="flex items-center gap-2 text-[11px] text-text-faint">
                  {a.pinned && (
                    <span className="rounded bg-accent/15 px-1.5 py-0.5 font-semibold text-accent">
                      Pinned
                    </span>
                  )}
                  <span className="rounded bg-surface-2 px-1.5 py-0.5 font-semibold uppercase tracking-wide">
                    {a.category}
                  </span>
                  <span>{relativeTime(a.publishTime)}</span>
                </div>
                <h2 className="mt-1.5 text-base font-semibold leading-snug">
                  {a.title}
                </h2>
                <p className="mt-1 line-clamp-2 text-sm text-text-muted">
                  {a.excerpt}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
