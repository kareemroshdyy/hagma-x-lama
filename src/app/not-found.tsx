import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
      <p className="text-5xl font-black text-text-faint tnum">404</p>
      <h1 className="mt-3 text-lg font-bold">Page not found</h1>
      <p className="mt-1 text-sm text-text-muted">
        That page has gone off the pitch.
      </p>
      <Link
        href="/"
        className="mt-4 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink"
      >
        Back to Home
      </Link>
    </div>
  );
}
