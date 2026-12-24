import { Outlet } from "react-router-dom";
import { DataProvider } from "@/components/DataProvider";
import { dataSource } from "@/lib/queries";
import { ScrollProgress } from "./ScrollProgress";
import { BottomNav } from "./BottomNav";
import { SiteFooter } from "./SiteFooter";

export function SiteLayout() {
  return (
    <DataProvider>
      <ScrollProgress />
      {dataSource === "seed" && (
        <div className="fixed left-1/2 top-2 z-50 -translate-x-1/2">
          <span className="live-badge" style={{ background: "var(--ink)", fontSize: 11, padding: "3px 12px" }}>
            Preview data
          </span>
        </div>
      )}
      <Outlet />
      <SiteFooter />
      <BottomNav />
    </DataProvider>
  );
}
