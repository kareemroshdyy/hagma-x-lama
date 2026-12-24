/** A simple kit jersey, tinted per team — the team's identity mark, shown
 *  next to the team name everywhere (and in fantasy / on player cards). */
export function Jersey({
  primary,
  secondary,
  number,
  size = 48,
  outline = false,
}: {
  primary: string;
  secondary: string;
  number?: number | string;
  size?: number;
  outline?: boolean;
}) {
  const stroke = outline ? "var(--ink)" : "none";
  const sw = outline ? 2.4 : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden
      style={{ display: "block", overflow: "visible" }}>
      <g stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
        {/* sleeves */}
        <path d="M12 16 L2 26 L9 34 L16 28 Z" fill={secondary} />
        <path d="M52 16 L62 26 L55 34 L48 28 Z" fill={secondary} />
        {/* body */}
        <path d="M22 12 q10 6 20 0 l10 9 -7 9 -5 -4 V54 H24 V26 l-5 4 -7 -9 Z" fill={primary} />
        {/* collar */}
        <path d="M26 12 q6 5 12 0 l-2 6 q-4 2 -8 0 Z" fill={secondary} />
      </g>
      {number != null && (
        <text x="32" y="44" textAnchor="middle" fontSize="18" fontWeight="900"
          fill="#fffef2" stroke="rgba(0,0,0,.25)" strokeWidth="0.5"
          style={{ fontFamily: "var(--font-sans)" }}>
          {number}
        </text>
      )}
    </svg>
  );
}
