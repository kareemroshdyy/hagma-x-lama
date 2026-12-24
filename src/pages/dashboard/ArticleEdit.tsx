import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageLoader } from "@/components/site/PageLoader";
import { useAuth } from "@/lib/auth";
import { fetchArticle, fetchTeamsWithCounts } from "@/lib/dashboard-queries";
import { saveArticle, type ArticleInput } from "@/lib/dashboard-actions";
import type { Article } from "@/lib/types";

const CATEGORIES = ["news", "report", "preview", "feature"];
const inputCls = "w-full rounded-md border border-line-strong bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-accent";

export function ArticleEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [teams, setTeams] = useState<{ id: string; name: string }[]>([]);
  const [loaded, setLoaded] = useState(!id);
  const [article, setArticle] = useState<Article | null>(null);

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<string>("news");
  const [linkedTeamIds, setLinkedTeamIds] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { fetchTeamsWithCounts().then((t) => setTeams(t.map(({ team }) => ({ id: team.id, name: team.name })))); }, []);
  useEffect(() => {
    if (!id) return;
    fetchArticle(id).then((a) => {
      if (a) {
        setArticle(a); setTitle(a.title); setExcerpt(a.excerpt); setBody(a.body);
        setCategory(a.category); setLinkedTeamIds(a.linkedTeamIds);
      }
      setLoaded(true);
    });
  }, [id]);

  if (!loaded) return <PageLoader />;

  const toggleTeam = (tid: string) => setLinkedTeamIds((ids) => ids.includes(tid) ? ids.filter((x) => x !== tid) : [...ids, tid]);

  const save = async () => {
    setErr(null);
    if (!title.trim()) { setErr("Give the article a title."); return; }
    setBusy(true);
    const input: ArticleInput = {
      title, excerpt, body, category, linkedTeamIds,
      linkedPlayerIds: article?.linkedPlayerIds ?? [], linkedMatchIds: article?.linkedMatchIds ?? [],
    };
    const r = await saveArticle(id ?? null, input, user?.displayName ?? "Editorial");
    setBusy(false);
    if (!r.ok) setErr(r.error ?? "Failed to save"); else navigate("/dashboard/news");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link to="/dashboard/news" className="text-xs font-medium text-accent-text">← News</Link>
      <h1 className="display text-3xl uppercase text-accent">{id ? "Edit article" : "Write news"}</h1>
      {err && <div className="rounded-md bg-loss/15 px-3 py-2 text-xs text-loss">{err}</div>}

      <Field label="Title"><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} placeholder="Headline" /></Field>
      <Field label="Category">
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </Field>
      <Field label="Excerpt"><textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} className={inputCls} placeholder="One or two sentences shown in the list." /></Field>
      <Field label="Body"><textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} className={inputCls} placeholder="Write the article. Blank lines separate paragraphs." /></Field>
      <Field label="Linked teams (shown on their pages)">
        <div className="flex flex-wrap gap-2">
          {teams.map((t) => (
            <button key={t.id} type="button" onClick={() => toggleTeam(t.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${linkedTeamIds.includes(t.id) ? "bg-accent text-accent-ink" : "bg-surface-2 text-text-muted"}`}>{t.name}</button>
          ))}
        </div>
      </Field>
      <div className="flex gap-2 pt-1">
        <button onClick={() => navigate("/dashboard/news")} className="rounded-full bg-surface-2 px-4 py-2.5 text-sm font-semibold text-text-muted">Cancel</button>
        <button onClick={save} disabled={busy} className="rounded-full border-[3px] border-ink bg-accent px-5 py-2.5 text-sm font-black text-ink disabled:opacity-60">{busy ? "Saving…" : "Save draft"}</button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="mb-1.5 block text-xs font-semibold text-text-muted">{label}</label>{children}</div>;
}
