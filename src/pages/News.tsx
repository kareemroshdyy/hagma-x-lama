import { useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { EmptyState } from "@/components/ui";
import { WebPage } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { relativeTime } from "@/lib/format";
import { asset } from "@/lib/asset";
import { useLang } from "@/lib/i18n";
import type { Article } from "@/lib/types";

const COVER = `url(${asset("brand/graphics/pattern-navy.svg")}) center / 112px 112px, var(--raised)`;

export default function News() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const [cat, setCat] = useState<string>("all");
  if (!d) return <PageLoader />;

  const sorted = [...d.articles].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.publishTime).getTime() - new Date(a.publishTime).getTime(),
  );
  const cats = ["all", ...Array.from(new Set(sorted.map((a) => a.category)))];
  const articles = cat === "all" ? sorted : sorted.filter((a) => a.category === cat);
  const [lead, ...rest] = articles;

  return (
    <WebPage title="News" wide>
      <div className="flex flex-wrap gap-1.5">
        {cats.map((c) => (
          <button key={c} onClick={() => setCat(c)} className="rounded-full px-3.5 py-1.5 text-xs font-bold capitalize"
            style={{ background: cat === c ? "var(--orange)" : "var(--raised)", color: cat === c ? "var(--ink)" : "var(--muted-on-navy)" }}>
            {c === "all" ? t("All") : t(c)}
          </button>
        ))}
      </div>

      {articles.length === 0 ? (
        <EmptyState title="No articles yet" />
      ) : (
        <>
          {lead && <ArticleCard a={lead} lead />}
          {rest.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((a) => <ArticleCard key={a.id} a={a} />)}
            </div>
          )}
        </>
      )}
    </WebPage>
  );
}

function ArticleCard({ a, lead }: { a: Article; lead?: boolean }) {
  const { t } = useLang();
  return (
    <Link to={`/news/${a.slug}`} className="block overflow-hidden rounded-[20px]" style={{ background: "var(--panel)", color: "var(--text)" }}>
      <div className={lead ? "lg:flex" : ""}>
        <div style={{ background: a.cover ? `center / cover no-repeat url(${a.cover})` : COVER }} className={lead ? "h-40 w-full lg:h-auto lg:w-[46%]" : "h-28 w-full"} />
        <div className="flex-1 p-4 lg:p-5">
          <div className="flex items-center gap-2 text-[11px] font-bold" style={{ color: "var(--muted-on-navy)" }}>
            {a.pinned && <span className="rounded px-1.5 py-0.5" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Pinned")}</span>}
            <span className="uppercase tracking-wide">{t(a.category)}</span>
            <span>· {relativeTime(a.publishTime)}</span>
          </div>
          <h2 className="mt-1.5 font-black leading-snug" style={{ fontSize: lead ? 26 : 18 }}>{a.title}</h2>
          <p className={`mt-1.5 text-sm ${lead ? "" : "line-clamp-2"}`} style={{ color: "var(--muted-on-navy)" }}>{a.excerpt}</p>
        </div>
      </div>
    </Link>
  );
}
