import { useState } from "react";
import { Link } from "react-router-dom";
import { TaskRow } from "../components/Tasks";
import { Bar, Check, Icon, plural, QuickAdd } from "../components/ui";
import { projectStatuses } from "../domain/balance";
import { fmtLong } from "../domain/dates";
import { matrix, QUADRANTS, type Quadrant } from "../domain/matrix";
import { currentCell, routineProgress, tickSet } from "../domain/routines";
import { useStore } from "../store";

const LIMIT = 5;

function FreeTime() {
  const list = useStore((s) => s.data.freeTasks).filter((t) => !t.done);
  const { addFree, finishFree, deleteFree } = useStore();
  const [picked, setPicked] = useState<string | null>(null);
  const pick = () => {
    const pool = list.length > 1 ? list.filter((t) => t.id !== picked) : list;
    setPicked(pool[Math.floor(Math.random() * pool.length)]?.id ?? null);
  };
  return (
    <section className="free" aria-labelledby="free-title">
      <div className="free-head">
        <h2 id="free-title">Free time</h2>
        <span className="muted">Small things for a free moment</span>
        <button className="btn" type="button" onClick={pick} disabled={list.length === 0}><Icon name="shuffle" />Pick one</button>
      </div>
      <div className="free-list">
        {list.map((t) => (
          <div className={`free-item${t.id === picked ? " is-picked" : ""}`} key={t.id}>
            <Check checked={false} label={`Done: ${t.name}`} onChange={() => finishFree(t.id)} />
            <span className="name">{t.name}</span>
            <button className="icon-btn quiet" type="button" aria-label={`Delete: ${t.name}`} onClick={() => deleteFree(t.id)}><Icon name="close" /></button>
          </div>
        ))}
        <QuickAdd label="Add a free time task" placeholder="Add a small thing" onAdd={addFree} />
      </div>
      <span className="visually-hidden" role="status">{picked && `Try this: ${list.find((t) => t.id === picked)?.name ?? ""}`}</span>
    </section>
  );
}

function Box({ id }: { id: Quadrant }) {
  const { data, now } = useStore();
  const [all, setAll] = useState(false);
  const q = QUADRANTS.find((x) => x.id === id)!;
  const tasks = matrix(data.tasks, now)[id];
  return (
    <section className={`box box-${id}`} aria-labelledby={`q-${id}`}>
      <div className="box-head">
        <h3 id={`q-${id}`}>{q.title}</h3>
        <span className="count">{tasks.length}</span>
        <span className="muted box-hint">{q.hint}</span>
      </div>
      {tasks.length === 0 && <p className="muted box-empty">Nothing here.</p>}
      {(all ? tasks : tasks.slice(0, LIMIT)).map((t) => (
        <TaskRow key={t.id} task={t} now={now} project={data.projects.find((p) => p.id === t.projectId)} />
      ))}
      {tasks.length > LIMIT && <button className="link" type="button" onClick={() => setAll(!all)}>{all ? "Show less" : `Show ${tasks.length - LIMIT} more`}</button>}
    </section>
  );
}

function TodayRoutines() {
  const { data, now, toggleRoutine } = useStore();
  const ticks = tickSet(data.ticks);
  const { done, total } = routineProgress(data.routines, ticks, now);
  return (
    <section className="panel" aria-labelledby="routines-title">
      <div className="panel-head"><h2 id="routines-title">Today's routines</h2><span className="count">{done}/{total}</span></div>
      {total === 0 && <p className="muted">No routines yet. Open a project to add one.</p>}
      {data.projects.map((p) => {
        const list = data.routines.filter((r) => r.projectId === p.id);
        return list.length > 0 && (
          <div className="group" key={p.id}>
            <Link className="group-name" to={`/p/${p.id}/routines`}><i className="dot" style={{ background: p.color }} />{p.name}</Link>
            {list.map((r) => {
              const isDone = currentCell(r, ticks, now).state === "done";
              return (
                <div className={`step${isDone ? " is-done" : ""}`} key={r.id}>
                  <Check checked={isDone} label={`Routine: ${r.name}`} onChange={() => toggleRoutine(r)} />
                  <span className="name">{r.name}</span>
                  {r.repeat === "weekly" && <span className="tag">This week</span>}
                </div>
              );
            })}
          </div>
        );
      })}
    </section>
  );
}

function Balance() {
  const { data, now } = useStore();
  const rows = projectStatuses(data, now);
  const active = rows.filter((r) => r.open > 0);
  return (
    <section className="panel" aria-labelledby="balance-title">
      <div className="panel-head"><h2 id="balance-title">Projects</h2></div>
      {active.length > 1 && (
        <>
          <p className="muted small">Where your open tasks are</p>
          <div className="share" role="img" aria-label={active.map((r) => `${r.project.name}: ${plural(r.open, "open task")}`).join(", ")}>
            {active.map((r) => <span key={r.project.id} style={{ flexGrow: r.open, background: r.project.color }} />)}
          </div>
        </>
      )}
      {rows.map((r) => (
        <Link className="status" to={`/p/${r.project.id}`} key={r.project.id}>
          <span className="status-top">
            <i className="dot" style={{ background: r.project.color }} />
            <span className="name">{r.project.name}</span>
            <span className="muted">{r.total ? `${r.done}/${r.total}` : "No tasks"}</span>
          </span>
          <Bar value={r.total ? r.done / r.total : 0} color={r.project.color} label={`${r.done} of ${r.total} tasks done`} />
          {r.quiet && <span className="tag tag-warn">No work for {r.idleDays} days</span>}
        </Link>
      ))}
    </section>
  );
}

export function Dashboard() {
  const { data, now, open } = useStore();
  const m = matrix(data.tasks, now);
  const urgent = m.now.length + m.quick.length;
  const next = m.now[0] ?? m.quick[0] ?? m.plan[0] ?? m.later[0];
  return (
    <>
      <header className="page-head">
        <div>
          <h1>{fmtLong(now)}</h1>
          <p className="muted">
            {!next ? "No open tasks." : `${urgent ? `${plural(urgent, "task")} for today.` : "Nothing urgent today."} Start with: ${next.name}`}
          </p>
        </div>
        {data.projects.length > 0 && <button className="btn btn-main" type="button" onClick={() => open({ kind: "task" })}><Icon name="plus" />New task</button>}
      </header>
      <FreeTime />
      {data.projects.length === 0 ? (
        <div className="blank">
          <h2>Create your first project</h2>
          <p className="muted">Tasks and routines belong to a project.</p>
          <button className="btn btn-main" type="button" onClick={() => open({ kind: "project" })}><Icon name="plus" />New project</button>
        </div>
      ) : (
        <div className="dash">
          <div className="matrix">
            <h2 className="matrix-row">Today's plan</h2>
            <Box id="now" /><Box id="quick" />
            <h2 className="matrix-row">Not urgent</h2>
            <Box id="plan" /><Box id="later" />
          </div>
          <div className="dash-side"><TodayRoutines /><Balance /></div>
        </div>
      )}
    </>
  );
}
