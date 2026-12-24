import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

type Result = { ok: boolean; error?: string };

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60) || "article";
}

export async function assignOfficial(matchId: string, officialId: string | null): Promise<Result> {
  const { error } = await supabase.from("matches").update({ official_id: officialId }).eq("id", matchId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function reopenMatch(matchId: string): Promise<Result> {
  const { error } = await supabase.from("matches").update({ status: "live", period: "second_half" }).eq("id", matchId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export interface ArticleInput {
  title: string; excerpt: string; body: string; category: string;
  linkedTeamIds: string[]; linkedPlayerIds: string[]; linkedMatchIds: string[];
}

export async function saveArticle(id: string | null, input: ArticleInput, authorName: string): Promise<Result & { id?: string }> {
  const payload = {
    title: input.title, excerpt: input.excerpt, body: input.body, category: input.category,
    linked_team_ids: input.linkedTeamIds, linked_player_ids: input.linkedPlayerIds, linked_match_ids: input.linkedMatchIds,
  };
  if (id) {
    const { error } = await supabase.from("articles").update(payload).eq("id", id);
    return error ? { ok: false, error: error.message } : { ok: true, id };
  }
  const slug = `${slugify(input.title)}-${Math.random().toString(36).slice(2, 6)}`;
  const { data, error } = await supabase.from("articles").insert({ ...payload, slug, status: "draft", author_name: authorName }).select("id").single();
  return error ? { ok: false, error: error.message } : { ok: true, id: data.id };
}

export async function setArticleStatus(id: string, status: "draft" | "scheduled" | "published"): Promise<Result> {
  const patch: Record<string, unknown> = { status };
  if (status === "published") patch.publish_time = new Date().toISOString();
  const { error } = await supabase.from("articles").update(patch).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}
export async function togglePin(id: string, pinned: boolean): Promise<Result> {
  const { error } = await supabase.from("articles").update({ pinned }).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}
export async function deleteArticle(id: string): Promise<Result> {
  const { error } = await supabase.from("articles").delete().eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

// re-export so editors can grab the author name
export { useAuth };
