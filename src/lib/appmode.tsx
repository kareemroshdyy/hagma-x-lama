import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

interface AppCtx {
  app: boolean;              // installed web-app (standalone) experience
  myTeam: string | null;     // chosen team slug
  setMyTeam: (slug: string | null) => void;
  welcomed: boolean;         // has seen / skipped the first-open picker
  setWelcomed: (v: boolean) => void;
}

const Ctx = createContext<AppCtx>({ app: false, myTeam: null, setMyTeam: () => {}, welcomed: true, setWelcomed: () => {} });

function detectApp(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("app") === "1") localStorage.setItem("hxl-app", "1");
    if (params.get("app") === "0") localStorage.removeItem("hxl-app");
    const standalone = window.matchMedia?.("(display-mode: standalone)").matches
      || (navigator as unknown as { standalone?: boolean }).standalone === true;
    return standalone || localStorage.getItem("hxl-app") === "1";
  } catch {
    return false;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [app, setApp] = useState(false);
  const [myTeam, setMyTeamState] = useState<string | null>(null);
  const [welcomed, setWelcomedState] = useState(true);

  useEffect(() => {
    setApp(detectApp());
    setMyTeamState(localStorage.getItem("hxl-myteam"));
    setWelcomedState(localStorage.getItem("hxl-welcomed") === "1" || !!localStorage.getItem("hxl-myteam"));
  }, []);

  const setMyTeam = (slug: string | null) => {
    if (slug) localStorage.setItem("hxl-myteam", slug);
    else localStorage.removeItem("hxl-myteam");
    setMyTeamState(slug);
  };
  const setWelcomed = (v: boolean) => {
    if (v) localStorage.setItem("hxl-welcomed", "1");
    setWelcomedState(v);
  };

  const value = useMemo(() => ({ app, myTeam, setMyTeam, welcomed, setWelcomed }), [app, myTeam, welcomed]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  return useContext(Ctx);
}
