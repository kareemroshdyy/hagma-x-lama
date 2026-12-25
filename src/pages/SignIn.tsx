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

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [usePassword, setUsePassword] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // When a session appears (password sign-in, or returning from a magic link), route by role.
  useEffect(() => { if (user) navigate(homeForRole(user.role), { replace: true }); }, [user, navigate]);

  const google = async () => {
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin + import.meta.env.BASE_URL } });
    if (error) setError(error.message);
  };

  const sendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setPending(true);
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin + import.meta.env.BASE_URL } });
    setPending(false);
    if (error) setError(error.message); else setSent(true);
  };

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setPending(true);
    const { error } = await signIn(email, password);
    setPending(false);
    if (error) { setError(error); return; }
    // redirect handled by the effect once the session loads
  };

  const resetPw = async () => {
    if (!email) { setError("Enter your email first, then tap Forgot password."); return; }
    setError(null); setPending(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + import.meta.env.BASE_URL + "reset-password" });
    setPending(false);
    if (error) setError(error.message); else setSent(true);
  };

  const fill = (addr: string) => { setUsePassword(true); setEmail(addr); setPassword("Hagma2027!"); };

  return (
    <div className="mx-auto flex min-h-screen max-w-[420px] flex-col justify-center px-5" style={{ background: "var(--ground)" }}>
      <div className="mb-6 flex justify-center">
        <img src={asset("brand/logos/main-logo.webp")} alt="Hagma x Lama" className="w-auto" style={{ height: 72 }} />
      </div>

      <div className="rounded-[20px] p-6" style={{ background: "var(--panel)" }}>
        <h1 className="m-0 text-2xl font-black">{fan ? "Join the game" : "Match officials"}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{fan ? "Sign in to predict, vote and follow teams." : "Use the link your organizer sent, or sign in here."}</p>

        {denied && <p className="mt-3 rounded-[14px] px-3 py-2.5 text-xs font-bold" style={{ background: "var(--orange)", color: "var(--ink)" }}>That account doesn&apos;t have access to this area.</p>}
        {error && <p className="mt-3 rounded-[14px] px-3 py-2.5 text-xs font-bold" style={{ background: "var(--live)", color: "var(--text)" }}>{error}</p>}

        {!sent && !usePassword && (
          <>
            <button onClick={google} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold" style={{ background: "var(--text)", color: "var(--ink)" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7C21.8 19 23 15.9 23 12.3z"/><path fill="#34A853" d="M12 24c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.8H1.8v3C3.7 21.3 7.5 24 12 24z"/><path fill="#FBBC05" d="M5.6 14.6a7.2 7.2 0 0 1 0-4.6v-3H1.8a12 12 0 0 0 0 10.6l3.8-3z"/><path fill="#EA4335" d="M12 4.8c1.7 0 3.2.6 4.4 1.7l3.3-3.3C17.7 1.2 15.1 0 12 0 7.5 0 3.7 2.7 1.8 6.6l3.8 3C6.5 6.8 9 4.8 12 4.8z"/></svg>
              Continue with Google
            </button>
            <div className="my-3 flex items-center gap-3 text-[11px] font-bold" style={{ color: "var(--muted-on-navy)" }}><span className="h-px flex-1" style={{ background: "var(--navy-line)" }} />or<span className="h-px flex-1" style={{ background: "var(--navy-line)" }} /></div>
          </>
        )}

        {sent ? (
          <div className="mt-4 rounded-[16px] p-4 text-center" style={{ background: "var(--raised)" }}>
            <div className="text-base font-black">Check your email</div>
            <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>We sent a link to <b style={{ color: "var(--text)" }}>{email}</b>. Open it on this device.</p>
            <button onClick={() => setSent(false)} className="mt-3 text-sm font-bold" style={{ color: "var(--orange)" }}>Use a different email</button>
          </div>
        ) : usePassword ? (
          <form onSubmit={submitPassword} className="mt-4 flex flex-col gap-3">
            <Field label="Email address"><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} style={inputStyle} placeholder="you@hagmalama.app" /></Field>
            <Field label="Password"><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} style={inputStyle} placeholder="••••••••" /></Field>
            <button type="submit" disabled={pending} className={btn} style={btnStyle}>{pending ? "Signing in…" : "Sign in"}</button>
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setUsePassword(false)} className="text-sm font-bold" style={{ color: "var(--muted-on-navy)" }}>Use a sign-in link instead</button>
              <button type="button" onClick={resetPw} className="text-sm font-bold" style={{ color: "var(--orange)" }}>Forgot password?</button>
            </div>
          </form>
        ) : (
          <form onSubmit={sendLink} className="mt-4 flex flex-col gap-3">
            <Field label="Email address"><input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} style={inputStyle} placeholder="you@hagmalama.app" /></Field>
            <button type="submit" disabled={pending || !email} className={btn} style={btnStyle}>{pending ? "Sending…" : "Send me a sign-in link"}</button>
            <button type="button" onClick={() => setUsePassword(true)} className="text-sm font-bold" style={{ color: "var(--muted-on-navy)" }}>Use a password instead</button>
          </form>
        )}

        <p className="mt-4 text-[12px]" style={{ color: "var(--muted-on-navy)" }}>{fan ? "One account per fan. Watching needs no account." : "Personal accounts only. Never share a login."}</p>

        {!fan && (
          <div className="mt-4 pt-3" style={{ borderTop: "1px solid var(--navy-line)" }}>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>Demo accounts (password Hagma2027!)</p>
            <div className="flex flex-wrap gap-2">
              <Demo onClick={() => fill("organizer@hagmalama.app")}>Organizer</Demo>
              <Demo onClick={() => fill("ref1@hagmalama.app")}>Official 1</Demo>
              <Demo onClick={() => fill("ref2@hagmalama.app")}>Official 2</Demo>
            </div>
          </div>
        )}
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
