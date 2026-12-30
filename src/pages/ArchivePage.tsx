import { useState } from "react";
import { Modal, plural } from "../components/ui";
import { fmtDay } from "../domain/dates";
import { useStore } from "../store";

export function ArchivePage() {
  const { data, restoreTask, deleteTask } = useStore();
  const [confirm, setConfirm] = useState<string | null>(null);
  const list = data.tasks.filter((t) => t.archivedAt).sort((a, b) => String(b.archivedAt).localeCompare(String(a.archivedAt)));
  const target = list.find((t) => t.id === confirm);
  return (
    <div className="narrow">
      <header className="page-head"><div><h1>Archive</h1><p className="muted">{list.length ? plural(list.length, "archived task") : "Done tasks you archive are kept here."}</p></div></header>
      {list.map((t) => {
        const project = data.projects.find((p) => p.id === t.projectId);
        return (
          <div className="card arch" key={t.id}>
            <div className="arch-text">
              <span className="name">{t.name}</span>
              <span className="row-meta"><span className="row-project"><i className="dot" style={{ background: project?.color }} />{project?.name}</span>{t.doneAt && <span>Done {fmtDay(new Date(t.doneAt))}</span>}</span>
            </div>
            <button className="btn" type="button" aria-label={`Restore: ${t.name}`} onClick={() => restoreTask(t.id)}>Restore</button>
            <button className="btn btn-text-danger" type="button" aria-label={`Delete: ${t.name}`} onClick={() => setConfirm(t.id)}>Delete</button>
          </div>
        );
      })}
      {target && (
        <Modal title="Delete task?" submit="Delete" danger onClose={() => setConfirm(null)} onSubmit={() => { deleteTask(target.id); setConfirm(null); }}>
          <p><strong>{target.name}</strong> and its small tasks will be deleted.</p>
        </Modal>
      )}
    </div>
  );
}
