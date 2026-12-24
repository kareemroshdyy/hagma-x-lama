import { Outlet } from "react-router-dom";
import { DataProvider } from "@/components/DataProvider";
import { dataSource } from "@/lib/queries";
import { useApp } from "@/lib/appmode";
import { TopBar } from "./TopBar";
import { SiteFooter } from "./SiteFooter";
import { AppBottomBar, AppWelcome } from "./AppShell";

export function SiteLayout() {
  const { app } = useApp();
  return (
    <DataProvider>
      <TopBar app={app} />
      {dataSource === "seed" && (
        <div className="px-3 py-1 text-center text-[11px] font-bold" style={{ background: "var(--raised)", color: "var(--muted-on-navy)" }}>
          Preview data — connect Supabase to go live
        </div>
      )}
      <main className={app ? "pb-[84px]" : ""}>
        <Outlet />
      </main>
      {app ? <AppBottomBar /> : <SiteFooter />}
      {app && <AppWelcome />}
    </DataProvider>
  );
}
