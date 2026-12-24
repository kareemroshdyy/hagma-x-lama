import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = (import.meta.env.VITE_SUPABASE_URL as string) ?? "";
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) ?? "";

export const isSupabaseConfigured = url.length > 0 && key.length > 0;

// One browser client for the whole app. Session persists in localStorage.
export const supabase: SupabaseClient = isSupabaseConfigured
  ? createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : // Minimal stub so imports don't crash when env is missing (reads fall back
    // to the seed; auth features simply won't be available).
    (createClient("https://placeholder.supabase.co", "placeholder-key", {
      auth: { persistSession: false },
    }) as SupabaseClient);
