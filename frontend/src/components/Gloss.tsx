/**
 * The word popover that opens when a Korean word is tapped in a story, dialogue or chat.
 *
 * It shows the word's meaning (from the story's gloss, else the lexicon with particle stripping), plays it,
 * and lets the learner add it to their study cards. If no meaning is known and AI is available, it can ask
 * the server to explain the word in its sentence.
 *
 * Usage: wrap the app in <GlossProvider>, then `const openGloss = useGloss(); openGloss(el, { ko, ... })`.
 */
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '../api/client';
import { speak } from '../lib/speech';
import { status } from '../lib/srs';
import { addCustomWord, ensureStudyCard, findByKo, lookupWord } from '../lib/words';
import { useAi, useLexicon } from '../state/AppContext';
import { update, useProgress } from '../state/store';
import { Roman, SpeakButton } from './common';
import { useToast } from './Toasts';

export interface GlossRequest {
  /** The word exactly as tapped. */
  ko: string;
  /** Meaning from the story gloss; when omitted it is looked up in the lexicon. */
  meaning?: string;
  /** Dictionary form, when the meaning came from particle stripping. */
  base?: string;
  /** The sentence it appeared in, used for AI explanations and as the example for a new custom word. */
  sentence?: string;
  sentenceEn?: string;
}

type Open = (anchor: HTMLElement, req: GlossRequest) => void;
const GlossContext = createContext<Open>(() => {});

export const useGloss = () => useContext(GlossContext);

/**
 * Opens a gloss for a tapped token. A meaning from a story's gloss takes priority, but the lexicon is
 * still searched (with particle stripping) so the popover can link to the dictionary word: tapping
 * 학교에 offers the existing card for 학교 instead of creating a duplicate custom word.
 */
export function useTokenGloss(sentence?: string, sentenceEn?: string) {
  const open = useGloss();
  const lex = useLexicon();
  return useCallback(
    (word: string, el: HTMLElement, meaning?: string) => {
      const found = lookupWord(lex, word);
      open(el, { ko: word, meaning: meaning ?? found?.meaning, base: found?.base, sentence, sentenceEn });
    },
    [open, lex, sentence, sentenceEn]
  );
}

export function GlossProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ anchor: HTMLElement; req: GlossRequest } | null>(null);
  const open = useCallback<Open>((anchor, req) => setState({ anchor, req }), []);
  const close = useCallback(() => setState(null), []);
  return (
    <GlossContext.Provider value={open}>
      {children}
      {state && <GlossPopover key={state.req.ko + state.anchor.offsetTop} anchor={state.anchor} req={state.req} onClose={close} />}
    </GlossContext.Provider>
  );
}

function GlossPopover({ anchor, req, onClose }: { anchor: HTMLElement; req: GlossRequest; onClose: () => void }) {
  const p = useProgress();
  const lex = useLexicon();
  const ai = useAi();
  const toast = useToast();
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0, width: 320 });
  const [meaning, setMeaning] = useState(req.meaning);
  const [added, setAdded] = useState(false);
  const [thinking, setThinking] = useState(false);

  const word = findByKo(lex, req.ko) ?? (req.base ? findByKo(lex, req.base) : undefined);
  const card = word ? p.cards[`${word.id}:rec`] : undefined;

  // Position under the tapped word, kept inside the viewport.
  useLayoutEffect(() => {
    const r = anchor.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 16);
    const left = Math.max(8, Math.min(window.scrollX + r.left + r.width / 2 - width / 2, window.scrollX + window.innerWidth - width - 8));
    setPos({ left, top: window.scrollY + r.bottom + 8, width });
  }, [anchor]);

  useEffect(() => {
    if (p.settings.autoplay) void speak(req.ko);
    // Close on a click anywhere outside the popover (taps on other tokens open a new popover instead).
    const onDoc = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (!ref.current?.contains(t) && !t.closest('.tok')) onClose();
    };
    const id = setTimeout(() => document.addEventListener('click', onDoc), 0);
    return () => {
      clearTimeout(id);
      document.removeEventListener('click', onDoc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per popover
  }, []);

  const add = () => {
    update((draft) => {
      if (word) ensureStudyCard(draft, word.id);
      else {
        const plain = (meaning || '').replace(/\s*\(.*\)\s*$/, '') || meaning || '';
        const w = addCustomWord(draft, lex, { ko: req.base || req.ko, en: plain, exKo: req.sentence, exEn: req.sentenceEn, source: 'story' });
        if (w) ensureStudyCard(draft, w.id);
      }
    });
    setAdded(true);
  };

  const explain = async () => {
    if (!req.sentence) return;
    setThinking(true);
    try {
      setMeaning((await api.aiExplain(req.sentence, req.ko)).text);
    } catch (err) {
      toast((err as Error).message, 'bad');
    }
    setThinking(false);
  };

  return (
    <div ref={ref} className="gloss-pop" style={{ left: pos.left, top: pos.top, width: pos.width }} role="dialog" aria-label={`Meaning of ${req.ko}`}>
      <div className="gp-head">
        <span className="gp-ko">{req.ko}</span>
        <SpeakButton text={req.ko} />
      </div>
      <Roman text={req.ko} />
      <div className="gp-mean" style={{ whiteSpace: 'pre-line' }}>
        {meaning || <i>No gloss available</i>}
      </div>
      {word && word.ko !== req.ko && (
        <div className="gp-dict">
          Dictionary entry: <b>{word.ko}</b> — {word.en}
        </div>
      )}
      <div className="gp-actions">
        {added ? (
          <span className="pill ok">Added ✓ — it'll appear in your next review</span>
        ) : card ? (
          <span className="pill ok">In your cards · {status(card)}</span>
        ) : meaning || word ? (
          <button type="button" className="btn small" onClick={add}>
            + Add to study cards
          </button>
        ) : null}
        {!meaning && ai.enabled && req.sentence && (
          <button type="button" className="btn small ghost" onClick={explain} disabled={thinking}>
            {thinking ? 'Thinking…' : '✨ Explain'}
          </button>
        )}
      </div>
    </div>
  );
}
