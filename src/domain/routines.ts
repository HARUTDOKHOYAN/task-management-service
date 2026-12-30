/* Routines: repeated work for a project. A missed day or week stays in the history. The next one starts fresh. */
import { addDays, iso, startOfDay, weekStart } from "./dates";
import type { Repeat, Routine, Tick } from "./types";

export const keyOf = (repeat: Repeat, day: Date): string => (repeat === "daily" ? iso(day) : `w${iso(weekStart(day))}`);
export const tickId = (routineId: string, key: string): string => `${routineId}_${key}`;

export type CellState = "done" | "missed" | "open" | "future" | "before";
export type Cell = { key: string; date: Date; state: CellState };

/** "open" = today or this week, not done yet. "before" = the routine did not exist yet. */
function cellOf(r: Routine, ticks: Set<string>, day: Date, now: Date): Cell {
  const key = keyOf(r.repeat, day);
  const current = keyOf(r.repeat, now);
  const first = keyOf(r.repeat, new Date(r.createdAt));
  const state: CellState = ticks.has(tickId(r.id, key))
    ? "done"
    : key === current ? "open" : key > current ? "future" : key < first ? "before" : "missed";
  return { key, date: startOfDay(day), state };
}

export const tickSet = (ticks: Tick[]): Set<string> => new Set(ticks.map((t) => t.id));

/** The current day or week of a routine. */
export const currentCell = (r: Routine, ticks: Set<string>, now: Date): Cell => cellOf(r, ticks, now, now);

/** Monday to Sunday of one week. */
export function weekCells(r: Routine, ticks: Set<string>, monday: Date, now: Date): Cell[] {
  return Array.from({ length: 7 }, (_, i) => cellOf(r, ticks, addDays(monday, i), now));
}

/** The last weeks of a weekly routine, oldest first. */
export function recentWeeks(r: Routine, ticks: Set<string>, now: Date, count: number): Cell[] {
  const monday = weekStart(now);
  return Array.from({ length: count }, (_, i) => cellOf(r, ticks, addDays(monday, -7 * (count - 1 - i)), now));
}

/** How many current routines are done. */
export function routineProgress(routines: Routine[], ticks: Set<string>, now: Date): { done: number; total: number } {
  return { done: routines.filter((r) => currentCell(r, ticks, now).state === "done").length, total: routines.length };
}
