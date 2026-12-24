import type { ReactNode } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/roles";
import { signOutAction } from "@/app/sign-in/actions";
import { DashNav } from "@/components/dashboard/DashNav";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireRole(["organizer", "owner", "news_editor"]);

  return (
    <div className="min-h-screen bg-bg text-text">
      <header className="sticky top-0 z-30 border-b border-border bg-bg-elevated/95 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4">
          <div className="flex h-14 items-center justify-between">
            <Link href="/dashboard" className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logos/icon.svg" alt="" className="h-7 w-7" />
              <span className="text-sm font-bold">Organizer dashboard</span>
            </Link>
            <div className="flex items-center gap-3">
              <div className="text-right leading-tight">
                <div className="text-xs font-semibold">{user.displayName}</div>
                <div className="text-[10px] text-text-faint">{ROLE_LABEL[user.role]}</div>
              </div>
              <form action={signOutAction}>
                <button className="rounded-md bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-text-muted hover:text-text">
                  Sign out
                </button>
              </form>
            </div>
          </div>
          <DashNav role={user.role} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-5">{children}</main>
    </div>
  );
}
