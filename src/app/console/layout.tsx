import type { ReactNode } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/roles";
import { signOutAction } from "@/app/sign-in/actions";

export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const user = await requireRole([
    "match_official",
    "stats_tracker",
    "organizer",
    "owner",
  ]);

  return (
    <div className="min-h-screen bg-bg text-text">
      <header className="sticky top-0 z-30 border-b border-border bg-bg-elevated/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-4">
          <Link href="/console" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logos/icon.svg" alt="" className="h-7 w-7" />
            <span className="text-sm font-bold">Match console</span>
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
      </header>
      <main className="mx-auto w-full max-w-xl px-4 py-4">{children}</main>
    </div>
  );
}
