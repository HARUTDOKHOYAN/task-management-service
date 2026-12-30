import { describe, expect, it } from "vitest";
import { readItem, readPatch } from "./schema";

const stamp = "2026-12-30T10:00:00.000Z";
const task = { id: "t1", projectId: "p1", name: "A", important: false, date: "2026-12-30", time: null, done: false, doneAt: null, archivedAt: null, createdAt: stamp };

describe("schema", () => {
  it("accepts a good task", () => expect(readItem("tasks", task, "t1")).toEqual(task));
  it("refuses bad dates, times, names, ids and missing fields", () => {
    for (const bad of [{ date: "banana" }, { date: "2026-02-30" }, { time: "25:00" }, { name: " " }, { id: "other" }, { extra: 1 }])
      expect(readItem("tasks", { ...task, ...bad }, "t1")).toBeNull();
    const { important: _, ...missing } = task;
    expect(readItem("tasks", missing, "t1")).toBeNull();
    expect(readItem("tasks", null, "t1")).toBeNull();
  });
  it("a patch may hold a few fields, but never the id or an operator", () => {
    expect(readPatch("tasks", { done: true, doneAt: stamp })).not.toBeNull();
    for (const bad of [{}, { id: "x" }, { $set: 1 }, { done: "yes" }, { constructor: 1 }, []]) expect(readPatch("tasks", bad)).toBeNull();
  });
});
