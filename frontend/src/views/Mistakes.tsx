/**
 * Mistakes: everything the learner got wrong in grammar quizzes, AI chat and listening, practised until it
 * sticks. Each round shows what they said and what it meant; they type the correct Korean. Two right
 * answers in a row resolve a mistake (lib/mistakes.ts).
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SpeakButton } from '../components/common';
import { KoreanInput } from '../components/KoreanInput';
import { FIXED_AFTER, isRight, openMistakes, practise } from '../lib/mistakes';
import { speak } from '../lib/speech';
import { addXP, day } from '../state/progress';
import { store, update, useProgress } from '../state/store';
import type { Mistake, MistakeSource } from '../types';

/** Mistakes per practice round. */
export const ROUND = 10;

const SOURCE: Record<MistakeSource, string> = { grammar: '📐 Grammar quiz', chat: '💬 AI chat', listening: '🎧 Listening' };

export function Mistakes() {
  const [round, setRound] = useState<Mistake[] | null>(null);
  return round ? <Round items={round} onEnd={() => setRound(null)} /> : <Overview onStart={() => setRound(openMistakes(store.progress).slice(0, ROUND))} />;
}

function Overview({ onStart }: { onStart: () => void }) {
  const p = useProgress();
  const open = openMistakes(p);
  const fixed = p.mistakes.length - open.length;
  return (
    <>
      <h1>Mistakes <span className="ko muted">실수 노트</span></h1>
      <p className="lead">
        Wrong quiz answers, corrections from the AI partner and missed dictations collect here. Get each one right {FIXED_AFTER} times in a row to clear it.
      </p>
      {open.length === 0 ? (
        <div className="card center">
          <div className="done-emoji">✨</div>
          <p>{fixed ? `No open mistakes. You've cleared ${fixed}.` : 'No mistakes yet. They will appear here as you practise.'}</p>
          <div className="actions center">
            <Link className="btn" to="/grammar">Take a grammar quiz</Link>
            <Link className="btn" to="/listen">Practise listening</Link>
          </div>
        </div>
      ) : (
        <>
          <div className="actions">
            <button type="button" className="btn primary" onClick={onStart}>
              Practise {Math.min(open.length, ROUND)} mistake{open.length > 1 ? 's' : ''}
            </button>
            <span className="muted small">{open.length} open · {fixed} cleared</span>
          </div>
          <div className="mistake-list">
            {open.map((m) => (
              <div className="card mistake" key={m.id}>
                <div className="mk-head">
                  <small className="muted">{SOURCE[m.source]}{m.count > 1 ? ` · made ${m.count}×` : ''}</small>
                  <button type="button" className="btn ghost small" onClick={() => update((d) => { const x = d.mistakes.find((y) => y.id === m.id); if (x) x.resolved = true; })}>
                    Mark as learned
                  </button>
                </div>
                <div className="mk-wrong"><s>{m.wrong}</s></div>
                <div className="mk-right ko">{m.right} <SpeakButton text={m.right} /></div>
                {m.note && <div className="muted small">{m.note}</div>}
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function Round({ items, onEnd }: { items: Mistake[]; onEnd: () => void }) {
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState<{ right: boolean; cleared: boolean } | null>(null);
  const [score, setScore] = useState(0);

  if (i >= items.length) {
    return (
      <div className="done-screen">
        <div className="done-emoji">🎯</div>
        <h2>{score} / {items.length} right</h2>
        <p className="muted">Mistakes you get right twice in a row are cleared.</p>
        <div className="actions center">
          <button type="button" className="btn" onClick={onEnd}>Back to mistakes</button>
          <Link className="btn primary" to="/today">Today's lesson</Link>
        </div>
      </div>
    );
  }

  const m = items[i];
  const check = (value: string) => {
    if (result) return;
    const right = isRight(value, m.right);
    let cleared = false;
    update((d) => {
      cleared = practise(d, m.id, right);
      day(d).fixes = (day(d).fixes ?? 0) + 1;
      if (right) addXP(d, 2);
    });
    if (right) setScore(score + 1);
    setResult({ right, cleared });
    void speak(m.right);
  };
  const next = () => {
    setI(i + 1);
    setTyped('');
    setResult(null);
  };

  return (
    <>
      <div className="rv-top">
        <button type="button" className="btn ghost small" onClick={onEnd}>← Mistakes</button>
        <span className="muted small">{i + 1} / {items.length}</span>
      </div>
      <div className="flash">
        <div className="badge prod">FIX THE MISTAKE</div>
        <small className="muted">{SOURCE[m.source]}</small>
        <div className="mk-wrong big">You said: <s>{m.wrong}</s></div>
        {m.note && <div className="muted hint">{m.note}</div>}
        <div className="type-area">
          <KoreanInput value={typed} onChange={setTyped} onEnter={check} placeholder="Type the correct Korean…" disabled={!!result} autoFocus />
        </div>
        {result && (
          <div className="answer">
            <div className={result.right ? 'ok-text' : 'bad-text'}>{result.right ? (result.cleared ? '✓ Right — cleared!' : '✓ Right') : '✗ Not quite'}</div>
            <div className="fl-ko small">{m.right} <SpeakButton text={m.right} /></div>
          </div>
        )}
      </div>
      <div className="actions">
        {result ? (
          <button type="button" className="btn primary block" onClick={next}>Next →</button>
        ) : (
          <>
            <button type="button" className="btn ghost" onClick={() => check('')}>Show answer</button>
            <button type="button" className="btn primary" onClick={() => check(typed)}>Check <kbd>Enter</kbd></button>
          </>
        )}
      </div>
    </>
  );
}
