import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import type { AppRole } from "@/lib/roles";

export interface AuthUser {
  id: string;
  email: string | null;
  displayName: string;
  role: AppRole;
  teamId: string | null; // the captain's team (null for other roles)
}

interface AuthCtx {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({
  user: null,
  loading: true,
  signIn: async () => ({ error: "not ready" }),
  signOut: async () => {},
});

async function loadProfile(id: string, email: string | null): Promise<AuthUser> {
  const { data } = await supabase
    .from("profiles")
    .select("display_name, role, team_id")
    .eq("id", id)
    .single();
  return {
    id,
    email,
    displayName: data?.display_name ?? email?.split("@")[0] ?? "User",
    role: (data?.role as AppRole) ?? "fan",
    teamId: (data?.team_id as string | null) ?? null,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      const s = data.session;
      if (active) {
        setUser(s ? await loadProfile(s.user.id, s.user.email ?? null) : null);
        setLoading(false);
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (_e, session) => {
      setUser(session ? await loadProfile(session.user.id, session.user.email ?? null) : null);
      setLoading(false);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  };
  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return <Ctx.Provider value={{ user, loading, signIn, signOut }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
