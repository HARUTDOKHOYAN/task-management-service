export type Project = { id: string; name: string; color: string; createdAt: string };

/** Main task. Urgent is never stored: it comes from the deadline. */
export type Task = {
  id: string;
  projectId: string;
  name: string;
  important: boolean;
  date: string | null; // "YYYY-MM-DD"
  time: string | null; // "HH:MM"; null = end of day
  done: boolean;
  doneAt: string | null;
  archivedAt: string | null;
  createdAt: string;
};

/** Small task inside a main task. */
export type Step = { id: string; taskId: string; name: string; done: boolean; createdAt: string };

export type Repeat = "daily" | "weekly";
/** Repeated work for a project. "weekly" = once a week, on any day (Monday to Sunday). */
export type Routine = { id: string; projectId: string; name: string; repeat: Repeat; createdAt: string };

/** One finished routine. The key is the day ("2026-12-30") or the week ("w2026-12-28"). */
export type Tick = { id: string; routineId: string; key: string; at: string };

export type FreeTask = { id: string; name: string; done: boolean; doneAt: string | null; createdAt: string };

export type Data = {
  projects: Project[];
  tasks: Task[];
  steps: Step[];
  routines: Routine[];
  ticks: Tick[];
  freeTasks: FreeTask[];
};
export type Col = keyof Data;
export const COLS: Col[] = ["projects", "tasks", "steps", "routines", "ticks", "freeTasks"];

/* Never red: red means "do now". */
export const COLORS = [
  { label: "Blue", hex: "#2f6fde" },
  { label: "Purple", hex: "#8b5cc7" },
  { label: "Teal", hex: "#1d8a99" },
  { label: "Green", hex: "#2e8b57" },
  { label: "Lime", hex: "#6b8e23" },
  { label: "Orange", hex: "#c2650a" },
  { label: "Magenta", hex: "#b04a8f" },
  { label: "Yellow", hex: "#a07800" },
  { label: "Gray", hex: "#6b7280" },
] as const;
