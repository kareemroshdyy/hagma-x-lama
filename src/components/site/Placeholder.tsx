import { Link } from "react-router-dom";

export function Placeholder({ title }: { title: string }) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
      <h1 className="display text-4xl">{title}</h1>
      <p className="mt-3 text-sm text-text-muted">This page is being built in the next step.</p>
      <Link to="/" className="mt-5 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-accent-ink">
        Back to Home
      </Link>
    </div>
  );
}
