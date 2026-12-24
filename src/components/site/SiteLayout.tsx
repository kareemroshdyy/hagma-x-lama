import { Outlet } from "react-router-dom";
import { DataProvider } from "@/components/DataProvider";
import { dataSource } from "@/lib/queries";
import { TopBar } from "./TopBar";
import { SiteFooter } from "./SiteFooter";

export function SiteLayout() {
  return (
    <DataProvider>
      <TopBar />
      {dataSource === "seed" && (
        <div className="px-3 py-1 text-center text-[11px] font-bold" style={{ background: "var(--raised)", color: "var(--muted-on-navy)" }}>
          Preview data — connect Supabase to go live
        </div>
      )}
      <main>
        <Outlet />
      </main>
      <SiteFooter />
    </DataProvider>
  );
}
