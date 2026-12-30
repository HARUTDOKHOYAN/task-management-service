/* Eisenhower matrix. Pure functions. "now" is always passed in.
   Important = you choose. Urgent = overdue, due today or due tomorrow. */
import { daysBetween, fmtDay, parseISO } from "./dates";
import type { Task } from "./types";

export type Quadrant = "now" | "quick" | "plan" | "later";
export const QUADRANTS: { id: Quadrant; title: string; hint: string }[] = [
  { id: "now", title: "Do now", hint: "Important and urgent" },
  { id: "quick", title: "Do quickly", hint: "Urgent, less important" },
  { id: "plan", title: "Plan it", hint: "Important, not urgent" },
  { id: "later", title: "Later", hint: "Not urgent, less important" },
];
const URGENT_DAYS = 1;

/** Calendar days to the deadline. null = no deadline. */
export const daysLeft = (t: Task, now: Date): number | null => (t.date ? daysBetween(now, parseISO(t.date)) : null);

export function isUrgent(t: Task, now: Date): boolean {
  const days = daysLeft(t, now);
  return days !== null && days <= URGENT_DAYS;
}

export function quadrantOf(t: Task, now: Date): Quadrant {
  if (isUrgent(t, now)) return t.important ? "now" : "quick";
  return t.important ? "plan" : "later";
}

/** Deadline as a time stamp. No time = end of the day. No date = last. */
function dueAt(t: Task): number {
  if (!t.date) return Infinity;
  const d = parseISO(t.date);
  const [h, m] = (t.time ?? "23:59").split(":").map(Number);
  d.setHours(h, m, t.time ? 0 : 59, 0);
  return d.getTime();
}

export const isOverdue = (t: Task, now: Date): boolean => !t.done && dueAt(t) < now.getTime();

/** Earliest deadline first, then the older task. */
export function byDeadline(a: Task, b: Task): number {
  const x = dueAt(a);
  const y = dueAt(b);
  return x === y ? a.createdAt.localeCompare(b.createdAt) : x - y;
}

const ORDER: Quadrant[] = ["now", "quick", "plan", "later"];
/** Open tasks of a list, in matrix order. */
export function sortOpen(tasks: Task[], now: Date): Task[] {
  const rank = (t: Task) => ORDER.indexOf(quadrantOf(t, now));
  return tasks.filter((t) => !t.done).sort((a, b) => rank(a) - rank(b) || byDeadline(a, b));
}

export function matrix(tasks: Task[], now: Date): Record<Quadrant, Task[]> {
  const out: Record<Quadrant, Task[]> = { now: [], quick: [], plan: [], later: [] };
  for (const t of sortOpen(tasks, now)) out[quadrantOf(t, now)].push(t);
  return out;
}

export function dueLabel(t: Task, now: Date): string {
  const days = daysLeft(t, now);
  if (days === null || !t.date) return "";
  const day =
    days === 0 ? "Today" : days === 1 ? "Tomorrow" : days === -1 ? "Yesterday" : days < 0 ? `${-days} days late` : fmtDay(parseISO(t.date));
  return t.time ? `${day} ${t.time}` : day;
}
