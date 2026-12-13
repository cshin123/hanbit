/**
 * Study: the spaced-repetition session.
 *
 * Three kinds of card screen:
 *  - teach:  a brand-new word is shown with its meaning first ("Got it" introduces it, "I already know
 *            this" grades it Easy)
 *  - rec:    Korean → English (or audio → English in listening mode); reveal, then grade yourself
 *  - prod:   English → Korean; type the answer and the app suggests a grade
 * Grades 1–4 schedule the card with FSRS (lib/srs.ts). Keys: Space/Enter reveal or accept, 1–4 grade, R replays audio.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Example, MicButton, Roman, SpeakButton } from '../components/common';
import { KoreanInput } from '../components/KoreanInput';
import { speak } from '../lib/speech';
import { answer, checkTyped, counts, introduce, newRemaining, nextNewCards, pickNext, preview } from '../lib/srs';
import { fmtInterval } from '../lib/util';
import { useContent, useLexicon } from '../state/AppContext';
import { store, update, useProgress } from '../state/store';
import type { Card, Grade } from '../types';

const LABELS: Record<Grade, string> = { 1: 'Again', 2: 'Hard', 3: 'Good', 4: 'Easy' };

interface Session {
  /** Cards shown, used for the "every 4th card is new" rule. */
  count: number;
  done: number;
  graded: Grade[];
  /** Extra new cards granted with "Learn 5 more". */
  extraNew: number;
  lastId: string | null;
}

type Verdict = ReturnType<typeof checkTyped>['verdict'];

