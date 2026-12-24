import { DashPage, DashCard } from "./dash";

export function DashPlaceholder({ title, note }: { title: string; note: string }) {
  return (
    <DashPage title={title}>
      <DashCard>
        <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{note}</p>
      </DashCard>
    </DashPage>
  );
}
