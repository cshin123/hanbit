/**
 * Hangul: the alphabet course, in five tabs.
 *  - Letters:          every vowel and consonant group, tap to hear
 *  - Syllable builder: pick initial + vowel + final and see/hear the block
 *  - Final consonants: the 7 final sounds and linking (연음)
 *  - Quiz:             12 questions alternating "see the letter" and "hear the letter"; 80% completes a section
 *  - Reading practice: sound out 10 loanwords
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, SpeakButton } from '../components/common';
import { CHO, JUNG, romanize, syllable } from '../lib/hangul';
import { speak } from '../lib/speech';
import { sample, shuffle } from '../lib/util';
import { useContent } from '../state/AppContext';
import { addXP } from '../state/progress';
import { update, useProgress } from '../state/store';
import type { HangulData } from '../types';

type Tab = 'learn' | 'build' | 'batchim' | 'quiz' | 'read';
const TABS: [Tab, string][] = [['learn', 'Letters'], ['build', 'Syllable builder'], ['batchim', 'Final consonants'], ['quiz', 'Quiz'], ['read', 'Reading practice']];

/** Remembered while the app is open, so leaving and coming back keeps the tab (as in the original). */
let lastTab: Tab = 'learn';

export function Hangul() {
  const [tab, setTabState] = useState<Tab>(lastTab);
  const setTab = (t: Tab) => {
    lastTab = t;
    setTabState(t);
  };
  return (
    <>
      <h1>Hangul <span className="ko muted">한글</span></h1>
      <div className="tabs" role="tablist">
        {TABS.map(([k, t]) => (
          <button type="button" role="tab" aria-selected={tab === k} key={k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>
            {t}
          </button>
        ))}
      </div>
      <div className="tab-body">
        {tab === 'learn' && <Letters onQuiz={() => setTab('quiz')} />}
        {tab === 'build' && <Builder />}
        {tab === 'batchim' && <Batchim />}
        {tab === 'quiz' && <Quiz />}
        {tab === 'read' && <Reading />}
      </div>
    </>
  );
}

function Letters({ onQuiz }: { onQuiz: () => void }) {
  const h = useContent().hangul;
  return (
    <>
      <p className="lead">
        Korean syllables are written in <b>blocks</b>: a consonant + a vowel (+ an optional final consonant). Tap any letter to hear it.
      </p>
      {h.groups.map((g) => (
        <div className="card" key={g.id}>
          <h3>{g.title}</h3>
          <p className="muted">{g.note}</p>
          <div className="letters">
            {g.letters.map((l) => (
              <button type="button" key={l[0]} className="letter" title={l[2]} onClick={() => void speak(l[3])}>
                <span className="lt">{l[0]}</span>
                <span className="lr">{l[1]}</span>
                <span className="lx">{l[3]}</span>
              </button>
            ))}
          </div>
          <details>
            <summary>Pronunciation tips</summary>
            <ul>
              {g.letters.map((l) => (
                <li key={l[0]}><b>{l[0]}</b> ({l[1]}) — {l[2]}</li>
              ))}
            </ul>
          </details>
        </div>
      ))}
      <div className="actions center">
        <button type="button" className="btn primary" onClick={onQuiz}>Test yourself →</button>
      </div>
    </>
  );
}

const FINALS = ['', 'ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ', 'ㄲ', 'ㅆ'];

function Builder() {
  const [sel, setSel] = useState({ cho: 'ㄱ', jung: 'ㅏ', jong: '' });
  const syl = syllable(sel.cho, sel.jung, sel.jong);
  const pick = (part: keyof typeof sel, v: string) => {
    const next = { ...sel, [part]: v };
    setSel(next);
    void speak(syllable(next.cho, next.jung, next.jong));
  };
  const row = (part: keyof typeof sel, letters: string[]) => (
    <div className="b-row">
      {letters.map((c) => (
        <button type="button" key={c || 'none'} className={`bk ${sel[part] === c ? 'on' : ''}`} onClick={() => pick(part, c)}>
          {c || '—'}
        </button>
      ))}
    </div>
  );
  return (
    <>
      <p className="lead">
        Build a syllable block. Vowels with a <b>tall</b> line (ㅏ ㅓ ㅣ) sit to the <b>right</b> of the consonant; vowels with a <b>flat</b> line (ㅗ ㅜ ㅡ) sit <b>below</b>. A final consonant (받침) always goes at the bottom.
      </p>
      <div className="builder">
        <div className="b-out">
          <div className="b-syl" data-testid="built-syllable">{syl}</div>
          <div className="b-rom">{romanize(syl)}</div>
          <button type="button" className="btn" onClick={() => void speak(syl)}>🔊 Listen</button>
        </div>
        <div className="b-pick">
          <h4>1 · First consonant</h4>
          {row('cho', CHO)}
          <h4>2 · Vowel</h4>
          {row('jung', JUNG)}
          <h4>3 · Final consonant (optional)</h4>
          {row('jong', FINALS)}
        </div>
      </div>
    </>
  );
}

function Batchim() {
  const p = useProgress();
  const h = useContent().hangul;
  const done = !!p.done.hangul.batchim;
  return (
    <>
      <p className="lead">At the end of a syllable, consonants are pronounced <b>unreleased</b> and collapse into just <b>7 sounds</b>.</p>
      <table className="tbl">
        <thead><tr><th>Written</th><th>Sounds like</th><th>Examples</th></tr></thead>
        <tbody>
          {h.batchim.map((b) => (
            <tr key={b[0]}>
              <td className="ko big">{b[0]}</td>
              <td>{b[1]}</td>
              <td>
                {b[2].split(', ').map((w) => (
                  <button type="button" key={w} className="chip" onClick={() => void speak(w)}>{w} 🔊</button>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="card">
        <h3>Linking (연음)</h3>
        <p>When a syllable ending in a consonant is followed by one starting with silent <b>ㅇ</b>, the consonant slides over:</p>
        <div className="examples">
          {[['한국어', 'han-gu-geo'], ['음악', 'eu-mak'], ['읽어요', 'il-geo-yo'], ['있어요', 'i-sseo-yo']].map(([ko, rom]) => (
            <div className="ex-line" key={ko}><span className="ko">{ko}</span> → <i>{rom}</i> <SpeakButton text={ko} /></div>
          ))}
        </div>
      </div>
      <div className="actions center">
        <button
          type="button"
          className="btn primary"
          onClick={() => update((d) => {
            if (!d.done.hangul.batchim) addXP(d, 10);
            d.done.hangul.batchim = true;
          })}
        >
          {done ? '✓ Completed' : 'Mark as learned'}
        </button>
      </div>
    </>
  );
}

// ───────────────────────── quiz ─────────────────────────

interface Letter {
  ch: string;
  rom: string;
  desc: string;
  ex: string;
}
export interface QuizQuestion {
  l: Letter;
  type: 'see' | 'hear';
  opts: Letter[];
}

type LetterSet = 'vowels' | 'consonants' | 'all';

function letterSet(h: HangulData, which: LetterSet): Letter[] {
  const groups = which === 'vowels' ? h.groups.filter((g) => g.id[0] === 'v') : which === 'consonants' ? h.groups.filter((g) => g.id[0] === 'c') : h.groups;
  return groups.flatMap((g) => g.letters.map((l) => ({ ch: l[0], rom: l[1], desc: l[2], ex: l[3] })));
}

/** Letters that sound the same for most speakers; they are never offered as wrong answers for each other. */
const SAME_SOUND = ['ㅐㅔ', 'ㅒㅖ', 'ㅙㅞㅚ'];

/** Builds up to 12 questions alternating see/hear, each with 3 distractors that sound different. */
export function buildQuiz(h: HangulData, which: LetterSet, rand: () => number = Math.random): QuizQuestion[] {
  const letters = letterSet(h, which);
  return sample(letters, Math.min(12, letters.length), rand).map((l, i) => {
    const same = SAME_SOUND.find((g) => g.includes(l.ch)) ?? l.ch;
    const pool = letters.filter((x) => !same.includes(x.ch));
    return { l, type: i % 2 === 0 ? 'see' : 'hear', opts: shuffle([l, ...sample(pool, 3, rand)], rand) };
  });
}

function Quiz() {
  const p = useProgress();
  const h = useContent().hangul;
  const [q, setQ] = useState<{ set: LetterSet; qs: QuizQuestion[]; i: number; right: number; picked: number | null } | null>(null);

  const start = (set: LetterSet) => setQ({ set, qs: buildQuiz(h, set), i: 0, right: 0, picked: null });
  const current = q && q.i < q.qs.length ? q.qs[q.i] : null;

  // Play the sound automatically on "hear" questions.
  useEffect(() => {
    if (current?.type === 'hear' && q?.picked === null) {
      const id = setTimeout(() => void speak(current.l.ex), 250);
      return () => clearTimeout(id);
    }
  }, [current, q?.picked]);

  // Record a pass when the quiz ends.
  const finished = q && q.i >= q.qs.length;
  const pct = q ? Math.round((q.right / q.qs.length) * 100) : 0;
  useEffect(() => {
    if (!finished || pct < 80 || !q) return;
    update((d) => {
      if (q.set === 'all') d.done.hangul.vowels = d.done.hangul.consonants = true;
      else d.done.hangul[q.set] = true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  if (!q) {
    return (
      <>
        <p className="lead">Choose what to practise. Score 80%+ to complete a section.</p>
        <div className="tiles">
          <button type="button" className="tile" onClick={() => start('vowels')}>ㅏ<b>Vowels</b><small>{p.done.hangul.vowels ? '✓ completed' : '21 letters'}</small></button>
          <button type="button" className="tile" onClick={() => start('consonants')}>ㄱ<b>Consonants</b><small>{p.done.hangul.consonants ? '✓ completed' : '19 letters'}</small></button>
          <button type="button" className="tile" onClick={() => start('all')}>가<b>Everything</b><small>mixed review</small></button>
        </div>
      </>
    );
  }

  if (!current) {
    const pass = pct >= 80;
    return (
      <div className="done-screen">
        <div className="done-emoji">{pass ? '🏆' : '💪'}</div>
        <h2>{pct}%</h2>
        <p>{pass ? 'Excellent — section complete!' : 'Keep practising — you need 80% to complete it.'}</p>
        <div className="actions center">
          <button type="button" className="btn" onClick={() => start(q.set)}>Try again</button>
          <button type="button" className="btn primary" onClick={() => setQ(null)}>Done</button>
        </div>
      </div>
    );
  }

  const choose = (j: number) => {
    if (q.picked !== null) return;
    const ok = current.opts[j].ch === current.l.ch;
    if (ok) update((d) => addXP(d, 1));
    setQ({ ...q, picked: j, right: q.right + (ok ? 1 : 0) });
    void speak(current.l.ex);
  };

  return (
    <div className="quiz-box">
      <div className="q-progress"><Bar pct={q.i / q.qs.length} /><small>{q.i + 1} / {q.qs.length}</small></div>
      {current.type === 'see' ? (
        <><p className="muted">What sound does this letter make?</p><div className="q-letter">{current.l.ch}</div></>
      ) : (
        <><p className="muted">Listen. Which letter is it?</p><div className="q-letter"><SpeakButton text={current.l.ex} className="huge" /></div></>
      )}
      <div className="q-opts">
        {current.opts.map((o, j) => {
          const cls = q.picked === null ? '' : o.ch === current.l.ch ? 'right' : j === q.picked ? 'wrong' : '';
          return (
            <button type="button" key={o.ch} className={`opt ${cls}`} onClick={() => choose(j)}>
              {current.type === 'see' ? o.rom : o.ch}
            </button>
          );
        })}
      </div>
      <div className="q-fb">
        {q.picked !== null && (
          <>
            <b>{current.l.ch}</b> = {current.l.rom} — {current.l.desc} <SpeakButton text={current.l.ex} />{' '}
            <button type="button" className="btn small primary" onClick={() => setQ({ ...q, i: q.i + 1, picked: null })}>Next →</button>
          </>
        )}
      </div>
    </div>
  );
}

// ───────────────────────── reading ─────────────────────────

function Reading() {
  const h = useContent().hangul;
  const newRound = () => {
    const list = sample(h.reading, 10);
    return { list, i: 0, right: 0, picked: null as number | null, opts: optionsFor(list[0]) };
  };
  /** The right meaning plus 3 other meanings, shuffled. */
  const optionsFor = (item: [string, string] | undefined) =>
    item ? shuffle([item[1], ...sample(h.reading.filter((x) => x[1] !== item[1]).map((x) => x[1]), 3)]) : [];
  const [rd, setRd] = useState(newRound);

  const done = rd.i >= rd.list.length;
  useEffect(() => {
    if (done) update((d) => (d.done.hangul.reading = true));
  }, [done]);

  if (done) {
    return (
      <div className="done-screen">
        <div className="done-emoji">📚</div>
        <h2>{rd.right} / {rd.list.length}</h2>
        <p>You can read Korean! Many everyday words are borrowed from English.</p>
        <div className="actions center">
          <button type="button" className="btn" onClick={() => setRd(newRound())}>Another round</button>
          <Link className="btn primary" to="/review">Start learning words →</Link>
        </div>
      </div>
    );
  }

  const [ko, en] = rd.list[rd.i];
  const choose = (j: number) => {
    if (rd.picked !== null) return;
    const ok = rd.opts[j] === en;
    if (ok) update((d) => addXP(d, 1));
    setRd({ ...rd, picked: j, right: rd.right + (ok ? 1 : 0) });
    void speak(ko);
  };
  return (
    <div className="quiz-box">
      <div className="q-progress"><Bar pct={rd.i / rd.list.length} /><small>{rd.i + 1} / {rd.list.length}</small></div>
      <p className="muted">Sound it out, letter by letter. What is it?</p>
      <div className="q-letter word">{ko}</div>
      <div className="q-opts">
        {rd.opts.map((o, j) => {
          const cls = rd.picked === null ? '' : o === en ? 'right' : j === rd.picked ? 'wrong' : '';
          return <button type="button" key={o} className={`opt ${cls}`} onClick={() => choose(j)}>{o}</button>;
        })}
      </div>
      <div className="q-fb">
        {rd.picked !== null && (
          <>
            <b>{ko}</b> <i>{romanize(ko)}</i> = {en} <SpeakButton text={ko} />{' '}
            <button type="button" className="btn small primary" onClick={() => setRd({ ...rd, i: rd.i + 1, picked: null, opts: optionsFor(rd.list[rd.i + 1]) })}>
              Next →
            </button>
          </>
        )}
      </div>
    </div>
  );
}
