import { useState } from "react";
import { NavLink, Navigate, useParams } from "react-router-dom";
import { Steps, TaskRow } from "../components/Tasks";
import { Icon, QuickAdd } from "../components/ui";
import { addDays, fmtDay, iso, weekStart } from "../domain/dates";
import { sortOpen } from "../domain/matrix";
import { recentWeeks, routineProgress, tickSet, weekCells, type Cell } from "../domain/routines";
import type { Project, Repeat, Routine, Task } from "../domain/types";
import { useStore } from "../store";

const STATE_TEXT: Record<Cell["state"], string> = { done: "done", missed: "missed", open: "not done yet", future: "later", before: "not started" };
const WEEKS = 7;

function TaskCard({ task, now }: { task: Task; now: Date }) {
  const count = useStore((s) => s.data.steps).filter((s) => s.taskId === task.id).length;
  const [shown, setShown] = useState(count > 0);
  return (
    <div className="card">
      <TaskRow task={task} now={now} />
      {shown || count > 0 ? <Steps task={task} /> : <button className="link card-link" type="button" onClick={() => setShown(true)}>Add small tasks</button>}
    </div>
  );
}

function TasksView({ project }: { project: Project }) {
  const { data, now, addTask, archiveTasks } = useStore();
  const [important, setImportant] = useState(false);
  const [date, setDate] = useState("");
  const tasks = data.tasks.filter((t) => t.projectId === project.id);
  const open = sortOpen(tasks, now);
  const done = tasks.filter((t) => t.done && !t.archivedAt).sort((a, b) => String(b.doneAt).localeCompare(String(a.doneAt)));
  return (
    <>
      <div className="adder">
        <QuickAdd label="Add a main task" placeholder="Add a main task" onAdd={(name) => { addTask({ projectId: project.id, name, important, date: date || null, time: null }); setImportant(false); setDate(""); }}>
          <button className={`icon-btn star${important ? " is-on" : ""}`} type="button" aria-pressed={important} aria-label="Important" title="Important" onClick={() => setImportant(!important)}><Icon name="star" fill={important} /></button>
          <input className="input input-date" type="date" aria-label="Deadline" value={date} onChange={(e) => setDate(e.target.value)} />
        </QuickAdd>
      </div>
      {open.length === 0 && <p className="blank muted">No open tasks in this project.</p>}
      {open.map((t) => <TaskCard key={t.id} task={t} now={now} />)}
      {done.length > 0 && (
        <details className="done-list">
          <summary>Done ({done.length})</summary>
          {done.map((t) => <TaskRow key={t.id} task={t} now={now} />)}
          <button className="btn" type="button" onClick={() => archiveTasks(done.map((t) => t.id))}><Icon name="archive" />Archive all done</button>
        </details>
      )}
    </>
  );
}

function CellButton({ routine, cell, label }: { routine: Routine; cell: Cell; label: string }) {
  const toggle = useStore((s) => s.toggleRoutine);
  const off = cell.state === "future" || cell.state === "before";
  return (
    <button
      className={`cell cell-${cell.state}`} type="button" disabled={off} aria-pressed={cell.state === "done"}
      aria-label={`${routine.name}, ${label}: ${STATE_TEXT[cell.state]}`} title={`${label}: ${STATE_TEXT[cell.state]}`}
      onClick={() => toggle(routine, cell.key)}
    >
      {cell.state === "done" && <Icon name="check" />}
      {cell.state === "missed" && <Icon name="close" />}
    </button>
  );
}

function RoutineName({ routine }: { routine: Routine }) {
  const { renameRoutine, deleteRoutine } = useStore();
  const [draft, setDraft] = useState<string | null>(null);
  const save = () => {
    if (draft?.trim() && draft.trim() !== routine.name) renameRoutine(routine.id, draft.trim());
    setDraft(null);
  };
  if (draft !== null)
    return (
      <form className="rename" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <input className="input" autoFocus maxLength={300} aria-label="Routine name" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setDraft(null); }} />
        <button className="btn" type="submit">Save</button>
        <button className="btn btn-text-danger" type="button" onClick={() => deleteRoutine(routine.id)}>Delete</button>
      </form>
    );
  return (
    <div className="routine-name">
      <span className="name">{routine.name}</span>
      <button className="icon-btn quiet" type="button" aria-label={`Edit routine: ${routine.name}`} onClick={() => setDraft(routine.name)}><Icon name="edit" /></button>
    </div>
  );
}

