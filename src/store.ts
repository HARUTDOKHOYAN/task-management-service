import { create } from "zustand";
import { currentCell, tickId, tickSet } from "./domain/routines";
import { COLS, type Col, type Data, type Repeat, type Routine, type Step, type Task } from "./domain/types";

type Item<C extends Col> = Data[C][number];
type FlagState = { id: number; text: string; undo?: () => void } | null;
type Dialog =
  | { kind: "task"; taskId?: string; projectId?: string }
  | { kind: "project"; projectId?: string }
  | { kind: "deleteProject"; projectId: string }
  | null;
export type TaskInput = Pick<Task, "projectId" | "name" | "important" | "date" | "time">;

type State = {
  status: "loading" | "ready" | "error";
  now: Date;
  data: Data;
  flag: FlagState;
  dialog: Dialog;
  load: () => Promise<void>;
  /** Move the clock and get changes from other devices. */
  sync: () => Promise<void>;
  open: (dialog: Dialog) => void;
  showFlag: (text: string, undo?: () => void) => void;
  hideFlag: () => void;
  addProject: (name: string, color: string) => string;
  editProject: (id: string, name: string, color: string) => void;
  deleteProject: (id: string) => void;
  addTask: (input: TaskInput) => void;
  editTask: (id: string, input: Partial<TaskInput>) => void;
  setDone: (id: string, done: boolean) => void;
  deleteTask: (id: string) => void;
  archiveTasks: (ids: string[]) => void;
  restoreTask: (id: string) => void;
  addStep: (taskId: string, name: string) => void;
  toggleStep: (step: Step) => void;
  deleteStep: (step: Step) => void;
  addRoutine: (projectId: string, name: string, repeat: Repeat) => void;
  renameRoutine: (id: string, name: string) => void;
  deleteRoutine: (id: string) => void;
  /** Check or uncheck a routine. No key = today or this week. */
  toggleRoutine: (routine: Routine, key?: string) => void;
  addFree: (name: string) => void;
  finishFree: (id: string) => void;
  deleteFree: (id: string) => void;
};

const EMPTY: Data = { projects: [], tasks: [], steps: [], routines: [], ticks: [], freeTasks: [] };
const newId = () => crypto.getRandomValues(new Uint32Array(3)).reduce((s, n) => s + n.toString(36), "");
const stamp = () => new Date().toISOString();

async function call(url: string, method = "GET", body?: unknown): Promise<Response> {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!res.ok) throw new Error(`${method} ${url}: ${res.status}`);
  return res;
}

