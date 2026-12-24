"use server";

import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { homeForRole } from "@/lib/auth";
import type { AppRole } from "@/lib/roles";

export interface SignInState {
  error: string | null;
}

export async function signInAction(
  _prev: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const sb = await createServerClient();
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  const {
    data: { user },
  } = await sb.auth.getUser();
  let role: AppRole = "fan";
  if (user) {
    const { data } = await sb
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    role = (data?.role as AppRole) ?? "fan";
  }
  redirect(homeForRole(role));
}

export async function signOutAction() {
  const sb = await createServerClient();
  await sb.auth.signOut();
  redirect("/sign-in");
}
