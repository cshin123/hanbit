/**
 * A text field for typing Korean, with or without a Korean keyboard installed.
 *
 * In "Hangul mode" (the 한 toggle) Latin keys are mapped to jamo with the standard 2-beolsik layout
 * (r = ㄱ, k = ㅏ ...) and composed into syllables as you type, so "gksrnr" becomes 한국. Learners with a
 * Korean IME switch the mode off and the field behaves normally. There is also an on-screen keyboard and,
 * optionally, a 🎤 button that fills the field from speech recognition.
 *
 * The field is controlled (`value` + `onChange`). Because Hangul mode rewrites the text itself, it also
 * restores the caret position after each edit.
 */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { KEYMAP, backspaceKey, hasHangul, insertKey, type Edit } from '../lib/hangul';
import { canListen, isListenCancelled, listen } from '../lib/speech';
import { update, useProgress } from '../state/store';
import { useToast } from './Toasts';

export interface KoreanInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Enter key, the on-screen ⏎ key, or the send button. */
  onEnter?: (value: string) => void;
  /** Speech recognition results, best first (the field is already filled with the best one). */
  onVoice?: (alternatives: string[]) => void;
  placeholder?: string;
  /** Label of a send button; no button when omitted. */
  send?: string;
  mic?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  inputRef?: RefObject<HTMLInputElement>;
}

/** On-screen keyboard rows: Latin keys are shown with the jamo they type. */
const ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '⌫'],
  ['space', '⏎']
];

export function KoreanInput({ value, onChange, onEnter, onVoice, placeholder = 'Type in Korean…', send, mic, disabled, autoFocus, inputRef }: KoreanInputProps) {
  const settings = useProgress().settings;
  const hangulMode = settings.hangulMode !== false;
  const toast = useToast();
  const ownRef = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? ownRef;
  const pendingCaret = useRef<number | null>(null);
  const [shift, setShift] = useState(false);
  const [listening, setListening] = useState(false);

  // After React re-renders the new value, put the caret where the edit left it.
  useLayoutEffect(() => {
    if (pendingCaret.current != null && ref.current) {
      ref.current.setSelectionRange(pendingCaret.current, pendingCaret.current);
      pendingCaret.current = null;
    }
  });

  useEffect(() => {
    if (autoFocus) setTimeout(() => ref.current?.focus(), 30);
  }, [autoFocus, ref]);

  const apply = (edit: Edit) => {
    pendingCaret.current = edit.caret;
    onChange(edit.value);
  };
  const selection = () => {
    const el = ref.current;
    return el ? [el.selectionStart ?? value.length, el.selectionEnd ?? value.length] : [value.length, value.length];
  };
  const typeKey = (key: string) => {
    const [s, e] = selection();
    apply(insertKey(value, s, e, key));
  };
  const backspace = () => {
    const [s, e] = selection();
    apply(backspaceKey(value, s, e));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onEnter?.(value);
      return;
    }
    // Leave the event alone while an OS IME is composing, for shortcuts, or when Hangul mode is off.
    if (e.nativeEvent.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey || e.altKey || !hangulMode) return;
    if (e.key === 'Backspace') {
      const [s, end] = selection();
      if (s === end && s > 0 && hasHangul(value.slice(s - 1, s))) {
        e.preventDefault();
        backspace();
      }
      return;
    }
    if (e.key.length === 1) {
      const jamo = KEYMAP[e.key] || KEYMAP[e.key.toLowerCase()];
      if (jamo) {
        e.preventDefault();
        typeKey(jamo);
      }
    }
  };

  const toggleMode = () => {
    const on = !hangulMode;
    update((p) => (p.settings.hangulMode = on));
    toast(on ? 'Hangul mode on — your English keys type Korean (r=ㄱ, k=ㅏ…)' : 'Hangul mode off — use your own Korean keyboard');
    ref.current?.focus();
  };

  const onScreenKey = (k: string) => {
    if (k === 'shift') return setShift((s) => !s);
    if (k === 'bs') backspace();
    else if (k === 'enter') onEnter?.(value);
    else {
      typeKey(k);
      setShift(false);
    }
    ref.current?.focus();
  };

  const voice = async () => {
    setListening(true);
    try {
      const alts = await listen();
      onChange(alts[0] || '');
      onVoice?.(alts);
    } catch (err) {
      if (!isListenCancelled(err)) toast((err as Error).message, 'bad');
    }
    setListening(false);
  };

  return (
    <div className="kinput-wrap">
      <div className="kinput">
        <input
          ref={ref}
          className="kfield"
          type="text"
          lang="ko"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          aria-label={placeholder}
        />
        <button
          type="button"
          className={`ktoggle ${hangulMode ? 'on' : ''}`}
          title="Hangul mode: type Korean with your English keyboard (2-beolsik layout). Turn off if you use a Korean IME."
          onClick={toggleMode}
        >
          한
        </button>
        <button type="button" className="kkbd-btn" title="On-screen Korean keyboard" onClick={() => update((p) => (p.settings.showKbd = !p.settings.showKbd))}>
          ⌨️
        </button>
        {mic && canListen && (
          <button type="button" className={`kvoice ${listening ? 'listening' : ''}`} title="Speak instead of typing" onClick={voice}>
            🎤
          </button>
        )}
        {send && (
          <button type="button" className="ksend btn primary" onClick={() => onEnter?.(value)} disabled={disabled}>
            {send}
          </button>
        )}
      </div>
      {settings.showKbd && (
        // preventDefault on mousedown keeps focus (and the caret) in the text field.
        <div className="kkbd" onMouseDown={(e) => e.preventDefault()}>
          {ROWS.map((row, i) => (
            <div className="krow" key={i}>
              {row.map((k) => {
                if (k === '⇧') return <button key={k} type="button" className={`kk wide ${shift ? 'on' : ''}`} onClick={() => onScreenKey('shift')}>⇧</button>;
                if (k === '⌫') return <button key={k} type="button" className="kk wide" onClick={() => onScreenKey('bs')}>⌫</button>;
                if (k === 'space') return <button key={k} type="button" className="kk space" onClick={() => onScreenKey(' ')}>space</button>;
                if (k === '⏎') return <button key={k} type="button" className="kk wide" onClick={() => onScreenKey('enter')}>⏎</button>;
                const key = shift && KEYMAP[k.toUpperCase()] ? k.toUpperCase() : k;
                return (
                  <button key={k} type="button" className="kk" onClick={() => onScreenKey(KEYMAP[key])}>
                    <span>{KEYMAP[key]}</span>
                    <small>{k}</small>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
