/* What the API accepts. Each field has a check. Unknown fields are refused. */
import { isISODate, isTime } from "../src/domain/dates";
import type { Col, Data } from "../src/domain/types";

type Check = (v: unknown) => boolean;
const text = (max: number): Check => (v) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const id: Check = (v) => typeof v === "string" && /^[\w-]{1,80}$/.test(v);
const bool: Check = (v) => typeof v === "boolean";
const stamp: Check = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v) && !Number.isNaN(Date.parse(v));
const orNull = (check: Check): Check => (v) => v === null || check(v);
const str = (test: (s: string) => boolean): Check => (v) => typeof v === "string" && test(v);

type Fields = { [K in Col]: Record<keyof Data[K][number], Check> };
const FIELDS: Fields = {
  projects: { id, name: text(120), color: str((s) => /^#[0-9a-f]{6}$/i.test(s)), createdAt: stamp },
  tasks: {
    id, projectId: id, name: text(300), important: bool, date: orNull(str(isISODate)), time: orNull(str(isTime)),
    done: bool, doneAt: orNull(stamp), archivedAt: orNull(stamp), createdAt: stamp,
  },
  steps: { id, taskId: id, name: text(300), done: bool, createdAt: stamp },
  routines: { id, projectId: id, name: text(300), repeat: str((s) => s === "daily" || s === "weekly"), createdAt: stamp },
  ticks: { id, routineId: id, key: str((s) => isISODate(s.replace(/^w/, ""))), at: stamp },
  freeTasks: { id, name: text(300), done: bool, doneAt: orNull(stamp), createdAt: stamp },
};

/** Fields that point to another collection. The other item must exist. */
export const PARENT: Partial<Record<Col, { field: string; col: Col }>> = {
  tasks: { field: "projectId", col: "projects" },
  routines: { field: "projectId", col: "projects" },
  steps: { field: "taskId", col: "tasks" },
  ticks: { field: "routineId", col: "routines" },
};

type Body = Record<string, unknown>;
const isBody = (b: unknown): b is Body => typeof b === "object" && b !== null && !Array.isArray(b);
const known = (col: Col, b: Body) => {
  const checks = FIELDS[col] as Record<string, Check>;
  return Object.entries(b).every(([k, v]) => Object.hasOwn(checks, k) && checks[k](v));
};

export function readItem(col: Col, body: unknown, itemId: string): Body | null {
  if (!isBody(body) || body.id !== itemId || !known(col, body)) return null;
  return Object.keys(FIELDS[col]).every((k) => k in body) ? body : null;
}
export function readPatch(col: Col, body: unknown): Body | null {
  if (!isBody(body) || "id" in body || Object.keys(body).length === 0) return null;
  return known(col, body) ? body : null;
}
