/**
 * Home: greeting and stats, the daily XP ring, the next step of today's lesson, study-card counts with a 14-day forecast,
 * word status breakdown, a 17-week activity heatmap, and the learning path.
 */
import { Link, useNavigate } from 'react-router-dom';
import { Bar, Ring, SpeakButton } from '../components/common';
import { heatLevel, unitProgress } from '../lib/path';
import { todayPlan } from '../lib/today';
import { counts, forecast, stats } from '../lib/srs';
import { today } from '../lib/util';
import { useContent, useLexicon } from '../state/AppContext';
import { currentStreak } from '../state/progress';
import { update, useProgress } from '../state/store';
import { useOpenStep } from './Today';

export function Home() {
  const p = useProgress();
  const content = useContent();
  const lex = useLexicon();
  const navigate = useNavigate();

  const dayXp = p.history[today()]?.xp ?? 0;
  const goal = p.settings.dailyGoal || 60;
  const c = counts(p, lex);
  const st = stats(p, lex);
  const plan = todayPlan(content, p, lex);
  const next = plan.find((s) => !s.done);
  const openStep = useOpenStep();
  const fc = forecast(p, 14);
  const fmax = Math.max(1, ...fc);
  const hour = new Date().getHours();
  const greet = hour < 12 ? '좋은 아침이에요' : hour < 18 ? '안녕하세요' : '좋은 저녁이에요';
  const greetEn = hour < 12 ? 'Good morning' : hour < 18 ? 'Hello' : 'Good evening';
  const hd = p.done.hangul;

  /** Opens Study with new words from one unit first. */
  const studyUnit = (unitId: string) => {
    update((d) => (d.unitFocus = unitId));
    navigate('/review');
  };

  return (
    <>
      <section className="hero">
        <div>
          <h1 className="ko-title">
            {greet}! <SpeakButton text={greet} />
          </h1>
          <p className="muted">
            {greetEn} · {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <div className="hero-stats">
            <div className="stat">
              <span className="big">🔥 {currentStreak(p)}</span>
              <small>day streak</small>
            </div>
            <div className="stat">
              <span className="big">{p.xp}</span>
              <small>total XP</small>
            </div>
            <div className="stat">
              <span className="big">{st.young + st.mature}</span>
              <small>words learned</small>
            </div>
          </div>
        </div>
        <Ring pct={dayXp / goal} size={132} label={<>{dayXp}<span className="of">/{goal}</span></>} sub="XP today" />
      </section>

      {next ? (
        <button type="button" className="next-step" onClick={() => openStep(next)}>
          <span className="ns-icon">{next.icon}</span>
          <span>
            <small>TODAY'S LESSON · {plan.filter((s) => s.done).length} / {plan.length} DONE</small>
            <b>{next.title}</b>
            <span className="muted">{next.sub}</span>
          </span>
          <span className="ns-go">→</span>
        </button>
      ) : (
        <Link className="next-step" to="/today">
          <span className="ns-icon">🎉</span>
          <span>
            <small>TODAY'S LESSON · ALL DONE</small>
            <b>You're done for today</b>
            <span className="muted">Chat with the AI partner or read a story for extra practice.</span>
          </span>
          <span className="ns-go">→</span>
        </Link>
      )}
      <div className="today-link"><Link to="/today">See today's full plan</Link></div>

      <section className="grid-2">
        <div className="card">
          <h3>Study cards</h3>
          <div className="due-row">
            <div className="due learning"><b>{c.learning}</b><small>learning</small></div>
            <div className="due review"><b>{c.review}</b><small>review</small></div>
            <div className="due new"><b>{c.newCount}</b><small>new</small></div>
          </div>
          <button type="button" className="btn primary block" onClick={() => navigate('/review')}>
            {c.learning + c.review + c.newCount ? 'Start studying' : 'All caught up — study extra'}
          </button>
          <div className="forecast" title="Reviews due over the next 14 days">
            {fc.map((n, i) => (
              <div key={i} className="fc-col" title={`${i === 0 ? 'Today' : `+${i}d`}: ${n}`}>
                <i style={{ height: `${(n / fmax) * 100}%` }} />
              </div>
            ))}
          </div>
          <small className="muted">Upcoming reviews · next 14 days</small>
        </div>
        <div className="card">
          <h3>Your words</h3>
          <div className="stack-bar">
            {(['mature', 'young', 'learning', 'unseen'] as const).map((k) => (
              <i key={k} className={`sb-${k}`} style={{ flex: st[k] + (k === 'unseen' ? st.new : 0) }} />
            ))}
          </div>
          <div className="legend">
            <span><i className="sb-mature" />Mature {st.mature}</span>
            <span><i className="sb-young" />Young {st.young}</span>
            <span><i className="sb-learning" />Learning {st.learning}</span>
            <span><i className="sb-unseen" />Unseen {st.unseen + st.new}</span>
          </div>
          <h3 style={{ marginTop: 18 }}>Activity</h3>
          <Heatmap history={p.history} />
          <small className="muted">Best streak: {p.streak.best || 0} days</small>
        </div>
      </section>

      <section>
        <h2>Learning path</h2>
        <div className="path">
          <Link className={`unit-card ${hd.vowels && hd.consonants ? 'done' : ''}`} to="/hangul">
            <span className="u-icon">🔤</span>
            <div className="u-body">
              <b>Hangul</b> <span className="ko muted">한글</span>
              <Bar pct={['vowels', 'consonants', 'batchim', 'reading'].filter((k) => hd[k]).length / 4} />
              <small className="muted">Letters, sounds, syllable blocks</small>
            </div>
          </Link>
          {content.units.map((u, i) => {
            const pr = unitProgress(u, content, p);
            return (
              <div className="unit-card" key={u.id}>
                <span className="u-icon">{u.icon}</span>
                <div className="u-body">
                  <div className="u-title">
                    <b>{i + 1}. {u.title}</b> <span className="ko muted">{u.ko}</span>
                  </div>
                  <Bar pct={pr.pct} />
                  <div className="u-items">
                    <button type="button" className="chip" onClick={() => studyUnit(u.id)}>
                      🃏 Words {pr.seen}/{pr.total}
                    </button>
                    {pr.items.map((it) => (
                      <Link key={it.id} className={`chip ${it.done ? 'done' : ''}`} to={it.go}>
                        {it.done ? '✓' : it.icon} {it.title}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

/** 17 weeks of daily XP, one column per week starting on Sunday. */
function Heatmap({ history }: { history: Record<string, { xp: number }> }) {
  const weeks = 17;
  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate() - (weeks * 7 - 1) - start.getDay());
  const cells = [];
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    if (d > now) {
      cells.push(<i key={i} className="hm-empty" />);
      continue;
    }
    const key = today(d);
    const xp = history[key]?.xp ?? 0;
    cells.push(<i key={i} className={`hm l${heatLevel(xp)}`} title={`${key}: ${xp} XP`} />);
  }
  return <div className="heatmap">{cells}</div>;
}