function RoutinesView({ project }: { project: Project }) {
  const { data, now, addRoutine } = useStore();
  const [repeat, setRepeat] = useState<Repeat>("daily");
  const [back, setBack] = useState(0);
  const ticks = tickSet(data.ticks);
  const list = data.routines.filter((r) => r.projectId === project.id);
  const daily = list.filter((r) => r.repeat === "daily");
  const weekly = list.filter((r) => r.repeat === "weekly");
  const monday = addDays(weekStart(now), -7 * back);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  return (
    <>
      <div className="adder">
        <QuickAdd label="Add a routine" placeholder="Add a routine" onAdd={(name) => addRoutine(project.id, name, repeat)}>
          <div className="seg" role="radiogroup" aria-label="Repeat">
            {(["daily", "weekly"] as const).map((r) => (
              <label key={r}><input type="radio" name="repeat" checked={repeat === r} onChange={() => setRepeat(r)} /><span>{r === "daily" ? "Every day" : "Every week"}</span></label>
            ))}
          </div>
        </QuickAdd>
      </div>
      {list.length === 0 && <p className="blank muted">No routines yet. Add work you repeat every day or every week.</p>}
      {daily.length > 0 && (
        <section className="panel" aria-labelledby="daily-title">
          <div className="panel-head">
            <h2 id="daily-title">Every day</h2>
            <span className="grow" />
            <button className="icon-btn" type="button" aria-label="Week before" onClick={() => setBack(back + 1)}><Icon name="left" /></button>
            <span className="week-label" aria-live="polite">{back === 0 ? "This week" : `${fmtDay(monday)} – ${fmtDay(days[6])}`}</span>
            <button className="icon-btn" type="button" aria-label="Week after" disabled={back === 0} onClick={() => setBack(back - 1)}><Icon name="right" /></button>
          </div>
          <div className="track">
            <div className="track-row track-days" aria-hidden="true">
              <span />
              {days.map((d) => <span key={iso(d)} className={iso(d) === iso(now) ? "is-today" : ""}>{d.toLocaleDateString("en-GB", { weekday: "short" })}<b>{d.getDate()}</b></span>)}
            </div>
            {daily.map((r) => (
              <div className="track-row" key={r.id}>
                <RoutineName routine={r} />
                {weekCells(r, ticks, monday, now).map((c) => <CellButton key={c.key} routine={r} cell={c} label={fmtDay(c.date)} />)}
              </div>
            ))}
          </div>
        </section>
      )}
      {weekly.length > 0 && (
        <section className="panel" aria-labelledby="weekly-title">
          <div className="panel-head"><h2 id="weekly-title">Every week</h2><span className="muted">Once a week, on any day</span></div>
          <div className="track">
            <div className="track-row track-days" aria-hidden="true">
              <span />
              {Array.from({ length: WEEKS }, (_, i) => addDays(weekStart(now), -7 * (WEEKS - 1 - i))).map((d, i) => (
                <span key={iso(d)} className={i === WEEKS - 1 ? "is-today" : ""}>{d.toLocaleDateString("en-GB", { month: "short" })}<b>{d.getDate()}</b></span>
              ))}
            </div>
            {weekly.map((r) => (
              <div className="track-row" key={r.id}>
                <RoutineName routine={r} />
                {recentWeeks(r, ticks, now, WEEKS).map((c) => <CellButton key={c.key} routine={r} cell={c} label={`week of ${fmtDay(c.date)}`} />)}
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export function ProjectPage({ view }: { view: "tasks" | "routines" }) {
  const { id } = useParams();
  const { data, now, open } = useStore();
  const project = data.projects.find((p) => p.id === id);
  if (!project) return <Navigate to="/" replace />;
  const tasks = data.tasks.filter((t) => t.projectId === project.id);
  const routines = routineProgress(data.routines.filter((r) => r.projectId === project.id), tickSet(data.ticks), now);
  return (
    <div className="narrow">
      <header className="page-head">
        <h1><i className="dot dot-big" style={{ background: project.color }} />{project.name}</h1>
        <button className="btn" type="button" onClick={() => open({ kind: "project", projectId: project.id })}><Icon name="edit" />Edit project</button>
      </header>
      <nav className="tabs" aria-label="Project views">
        <NavLink to={`/p/${project.id}`} end>Tasks <span className="count">{tasks.filter((t) => !t.done).length} open</span></NavLink>
        <NavLink to={`/p/${project.id}/routines`}>Routines <span className="count">{routines.done}/{routines.total}</span></NavLink>
      </nav>
      <div className="view" key={`${project.id}-${view}`}>{view === "tasks" ? <TasksView project={project} /> : <RoutinesView project={project} />}</div>
    </div>
  );
}
