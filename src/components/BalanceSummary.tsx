import { fmtMinutes, fmtScore, plural } from "../domain/format";
import type { Plan } from "../domain/priority";

type TrendDay = { date: Date; total: number };

/** How the total changed since the first day of the trend. */
function change(trend: TrendDay[], total: number) {
  const diff = total - trend[0].total;
  if (Math.abs(diff) < 0.05) return { text: "No change this week", tone: "low" };
  return diff < 0
    ? { text: `Down ${fmtScore(-diff)} this week`, tone: "done" }
    : { text: `Up ${fmtScore(diff)} this week`, tone: "medium" };
}

/** Top band: the total, where the weight is, and the total after today's plan. */
export function BalanceBand({ plan, trend, title }: { plan: Plan; trend: TrendDay[]; title: string }) {
  const active = [...plan.focus, ...plan.waiting];
  const minutes = active.reduce((sum, r) => sum + r.minutes, 0);
  const delta = change(trend, plan.total);
  return (
    <section className="card bal-band" aria-labelledby="bal-title">
      <div className="bal-total">
        <h2 className="bal-label" id="bal-title">{title}</h2>
        <div className="bal-number">
          <b>{fmtScore(plan.total)}</b>
          <span className="muted">goal is 0</span>
        </div>
        <span className={`lozenge lozenge--${delta.tone}`}>{delta.text}</span>
      </div>
      {active.length > 0 && (
        <div className="bal-share">
          <div className="bal-share-head small muted">
            <span>Where the weight is</span>
            <span>{fmtMinutes(minutes)} of work left in {plural(active.length, "project")}</span>
          </div>
          <div
            className="share-bar"
            role="img"
            aria-label={`Share of the total: ${active.map((r) => `${r.project.name} ${fmtScore(r.score)}`).join(", ")}`}
          >
            {active.map((r) => (
              <span key={r.project.id} style={{ width: `${(r.score / plan.total) * 100}%`, background: r.project.color }} />
            ))}
          </div>
          <div className="share-legend">
            {active.map((r) => (
              <span key={r.project.id}>
                <i style={{ background: r.project.color }} />
                {r.project.name} <b>{fmtScore(r.score)}</b>
              </span>
            ))}
          </div>
        </div>
      )}
      {plan.tasks.length > 0 && (
        <div className="bal-after">
          <span className="bal-label">After today's plan</span>
          <b>{fmtScore(plan.after)}</b>
          <span className="small">{plural(plan.tasks.length, "task")}, {fmtMinutes(plan.minutes)}</span>
        </div>
      )}
    </section>
  );
}
