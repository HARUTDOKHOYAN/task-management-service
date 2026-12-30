import { describe, expect, it } from "vitest";
import { projectStatuses } from "./balance";
import { daysBetween, fmtLong, isISODate, isTime, weekStart, iso } from "./dates";
import { dueLabel, isOverdue, isUrgent, matrix, quadrantOf, sortOpen } from "./matrix";
import { currentCell, keyOf, recentWeeks, routineProgress, tickId, tickSet, weekCells } from "./routines";
import type { Routine, Task, Tick } from "./types";

const now = new Date(2026, 11, 30, 13, 0); // Wednesday
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 10).toISOString();
const task = (p: Partial<Task> = {}): Task => ({
  id: "t", projectId: "p", name: "Task", important: false, date: null, time: null,
  done: false, doneAt: null, archivedAt: null, createdAt: at(2026, 12, 1), ...p,
});
const routine = (p: Partial<Routine> = {}): Routine => ({ id: "r", projectId: "p", name: "R", repeat: "daily", createdAt: at(2026, 12, 29), ...p });
const tick = (routineId: string, key: string, stamp = at(2026, 12, 30)): Tick => ({ id: tickId(routineId, key), routineId, key, at: stamp });

describe("dates", () => {
  it("week starts on Monday, also from Sunday and across the year", () => {
    expect(iso(weekStart(now))).toBe("2026-12-28");
    expect(iso(weekStart(new Date(2027, 0, 3)))).toBe("2026-12-28");
    expect(iso(weekStart(new Date(2026, 11, 28)))).toBe("2026-12-28");
  });
  it("checks dates and times", () => {
    expect(["2026-12-30", "2026-02-30", "banana", "2026-1-1"].map(isISODate)).toEqual([true, false, false, false]);
    expect(["09:05", "23:59", "24:00", "9:05"].map(isTime)).toEqual([true, true, false, false]);
  });
  it("counts calendar days", () => {
    expect(daysBetween(new Date(2026, 11, 30, 23, 59), new Date(2026, 11, 31, 0, 1))).toBe(1);
    expect(fmtLong(now)).toContain("30 December");
  });
});

describe("matrix", () => {
  it("urgent = overdue, today or tomorrow", () => {
    expect(["2026-12-20", "2026-12-30", "2026-12-31", "2027-01-01"].map((date) => isUrgent(task({ date }), now))).toEqual([true, true, true, false]);
    expect(isUrgent(task(), now)).toBe(false);
  });
  it("puts a task in one of four boxes", () => {
    expect(quadrantOf(task({ important: true, date: "2026-12-30" }), now)).toBe("now");
    expect(quadrantOf(task({ date: "2026-12-30" }), now)).toBe("quick");
    expect(quadrantOf(task({ important: true }), now)).toBe("plan");
    expect(quadrantOf(task(), now)).toBe("later");
  });
  it("moves to urgent when the day changes", () => {
    const t = task({ important: true, date: "2027-01-01" });
    expect(quadrantOf(t, now)).toBe("plan");
    expect(quadrantOf(t, new Date(2026, 11, 31, 0, 1))).toBe("now");
  });
  it("overdue needs a deadline in the past and an open task", () => {
    expect(isOverdue(task({ date: "2026-12-30", time: "12:00" }), now)).toBe(true);
    expect(isOverdue(task({ date: "2026-12-30" }), now)).toBe(false);
    expect(isOverdue(task(), now)).toBe(false);
    expect(isOverdue(task({ date: "2026-12-01", done: true }), now)).toBe(false);
  });
  it("sorts by box, deadline, then age, and leaves done tasks out", () => {
    const list = [
      task({ id: "later" }), task({ id: "plan", important: true }), task({ id: "quick", date: "2026-12-30" }),
      task({ id: "now-end", important: true, date: "2026-12-30" }), task({ id: "now-early", important: true, date: "2026-12-30", time: "09:00" }),
      task({ id: "later-old", createdAt: at(2026, 11, 1) }), task({ id: "done", done: true }),
    ];
    expect(sortOpen(list, now).map((t) => t.id)).toEqual(["now-early", "now-end", "quick", "plan", "later-old", "later"]);
    expect(matrix(list, now).now).toHaveLength(2);
    expect(matrix(list, now).later).toHaveLength(2);
  });
  it("writes the deadline in words", () => {
    const label = (date: string | null, time: string | null = null) => dueLabel(task({ date, time }), now);
    expect(label(null)).toBe("");
    expect(label("2026-12-30", "14:00")).toBe("Today 14:00");
    expect(label("2026-12-31")).toBe("Tomorrow");
    expect(label("2026-12-29")).toBe("Yesterday");
    expect(label("2026-12-25")).toBe("5 days late");
    expect(label("2027-01-04")).toMatch(/4 Jan/);
  });
});

