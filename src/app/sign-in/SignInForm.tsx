"use client";

import { useActionState } from "react";
import { signInAction, type SignInState } from "./actions";

const initial: SignInState = { error: null };

export function SignInForm({ denied }: { denied: boolean }) {
  const [state, formAction, pending] = useActionState(signInAction, initial);

  const fill = (email: string) => {
    (document.getElementById("email") as HTMLInputElement).value = email;
    (document.getElementById("password") as HTMLInputElement).value = "Hagma2027!";
  };

  return (
    <div className="rounded-[var(--radius)] border border-border bg-surface p-5">
      <h1 className="text-lg font-bold">Staff sign-in</h1>
      <p className="mt-1 text-sm text-text-muted">
        Match officials and organizers sign in here.
      </p>

      {denied && (
        <p className="mt-3 rounded-md bg-warn/15 px-3 py-2 text-xs text-warn">
          That account doesn&apos;t have access to this area.
        </p>
      )}
      {state.error && (
        <p className="mt-3 rounded-md bg-loss/15 px-3 py-2 text-xs text-loss">
          {state.error}
        </p>
      )}

      <form action={formAction} className="mt-4 space-y-3">
        <div>
          <label htmlFor="email" className="mb-1 block text-xs font-semibold text-text-muted">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            className="w-full rounded-md border border-line-strong bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-accent"
            placeholder="you@hagmalama.app"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-xs font-semibold text-text-muted">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            className="w-full rounded-md border border-line-strong bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-accent"
            placeholder="••••••••"
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink disabled:opacity-60"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="mt-4 border-t border-border pt-3">
        <p className="mb-2 text-[11px] uppercase tracking-wide text-text-faint">
          Demo accounts (password Hagma2027!)
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => fill("organizer@hagmalama.app")} className="rounded bg-surface-2 px-2.5 py-1 text-xs font-medium hover:text-accent">
            Organizer
          </button>
          <button type="button" onClick={() => fill("ref1@hagmalama.app")} className="rounded bg-surface-2 px-2.5 py-1 text-xs font-medium hover:text-accent">
            Official 1
          </button>
          <button type="button" onClick={() => fill("ref2@hagmalama.app")} className="rounded bg-surface-2 px-2.5 py-1 text-xs font-medium hover:text-accent">
            Official 2
          </button>
        </div>
      </div>
    </div>
  );
}
