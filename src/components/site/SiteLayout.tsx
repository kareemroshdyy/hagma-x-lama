import { Outlet } from "react-router-dom";
import { DataProvider } from "@/components/DataProvider";
import { dataSource } from "@/lib/queries";
import { ScrollProgress } from "./ScrollProgress";
import { TopBar } from "./TopBar";
import { BottomNav } from "./BottomNav";

export function SiteLayout() {
  return (
    <DataProvider>
      <ScrollProgress />
      <TopBar />
      {dataSource === "seed" && (
        <div className="bg-warn/15 px-4 py-1 text-center text-[11px] font-medium text-warn">
          Preview data — connect Supabase to go live
        </div>
      )}
      <main className="mx-auto w-full max-w-5xl px-4 pb-nav pt-3 md:pb-16">
        <Outlet />
      </main>
      <BottomNav />
    </DataProvider>
  );
}
