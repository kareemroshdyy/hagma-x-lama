import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { asset } from "@/lib/asset";

/** Landing page from the password-reset email: set a new password. */
export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) { setError("Use at least 8 characters."); return; }
    setBusy(true); setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(error.message); else setDone(true);
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-[420px] flex-col justify-center px-5" style={{ background: "var(--ground)" }}>
      <div className="mb-6 flex justify-center">
        <img src={asset("brand/logos/main-logo.webp")} alt="Hagma x Lama" className="w-auto" style={{ height: 72 }} />
      </div>
      <div className="rounded-[20px] p-6" style={{ background: "var(--panel)" }}>
        {done ? (
          <>
            <h1 className="m-0 text-2xl font-black">Password updated</h1>
            <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>You can sign in with your new password now.</p>
            <button onClick={() => navigate("/sign-in")} className="mt-4 w-full rounded-full py-3 text-sm font-black" style={{ background: "var(--orange)", color: "var(--ink)" }}>Go to sign in</button>
          </>
        ) : (
          <>
            <h1 className="m-0 text-2xl font-black">Set a new password</h1>
            <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>Open this page from the reset link we emailed you, then choose a new password.</p>
            {error && <p className="mt-3 rounded-[14px] px-3 py-2.5 text-xs font-bold" style={{ background: "var(--live)", color: "var(--text)" }}>{error}</p>}
            <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
              <label className="block text-xs font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>New password
                <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-[12px] px-3 py-2.5 text-sm outline-none" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }} placeholder="••••••••" />
              </label>
              <button type="submit" disabled={busy || !password} className="w-full rounded-full py-3 text-sm font-black disabled:opacity-60" style={{ background: "var(--orange)", color: "var(--ink)" }}>{busy ? "Saving…" : "Save password"}</button>
            </form>
          </>
        )}
      </div>
      <Link to="/" className="mt-4 text-center text-xs" style={{ color: "var(--muted-on-navy)" }}>← Back to the public site</Link>
    </div>
  );
}
