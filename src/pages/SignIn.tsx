import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { homeForRole, type AppRole } from "@/lib/roles";
import { asset } from "@/lib/asset";

export default function SignIn() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const denied = params.get("denied");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPending(true);
    const { error } = await signIn(email, password);
    if (error) { setError(error); setPending(false); return; }
    const { data: { user } } = await supabase.auth.getUser();
    let role: AppRole = "fan";
    if (user) {
      const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      role = (data?.role as AppRole) ?? "fan";
    }
    navigate(homeForRole(role), { replace: true });
  };

  const fill = (e: string) => { setEmail(e); setPassword("Hagma2027!"); };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5">
      <div className="mb-6 flex justify-center">
        <img src={asset("brand/logos/lockup-on-dark.svg")} alt="Hagma x Lama" className="logo-dark h-10 w-auto" />
        <img src={asset("brand/logos/lockup-on-light.svg")} alt="Hagma x Lama" className="logo-light h-10 w-auto" />
      </div>

      <div className="rounded-[30px] border-[3px] border-ink bg-surface p-6">
        <h1 className="display text-2xl uppercase text-accent">Staff sign-in</h1>
        <p className="mt-1 text-sm text-text-muted">Match officials and organizers sign in here.</p>

        {denied && <p className="mt-3 rounded-[14px] border-2 border-ink bg-mustard px-3 py-2 text-xs font-bold text-ink">That account doesn&apos;t have access to this area.</p>}
        {error && <p className="mt-3 rounded-[14px] border-2 border-ink bg-loss px-3 py-2 text-xs font-bold text-ink">{error}</p>}

        <form onSubmit={submit} className="mt-4 space-y-3">
          <Field label="Email">
            <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} placeholder="you@hagmalama.app" />
          </Field>
          <Field label="Password">
            <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} placeholder="••••••••" />
          </Field>
          <button type="submit" disabled={pending} className="hx-btn hx-btn-orange w-full disabled:opacity-60">
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="mt-4 border-t border-border pt-3">
          <p className="u-label mb-2 text-[11px] text-text-faint">Demo accounts (password Hagma2027!)</p>
          <div className="flex flex-wrap gap-2">
            <Demo onClick={() => fill("organizer@hagmalama.app")}>Organizer</Demo>
            <Demo onClick={() => fill("ref1@hagmalama.app")}>Official 1</Demo>
            <Demo onClick={() => fill("ref2@hagmalama.app")}>Official 2</Demo>
          </div>
        </div>
      </div>

      <Link to="/" className="mt-4 text-center text-xs text-text-muted hover:text-accent-text">← Back to the public site</Link>
    </div>
  );
}

const input = "w-full rounded-[14px] border-2 border-navy-line bg-transparent px-3 py-2.5 text-sm outline-none focus:border-accent";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-text-muted">{label}</label>
      {children}
    </div>
  );
}
function Demo({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className="rounded-full border-2 border-navy-line px-3 py-1 text-xs font-bold hover:bg-navy-line">{children}</button>;
}
