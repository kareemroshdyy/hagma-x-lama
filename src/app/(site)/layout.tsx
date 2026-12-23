import type { ReactNode } from "react";
import { BottomNav, TopBar } from "@/components/chrome";
import { dataSource } from "@/lib/data";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <TopBar />
      {dataSource === "seed" && (
        <div className="bg-warn/15 text-warn text-center text-[11px] font-medium py-1 px-4">
          Preview data — connect Supabase to go live
        </div>
      )}
      <main className="mx-auto w-full max-w-2xl flex-1 px-3 pb-nav pt-2">
        {children}
      </main>
      <BottomNav />
    </>
  );
}
