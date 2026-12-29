/** "5m ago" for the past and "in 5m" for the future (scheduled posts), a plain date beyond a day. */
export function timeAgo(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "";
  const at = new Date(iso);
  const d = (now - at.getTime()) / 1000;
  if (Number.isNaN(d)) return "";
  const s = Math.abs(d);
  if (s < 5) return "just now";
  if (s >= 86400) return at.toLocaleDateString();
  const n = s < 60 ? `${Math.floor(s)}s` : s < 3600 ? `${Math.floor(s / 60)}m` : `${Math.floor(s / 3600)}h`;
  return d < 0 ? `in ${n}` : `${n} ago`;
}

/** A date for an `<input type="datetime-local">`, in the viewer's own time zone. */
export function localInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * When a post dropped on a calendar day should go out: its own hour, or for today, if that hour has passed,
 * the next full hour that is at least ten minutes away. Null when the day is over.
 */
export function dropTime(day: Date, hour: number, minute: number, now = new Date()): Date | null {
  const at = (h: number, m: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
  const wanted = at(hour, minute);
  if (wanted.getTime() > now.getTime()) return wanted;
  if (day.toDateString() !== now.toDateString()) return null;
  const next = at(now.getHours() + (now.getMinutes() > 50 ? 2 : 1), 0);
  return next.toDateString() === day.toDateString() ? next : null;
}