describe("routines", () => {
  it("daily: done, missed, open and future days", () => {
    const r = routine({ createdAt: at(2026, 12, 28) });
    const cells = weekCells(r, tickSet([tick("r", "2026-12-28")]), weekStart(now), now);
    expect(cells.map((c) => c.state)).toEqual(["done", "missed", "open", "future", "future", "future", "future"]);
  });
  it("days before the routine existed are not missed", () => {
    expect(weekCells(routine(), new Set(), weekStart(now), now)[0].state).toBe("before");
  });
  it("starts fresh the next day", () => {
    const ticks = tickSet([tick("r", "2026-12-30")]);
    expect(currentCell(routine(), ticks, now).state).toBe("done");
    expect(currentCell(routine(), ticks, new Date(2026, 11, 31, 0, 1)).state).toBe("open");
  });
  it("weekly: one check counts for the whole week", () => {
    const r = routine({ repeat: "weekly", createdAt: at(2026, 12, 8) });
    const ticks = tickSet([tick("r", keyOf("weekly", new Date(2026, 11, 28)))]);
    expect(currentCell(r, ticks, new Date(2027, 0, 3)).state).toBe("done");
    expect(currentCell(r, ticks, new Date(2027, 0, 4)).state).toBe("open");
    expect(recentWeeks(r, ticks, now, 5).map((c) => c.state)).toEqual(["before", "missed", "missed", "missed", "done"]);
  });
  it("a daily and a weekly check on Monday are different", () => {
    const monday = new Date(2026, 11, 28);
    expect(keyOf("daily", monday)).not.toBe(keyOf("weekly", monday));
  });
  it("counts progress", () => {
    const list = [routine(), routine({ id: "r2" })];
    expect(routineProgress(list, tickSet([tick("r", "2026-12-30")]), now)).toEqual({ done: 1, total: 2 });
  });
});

describe("balance", () => {
  const project = (id: string, createdAt = at(2026, 12, 1)) => ({ id, name: id, color: "#000000", createdAt });
  it("counts progress, share and days without work", () => {
    const out = projectStatuses({
      projects: [project("a"), project("b"), project("empty"), project("c")],
      tasks: [
        task({ id: "1", projectId: "a" }), task({ id: "2", projectId: "a", done: true, doneAt: at(2026, 12, 28) }),
        task({ id: "3", projectId: "b" }), task({ id: "4", projectId: "b" }), task({ id: "5", projectId: "c" }),
      ],
      routines: [routine({ projectId: "c" })],
      ticks: [tick("r", "2026-12-28", at(2026, 12, 28))],
    }, now);
    expect(out.map((s) => s.project.id)).toEqual(["b", "a", "c", "empty"]);
    expect(out[0]).toMatchObject({ open: 2, share: 0.5, idleDays: 29, quiet: true });
    expect(out[1]).toMatchObject({ done: 1, total: 2, idleDays: 2, quiet: false });
    expect(out[3]).toMatchObject({ quiet: false, share: 0 });
  });
  it("works with no tasks, and puts more open work first on a tie", () => {
    expect(projectStatuses({ projects: [project("a")], tasks: [], routines: [], ticks: [] }, now)[0].share).toBe(0);
    const tie = projectStatuses({ projects: [project("a"), project("b")], tasks: [task({ projectId: "a" }), task({ projectId: "b" }), task({ projectId: "b" })], routines: [], ticks: [] }, now);
    expect(tie[0].project.id).toBe("b");
  });
});
