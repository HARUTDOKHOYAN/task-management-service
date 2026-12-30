import { dueLabel, isOverdue } from "../domain/matrix";
import type { Project, Task } from "../domain/types";
import { useStore } from "../store";
import { Check, Icon, QuickAdd } from "./ui";

/** Small tasks inside a main task. */
export function Steps({ task }: { task: Task }) {
  const all = useStore((s) => s.data.steps);
  const { addStep, toggleStep, deleteStep } = useStore();
  const steps = all.filter((s) => s.taskId === task.id);
  return (
    <div className="steps">
      {steps.map((s) => (
        <div className={`step${s.done ? " is-done" : ""}`} key={s.id}>
          <Check checked={s.done} label={`Small task: ${s.name}`} onChange={() => toggleStep(s)} />
          <span className="name">{s.name}</span>
          <button className="icon-btn quiet" type="button" aria-label={`Delete small task: ${s.name}`} onClick={() => deleteStep(s)}><Icon name="close" /></button>
        </div>
      ))}
      <QuickAdd label={`Add a small task to ${task.name}`} placeholder="Add a small task" onAdd={(name) => addStep(task.id, name)} />
    </div>
  );
}

/** One main task. With `project`, it also shows where the task belongs. */
export function TaskRow({ task, project, now }: { task: Task; project?: Project; now: Date }) {
  const steps = useStore((s) => s.data.steps).filter((s) => s.taskId === task.id);
  const { setDone, editTask, open } = useStore();
  const due = task.done ? "" : dueLabel(task, now);
  return (
    <div className={`row${task.done ? " is-done" : ""}`}>
      <Check checked={task.done} label={`Done: ${task.name}`} onChange={() => setDone(task.id, !task.done)} />
      <button className="row-open" type="button" onClick={() => open({ kind: "task", taskId: task.id })}>
        <span className="name">{task.name}</span>
        <span className="row-meta">
          {project && <span className="row-project"><i className="dot" style={{ background: project.color }} />{project.name}</span>}
          {due && <span className={isOverdue(task, now) ? "late" : ""}>{isOverdue(task, now) ? `Overdue: ${due}` : due}</span>}
          {steps.length > 0 && <span>{steps.filter((s) => s.done).length}/{steps.length} small tasks</span>}
        </span>
      </button>
      {!task.done && (
        <button
          className={`icon-btn star${task.important ? " is-on" : ""}`} type="button" aria-pressed={task.important}
          aria-label={`Important: ${task.name}`} title={task.important ? "Important" : "Mark as important"}
          onClick={() => editTask(task.id, { important: !task.important })}
        >
          <Icon name="star" fill={task.important} />
        </button>
      )}
    </div>
  );
}
