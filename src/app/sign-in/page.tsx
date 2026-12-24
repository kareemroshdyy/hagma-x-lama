import Link from "next/link";
import { SignInForm } from "./SignInForm";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const { denied } = await searchParams;
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5">
      <div className="mb-6 flex justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logos/lockup-on-dark.svg" alt="Hagma x Lama" className="h-10 w-auto" />
      </div>
      <SignInForm denied={!!denied} />
      <Link href="/" className="mt-4 text-center text-xs text-text-muted hover:text-accent">
        ← Back to the public site
      </Link>
    </div>
  );
}
