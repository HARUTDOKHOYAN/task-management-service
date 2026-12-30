import { Link } from "react-router-dom";
import { Bar, Icon, plural } from "../components/ui";
import { projectStatuses } from "../domain/balance";
import { useStore } from "../store";

/* Project list for the phone. On a computer the list is in the sidebar. */
export function ProjectsPage() {
  const { data, now, open } = useStore();
  return (
    <div className="narrow">
      <header className="page-head">
        <h1>Projects</h1>
        <button className="btn btn-main" type="button" onClick={() => open({ kind: "project" })}><Icon name="plus" />New project</button>
      </header>
      {data.projects.length === 0 && <p className="blank muted">No projects yet.</p>}
      {projectStatuses(data, now).map((r) => (
        <Link className="card status" to={`/p/${r.project.id}`} key={r.project.id}>
          <span className="status-top"><i className="dot" style={{ background: r.project.color }} /><span className="name">{r.project.name}</span><span className="muted">{plural(r.open, "open task")}</span></span>
          <Bar value={r.total ? r.done / r.total : 0} color={r.project.color} label={`${r.done} of ${r.total} tasks done`} />
        </Link>
      ))}
    </div>
  );
}
