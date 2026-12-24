import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { homeForRole } from "@/lib/roles";
import { asset } from "@/lib/asset";

export default function SignIn() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const denied = params.get("denied");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [usePassword, setUsePassword] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // When a session appears (password sign-in, or returning from a magic link), route by role.
  useEffect(() => { if (user) navigate(homeForRole(user.role), { replace: true }); }, [user, navigate]);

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

  const fill = (addr: string) => { setUsePassword(true); setEmail(addr); setPassword("Hagma2027!"); };

  return (
    <div className="mx-auto flex min-h-screen max-w-[420px] flex-col justify-center px-5" style={{ background: "var(--ground)" }}>
      <div className="mb-6 flex justify-center">
        <img src={asset("brand/logos/lockup-on-dark.svg")} alt="Hagma x Lama" className="h-9 w-auto" />
      </div>

      <div className="rounded-[20px] p-6" style={{ background: "var(--panel)" }}>
        <h1 className="m-0 text-2xl font-black">Match officials</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>Use the link your organizer sent, or sign in here.</p>

        {denied && <p className="mt-3 rounded-[14px] px-3 py-2.5 text-xs font-bold" style={{ background: "var(--orange)", color: "var(--ink)" }}>That account doesn&apos;t have access to this area.</p>}
        {error && <p className="mt-3 rounded-[14px] px-3 py-2.5 text-xs font-bold" style={{ background: "var(--live)", color: "var(--text)" }}>{error}</p>}

        {sent ? (
          <div className="mt-4 rounded-[16px] p-4 text-center" style={{ background: "var(--raised)" }}>
            <div className="text-base font-black">Check your email</div>
            <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>We sent a sign-in link to <b style={{ color: "var(--text)" }}>{email}</b>. Open it on this device.</p>
            <button onClick={() => setSent(false)} className="mt-3 text-sm font-bold" style={{ color: "var(--orange)" }}>Use a different email</button>
          </div>
        ) : usePassword ? (
          <form onSubmit={submitPassword} className="mt-4 flex flex-col gap-3">
            <Field label="Email address"><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} style={inputStyle} placeholder="you@hagmalama.app" /></Field>
            <Field label="Password"><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} style={inputStyle} placeholder="••••••••" /></Field>
            <button type="submit" disabled={pending} className={btn} style={btnStyle}>{pending ? "Signing in…" : "Sign in"}</button>
            <button type="button" onClick={() => setUsePassword(false)} className="text-sm font-bold" style={{ color: "var(--muted-on-navy)" }}>Use a sign-in link instead</button>
          </form>
        ) : (
          <form onSubmit={sendLink} className="mt-4 flex flex-col gap-3">
            <Field label="Email address"><input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} style={inputStyle} placeholder="you@hagmalama.app" /></Field>
            <button type="submit" disabled={pending || !email} className={btn} style={btnStyle}>{pending ? "Sending…" : "Send me a sign-in link"}</button>
            <button type="button" onClick={() => setUsePassword(true)} className="text-sm font-bold" style={{ color: "var(--muted-on-navy)" }}>Use a password instead</button>
          </form>
        )}

        <p className="mt-4 text-[12px]" style={{ color: "var(--muted-on-navy)" }}>Personal accounts only. Never share a login.</p>

        <div className="mt-4 pt-3" style={{ borderTop: "1px solid var(--navy-line)" }}>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>Demo accounts (password Hagma2027!)</p>
          <div className="flex flex-wrap gap-2">
            <Demo onClick={() => fill("organizer@hagmalama.app")}>Organizer</Demo>
            <Demo onClick={() => fill("ref1@hagmalama.app")}>Official 1</Demo>
            <Demo onClick={() => fill("ref2@hagmalama.app")}>Official 2</Demo>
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
