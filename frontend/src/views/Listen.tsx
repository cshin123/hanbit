/**
 * Listening practice: a round of "which word did you hear?" drills followed by dictations, built from what
 * the learner has studied (lib/listening.ts). Audio comes from the browser's text-to-speech; 🐢 replays it
 * slowly. Missed dictations and words go to the mistakes list. Finishing a round counts towards today's lesson.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, Roman } from '../components/common';
import { KoreanInput } from '../components/KoreanInput';
import { similarity } from '../lib/hangul';
import { buildListening, type ListenItem } from '../lib/listening';
import { isRight, recordMistake } from '../lib/mistakes';
import { canSpeak, speak } from '../lib/speech';
import { useContent, useLexicon } from '../state/AppContext';
import { addXP, day } from '../state/progress';
import { store, update } from '../state/store';

/** XP for finishing a round, on top of 1 per right answer. */
export const ROUND_XP = 5;

export function Listen() {
  const content = useContent();
  const lex = useLexicon();
  const [items, setItems] = useState<ListenItem[] | null>(null);
  const start = () => setItems(buildListening(content, store.progress, lex));

  if (!items) {
    return (
      <>
        <h1>Listening <span className="ko muted">듣기</span></h1>
        <p className="lead">Train your ear with the words and sentences you've studied: pick the word you hear, then write down short sentences.</p>
        {!canSpeak && <div className="card bad-text">This browser can't play Korean speech. Use Chrome or Edge for listening practice.</div>}
        <div className="card">
          <ul className="plain-list">
            <li>🎧 <b>Which word?</b> Hear a word and pick it from four that sound alike.</li>
            <li>✍️ <b>Dictation:</b> hear a sentence and type it in Korean.</li>
            <li>🐢 Replay any clip slowly. Misses go to your mistakes list.</li>
          </ul>
          <button type="button" className="btn primary" onClick={start} disabled={!canSpeak}>Start listening</button>
        </div>
      </>
    );
  }
  return <Round key={items.map((x) => x.ko).join('|')} items={items} onAgain={start} />;
}

function Round({ items, onAgain }: { items: ListenItem[]; onAgain: () => void }) {
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [answer, setAnswer] = useState<{ given: string; right: boolean } | null>(null);
  const [typed, setTyped] = useState('');
  const item = items[i] as ListenItem | undefined;

  // Play each clip when it appears.
  useEffect(() => {
    if (item) void speak(item.ko);
  }, [item]);

  if (!item) {
    return (
      <div className="done-screen">
        <div className="done-emoji">🎧</div>
        <h2>{score} / {items.length} right</h2>
        <p className="muted">+{ROUND_XP} XP for finishing the round.</p>
        <div className="actions center">
          <button type="button" className="btn" onClick={onAgain}>Another round</button>
          <Link className="btn primary" to="/today">Today's lesson</Link>
        </div>
      </div>
    );
  }

  const submit = (given: string) => {
    if (answer) return;
    const right = item.kind === 'word' ? given === item.ko : isRight(given, item.ko);
    const last = i === items.length - 1;
    update((d) => {
      if (right) addXP(d, 1);
      else recordMistake(d, { source: 'listening', wrong: given || '(no answer)', right: item.ko, note: item.en });
      if (last) {
        addXP(d, ROUND_XP);
        day(d).listening = (day(d).listening ?? 0) + 1;
      }
    });
    if (right) setScore(score + 1);
    setAnswer({ given, right });
  };
  const next = () => {
    setI(i + 1);
    setAnswer(null);
    setTyped('');
  };

  return (
    <>
      <div className="q-progress"><Bar pct={i / items.length} /><small>{i + 1} / {items.length}</small></div>
      <div className="flash">
        <div className="badge">{item.kind === 'word' ? 'WHICH WORD DID YOU HEAR?' : 'WRITE WHAT YOU HEAR'}</div>
        <div className="listen-controls">
          <button type="button" className="spk huge" aria-label="Play again" title="Play again" onClick={() => void speak(item.ko)}>🔊</button>
          <button type="button" className="btn ghost" aria-label="Play slowly" title="Play slowly" onClick={() => void speak(item.ko, { rate: 0.6 })}>🐢 Slow</button>
        </div>

        {item.kind === 'word' ? (
          <div className="q-opts">
            {item.options.map((o) => {
              const cls = !answer ? '' : o === item.ko ? 'right' : o === answer.given ? 'wrong' : '';
              return <button type="button" key={o} className={`opt ko ${cls}`} onClick={() => submit(o)}>{o}</button>;
            })}
          </div>
        ) : (
          <div className="type-area">
            <KoreanInput value={typed} onChange={setTyped} onEnter={submit} placeholder="Type what you hear…" disabled={!!answer} autoFocus />
          </div>
        )}

        {answer && (
          <div className="answer">
            <div className={answer.right ? 'ok-text' : 'bad-text'}>
              {answer.right ? '✓ Right' : '✗ Not quite'}
              {item.kind === 'dictation' && answer.given && ` · ${Math.round(similarity(answer.given, item.ko) * 100)}% match`}
            </div>
            <div className="fl-ko small">{item.ko}</div>
            <Roman text={item.ko} />
            <div className="muted">{item.en}</div>
          </div>
        )}
      </div>
      <div className="actions">
        {answer ? (
          <button type="button" className="btn primary block" onClick={next}>{i === items.length - 1 ? 'Finish' : 'Next →'}</button>
        ) : item.kind === 'dictation' ? (
          <>
            <button type="button" className="btn ghost" onClick={() => submit('')}>Show answer</button>
            <button type="button" className="btn primary" onClick={() => submit(typed)}>Check <kbd>Enter</kbd></button>
          </>
        ) : null}
      </div>
    </>
  );
}
