// Reactive fan-game store with cross-device sync. Anonymous: localStorage only.
// Signed in: the store syncs to the `fan_state` row (bracket, squad, leagues,
// gotr). On first sign-in on a device, that device's local progress is migrated
// up; afterwards the account's data wins and re-renders the pages. Predictions
// and POTM votes sync through their own tables.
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

  const storeRef = useRef(store);   // always the latest store, for upsert payloads
  const uidRef = useRef(uid);       // always the latest uid
  const dirty = useRef(false);      // true once the fan edits, so a slow load can't clobber
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  uidRef.current = uid;

  const apply = (next: FanStore) => { storeRef.current = next; setStore(next); };

  // Load on sign-in / sign-out.
  useEffect(() => {
    let cancelled = false;
    dirty.current = false;
    if (!uid) { apply(loadFan()); return; }
    (async () => {
      const local = loadFan();
      const { data } = await supabase.from("fan_state").select("data").eq("user_id", uid).maybeSingle();
      if (cancelled || dirty.current) return; // don't overwrite edits made while loading
      if (data?.data) {
        const remote = { ...EMPTY, ...(data.data as FanStore) };
        saveFan(remote);
        apply(remote);
      } else {
        // First sign-in on this device: keep what was played anonymously.
        await supabase.from("fan_state").upsert({ user_id: uid, data: local, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
        if (!cancelled && !dirty.current) apply(local);
      }
    })();
    return () => { cancelled = true; };
  }, [uid]);

  const update = (patch: Partial<FanStore>) => {
    const next = { ...storeRef.current, ...patch };
    apply(next);
    saveFan(next); // synchronous local cache
    dirty.current = true;
    const id = uidRef.current;
    if (id) {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        // Must call .then — the supabase query builder is lazy and only sends on await/then.
        supabase.from("fan_state")
          .upsert({ user_id: id, data: next, updated_at: new Date().toISOString() }, { onConflict: "user_id" })
          .then(() => {}, () => {});
      }, 500);
    }
  };

  return <Ctx.Provider value={{ store, update }}>{children}</Ctx.Provider>;
}

export function useFan(): FanCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useFan must be used inside FanProvider");
  return c;
}
