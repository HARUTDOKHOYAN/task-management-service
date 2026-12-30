import { useEffect } from "react";
import { Navigate, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { Flag } from "./components/Flag";
import { DeleteProjectDialog, ProjectDialog } from "./components/ProjectDialog";
import { TaskDialog } from "./components/TaskDialog";
import { Icon } from "./components/ui";
import { ArchivePage } from "./pages/ArchivePage";
import { Dashboard } from "./pages/Dashboard";
import { ProjectPage } from "./pages/ProjectPage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { useStore } from "./store";

const SYNC_MS = 30_000;

function Sidebar() {
  const { projects, tasks } = useStore((s) => s.data);
  const open = useStore((s) => s.open);
  return (
    <nav className="sidebar" aria-label="Main">
      <div className="brand"><img src="/icon.svg" alt="" width="24" height="24" />Focus list</div>
      <NavLink className="side-link" to="/" end><Icon name="grid" />Dashboard</NavLink>
      <NavLink className="side-link only-phone" to="/projects"><Icon name="folder" />Projects</NavLink>
      <div className="side-projects">
        <div className="side-head">
          <h2>Projects</h2>
          <button className="icon-btn" type="button" aria-label="New project" title="New project" onClick={() => open({ kind: "project" })}><Icon name="plus" /></button>
        </div>
        {projects.map((p) => (
          <NavLink className="side-link" to={`/p/${p.id}`} key={p.id}>
            <i className="dot" style={{ background: p.color }} />
            <span className="clip">{p.name}</span>
            <span className="count" aria-label="open tasks">{tasks.filter((t) => t.projectId === p.id && !t.done).length || ""}</span>
          </NavLink>
        ))}
      </div>
      <NavLink className="side-link side-archive" to="/archive"><Icon name="archive" />Archive</NavLink>
    </nav>
  );
}

export function App() {
  const { status, load, sync, dialog } = useStore();
  const { pathname } = useLocation();

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    const run = () => { if (document.visibilityState === "visible") void sync(); };
    const timer = setInterval(run, SYNC_MS);
    document.addEventListener("visibilitychange", run);
    window.addEventListener("focus", run);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", run); window.removeEventListener("focus", run); };
  }, [sync]);

  return (
    <div className="shell">
      <Sidebar />
      <main className="main">
        {status === "loading" && <p className="muted" role="status">Loading your tasks…</p>}
        {status === "error" && (
          <div className="blank" role="alert">
            <p>Could not reach the server. Your last change may not be saved.</p>
            <button className="btn btn-main" type="button" onClick={() => void load()}>Try again</button>
          </div>
        )}
        {status === "ready" && (
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/p/:id" element={<ProjectPage view="tasks" />} />
            <Route path="/p/:id/routines" element={<ProjectPage view="routines" />} />
            <Route path="/archive" element={<ArchivePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
      {status === "ready" && dialog?.kind === "task" && <TaskDialog taskId={dialog.taskId} projectId={dialog.projectId} />}
      {status === "ready" && dialog?.kind === "project" && <ProjectDialog projectId={dialog.projectId} />}
      {status === "ready" && dialog?.kind === "deleteProject" && <DeleteProjectDialog projectId={dialog.projectId} />}
      <Flag />
    </div>
  );
}
