import { useEffect, useState } from "react";
import { PageLoader } from "@/components/site/PageLoader";
import { relativeTime } from "@/lib/format";
import { deleteArticle, setArticleStatus, togglePin } from "@/lib/dashboard-actions";
import { fetchArticles } from "@/lib/dashboard-queries";
import type { Article } from "@/lib/types";
import { DashPage, Table, Th, Td, Chip, GhostBtn, PrimaryBtn } from "./dash";

export function DashNews() {
  const [articles, setArticles] = useState<Article[] | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => fetchArticles().then(setArticles);
  useEffect(() => { load(); }, []);
  if (!articles) return <PageLoader />;

  const run = async (fn: () => Promise<unknown>) => { setBusy(true); await fn(); await load(); setBusy(false); };

  return (
    <DashPage title="News" subtitle="Write, publish and pin articles." actions={<PrimaryBtn to="/dashboard/news/new">Write article</PrimaryBtn>}>
      {articles.length === 0 ? (
        <p className="rounded-[16px] px-3 py-6 text-center text-sm" style={{ background: "var(--panel)", color: "var(--muted-on-navy)" }}>No articles yet.</p>
      ) : (
        <Table head={<><Th>Title</Th><Th className="hidden sm:table-cell">Category</Th><Th>Status</Th><Th className="hidden md:table-cell">When</Th><Th className="text-end">Action</Th></>}>
          {articles.map((a) => (
            <tr key={a.id}>
              <Td>
                <div className="truncate font-semibold">{a.title}</div>
                <div className="truncate text-xs" style={{ color: "var(--muted-on-navy)" }}>{a.excerpt}</div>
              </Td>
              <Td className="hidden whitespace-nowrap capitalize sm:table-cell" style={{ color: "var(--muted-on-navy)" }}>{a.category}</Td>
              <Td>{a.pinned ? <Chip tone="warn">Pinned</Chip> : a.status === "published" ? <Chip tone="good">Published</Chip> : a.status === "scheduled" ? <Chip tone="warn">Scheduled</Chip> : <Chip tone="mute">Draft</Chip>}</Td>
              <Td className="hidden whitespace-nowrap md:table-cell" style={{ color: "var(--muted-on-navy)" }}>{relativeTime(a.publishTime)}</Td>
              <Td>
                <div className="flex flex-wrap justify-end gap-1.5">
                  <GhostBtn to={`/dashboard/news/${a.id}`}>Edit</GhostBtn>
                  {a.status !== "published"
                    ? <PrimaryBtn onClick={() => run(() => setArticleStatus(a.id, "published"))} disabled={busy}>Publish</PrimaryBtn>
                    : <GhostBtn onClick={() => run(() => setArticleStatus(a.id, "draft"))} disabled={busy}>Unpublish</GhostBtn>}
                  <GhostBtn onClick={() => run(() => togglePin(a.id, !a.pinned))} disabled={busy}>{a.pinned ? "Unpin" : "Pin"}</GhostBtn>
                  <GhostBtn onClick={() => { if (confirm("Delete this article?")) run(() => deleteArticle(a.id)); }} disabled={busy} danger>Delete</GhostBtn>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </DashPage>
  );
}
