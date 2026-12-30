import { useState } from "react";
import { QUADRANTS, quadrantOf } from "../domain/matrix";
import { useStore } from "../store";
import { Steps } from "./Tasks";
import { Icon, Modal } from "./ui";

export function TaskDialog({ taskId, projectId }: { taskId?: string; projectId?: string }) {
  const { data, now, addTask, editTask, deleteTask, open } = useStore();
  const task = data.tasks.find((t) => t.id === taskId);
  const [name, setName] = useState(task?.name ?? "");
  const [project, setProject] = useState(task?.projectId ?? projectId ?? data.projects[0]?.id ?? "");
  const [important, setImportant] = useState(task?.important ?? false);
  const [date, setDate] = useState(task?.date ?? "");
  const [time, setTime] = useState(task?.time ?? "");
  const [error, setError] = useState(false);
  const close = () => open(null);
  if (taskId && !task) return null; // deleted on another device

  const input = { projectId: project, name: name.trim(), important, date: date || null, time: date && time ? time : null };
  const box = QUADRANTS.find((q) => q.id === quadrantOf({ ...input, id: "", done: false, doneAt: null, archivedAt: null, createdAt: "" }, now));
  const submit = () => {
    if (!input.name) return setError(true);
    if (task) {
      // Send only what changed, so a change from another device is kept.
      const changed = Object.fromEntries(Object.entries(input).filter(([k, v]) => task[k as keyof typeof input] !== v));
      if (Object.keys(changed).length) editTask(task.id, changed);
    } else addTask(input);
    close();
  };

  return (
    <Modal
      title={task ? "Task" : "New task"} submit={task ? "Save" : "Add task"} onSubmit={submit} onClose={close}
      extra={task && <button className="btn btn-text-danger" type="button" onClick={() => { deleteTask(task.id); close(); }}><Icon name="trash" />Delete</button>}
    >
      <form className="fields" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <div className="field">
          <label htmlFor="t-name">Task name</label>
          <input id="t-name" className="input" type="text" maxLength={300} autoFocus={!task} value={name} aria-invalid={error} aria-describedby="t-name-err" onChange={(e) => { setName(e.target.value); setError(false); }} />
          <span id="t-name-err" className="error">{error && "Write a task name."}</span>
        </div>
        <div className="field">
          <label htmlFor="t-project">Project</label>
          <select id="t-project" className="input" value={project} onChange={(e) => setProject(e.target.value)}>
            {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="field-pair">
          <div className="field">
            <label htmlFor="t-date">Deadline</label>
            <input id="t-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="t-time">Time</label>
            <input id="t-time" className="input" type="time" value={time} disabled={!date} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
        <label className="toggle"><input type="checkbox" checked={important} onChange={(e) => setImportant(e.target.checked)} />Important</label>
        <p className={`where where-${box?.id}`}>Goes to <strong>{box?.title}</strong>. {box?.hint}.</p>
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
      {task && <section className="modal-steps"><h3>Small tasks</h3><Steps task={task} /></section>}
    </Modal>
  );
}
