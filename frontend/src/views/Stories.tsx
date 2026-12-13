/**
 * Stories: the library (built-in plus AI-generated) and the reader.
 *
 * The reader shows each sentence as tappable words (meanings come from the story's gloss, else the
 * lexicon), with per-sentence audio, shadowing (🎤), translations, an optional AI breakdown, a read-aloud
 * mode that highlights each sentence, and a comprehension quiz.
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { MicButton, SpeakButton, Tokens } from '../components/common';
import { useTokenGloss } from '../components/Gloss';
import { useToast } from '../components/Toasts';
import { speak, stopSpeaking } from '../lib/speech';
import { knownWords } from '../lib/words';
import { useAi, useAllStories, useContent, useLexicon } from '../state/AppContext';
import { addXP } from '../state/progress';
import { store, update, useProgress } from '../state/store';
import type { Level, Story } from '../types';

const LEVEL: Record<number, string> = { 1: 'Beginner', 2: 'Elementary', 3: 'Pre-intermediate' };

/** Parses a gloss ("word=meaning" per line) into a lookup table. */
export function parseGloss(gloss: string | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  for (const line of String(gloss || '').trim().split('\n')) {
    const i = line.indexOf('=');
    if (i > 0) map[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return map;
}

export function Stories() {
  const { id } = useParams();
  return id ? <Reader key={id} id={id} /> : <Library />;
}

function Library() {
  const p = useProgress();
  const content = useContent();
  const ai = useAi();
  const lex = useLexicon();
  const toast = useToast();
  const navigate = useNavigate();
  const [level, setLevel] = useState<Level>(p.settings.level || 'beginner');
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const mine = p.custom.stories || [];

  const generate = async () => {
    setBusy(true);
    try {
      const st = await api.aiStory({ level, topic: topic.trim(), knownWords: knownWords(store.progress, lex, 200) });
      update((d) => d.custom.stories.push(st));
      navigate(`/stories/${st.id}`);
    } catch (err) {
      toast((err as Error).message, 'bad');
      setBusy(false);
    }
  };

  return (
    <>
      <h1>Stories <span className="ko muted">이야기</span></h1>
      <p className="lead">Read with audio. Tap any word for its meaning, shadow sentences with the mic, then check your understanding.</p>
      <div className="story-grid">
        {content.stories.map((s) => <StoryTile key={s.id} s={s} />)}
      </div>
      <h2>✨ AI stories {!ai.enabled && <small className="muted">(AI is not set up on the server)</small>}</h2>
      <div className="card gen">
        <p>Generate a fresh story at your level that recycles words you've studied.</p>
        <div className="toolbar">
          <select value={level} onChange={(e) => setLevel(e.target.value as Level)} aria-label="Story level">
            <option value="beginner">Beginner</option>
            <option value="elementary">Elementary</option>
            <option value="intermediate">Intermediate</option>
          </select>
          <input className="inp" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic (optional) — e.g. a cat who loves coffee" aria-label="Story topic" />
          <button type="button" className="btn primary" onClick={generate} disabled={!ai.enabled || busy}>
            {busy ? 'Writing your story…' : 'Generate'}
          </button>
        </div>
        {!ai.enabled && <p className="muted small">Start the server with Anthropic credentials to unlock this (see <Link to="/settings">Settings</Link>).</p>}
      </div>
      {mine.length > 0 && (
        <div className="story-grid">
          {mine.slice().reverse().map((s) => <StoryTile key={s.id} s={s} mine />)}
        </div>
      )}
    </>
  );
}

function StoryTile({ s, mine = false }: { s: Story; mine?: boolean }) {
  const p = useProgress();
  const unit = useContent().units.find((u) => u.id === s.unit);
  const done = !!p.done.stories[s.id];
  return (
    <Link className={`story-tile ${done ? 'done' : ''}`} to={`/stories/${s.id}`}>
      <span className="st-emoji">{s.emoji || '📖'}</span>
      <b className="ko">{s.title}</b>
      <span>{s.titleEn || ''}</span>
      <small className="muted">
        {LEVEL[s.level] || ''}
        {unit ? ` · ${unit.icon} ${unit.title}` : mine ? ` · AI${s.topic ? `: ${s.topic}` : ''}` : ''}
      </small>
      {done && <span className="pill ok">✓ read</span>}
      {mine && (
        <button
          type="button"
          className="x"
          title="Delete"
          aria-label={`Delete ${s.title}`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            update((d) => (d.custom.stories = d.custom.stories.filter((x) => x.id !== s.id)));
          }}
        >
          ✕
        </button>
      )}
    </Link>
  );
}

function Reader({ id }: { id: string }) {
  const p = useProgress();
  const ai = useAi();
  const toast = useToast();
  const s = useAllStories().find((x) => x.id === id);
  const [showEn, setShowEn] = useState(false);
  const [openEn, setOpenEn] = useState<Set<number>>(new Set());
  const [reading, setReading] = useState<number | null>(null);
  const [explained, setExplained] = useState<Record<number, string>>({});
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const playing = useRef(false);
  const sentRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Stop reading aloud when leaving the page.
  useEffect(() => () => {
    playing.current = false;
    stopSpeaking();
  }, []);

  if (!s) return <p>Story not found. <Link to="/stories">Back</Link></p>;
  const gloss = parseGloss(s.gloss);
  const done = !!p.done.stories[s.id];

  const readAloud = async () => {
    if (playing.current) {
      playing.current = false;
      stopSpeaking();
      setReading(null);
      return;
    }
    playing.current = true;
    for (let i = 0; i < s.sentences.length && playing.current; i++) {
      setReading(i);
      sentRefs.current[i]?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
      await speak(s.sentences[i][0]);
      await new Promise((r) => setTimeout(r, 350));
    }
    playing.current = false;
    setReading(null);
  };

  const explain = async (i: number) => {
    if (explained[i] !== undefined) {
      setExplained(({ [i]: _, ...rest }) => rest);
      return;
    }
    setExplained((e) => ({ ...e, [i]: 'Thinking…' }));
    try {
      const { text } = await api.aiExplain(s.sentences[i][0]);
      setExplained((e) => ({ ...e, [i]: text }));
    } catch (err) {
      setExplained((e) => ({ ...e, [i]: '⚠ ' + (err as Error).message }));
    }
  };

  const questions = s.questions || [];
  const answered = Object.keys(answers).length;
  const right = questions.filter((q, qi) => answers[qi] === q.a).length;

  return (
    <>
      <Link to="/stories" className="btn ghost small">← Stories</Link>
      <div className="story-head">
        <span className="st-emoji big">{s.emoji || '📖'}</span>
        <div>
          <h1 className="ko">{s.title} <SpeakButton text={s.title} /></h1>
          <p className="muted">{s.titleEn || ''} · {LEVEL[s.level] || ''}</p>
        </div>
      </div>
      <div className="toolbar sticky">
        <button type="button" className="btn primary" onClick={readAloud}>{reading !== null ? '⏸ Stop' : '▶ Read aloud'}</button>
        <button type="button" className="btn" onClick={() => setShowEn(!showEn)}>{showEn ? 'Hide translations' : 'Show translations'}</button>
        <label className="muted small">
          Speed{' '}
          <input type="range" min="0.5" max="1.2" step="0.05" value={p.settings.rate} onChange={(e) => update((d) => (d.settings.rate = Number(e.target.value)))} />
        </label>
      </div>
      <p className="muted small">Tip: tap a word for its meaning · 🔊 listen · 🎤 shadow the sentence{ai.enabled ? ' · ✨ break it down' : ''}</p>
      <div className="story-body">
        {s.sentences.map(([ko, en], i) => (
          <Sentence
            key={i}
            ko={ko}
            en={en}
            gloss={gloss}
            reading={reading === i}
            showEn={showEn || openEn.has(i)}
            onToggleEn={() => !showEn && setOpenEn((o) => { const n = new Set(o); if (n.has(i)) n.delete(i); else n.add(i); return n; })}
            aiEnabled={ai.enabled}
            onExplain={() => explain(i)}
            explanation={explained[i]}
            refEl={(el) => (sentRefs.current[i] = el)}
          />
        ))}
      </div>
      {questions.length > 0 && (
        <>
          <h2>Comprehension check</h2>
          <div className="card story-quiz">
            {questions.map((q, qi) => (
              <div className="sq" key={qi}>
                <p><b>{qi + 1}.</b> {q.q}</p>
                <div className="q-opts">
                  {q.opts.map((o, j) => {
                    const picked = answers[qi];
                    const cls = picked === undefined ? '' : j === q.a ? 'right' : j === picked ? 'wrong' : '';
                    return (
                      <button type="button" key={j} className={`opt ${cls}`} onClick={() => picked === undefined && setAnswers({ ...answers, [qi]: j })}>
                        {o}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="sq-result">
              {answered === questions.length && (<><b>{right} / {answered}</b> correct {right === answered ? '— 완벽해요! 🎉' : ''}</>)}
            </div>
          </div>
        </>
      )}
      <div className="actions center">
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            update((d) => {
              if (!d.done.stories[s.id]) addXP(d, 20);
              d.done.stories[s.id] = true;
            });
            toast('Story complete! +20 XP');
          }}
        >
          {done ? '✓ Read — mark again' : 'Mark as read (+20 XP)'}
        </button>
      </div>
    </>
  );
}

interface SentenceProps {
  ko: string;
  en: string;
  gloss: Record<string, string>;
  reading: boolean;
  showEn: boolean;
  onToggleEn: () => void;
  aiEnabled: boolean;
  onExplain: () => void;
  explanation?: string;
  refEl: (el: HTMLDivElement | null) => void;
}

function Sentence({ ko, en, gloss, reading, showEn, onToggleEn, aiEnabled, onExplain, explanation, refEl }: SentenceProps) {
  const openGloss = useTokenGloss(ko, en);
  return (
    <div
      ref={refEl}
      className={`sent ${reading ? 'reading' : ''}`}
      onClick={(e) => {
        const t = e.target as HTMLElement;
        if (!t.closest('button') && !t.closest('.tok')) onToggleEn();
      }}
    >
      <div className="sent-ko">
        <Tokens sentence={ko} onTap={(word, el) => openGloss(word, el, gloss[word])} />
      </div>
      <div className="sent-tools">
        <SpeakButton text={ko} />
        <MicButton target={ko} />
        {aiEnabled && (
          <button type="button" className="ai-ex" title="Explain this sentence" onClick={onExplain}>✨</button>
        )}
      </div>
      <div className={`sent-en ${showEn ? '' : 'hidden'}`}>{en}</div>
      <div className="sent-ai" style={{ whiteSpace: 'pre-line' }}>{explanation}</div>
    </div>
  );
}
