/**
 * Grammar: lessons grouped by unit, and the lesson page with explanation, examples, optional AI examples
 * and a shuffled quiz (pass mark: two thirds, which completes the lesson for +15 XP).
 */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { Bar, MicButton, SpeakButton } from '../components/common';
import { useToast } from '../components/Toasts';
import { speak } from '../lib/speech';
import { recordMistake } from '../lib/mistakes';
import { shuffle } from '../lib/util';
import { useAi, useContent } from '../state/AppContext';
import { addXP, finishLesson } from '../state/progress';
import { update, useProgress } from '../state/store';
import type { GrammarLesson, QuizItem } from '../types';

export function Grammar() {
  const { id } = useParams();
  return id ? <Lesson key={id} id={id} /> : <LessonList />;
}

function LessonList() {
  const p = useProgress();
  const content = useContent();
  return (
    <>
      <h1>Grammar <span className="ko muted">문법</span></h1>
      <p className="lead">Short, practical lessons. Each one ends with a quick quiz.</p>
      {content.units.map((u) => {
        const gs = content.grammar.filter((g) => g.unit === u.id);
        if (!gs.length) return null;
        return (
          <div key={u.id}>
            <h3 className="unit-h">{u.icon} {u.title}</h3>
            <div className="g-list">
              {gs.map((g) => (
                <Link key={g.id} className={`g-item ${p.done.grammar[g.id] ? 'done' : ''}`} to={`/grammar/${g.id}`}>
                  <span className="g-check">{p.done.grammar[g.id] ? '✓' : '📐'}</span>
                  <span><b>{g.title}</b><small className="muted">{g.pattern}</small></span>
                </Link>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

/** The minimum score to pass a quiz of n questions. */
export const passMark = (n: number) => Math.ceil(n * 0.66);

/**
 * The full sentence for a quiz answer: the blank filled in, with a trailing hint like "(to school)"
 * removed. Questions written as "A → ___" are transformations, so the answer alone is the sentence.
 */
export function filledSentence(q: QuizItem, option: number = q.a): string {
  return q.q.includes('→') ? q.opts[option] : q.q.replace('___', q.opts[option]).replace(/\s*\(.*?\)\s*$/, '');
}

function Lesson({ id }: { id: string }) {
  const content = useContent();
  const ai = useAi();
  const toast = useToast();
  const idx = content.grammar.findIndex((g) => g.id === id);
  const g = content.grammar[idx];
  const [more, setMore] = useState<[string, string][] | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  if (!g) return <p>Lesson not found. <Link to="/grammar">Back</Link></p>;
  const next = content.grammar[idx + 1];

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      setMore((await api.aiExamples(g.title, g.pattern)).examples);
    } catch (err) {
      toast((err as Error).message, 'bad');
    }
    setLoadingMore(false);
  };

  return (
    <>
      <Link to="/grammar" className="btn ghost small">← All grammar</Link>
      <h1>{g.title}</h1>
      <div className="pattern">{g.pattern}</div>
      {/* Lesson text is trusted HTML written by the course author (bold, line breaks), not user input. */}
      <div className="card explain" dangerouslySetInnerHTML={{ __html: g.explain }} />
      <h3>Examples</h3>
      <div className="examples">
        {g.examples.map(([ko, en]) => (
          <div className="ex-line" key={ko}>
            <div><span className="ko">{ko}</span> <SpeakButton text={ko} /> <MicButton target={ko} /></div>
            <div className="muted">{en}</div>
          </div>
        ))}
      </div>
      {more && (
        <div className="examples ai">
          {more.map(([ko, en]) => (
            <div className="ex-line" key={ko}>
              <div><span className="ko">{ko}</span> <SpeakButton text={ko} /></div>
              <div className="muted">{en}</div>
            </div>
          ))}
        </div>
      )}
      {ai.enabled && !more && (
        <button type="button" className="btn ghost small" onClick={loadMore} disabled={loadingMore}>
          {loadingMore ? 'Generating…' : '✨ More examples (AI)'}
        </button>
      )}
      <h3>Quick quiz</h3>
      <div className="card quiz-card">
        <LessonQuiz g={g} next={next} />
      </div>
    </>
  );
}

function LessonQuiz({ g, next }: { g: GrammarLesson; next?: GrammarLesson }) {
  const [quiz, setQuiz] = useState(() => shuffle(g.quiz));
  const [qi, setQi] = useState(0);
  const [right, setRight] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  if (qi >= quiz.length) {
    const pass = right >= passMark(quiz.length);
    return (
      <div className="center">
        <div className="done-emoji">{pass ? '🎯' : '🔁'}</div>
        <h3>{right} / {quiz.length}</h3>
        <p>{pass ? 'Lesson complete!' : 'Review the explanation and try again.'}</p>
        <div className="actions center">
          <button type="button" className="btn" onClick={() => { setQuiz(shuffle(g.quiz)); setQi(0); setRight(0); }}>Retry quiz</button>
          {next ? <Link className="btn primary" to={`/grammar/${next.id}`}>Next: {next.title} →</Link> : <Link className="btn primary" to="/grammar">All lessons</Link>}
        </div>
      </div>
    );
  }

  const q = quiz[qi];
  const choose = (j: number) => {
    if (picked !== null) return;
    const ok = j === q.a;
    const newRight = right + (ok ? 1 : 0);
    setPicked(j);
    setRight(newRight);
    update((d) => {
      if (ok) addXP(d, 1);
      else recordMistake(d, { source: 'grammar', wrong: filledSentence(q, j), right: filledSentence(q), note: `${q.en} (${g.title})` });
      // Completing the last question with a pass marks the lesson done (once).
      if (qi === quiz.length - 1 && newRight >= passMark(quiz.length) && finishLesson(d, 'grammar', g.id)) addXP(d, 15);
    });
    void speak(filledSentence(q));
  };
  const [before, after] = q.q.split('___');
  return (
    <>
      <div className="q-progress"><Bar pct={qi / quiz.length} /><small>{qi + 1} / {quiz.length}</small></div>
      <div className="q-sentence">
        {before}
        {after !== undefined && <span className="blank">{picked !== null ? q.opts[q.a] : '___'}</span>}
        {after}
      </div>
      <div className="muted">{q.en}</div>
      <div className="q-opts">
        {q.opts.map((o, j) => {
          const cls = picked === null ? '' : j === q.a ? 'right' : j === picked ? 'wrong' : '';
          return <button type="button" key={j} className={`opt ${cls}`} onClick={() => choose(j)}>{o}</button>;
        })}
      </div>
      <div className="q-fb">
        {picked !== null && (
          <>
            {picked === q.a ? <span className="ok-text">✓ Correct</span> : <span className="bad-text">✗ Not quite</span>} — <span className="ko">{filledSentence(q)}</span> <SpeakButton text={filledSentence(q)} />{' '}
            <button type="button" className="btn small primary" onClick={() => { setQi(qi + 1); setPicked(null); }}>Next →</button>
          </>
        )}
      </div>
    </>
  );
}
