/**
 * Today's lesson: the day's plan as a checklist (lib/today.ts). Each step opens the screen that does it
 * and ticks itself off when that work is finished.
 */
import { Link, useNavigate } from 'react-router-dom';
import { Bar } from '../components/common';
import { todayPlan, type TodayStep } from '../lib/today';
import { useContent, useLexicon } from '../state/AppContext';
import { update, useProgress } from '../state/store';

/** Opens a step, focusing new cards on its unit when it has one. */
export function useOpenStep(): (s: TodayStep) => void {
  const navigate = useNavigate();
  return (s) => {
    if (s.unit) update((d) => (d.unitFocus = s.unit!));
    navigate(s.go);
  };
}

export function Today() {
  const p = useProgress();
  const content = useContent();
  const lex = useLexicon();
  const open = useOpenStep();
  const steps = todayPlan(content, p, lex);
  const done = steps.filter((s) => s.done).length;
  const current = steps.find((s) => !s.done);

  return (
    <>
      <h1>Today's lesson <span className="ko muted">오늘의 학습</span></h1>
      <p className="lead">A balanced day of Korean, in order. Each step ticks itself off when you finish it.</p>
      <div className="q-progress"><Bar pct={done / steps.length} /><small>{done} / {steps.length}</small></div>
      <ol className="today-steps">
        {steps.map((s) => (
          <li key={s.id} className={`card today-step ${s.done ? 'done' : ''} ${s === current ? 'current' : ''}`}>
            <span className="ts-icon">{s.done ? '✓' : s.icon}</span>
            <span className="ts-body">
              <b>{s.title}</b>
              <small className="muted">{s.sub}</small>
            </span>
            {s.done ? (
              <span className="ok-text small">Done</span>
            ) : (
              <button type="button" className={`btn ${s === current ? 'primary' : ''}`} onClick={() => open(s)}>
                {s === current ? 'Start' : 'Open'}
              </button>
            )}
          </li>
        ))}
      </ol>
      {!current && (
        <div className="card center">
          <div className="done-emoji">🎉</div>
          <h2>오늘 다 했어요! You're done for today.</h2>
          <p className="muted">Come back tomorrow to keep your streak. Want more?</p>
          <div className="suggest-row">
            <Link className="tile" to="/talk/ai">💬<b>Chat with the AI partner</b><small>Use what you know</small></Link>
            <Link className="tile" to="/stories">📖<b>Read a story</b><small>See your words in context</small></Link>
          </div>
        </div>
      )}
    </>
  );
}
