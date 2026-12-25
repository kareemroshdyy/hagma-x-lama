import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageLoader } from "@/components/site/PageLoader";
import { useAuth } from "@/lib/auth";
import { fetchArticle, fetchTeamsWithCounts } from "@/lib/dashboard-queries";
import { saveArticle, type ArticleInput } from "@/lib/dashboard-actions";
import { ImageUpload } from "@/components/site/ImageUpload";
import type { Article } from "@/lib/types";

const CATEGORIES = ["news", "report", "preview", "feature"];
const inputCls = "w-full rounded-[12px] px-3 py-2.5 text-sm outline-none";
const inputStyle = { background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" };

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
  const [cover, setCover] = useState<string | null>(null);
  const [linkedTeamIds, setLinkedTeamIds] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { fetchTeamsWithCounts().then((t) => setTeams(t.map(({ team }) => ({ id: team.id, name: team.name })))); }, []);
  useEffect(() => {
    if (!id) return;
    fetchArticle(id).then((a) => {
      if (a) {
        setArticle(a); setTitle(a.title); setExcerpt(a.excerpt); setBody(a.body);
        setCategory(a.category); setCover(a.cover); setLinkedTeamIds(a.linkedTeamIds);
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
      title, excerpt, body, category, cover, linkedTeamIds,
      linkedPlayerIds: article?.linkedPlayerIds ?? [], linkedMatchIds: article?.linkedMatchIds ?? [],
    };
    const r = await saveArticle(id ?? null, input, user?.displayName ?? "Editorial");
    setBusy(false);
    if (!r.ok) setErr(r.error ?? "Failed to save"); else navigate("/dashboard/news");
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4" style={{ color: "var(--text)" }}>
      <Link to="/dashboard/news" className="text-xs font-bold" style={{ color: "var(--orange)" }}>← News</Link>
      <h1 className="m-0 text-2xl font-black">{id ? "Edit article" : "Write article"}</h1>
      {err && <div className="rounded-[14px] px-3 py-2.5 text-xs font-bold" style={{ background: "var(--live)", color: "var(--text)" }}>{err}</div>}

      <Field label="Title"><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} style={inputStyle} placeholder="Headline" /></Field>
      <Field label="Category">
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls} style={inputStyle}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </Field>
      <Field label="Cover image"><ImageUpload value={cover} onChange={setCover} folder="news" aspect="16 / 9" label="Upload a cover" /></Field>
      <Field label="Excerpt"><textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} className={inputCls} style={inputStyle} placeholder="One or two sentences shown in the list." /></Field>
      <Field label="Story"><textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} className={inputCls} style={inputStyle} placeholder="Write the article. Blank lines separate paragraphs." /></Field>
      <Field label="Linked teams (shown on their pages)">
        <div className="flex flex-wrap gap-2">
          {teams.map((t) => {
            const on = linkedTeamIds.includes(t.id);
            return (
              <button key={t.id} type="button" onClick={() => toggleTeam(t.id)}
                className="rounded-full px-3 py-1.5 text-xs font-bold" style={{ background: on ? "var(--orange)" : "var(--raised)", color: on ? "var(--ink)" : "var(--muted-on-navy)" }}>{t.name}</button>
            );
          })}
        </div>
      </Field>
      <div className="flex gap-2 pt-1">
        <button onClick={() => navigate("/dashboard/news")} className="rounded-full px-4 py-2.5 text-sm font-bold" style={{ background: "var(--raised)", color: "var(--muted-on-navy)" }}>Cancel</button>
        <button onClick={save} disabled={busy} className="rounded-full px-5 py-2.5 text-sm font-black disabled:opacity-60" style={{ background: "var(--orange)", color: "var(--ink)" }}>{busy ? "Saving…" : "Save draft"}</button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="mb-1.5 block text-xs font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{label}</label>{children}</div>;
}
