"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";

type Result = { ok: boolean; error?: string };

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60) || "article";
}

export async function assignOfficial(
  matchId: string,
  officialId: string | null,
): Promise<Result> {
  const sb = await createServerClient();
  const { error } = await sb.from("matches").update({ official_id: officialId }).eq("id", matchId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/fixtures");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function reopenMatch(matchId: string): Promise<Result> {
  const sb = await createServerClient();
  const { error } = await sb
    .from("matches")
    .update({ status: "live", period: "second_half" })
    .eq("id", matchId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/results");
  revalidatePath(`/console/match/${matchId}`);
  return { ok: true };
}

export interface ArticleInput {
  title: string;
  excerpt: string;
  body: string;
  category: string;
  linkedTeamIds: string[];
  linkedPlayerIds: string[];
  linkedMatchIds: string[];
}

export async function saveArticle(
  id: string | null,
  input: ArticleInput,
): Promise<Result & { id?: string }> {
  const sb = await createServerClient();
  const me = await getSessionUser();
  const payload = {
    title: input.title,
    excerpt: input.excerpt,
    body: input.body,
    category: input.category,
    linked_team_ids: input.linkedTeamIds,
    linked_player_ids: input.linkedPlayerIds,
    linked_match_ids: input.linkedMatchIds,
  };

  if (id) {
    const { error } = await sb.from("articles").update(payload).eq("id", id);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/dashboard/news");
    return { ok: true, id };
  }

  const slug = `${slugify(input.title)}-${Math.random().toString(36).slice(2, 6)}`;
  const { data, error } = await sb
    .from("articles")
    .insert({ ...payload, slug, status: "draft", author_name: me?.displayName ?? "Editorial" })
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/news");
  return { ok: true, id: data.id };
}

export async function setArticleStatus(
  id: string,
  status: "draft" | "scheduled" | "published",
): Promise<Result> {
  const sb = await createServerClient();
  const patch: Record<string, unknown> = { status };
  if (status === "published") patch.publish_time = new Date().toISOString();
  const { error } = await sb.from("articles").update(patch).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/news");
  revalidatePath("/news");
  return { ok: true };
}

export async function togglePin(id: string, pinned: boolean): Promise<Result> {
  const sb = await createServerClient();
  const { error } = await sb.from("articles").update({ pinned }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/news");
  revalidatePath("/news");
  return { ok: true };
}

export async function deleteArticle(id: string): Promise<Result> {
  const sb = await createServerClient();
  const { error } = await sb.from("articles").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/news");
  redirect("/dashboard/news");
}
