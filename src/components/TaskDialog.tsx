import { useRef, useState } from "react";
import { fmtMinutes } from "../domain/format";
import { infoOf } from "../domain/priority";
import { AREAS, AREA_LABEL, DEFAULT_SIZE, LEVEL_LABEL, SIZES, type Area, type Size, type Task } from "../domain/types";
import { readArea } from "../area";
import { useStore } from "../store";
import { Modal } from "./Modal";
import { Lozenge } from "./ui";

export function TaskDialog({ projectId, taskId, date: startDate }: { projectId?: string; taskId?: string; date?: string }) {
  const { projects, tasks, now, addTask, updateTask, deleteTask, closeDialogs } = useStore();
  const editing = tasks.find((t) => t.id === taskId);
  const [name, setName] = useState(editing?.name ?? "");
  // The task has no area of its own: it follows its project. The area only narrows the project list.
  const startProject = projects.find((p) => p.id === (editing?.projectId ?? projectId));
  const [area, setArea] = useState<Area>(() => startProject?.area ?? readArea());
  const [project, setProject] = useState(() => startProject?.id ?? projects.find((p) => p.area === area)?.id ?? "");
  const inArea = projects.filter((p) => p.area === area);
  const chooseArea = (a: Area) => {
    setArea(a);
    setProject(projects.find((p) => p.area === a)?.id ?? "");
    setProjectErr(false);
  };
  const [date, setDate] = useState(editing?.date ?? startDate ?? "");
  const [time, setTime] = useState(editing?.time ?? "");
  const [size, setSize] = useState<Size>(editing?.size ?? DEFAULT_SIZE);
  const [pinned, setPinned] = useState(editing?.pinned ?? false);
  const [nameErr, setNameErr] = useState(false);
  const [projectErr, setProjectErr] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const projectRef = useRef<HTMLSelectElement>(null);

  const draft: Task = {
    id: "draft", projectId: project, name, date: date || null, time: date && time ? time : null,
    size, pinned, done: false, doneAt: null, archivedAt: null, createdAt: "", updatedAt: "",
  };
  const x = infoOf(draft, projects, now);
  const why = pinned ? "It is pinned." : !x.due ? "It has no deadline."
    : x.due.days < 0 ? "The deadline has passed." : x.due.days === 0 ? "The deadline is today."
    : x.due.days === 1 ? "The deadline is tomorrow."
    : `The deadline is in ${x.due.days} days${x.due.fromProject ? " (project deadline)." : "."}`;

  const submit = () => {
    if (!name.trim()) { setNameErr(true); nameRef.current?.focus(); return; }
    if (!project) { setProjectErr(true); projectRef.current?.focus(); return; }
    const input = { projectId: project, name: name.trim(), date: draft.date, time: draft.time, size, pinned };
    if (editing) updateTask(editing.id, input);
    else addTask(input);
    closeDialogs();
  };

  const remove = editing && (
    <button className="btn btn--subtle btn--danger-text" type="button" onClick={() => { deleteTask(editing.id); closeDialogs(); }}>
      Delete task
    </button>
  );

  return (
    <Modal
      id="taskDialog"
      title={editing ? "Edit task" : "Create task"}
      submitLabel={editing ? "Save" : "Create"}
      onClose={closeDialogs}
      onSubmit={submit}
      footerStart={remove}
    >
      <p className="muted" style={{ margin: 0 }}>Fields marked with <span className="req">*</span> are required.</p>
      <div className="field">
        <label htmlFor="tName">Task name <span className="req">*</span></label>
        <input
          ref={nameRef} autoFocus className="input" id="tName" type="text" autoComplete="off"
          placeholder="For example: Send homepage draft to client" aria-describedby="tNameErr"
          aria-invalid={nameErr || undefined} value={name}
          onChange={(e) => { setName(e.target.value); if (e.target.value.trim()) setNameErr(false); }}
        />
        <span className="field-error" id="tNameErr" hidden={!nameErr}>Write a task name.</span>
      </div>
      <fieldset className="field">
        <legend>Area</legend>
        <div className="chips">
          {AREAS.map((a) => (
            <label className="chip-opt" key={a}>
              <input type="radio" name="tArea" checked={area === a} onChange={() => chooseArea(a)} />
              <span>{AREA_LABEL[a]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="tProject">Project <span className="req">*</span></label>
        <select
          ref={projectRef} className="input" id="tProject" value={project} aria-describedby="tProjectErr tProjectHelp"
          aria-invalid={projectErr || undefined}
          onChange={(e) => { setProject(e.target.value); setProjectErr(false); }}
        >
          <option value="">Choose a project</option>
          {inArea.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <span className="field-error" id="tProjectErr" hidden={!projectErr}>Choose a project.</span>
        <span className="field-help" id="tProjectHelp">
          {inArea.length ? `Only ${AREA_LABEL[area]} projects are in the list.` : `No ${AREA_LABEL[area]} projects yet. Create a project first.`}
        </span>
      </div>
      <fieldset className="field">
        <legend>Size</legend>
        <div className="chips">
          {SIZES.map((m) => (
            <label className="chip-opt" key={m}>
              <input type="radio" name="tSize" checked={size === m} onChange={() => setSize(m)} />
              <span>{fmtMinutes(m)}</span>
            </label>
          ))}
        </div>
        <span className="field-help">How long the task takes. More than 4 hours? Split it into smaller tasks.</span>
      </fieldset>
      <div className="field">
        <label htmlFor="tDate">Deadline date</label>
        <input
          className="input" id="tDate" type="date" value={date}
          onChange={(e) => { setDate(e.target.value); if (!e.target.value) setTime(""); }}
        />
      </div>
      <div className="field">
        <label htmlFor="tTime">Time</label>
        <input className="input" id="tTime" type="time" disabled={!date} value={time} onChange={(e) => setTime(e.target.value)} />
        <span className="field-help">No date? The task uses the project deadline, if the project has one. No time? It is due at the end of the day.</span>
      </div>
      {project ? (
        <div className={`preview-priority is-${x.level}`} role="status">
          <Lozenge level={x.level} />
          <span>This task will be <strong>{LEVEL_LABEL[x.level]}</strong>. {why}</span>
        </div>
      ) : (
        <div className="preview-priority is-low" role="status">Choose a project to see the priority.</div>
      )}
      <label className="check-row">
        <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /> Pin to High (stays High even if the deadline is far)
      </label>
    </Modal>
  );
}
