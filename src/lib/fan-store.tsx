// Reactive fan-game store with cross-device sync. Anonymous: localStorage only.
// Signed in: the store syncs to the `fan_state` row (bracket, squad, leagues,
// gotr). On first sign-in on a device, that device's local progress is migrated
// up; afterwards the account's data wins and re-renders the pages.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "./auth";
import { supabase } from "./supabase";
import { loadFan, saveFan, EMPTY, type FanStore } from "./fan-games";

interface FanCtx { store: FanStore; update: (patch: Partial<FanStore>) => void; }
const Ctx = createContext<FanCtx | null>(null);

export function FanProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  const [store, setStore] = useState<FanStore>(() => loadFan());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load on sign-in / sign-out.
  useEffect(() => {
    let cancelled = false;
    if (!uid) { setStore(loadFan()); return; }
    (async () => {
      const local = loadFan();
      const { data } = await supabase.from("fan_state").select("data").eq("user_id", uid).maybeSingle();
      if (cancelled) return;
      if (data?.data) {
        const remote = { ...EMPTY, ...(data.data as FanStore) };
        saveFan(remote);
        setStore(remote);
      } else {
        // First sign-in on this device: keep what was played anonymously.
        await supabase.from("fan_state").upsert({ user_id: uid, data: local, updated_at: new Date().toISOString() });
        if (!cancelled) setStore(local);
      }
    })();
    return () => { cancelled = true; };
  }, [uid]);

  const update = (patch: Partial<FanStore>) => {
    setStore((prev) => {
      const next = { ...prev, ...patch };
      saveFan(next); // synchronous local cache
      if (uid) {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          void supabase.from("fan_state").upsert({ user_id: uid, data: next, updated_at: new Date().toISOString() });
        }, 600);
      }
      return next;
    });
  };

  return <Ctx.Provider value={{ store, update }}>{children}</Ctx.Provider>;
}

export function useFan(): FanCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useFan must be used inside FanProvider");
  return c;
}
