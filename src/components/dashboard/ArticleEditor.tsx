"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveArticle, type ArticleInput } from "@/app/dashboard/actions";
import type { Article } from "@/lib/types";

const CATEGORIES = ["news", "report", "preview", "feature"];

export function ArticleEditor({
  article,
  teams,
}: {
  article: Article | null;
  teams: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  const [title, setTitle] = useState(article?.title ?? "");
  const [excerpt, setExcerpt] = useState(article?.excerpt ?? "");
  const [body, setBody] = useState(article?.body ?? "");
  const [category, setCategory] = useState<string>(article?.category ?? "news");
  const [linkedTeamIds, setLinkedTeamIds] = useState<string[]>(article?.linkedTeamIds ?? []);

  const toggleTeam = (id: string) =>
    setLinkedTeamIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const save = () =>
    start(async () => {
      setErr(null);
      if (!title.trim()) {
        setErr("Give the article a title.");
        return;
      }
      const input: ArticleInput = {
        title,
        excerpt,
        body,
        category,
        linkedTeamIds,
        linkedPlayerIds: article?.linkedPlayerIds ?? [],
        linkedMatchIds: article?.linkedMatchIds ?? [],
      };
      const r = await saveArticle(article?.id ?? null, input);
      if (!r.ok) setErr(r.error ?? "Failed to save");
      else router.push("/dashboard/news");
    });

  return (
    <div className="space-y-4">
      {err && <div className="rounded-md bg-loss/15 px-3 py-2 text-xs text-loss">{err}</div>}

      <Labeled label="Title">
        <input value={title} onChange={(e) => setTitle(e.target.value)} className={input} placeholder="Headline" />
      </Labeled>

      <div className="grid grid-cols-2 gap-3">
        <Labeled label="Category">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={input}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Labeled>
      </div>

      <Labeled label="Excerpt">
        <textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} className={input} placeholder="One or two sentences shown in the list." />
      </Labeled>

      <Labeled label="Body">
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} className={input} placeholder="Write the article. Blank lines separate paragraphs." />
      </Labeled>

      <Labeled label="Linked teams (shown on their pages)">
        <div className="flex flex-wrap gap-2">
          {teams.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => toggleTeam(t.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${linkedTeamIds.includes(t.id) ? "bg-accent text-accent-ink" : "bg-surface-2 text-text-muted"}`}
            >
              {t.name}
            </button>
          ))}
        </div>
      </Labeled>

      <div className="flex gap-2 pt-1">
        <button onClick={() => router.push("/dashboard/news")} className="rounded-md bg-surface-2 px-4 py-2.5 text-sm font-semibold text-text-muted">
          Cancel
        </button>
        <button onClick={save} disabled={pending} className="rounded-md bg-accent px-5 py-2.5 text-sm font-bold text-accent-ink disabled:opacity-60">
          {pending ? "Saving…" : "Save draft"}
        </button>
      </div>
    </div>
  );
}

const input =
  "w-full rounded-md border border-line-strong bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-accent";

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-text-muted">{label}</label>
      {children}
    </div>
  );
}
