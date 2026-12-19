/**
 * Small presentational building blocks used across screens.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { canListen, isListenCancelled, listen, speak } from '../lib/speech';
import { romanize, similarity } from '../lib/hangul';
import { clamp, stripPunct } from '../lib/util';
import { hasHangul } from '../lib/hangul';
import { addXP } from '../state/progress';
import { update, useProgress } from '../state/store';

/** 🔊 button that reads Korean text aloud; shows a "playing" state while speaking. */
export function SpeakButton({ text, className = '' }: { text: string; className?: string }) {
  const [playing, setPlaying] = useState(false);
  if (!text) return null;
  return (
    <button
      type="button"
      className={`spk ${className} ${playing ? 'playing' : ''}`}
      title="Listen (R)"
      aria-label={`Listen: ${text}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setPlaying(true);
        void speak(text).then(() => setPlaying(false));
      }}
    >
      🔊
    </button>
  );
}

/**
 * 🎤 button that scores the learner's pronunciation. It listens, compares each recognised alternative with
 * the target by jamo similarity, and shows the best score. 85%+ earns 1 XP. Hidden in browsers without
 * speech recognition.
 */
export function MicButton({ target, className = '' }: { target: string; className?: string }) {
  const [state, setState] = useState<{ listening: boolean; result: ReactNode | null }>({ listening: false, result: null });
  if (!canListen) return null;
  const run = async () => {
    if (state.listening) return;
    setState({ listening: true, result: <span className="muted">Listening… speak now</span> });
    try {
      const alts = await listen();
      const scored = alts.map((a) => ({ a, score: similarity(a, target) })).sort((x, y) => y.score - x.score);
      const { a: best, score } = scored[0] ?? { a: '', score: 0 };
      const pct = Math.round(score * 100);
      const cls = pct >= 85 ? 'ok' : pct >= 60 ? 'mid' : 'bad';
      const msg = pct >= 95 ? 'Perfect! 완벽해요!' : pct >= 85 ? 'Great! 잘했어요!' : pct >= 60 ? 'Close — listen and try again' : 'Not quite — listen and try again';
      if (pct >= 85) update((p) => addXP(p, 1));
      setState({
        listening: false,
        result: (
          <>
            <span className={`score ${cls}`}>{pct}%</span> {msg}
            <div className="heard">
              Heard: <b>{best}</b>
            </div>
          </>
        )
      });
    } catch (err) {
      if (isListenCancelled(err)) return setState({ listening: false, result: null });
      setState({ listening: false, result: <span className="bad-text">{(err as Error).message}</span> });
    }
  };
  return (
    <>
      <button type="button" className={`mic ${className} ${state.listening ? 'listening' : ''}`} title="Say it — get a pronunciation score" aria-label="Speak" onClick={run}>
        🎤
      </button>
      {state.result && <div className="pron-out">{state.result}</div>}
    </>
  );
}

/** Romanisation under Korean text, shown only when the learner turned it on (or `force`). */
export function Roman({ text, force = false }: { text: string; force?: boolean }) {
  const p = useProgress();
  if (!force && !p.settings.romanization) return null;
  return <div className="roman">{romanize(text)}</div>;
}

/** Circular progress ring with a label in the middle. */
export function Ring({ pct, size = 120, label, sub }: { pct: number; size?: number; label: ReactNode; sub?: string }) {
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  const off = c * (1 - clamp(pct, 0, 1));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-bg" />
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-fg" strokeDasharray={c} strokeDashoffset={off} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="ring-label">
        <b>{label}</b>
        {sub && <small>{sub}</small>}
      </div>
    </div>
  );
}

/** Horizontal progress bar. */
export function Bar({ pct, className = '' }: { pct: number; className?: string }) {
  return (
    <div className={`bar ${className}`} role="progressbar" aria-valuenow={Math.round(clamp(pct, 0, 1) * 100)}>
      <i style={{ width: `${Math.round(clamp(pct, 0, 1) * 100)}%` }} />
    </div>
  );
}

/**
 * Renders a sentence with each Korean word as a tappable token. Punctuation around a word stays outside
 * the token, so tapping "학교에서," looks up "학교에서".
 */
export function Tokens({ sentence, onTap }: { sentence: string; onTap?: (word: string, el: HTMLElement) => void }) {
  return (
    <>
      {sentence.split(/(\s+)/).map((part, i) => {
        if (!part || /^\s+$/.test(part)) return part;
        const clean = stripPunct(part);
        if (!clean || !hasHangul(clean)) return <span key={i}>{part}</span>;
        const start = part.indexOf(clean[0]);
        return (
          <span key={i}>
            {part.slice(0, start)}
            <span
              className="tok"
              role="button"
              tabIndex={0}
              onClick={(e) => onTap?.(clean, e.currentTarget)}
              onKeyDown={(e) => e.key === 'Enter' && onTap?.(clean, e.currentTarget)}
            >
              {clean}
            </span>
            {part.slice(start + clean.length)}
          </span>
        );
      })}
    </>
  );
}

/** A dialog over a dimmed background; closes on ✕, Escape or a click outside. */
export function Modal({ onClose, wide = false, children }: { onClose: () => void; wide?: boolean; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true">
        <button type="button" className="modal-x" aria-label="Close" onClick={onClose}>
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}

/** A Korean example sentence with its translation and audio. */
export function Example({ ko, en, mic = false }: { ko?: string; en?: string; mic?: boolean }) {
  if (!ko) return null;
  return (
    <div className="example">
      <div>
        {ko} <SpeakButton text={ko} /> {mic && <MicButton target={ko} />}
      </div>
      <div className="muted">{en}</div>
    </div>
  );
}