export function Review() {
  const p = useProgress();
  const lex = useLexicon();
  const content = useContent();
  // The first card is picked once, when the screen opens.
  const [initial] = useState(() => {
    const s: Session = { count: 0, done: 0, graded: [], extraNew: 0, lastId: null };
    const c = pickNext(store.progress, lex, s);
    return { session: { ...s, lastId: c?.id ?? null }, card: c };
  });
  const [session, setSession] = useState<Session>(initial.session);
  const [card, setCard] = useState<Card | null>(initial.card);
  const [flipped, setFlipped] = useState(false);
  const [suggest, setSuggest] = useState<Grade | null>(null);
  const [typed, setTyped] = useState('');
  const [verdict, setVerdict] = useState<{ kind: Verdict; typed: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const word = card ? lex.byId.get(card.wordId) : undefined;
  const isTeach = card?.state === 'new' && card.dir === 'rec';
  const typing = card?.dir === 'prod' && p.settings.typeProduction !== false;

  /** Picks the next card for an updated session and resets the per-card UI state. */
  const moveTo = (next: Session) => {
    const c = pickNext(store.progress, lex, next);
    setSession({ ...next, lastId: c?.id ?? next.lastId });
    setCard(c);
    setFlipped(false);
    setSuggest(null);
    setTyped('');
    setVerdict(null);
  };
  /** After answering a card. */
  const advance = (graded?: Grade) =>
    moveTo({ ...session, count: session.count + 1, done: session.done + 1, graded: graded ? [...session.graded, graded] : session.graded });

  // Autoplay the word when a card appears.
  useEffect(() => {
    if (!card || !word) return;
    if (card.dir === 'rec' && (p.settings.autoplay || (p.settings.listening && !isTeach))) void speak(word.ko);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the card changes
  }, [card?.id, card?.reps]);

  const flip = useCallback(
    (suggested?: Grade) => {
      if (!card || !word || flipped) return;
      setFlipped(true);
      if (suggested) setSuggest(suggested);
      if (card.dir === 'prod' || p.settings.listening) void speak(word.ko);
    },
    [card, word, flipped, p.settings.listening]
  );

  const grade = (g: Grade) => {
    if (!card || !flipped) return;
    update((d) => answer(d, card, g));
    advance(g);
  };

  const check = (value: string) => {
    if (flipped || !word) return;
    const r = checkTyped(word, value);
    setVerdict({ kind: r.verdict, typed: value });
    flip(r.suggest);
  };

  const teachGotIt = () => {
    if (!card) return;
    update((d) => introduce(d, card));
    advance();
  };
  const teachKnown = () => {
    if (!card) return;
    update((d) => answer(d, card, 4));
    advance();
  };

  // Keyboard shortcuts, re-bound on each render so the handler always sees current state.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('.modal-wrap')) return;
      const t = e.target as HTMLElement;
      const inField = t.tagName === 'INPUT' || t.tagName === 'TEXTAREA';
      if (e.key === ' ' || (e.key === 'Enter' && !inField)) {
        if (inField && e.key === ' ') return;
        if (!card) return;
        e.preventDefault();
        if (isTeach) teachGotIt();
        else if (flipped) grade(suggest ?? 3);
        else if (!typing) flip();
        return;
      }
      if (inField && !flipped) return;
      if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        grade(Number(e.key) as Grade);
      }
      if ((e.key === 'r' || e.key === 'R') && word && !inField) void speak(word.ko);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const focusUnit = p.unitFocus ? content.units.find((u) => u.id === p.unitFocus) : undefined;
  const c = counts(p, lex);
  const header = (
    <>
      <div className="rv-top">
        <Link to="/home" className="btn ghost small">← Home</Link>
        <div className="due-mini">
          <span className="learning">{c.learning}</span>
          <span className="review">{c.review}</span>
          <span className="new">{Math.min(newRemaining(p) + session.extraNew, c.newCount + session.extraNew)}</span>
        </div>
        <span className="muted small">{session.done} done</span>
      </div>
      {focusUnit && (
        <div className="focus-banner">
          New words from <b>{focusUnit.icon} {focusUnit.title}</b>{' '}
          <button type="button" className="link" onClick={() => { update((d) => (d.unitFocus = null)); moveTo(session); }}>
            show all units
          </button>
        </div>
      )}
    </>
  );

  if (!card || !word) return <DoneScreen session={session} onMore={() => moveTo({ ...session, extraNew: session.extraNew + 5 })} />;

  if (isTeach) {
    return (
      <>
        {header}
        <div className="flash teach">
          <div className="badge new">NEW WORD</div>
          <div className="fl-ko">{word.ko} <SpeakButton text={word.ko} className="big" /></div>
          <Roman text={word.ko} />
          <div className="fl-en">{word.en}</div>
          <Example ko={word.exKo} en={word.exEn} />
          <div className="say-it">Say it out loud: <MicButton target={word.ko} /></div>
        </div>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={teachKnown}>I already know this</button>
          <button type="button" className="btn primary" onClick={teachGotIt}>Got it → <kbd>Space</kbd></button>
        </div>
      </>
    );
  }

  const grades = flipped && (
    <div className="grades">
      {([1, 2, 3, 4] as Grade[]).map((g) => {
        const pv = preview(card);
        return (
          <button type="button" key={g} className={`grade g${g} ${suggest === g ? 'suggest' : ''}`} onClick={() => grade(g)}>
            <small>{pv[g]}</small>
            <b>{LABELS[g]}</b>
            <kbd>{g}</kbd>
          </button>
        );
      })}
    </div>
  );

  if (card.dir === 'rec') {
    const listening = p.settings.listening;
    return (
      <>
        {header}
        <div className="flash">
          <div className="badge">{listening ? 'LISTEN' : 'KOREAN → ENGLISH'}</div>
          {listening ? (
            <div className="fl-listen">
              <SpeakButton text={word.ko} className="huge" />
              <p className="muted">What does this mean?</p>
            </div>
          ) : (
            <>
              <div className="fl-ko">{word.ko} <SpeakButton text={word.ko} className="big" /></div>
              <Roman text={word.ko} />
            </>
          )}
          {flipped && (
            <div className="answer">
              {listening && (<><div className="fl-ko small">{word.ko}</div><Roman text={word.ko} /></>)}
              <div className="fl-en">{word.en}</div>
              <Example ko={word.exKo} en={word.exEn} />
              <div className="say-it">Practice saying it: <MicButton target={word.ko} /></div>
            </div>
          )}
        </div>
        <div className="actions">
          {grades || (
            <button type="button" className="btn primary block" onClick={() => flip()}>
              Show answer <kbd>Space</kbd>
            </button>
          )}
        </div>
      </>
    );
  }

  // English → Korean
  return (
    <>
      {header}
      <div className="flash">
        <div className="badge prod">ENGLISH → KOREAN</div>
        <div className="fl-en big">{word.en}</div>
        {word.exEn && <div className="muted hint">e.g. “{word.exEn}”</div>}
        {typing ? (
          <div className="type-area">
            <KoreanInput value={typed} onChange={setTyped} onEnter={check} placeholder="Type the Korean word…" disabled={flipped} autoFocus inputRef={inputRef} />
            <div className="check-out">{verdict && <VerdictText v={verdict.kind} typed={verdict.typed} />}</div>
          </div>
        ) : (
          <p className="muted">Say or think of the Korean, then reveal.</p>
        )}
        {flipped && (
          <div className="answer">
            <div className="fl-ko">{word.ko} <SpeakButton text={word.ko} className="big" /></div>
            <Roman text={word.ko} />
            <Example ko={word.exKo} en={word.exEn} />
          </div>
        )}
      </div>
      <div className="actions">
        {grades ||
          (typing ? (
            <button type="button" className="btn primary block" onClick={() => check(typed)}>
              Check <kbd>Enter</kbd>
            </button>
          ) : (
            <>
              <MicButton target={word.ko} className="big" />{' '}
              <button type="button" className="btn primary" onClick={() => flip()}>
                Show answer <kbd>Space</kbd>
              </button>
            </>
          ))}
      </div>
    </>
  );
}

