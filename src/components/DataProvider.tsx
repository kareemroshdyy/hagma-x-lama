import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getDataset } from "@/lib/queries";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Dataset } from "@/lib/dataset";

interface Ctx {
  dataset: Dataset | null;
  loading: boolean;
  live: boolean;      // realtime channel connected
  refresh: () => void;
}
const DataCtx = createContext<Ctx>({ dataset: null, loading: true, live: false, refresh: () => {} });

export function DataProvider({ children }: { children: ReactNode }) {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(false);

  // quiet = refresh in place, without blanking the page (used by realtime).
  const load = useCallback((quiet = false) => {
    if (!quiet) setLoading(true);
    getDataset().then((d) => { setDataset(d); setLoading(false); });
  }, []);
  useEffect(() => { load(); }, [load]);

  // Live updates: when a goal/card/correction or an article lands, re-fetch the
  // dataset (debounced so a burst of event rows coalesces into one refresh).
  // No-op without Supabase — the seed is static.
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const bump = () => { if (timer) clearTimeout(timer); timer = setTimeout(() => load(true), 800); };
    const channel = supabase
      .channel("public-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "match_events" }, bump)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches" }, bump)
      .on("postgres_changes", { event: "*", schema: "public", table: "articles" }, bump)
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    return () => { if (timer) clearTimeout(timer); setLive(false); supabase.removeChannel(channel); };
  }, [load]);

  return (
    <DataCtx.Provider value={{ dataset, loading, live, refresh: () => load() }}>
      {children}
    </DataCtx.Provider>
  );
}

export const useData = () => useContext(DataCtx);
