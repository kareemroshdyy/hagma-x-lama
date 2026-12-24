import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getDataset } from "@/lib/queries";
import type { Dataset } from "@/lib/dataset";

interface Ctx {
  dataset: Dataset | null;
  loading: boolean;
  refresh: () => void;
}
const DataCtx = createContext<Ctx>({ dataset: null, loading: true, refresh: () => {} });

export function DataProvider({ children }: { children: ReactNode }) {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getDataset().then((d) => {
      setDataset(d);
      setLoading(false);
    });
  };
  useEffect(load, []);

  return (
    <DataCtx.Provider value={{ dataset, loading, refresh: load }}>
      {children}
    </DataCtx.Provider>
  );
}

export const useData = () => useContext(DataCtx);
