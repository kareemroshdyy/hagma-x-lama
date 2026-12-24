/* Two-strand Ramadan string-lights garland, drawn to span the cover width. */
export function StringLights({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 390 120"
      preserveAspectRatio="none"
      className={className}
      style={{ position: "absolute", top: 0, left: 0, width: "100%", height: 108, direction: "ltr" }}
      aria-hidden="true"
    >
      <path d="M-6 -14Q195 18 396 12" fill="none" stroke="#1c3447" strokeWidth="2.5" />
      {STRAND1.map((b, i) => (
        <g key={`a${i}`}>
          <path d={b.hook} fill="#1c3447" />
          <circle cx={b.cx} cy={b.cy} r="7.5" fill={b.fill} />
        </g>
      ))}
      <path d="M-6 20Q195 44 396 -16" fill="none" stroke="#1c3447" strokeWidth="2.5" />
      {STRAND2.map((b, i) => (
        <g key={`b${i}`}>
          <path d={b.hook} fill="#1c3447" />
          <circle cx={b.cx} cy={b.cy} r="7.5" fill={b.fill} />
        </g>
      ))}
    </svg>
  );
}

const C = ["#0a9a48", "#e0392b", "#f9ed32"];
const STRAND1 = [
  { hook: "M12.8 -10.6h7l2.5 11h-12z", cx: 16.3, cy: 5.4 },
  { hook: "M57.5 -4.4h7l2.5 11h-12z", cx: 61.0, cy: 11.6 },
  { hook: "M102.2 0.8h7l2.5 11h-12z", cx: 105.7, cy: 16.8 },
  { hook: "M146.8 5.1h7l2.5 11h-12z", cx: 150.3, cy: 21.1 },
  { hook: "M191.5 8.5h7l2.5 11h-12z", cx: 195.0, cy: 24.5 },
  { hook: "M236.2 10.9h7l2.5 11h-12z", cx: 239.7, cy: 26.9 },
  { hook: "M280.8 12.4h7l2.5 11h-12z", cx: 284.3, cy: 28.4 },
  { hook: "M325.5 12.9h7l2.5 11h-12z", cx: 329.0, cy: 28.9 },
  { hook: "M370.2 12.5h7l2.5 11h-12z", cx: 373.7, cy: 28.5 },
].map((b, i) => ({ ...b, fill: C[i % 3] }));
const STRAND2 = [
  { hook: "M15.6 22.7h7l2.5 11h-12z", cx: 19.1, cy: 38.7 },
  { hook: "M65.9 26.0h7l2.5 11h-12z", cx: 69.4, cy: 42.0 },
  { hook: "M116.1 26.8h7l2.5 11h-12z", cx: 119.6, cy: 42.8 },
  { hook: "M166.4 24.9h7l2.5 11h-12z", cx: 169.9, cy: 40.9 },
  { hook: "M216.6 20.4h7l2.5 11h-12z", cx: 220.1, cy: 36.4 },
  { hook: "M266.9 13.3h7l2.5 11h-12z", cx: 270.4, cy: 29.3 },
  { hook: "M317.1 3.5h7l2.5 11h-12z", cx: 320.6, cy: 19.5 },
  { hook: "M367.4 -8.8h7l2.5 11h-12z", cx: 370.9, cy: 7.2 },
].map((b, i) => ({ ...b, fill: C[(i + 1) % 3] }));