function VerdictText({ v, typed }: { v: Verdict; typed: string }) {
  if (v === 'correct') return <span className="ok-text">✓ Correct!</span>;
  if (v === 'almost') return <><span className="mid-text">Almost!</span> You typed <b>{typed}</b></>;
  if (v === 'wrong') return <><span className="bad-text">✗</span> You typed <b>{typed}</b></>;
  return <span className="muted">Revealed</span>;
}

/** End of session: summary, next learning card time, and "Learn 5 more". */
function DoneScreen({ session, onMore }: { session: Session; onMore: () => void }) {
  const p = useProgress();
  const lex = useLexicon();
  const correct = session.graded.filter((g) => g > 1).length;
  const later = Object.values(p.cards)
    .filter((x) => x.state === 'learning' || x.state === 'relearning')
    .sort((a, b) => a.due - b.due)[0];
  const canLearnMore = nextNewCards(p, lex, 1, p.unitFocus).length > 0;
  return (
    <div className="done-screen">
      <div className="done-emoji">🎉</div>
      <h2>{session.done ? '수고했어요! Great work!' : 'Nothing due right now'}</h2>
      {session.done ? (
        <p>
          You studied <b>{session.done}</b> card{session.done > 1 ? 's' : ''}
          {session.graded.length > 0 && (<> with <b>{Math.round((correct / session.graded.length) * 100)}%</b> recall</>)}.
        </p>
      ) : (
        <p>Your memory is fresh. Come back later, or learn some new words.</p>
      )}
      {later && <p className="muted">Next learning card is due in {fmtInterval(later.due - Date.now())}.</p>}
      {p.unitFocus && (
        <p className="muted">
          You're focused on one unit —{' '}
          <button type="button" className="link" onClick={() => update((d) => (d.unitFocus = null))}>switch to all units</button>.
        </p>
      )}
      <div className="actions center">
        {canLearnMore && <button type="button" className="btn" onClick={onMore}>Learn 5 more new words</button>}
        <Link className="btn primary" to="/home">Back home</Link>
      </div>
      <div className="suggest-row">
        <Link className="tile" to="/stories">📖<b>Read a story</b><small>See your words in context</small></Link>
        <Link className="tile" to="/talk">💬<b>Have a conversation</b><small>Use them for real</small></Link>
      </div>
    </div>
  );
}
