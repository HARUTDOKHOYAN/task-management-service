/* Project progress and balance: where the open work is, and which project had no work for a long time. */
import { daysBetween } from "./dates";
import type { Data, Project } from "./types";

export const QUIET_DAYS = 7;

export type ProjectStatus = {
  project: Project;
  done: number;
  total: number;
  open: number;
  /** Part of all open tasks, 0 to 1. */
  share: number;
  /** Days since the last finished task or routine. New projects count from their first day. */
  idleDays: number;
  /** Has open work, but nothing was done for a week or more. */
  quiet: boolean;
};

/** The project that waits longest is first. Projects with no open tasks are last. */
export function projectStatuses(data: Pick<Data, "projects" | "tasks" | "routines" | "ticks">, now: Date): ProjectStatus[] {
  const openAll = data.tasks.filter((t) => !t.done).length;
  return data.projects
    .map((project) => {
      const tasks = data.tasks.filter((t) => t.projectId === project.id);
      const routineIds = new Set(data.routines.filter((r) => r.projectId === project.id).map((r) => r.id));
      const stamps = [
        project.createdAt,
        ...tasks.flatMap((t) => (t.doneAt ? [t.doneAt] : [])),
        ...data.ticks.filter((t) => routineIds.has(t.routineId)).map((t) => t.at),
      ];
      const last = Math.max(...stamps.map((s) => Date.parse(s)));
      const done = tasks.filter((t) => t.done).length;
      const open = tasks.length - done;
      const idleDays = Math.max(0, daysBetween(new Date(last), now));
      return { project, done, total: tasks.length, open, share: openAll ? open / openAll : 0, idleDays, quiet: open > 0 && idleDays >= QUIET_DAYS };
    })
    .sort((a, b) => Number(b.open > 0) - Number(a.open > 0) || b.idleDays - a.idleDays || b.open - a.open);
}
