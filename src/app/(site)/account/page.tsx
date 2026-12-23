import { Card } from "@/components/ui";

export default function AccountPage() {
  return (
    <div className="space-y-4">
      <h1 className="px-1 pt-1 text-xl font-bold">Account</h1>
      <Card className="p-5 text-center">
        <p className="text-sm font-medium text-text">Sign-in is coming next</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-text-muted">
          Fans will sign in with any email address or a Google account to follow
          teams, save predictions and vote for the player of the match. This is
          wired up in the next build once Supabase auth is connected.
        </p>
        <div className="mt-4 flex justify-center gap-2 opacity-60">
          <span className="rounded-lg border border-border px-4 py-2 text-sm font-semibold">
            Continue with email
          </span>
          <span className="rounded-lg border border-border px-4 py-2 text-sm font-semibold">
            Continue with Google
          </span>
        </div>
      </Card>
    </div>
  );
}
