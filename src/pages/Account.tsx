import { Link } from "react-router-dom";
import { Card } from "@/components/ui";
import { PageShell } from "@/components/site/PageShell";

export default function Account() {
  return (
    <PageShell color="mustard" width="reading" title="Account">
      <Card className="p-5 text-center">
        <span className="rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide"
          style={{ background: "var(--mustard)", color: "var(--ink)", border: "2px solid var(--ink)" }}>
          Coming soon
        </span>
        <p className="mt-3 text-sm font-bold">Fan accounts</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-text-muted">
          Fans will sign in with any email or Google to follow teams, save predictions and vote
          for the player of the match.
        </p>
      </Card>
      <Card className="p-5 text-center">
        <p className="text-sm font-medium">Match official or organizer?</p>
        <Link to="/sign-in" className="mt-3 inline-block rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-accent-ink">
          Staff sign-in
        </Link>
      </Card>
    </PageShell>
  );
}
