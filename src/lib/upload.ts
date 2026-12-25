import { supabase } from "@/lib/supabase";

const BUCKET = "media";
const MAX_BYTES = 6 * 1024 * 1024; // 6 MB

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

/** Upload an image to the public media bucket under `folder/` and return its
 *  public URL. Signed-in staff only (enforced by storage RLS). */
export async function uploadImage(file: File, folder: string): Promise<UploadResult> {
  if (!file.type.startsWith("image/")) return { ok: false, error: "Please choose an image file." };
  if (file.size > MAX_BYTES) return { ok: false, error: "Image is larger than 6 MB." };
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type });
  if (error) return { ok: false, error: error.message };
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}
