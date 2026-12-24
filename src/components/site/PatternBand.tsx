import { asset } from "@/lib/asset";

type Pat = "sky" | "orange" | "mustard" | "cream" | "navy";

/** Decorative khayameya pattern strip (footballs + stars), as the new-look
 *  inner screens close with above the bottom bar. Never behind text. */
export function PatternBand({ pattern = "sky" }: { pattern?: Pat }) {
  return (
    <div style={{ background: "var(--navy)" }}>
      <div
        aria-hidden
        style={{
          height: 92,
          borderTop: "3px solid var(--ink)",
          borderBottom: "3px solid var(--ink)",
          background: `url(${asset(`brand/graphics/pattern-${pattern}.svg`)}) center / 132px 132px`,
        }}
      />
    </div>
  );
}
