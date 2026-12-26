import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { homeForRole } from "@/lib/roles";
import { asset } from "@/lib/asset";

export default function SignIn() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const denied = params.get("denied");
  const fan = useLocation().pathname === "/join";

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState<null | "confirm" | "reset">(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // When a session appears, route by role.
  useEffect(() => { if (user) navigate(homeForRole(user.role), { replace: true }); }, [user, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setPending(true);
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({ email, password });
      setPending(false);
      if (error) { setError(error.message); return; }
      if (!data.session) setSent("confirm"); // email confirmation is on; otherwise the effect redirects
    } else {
      const { error } = await signIn(email, password);
      setPending(false);
      if (error) setError(error);
      // success: the effect redirects once the session loads
    }
  };

  const resetPw = async () => {
    if (!email) { setError("Enter your email first, then tap Forgot password."); return; }
    setError(null); setPending(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + import.meta.env.BASE_URL + "reset-password" });
    setPending(false);
    if (error) setError(error.message); else setSent("reset");
  };

  const fill = (addr: string) => { setMode("signin"); setEmail(addr); setPassword("Hagma2027!"); };

  return (
    <div className="mx-auto flex min-h-screen max-w-[420px] flex-col justify-center px-5" style={{ background: "var(--ground)" }}>
      <div className="mb-6 flex justify-center">
        <img src={asset("brand/logos/full-badge-night.svg")} alt="Hagma x Lama" className="w-auto" style={{ height: 84 }} />
      </div>

      <div className="rounded-[20px] p-6" style={{ background: "var(--panel)" }}>
        <h1 className="m-0 text-2xl font-black">{mode === "signup" ? "Create your account" : fan ? "Join the game" : "Sign in"}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>
          {mode === "signup"
            ? "Use your email and a password. One account per person."
            : fan ? "Sign in to predict, vote and follow teams." : "Sign in with your email and password."}
        </p>

        {denied && <p className="mt-3 rounded-[14px] px-3 py-2.5 text-xs font-bold" style={{ background: "var(--orange)", color: "var(--ink)" }}>That account doesn&apos;t have access to this area.</p>}
        {error && <p className="mt-3 rounded-[14px] px-3 py-2.5 text-xs font-bold" style={{ background: "var(--live)", color: "var(--text)" }}>{error}</p>}

        {sent ? (
          <div className="mt-4 rounded-[16px] p-4 text-center" style={{ background: "var(--raised)" }}>
            <div className="text-base font-black">Check your email</div>
            <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>
              {sent === "confirm"
                ? <>Confirm your account with the link we sent to <b style={{ color: "var(--text)" }}>{email}</b>, then sign in.</>
                : <>We sent a password-reset link to <b style={{ color: "var(--text)" }}>{email}</b>. Open it on this device.</>}
            </p>
            <button onClick={() => { setSent(null); setMode("signin"); }} className="mt-3 text-sm font-bold" style={{ color: "var(--orange)" }}>Back to sign in</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
            <Field label="Email address"><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} style={inputStyle} placeholder="you@example.com" required /></Field>
            <Field label="Password"><input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={input} style={inputStyle} placeholder="••••••••" minLength={6} required /></Field>
            <button type="submit" disabled={pending} className={btn} style={btnStyle}>
              {pending ? (mode === "signup" ? "Creating…" : "Signing in…") : (mode === "signup" ? "Create account" : "Sign in")}
            </button>
            {mode === "signin" && (
              <div className="flex flex-col items-center gap-2 pt-1">
                <button type="button" onClick={() => { setMode("signup"); setError(null); }} className="text-sm font-bold" style={{ color: "var(--text)" }}>New here? Create an account</button>
                <button type="button" onClick={resetPw} className="text-sm font-bold" style={{ color: "var(--orange)" }}>Forgot password?</button>
              </div>
            )}
            {mode === "signup" && (
              <button type="button" onClick={() => { setMode("signin"); setError(null); }} className="text-sm font-bold" style={{ color: "var(--muted-on-navy)" }}>Have an account? Sign in</button>
            )}
          </form>
        )}

        <p className="mt-4 text-[12px]" style={{ color: "var(--muted-on-navy)" }}>{fan ? "One account per fan. Watching needs no account." : "Personal accounts only. Never share a login."}</p>

        <div className="mt-4 pt-3" style={{ borderTop: "1px solid var(--navy-line)" }}>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>Demo accounts (password Hagma2027!)</p>
          <div className="flex flex-wrap gap-2">
            <Demo onClick={() => fill("organizer@hagmalama.app")}>Organizer</Demo>
            <Demo onClick={() => fill("ref1@hagmalama.app")}>Ref 1</Demo>
            <Demo onClick={() => fill("ref2@hagmalama.app")}>Ref 2</Demo>
            <Demo onClick={() => fill("captain@hagmalama.app")}>Captain</Demo>
            <Demo onClick={() => fill("fan@hagmalama.app")}>Fan</Demo>
          </div>
        </div>
      </div>

      <Link to="/" className="mt-4 text-center text-xs" style={{ color: "var(--muted-on-navy)" }}>← Back to the public site</Link>
    </div>
  );
}

const input = "w-full rounded-[12px] px-3 py-2.5 text-sm outline-none";
const inputStyle = { background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" };
const btn = "w-full rounded-full py-3 text-sm font-black disabled:opacity-60";
const btnStyle = { background: "var(--orange)", color: "var(--ink)" };

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="mb-1.5 block text-xs font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{label}</label>{children}</div>;
}
function Demo({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className="rounded-full px-3 py-1.5 text-xs font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{children}</button>;
}
