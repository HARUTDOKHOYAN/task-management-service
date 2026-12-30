import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { COLORS } from "../domain/types";
import { useStore } from "../store";
import { Icon, Modal, plural } from "./ui";

export function ProjectDialog({ projectId }: { projectId?: string }) {
  const { data, addProject, editProject, open } = useStore();
  const navigate = useNavigate();
  const project = data.projects.find((p) => p.id === projectId);
  const free = COLORS.find((c) => !data.projects.some((p) => p.color === c.hex)) ?? COLORS[0];
  const [name, setName] = useState(project?.name ?? "");
  const [color, setColor] = useState<string>(project?.color ?? free.hex);
  const [error, setError] = useState(false);
  const submit = () => {
    if (!name.trim()) return setError(true);
    if (project) editProject(project.id, name.trim(), color);
    else navigate(`/p/${addProject(name.trim(), color)}`);
    open(null);
  };
  return (
    <Modal
      title={project ? "Edit project" : "New project"} submit={project ? "Save" : "Create project"} onSubmit={submit} onClose={() => open(null)}
      extra={project && <button className="btn btn-text-danger" type="button" onClick={() => open({ kind: "deleteProject", projectId: project.id })}><Icon name="trash" />Delete</button>}
    >
      <form className="fields" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <div className="field">
          <label htmlFor="p-name">Project name</label>
          <input id="p-name" className="input" type="text" maxLength={120} autoFocus value={name} aria-invalid={error} aria-describedby="p-name-err" onChange={(e) => { setName(e.target.value); setError(false); }} />
          <span id="p-name-err" className="error">{error && "Write a project name."}</span>
        </div>
        <fieldset className="field">
          <legend>Color</legend>
          <div className="swatches">
            {COLORS.map((c) => (
              <label key={c.hex} title={c.label}>
                <input type="radio" name="color" aria-label={c.label} checked={color === c.hex} onChange={() => setColor(c.hex)} />
                <span style={{ background: c.hex }}><Icon name="check" /></span>
              </label>
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}

export function DeleteProjectDialog({ projectId }: { projectId: string }) {
  const { data, deleteProject, open } = useStore();
  const project = data.projects.find((p) => p.id === projectId);
  if (!project) return null;
  const tasks = data.tasks.filter((t) => t.projectId === projectId).length;
  const routines = data.routines.filter((r) => r.projectId === projectId).length;
  return (
    <Modal title="Delete project?" submit="Delete project" danger onClose={() => open(null)} onSubmit={() => { deleteProject(projectId); open(null); }}>
      <p><strong>{project.name}</strong>, {plural(tasks, "task")} (archived too) and {plural(routines, "routine")} will be deleted. You cannot undo this.</p>
    </Modal>
  );
}
