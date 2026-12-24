import type { ReactNode } from "react";

/** The TEDxGUC-style rotating circular seal, in Hagma x Lama colours.
 *  A filled orange disc with brand text rotating around the rim; `children`
 *  sit in the centre (e.g. the live match). */
export function Seal({ children, className = "" }: { children?: ReactNode; className?: string }) {
  const ring =
    "لعب زمان يجمعنا • HAGMA × LAMA • VOLUME 2 • بعد التراويح • SINCE 2027 • ";
  return (
    <div className={`relative aspect-square ${className}`}>
      {/* filled disc */}
      <div className="absolute inset-[6%] rounded-full" style={{ background: "var(--accent)" }} />
      {/* rotating rim text */}
      <svg viewBox="0 0 300 300" className="seal-rotate absolute inset-0 h-full w-full" style={{ color: "var(--accent-ink)" }} aria-hidden>
        <defs>
          <path id="seal-rim" d="M150,150 m-116,0 a116,116 0 1,1 232,0 a116,116 0 1,1 -232,0" />
        </defs>
        <text fontSize="13.5" fontWeight={700} letterSpacing="1.5" fill="currentColor">
          <textPath href="#seal-rim" startOffset="0">{ring + ring}</textPath>
        </text>
      </svg>
      {/* centre content */}
      <div className="absolute inset-[16%] flex items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}
