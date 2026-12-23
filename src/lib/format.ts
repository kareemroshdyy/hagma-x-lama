// Small formatting helpers shared across the public site.

export function kickoffTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function kickoffDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function dayKey(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export function isSameDay(iso: string, ref: Date = new Date()): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const abs = Math.abs(diff);
  const mins = Math.round(abs / 60000);
  const hrs = Math.round(mins / 60);
  const days = Math.round(hrs / 24);
  const future = diff < 0;
  let out: string;
  if (mins < 1) out = "just now";
  else if (mins < 60) out = `${mins} min`;
  else if (hrs < 24) out = `${hrs} hr`;
  else out = `${days} day${days === 1 ? "" : "s"}`;
  if (out === "just now") return out;
  return future ? `in ${out}` : `${out} ago`;
}

export function eventTypeLabel(type: string): string {
  const map: Record<string, string> = {
    goal: "Goal",
    yellow_card: "Yellow card",
    red_card: "Red card",
    second_yellow: "Second yellow",
    penalty_missed: "Penalty missed",
    penalty_saved: "Penalty saved",
  };
  return map[type] ?? type;
}

export function goalKindLabel(kind: string | null): string {
  if (!kind || kind === "open_play") return "";
  const map: Record<string, string> = {
    penalty: "pen.",
    free_kick: "free kick",
    own_goal: "o.g.",
  };
  return map[kind] ?? "";
}