export const useStore = create<State>((set, get) => {
  const put = <C extends Col>(c: C, change: (list: Item<C>[]) => Item<C>[]) =>
    set((s) => ({ data: { ...s.data, [c]: change(s.data[c] as Item<C>[]) } }));

  /* Saves run one after another, so an Undo never arrives before the change it undoes. */
  let queue: Promise<void> = Promise.resolve();
  let waiting = 0;
  let changes = 0;
  let failed = false;
  const save = (url: string, method: string, body?: unknown) => {
    waiting += 1;
    changes += 1;
    queue = queue
      .then(() => call(url, method, body))
      .then(() => undefined, () => { failed = true; })
      .then(() => {
        waiting -= 1;
        if (!failed || waiting > 0) return;
        failed = false;
        get().showFlag("Could not save. The list now shows the saved version.");
        refresh().catch(() => set({ status: "error" })); // no connection: say so, do not show unsaved data
      });
  };

  /** Take the server's version. Skipped while saves are on the way, so your last click is never lost. */
  const refresh = async () => {
    if (waiting > 0) return;
    const before = changes;
    const data = (await (await call("/api/data")).json()) as Data;
    if (before !== changes) return;
    for (const c of COLS) data[c].sort((a, b) => ("createdAt" in a && "createdAt" in b ? a.createdAt.localeCompare(b.createdAt) : 0));
    set({ data, status: "ready", now: new Date() });
  };

  const add = <C extends Col>(c: C, item: Item<C>) => {
    put(c, (list) => [...list.filter((x) => x.id !== item.id), item]);
    save(`/api/${c}/${item.id}`, "PUT", item);
  };
  const patch = <C extends Col>(c: C, id: string, fields: Partial<Item<C>>) => {
    put(c, (list) => list.map((x) => (x.id === id ? { ...x, ...fields } : x)));
    save(`/api/${c}/${id}`, "PATCH", fields);
  };
  const drop = (c: Col, id: string) => {
    put(c, (list) => list.filter((x) => x.id !== id));
    save(`/api/${c}/${id}`, "DELETE");
  };
  const find = <C extends Col>(c: C, id: string) => (get().data[c] as Item<C>[]).find((x) => x.id === id);

  return {
    status: "loading",
    now: new Date(),
    data: EMPTY,
    flag: null,
    dialog: null,

    load: async () => {
      set({ status: "loading" });
      await refresh().catch(() => set({ status: "error" }));
    },
    sync: async () => {
      set({ now: new Date() });
      if (get().status === "ready") await refresh().catch(() => undefined); // offline: keep what is on the screen
    },
    open: (dialog) => set({ dialog }),
    showFlag: (text, undo) => set((s) => ({ flag: { id: (s.flag?.id ?? 0) + 1, text, undo } })),
    hideFlag: () => set({ flag: null }),

    addProject: (name, color) => {
      const id = newId();
      add("projects", { id, name, color, createdAt: stamp() });
      return id;
    },
    editProject: (id, name, color) => patch("projects", id, { name, color }),
    deleteProject: (id) => {
      const { tasks, routines, steps, ticks } = get().data;
      const taskIds = new Set(tasks.filter((t) => t.projectId === id).map((t) => t.id));
      const routineIds = new Set(routines.filter((r) => r.projectId === id).map((r) => r.id));
      set((s) => ({ data: { ...s.data,
        tasks: tasks.filter((t) => !taskIds.has(t.id)), routines: routines.filter((r) => !routineIds.has(r.id)),
        steps: steps.filter((x) => !taskIds.has(x.taskId)), ticks: ticks.filter((x) => !routineIds.has(x.routineId)) } }));
      drop("projects", id);
      get().showFlag("Project deleted");
    },

    addTask: (input) => {
      add("tasks", { ...input, id: newId(), done: false, doneAt: null, archivedAt: null, createdAt: stamp() });
      get().showFlag(`Task added: ${input.name}`);
    },
    editTask: (id, input) => patch("tasks", id, input),
    setDone: (id, done) => {
      const task = find("tasks", id);
      if (!task) return;
      patch("tasks", id, { done, doneAt: done ? stamp() : null });
      if (done) get().showFlag(`Done: ${task.name}`, () => get().setDone(id, false));
    },
    deleteTask: (id) => {
      const task = find("tasks", id);
      if (!task) return;
      const steps = get().data.steps.filter((s) => s.taskId === id);
      put("steps", (list) => list.filter((s) => s.taskId !== id));
      drop("tasks", id);
      get().showFlag(`Deleted: ${task.name}`, () => {
        add("tasks", task);
        for (const s of steps) add("steps", s);
      });
    },
    archiveTasks: (ids) => {
      const at = stamp();
      for (const id of ids) patch("tasks", id, { archivedAt: at });
      get().showFlag(ids.length === 1 ? "Task archived" : `${ids.length} tasks archived`, () => {
        for (const id of ids) patch("tasks", id, { archivedAt: null });
      });
    },
    restoreTask: (id) => {
      patch("tasks", id, { archivedAt: null });
      get().showFlag("Task is back in its project");
    },

    addStep: (taskId, name) => add("steps", { id: newId(), taskId, name, done: false, createdAt: stamp() }),
    toggleStep: (step) => patch("steps", step.id, { done: !step.done }),
    deleteStep: (step) => {
      drop("steps", step.id);
      get().showFlag(`Deleted: ${step.name}`, () => add("steps", step));
    },

    addRoutine: (projectId, name, repeat) => add("routines", { id: newId(), projectId, name, repeat, createdAt: stamp() }),
    renameRoutine: (id, name) => patch("routines", id, { name }),
    deleteRoutine: (id) => {
      const routine = find("routines", id);
      if (!routine) return;
      const ticks = get().data.ticks.filter((t) => t.routineId === id);
      put("ticks", (list) => list.filter((t) => t.routineId !== id));
      drop("routines", id);
      get().showFlag(`Deleted: ${routine.name}`, () => {
        add("routines", routine);
        for (const t of ticks) add("ticks", t);
      });
    },
    toggleRoutine: (routine, wanted) => {
      set({ now: new Date() });
      const ticks = tickSet(get().data.ticks);
      const key = wanted ?? currentCell(routine, ticks, new Date()).key;
      const id = tickId(routine.id, key);
      if (ticks.has(id)) drop("ticks", id);
      else add("ticks", { id, routineId: routine.id, key, at: stamp() });
    },

    addFree: (name) => add("freeTasks", { id: newId(), name, done: false, doneAt: null, createdAt: stamp() }),
    finishFree: (id) => {
      const task = find("freeTasks", id);
      patch("freeTasks", id, { done: true, doneAt: stamp() });
      get().showFlag(`Done: ${task?.name ?? ""}`, () => patch("freeTasks", id, { done: false, doneAt: null }));
    },
    deleteFree: (id) => {
      const task = find("freeTasks", id);
      if (!task) return;
      drop("freeTasks", id);
      get().showFlag(`Deleted: ${task.name}`, () => add("freeTasks", task));
    },
  };
});
