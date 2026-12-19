/**
 * A scripted role-play: a branching dialogue graph (see `Dialogue` in types.ts).
 *
 * The partner says a node's line; the learner replies in one of three modes:
 *  - choose: tap one of the node's choices
 *  - type:   type the reply in Korean; it is matched to the closest choice (≥ 80% accepted, ≥ 50% "did you mean")
 *  - speak:  say it; speech is matched the same way (≥ 65% accepted, it is noisier than typing)
 * A choice marked `bad` shows why it's unnatural and stays on the node. Reaching `END` completes the dialogue.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { MicButton, SpeakButton, Tokens } from '../components/common';
import { useTokenGloss } from '../components/Gloss';
import { KoreanInput } from '../components/KoreanInput';
import { similarity } from '../lib/hangul';
import { canListen, isListenCancelled, listen, speak } from '../lib/speech';
import { addCustomWord, ensureStudyCard } from '../lib/words';
import { useContent, useLexicon } from '../state/AppContext';
import { addXP, finishLesson } from '../state/progress';
import { update, useProgress } from '../state/store';
import type { Dialogue, DialogueChoice, RolePlayMode } from '../types';

type LogEntry = { who: 'npc' | 'me'; ko: string; en: string; bad?: boolean } | { who: 'fb'; text: string };

/** Strips a leading stage direction such as "(smiling) " from a line. */
const spoken = (ko: string) => ko.replace(/^\(.*?\)\s*/, '');

/** The choice closest to any of the given texts, by jamo similarity. */
export function matchBest(texts: string[], choices: DialogueChoice[]): { best: DialogueChoice | null; score: number } {
  let best: DialogueChoice | null = null;
  let score = 0;
  for (const t of texts) {
    for (const c of choices) {
      const s = similarity(t, c.ko);
      if (s > score) {
        score = s;
        best = c;
      }
    }
  }
  return { best, score };
}

export function RolePlay({ id }: { id: string }) {
  const content = useContent();
  const d = content.dialogues.find((x) => x.id === id);
  if (!d) return <p>Dialogue not found. <Link to="/talk">Back</Link></p>;
  return <RolePlayGame d={d} />;
}

function RolePlayGame({ d }: { d: Dialogue }) {
  const p = useProgress();
  const lex = useLexicon();
  const mode: RolePlayMode = p.settings.rpMode === 'speak' && !canListen ? 'choose' : p.settings.rpMode || 'choose';
  const hints = p.settings.rpHints !== false;
  const [node, setNode] = useState('start');
  const [log, setLog] = useState<LogEntry[]>(() => [{ who: 'npc', ko: spoken(d.nodes.start.ko), en: d.nodes.start.en }]);
  const [typingDots, setTypingDots] = useState(false);
  const [finished, setFinished] = useState<{ first: boolean } | null>(null);
  const [round, setRound] = useState(0);
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void speak(spoken(d.nodes.start.ko));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  useEffect(() => {
    const last = chatRef.current?.lastElementChild;
    last?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [log.length]);

  const finish = () => {
    let first = false;
    update((draft) => {
      first = finishLesson(draft, 'dialogues', d.id);
      if (first) addXP(draft, 15);
    });
    setFinished({ first });
  };

  /** Applies the learner's reply. `said` and `score` are set when it came from typing or speech. */
  const choose = (c: DialogueChoice, said?: string, score?: number) => {
    const entries: LogEntry[] = [{ who: 'me', ko: c.ko, en: c.en, bad: !!c.bad }];
    if (said && score !== undefined && score < 0.97 && !c.bad) {
      entries.push({ who: 'fb', text: `Accepted! You ${mode === 'speak' ? 'said' : 'typed'} “${said}” — compare it with the exact form above.` });
    }
    void speak(c.ko);
    if (c.bad) {
      setLog((l) => [...l, ...entries, { who: 'fb', text: c.bad! }]);
      return;
    }
    update((draft) => addXP(draft, 2));
    setLog((l) => [...l, ...entries]);
    const next = c.next ? d.nodes[c.next] : undefined;
    if (c.next === 'END' || !next) return finish();
    setTypingDots(true);
    setTimeout(() => {
      setTypingDots(false);
      setLog((l) => [...l, { who: 'npc', ko: spoken(next.ko), en: next.en }]);
      setNode(c.next!);
      void speak(spoken(next.ko));
      if (!next.choices.length) finish();
    }, 700);
  };

  const replay = () => {
    setNode('start');
    setLog([{ who: 'npc', ko: spoken(d.nodes.start.ko), en: d.nodes.start.en }]);
    setFinished(null);
    setRound((r) => r + 1);
  };

  const phrases = log.filter((m): m is Extract<LogEntry, { who: 'me' }> => m.who === 'me' && !m.bad);

  return (
    <>
      <Link to="/talk" className="btn ghost small">← Conversations</Link>
      <div className="rp-head">
        <span className="st-emoji big">{d.emoji}</span>
        <div>
          <h1 className="ko">{d.title}</h1>
          <p className="muted">{d.titleEn} · with {d.npc}</p>
        </div>
      </div>
      <div className="scene">🎬 {d.setting}</div>
      <div className="toolbar">
        <div className="seg">
          {([['choose', '👆 Choose'], ['type', '⌨️ Type'], ['speak', '🎤 Speak']] as [RolePlayMode, string][])
            .filter(([m]) => m !== 'speak' || canListen)
            .map(([m, label]) => (
              <button type="button" key={m} className={mode === m ? 'on' : ''} onClick={() => update((draft) => (draft.settings.rpMode = m))}>
                {label}
              </button>
            ))}
        </div>
        <label className="small">
          <input type="checkbox" checked={hints} onChange={(e) => update((draft) => (draft.settings.rpHints = e.target.checked))} /> Show English hints
        </label>
      </div>
      <div className="chat" ref={chatRef}>
        {log.map((m, i) => (m.who === 'fb' ? <div key={i} className="fb-bubble">💡 {m.text}</div> : <Bubble key={i} m={m} npc={d.npc} hints={hints} />))}
      </div>
      <div className="reply">
        {finished ? (
          <div className="card center finish">
            <div className="done-emoji">🎉</div>
            <h3>대화 완료! Conversation complete{finished.first ? ' · +15 XP' : ''}</h3>
            <p className="muted">Try it again in {mode === 'choose' ? '⌨️ Type or 🎤 Speak mode for a real challenge' : 'another mode, or take a different path'}.</p>
            <div className="actions center">
              <AddPhrasesButton phrases={phrases} source={`dialogue: ${d.titleEn}`} lexAll={lex} />
              <button type="button" className="btn" onClick={replay}>↻ Replay</button>
              <Link className="btn primary" to="/talk">More conversations</Link>
            </div>
          </div>
        ) : typingDots ? (
          <div className="typing"><i /><i /><i /></div>
        ) : (
          <ReplyArea key={node + mode} choices={d.nodes[node].choices} mode={mode} hints={hints} onChoose={choose} />
        )}
      </div>
    </>
  );
}

function Bubble({ m, npc, hints }: { m: { who: 'npc' | 'me'; ko: string; en: string; bad?: boolean }; npc: string; hints: boolean }) {
  const mine = m.who === 'me';
  const [revealed, setRevealed] = useState(false);
  const openGloss = useTokenGloss(m.ko, m.en);
  return (
    <div className={`msg ${mine ? 'me' : 'them'} ${m.bad ? 'bad' : ''}`}>
      {!mine && <div className="who">{npc.split(' ')[0]}</div>}
      <div className="bubble">
        <div className="b-ko"><Tokens sentence={m.ko} onTap={openGloss} /></div>
        <div className={`b-en ${mine || hints || revealed ? '' : 'hidden'}`}>{m.en}</div>
        <div className="b-tools">
          <SpeakButton text={m.ko} />
          {!mine && <MicButton target={m.ko} />}
          {!mine && !hints && !revealed && (
            <button type="button" className="link small" onClick={() => setRevealed(true)}>EN</button>
          )}
        </div>
      </div>
    </div>
  );
}

function ReplyArea({ choices, mode, hints, onChoose }: { choices: DialogueChoice[]; mode: RolePlayMode; hints: boolean; onChoose: (c: DialogueChoice, said?: string, score?: number) => void }) {
  const [peek, setPeek] = useState(false);
  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState<ReactNode>(null);
  const [listening, setListening] = useState(false);
  if (!choices.length) return null;

  if (mode === 'choose') {
    return (
      <>
        <p className="muted small">Choose your reply:</p>
        <div className="choices">
          {choices.map((c, i) => (
            <button type="button" key={i} className="choice" onClick={() => onChoose(c)}>
              <span className="ko">{c.ko}</span>
              {hints && <small>{c.en}</small>}
            </button>
          ))}
        </div>
      </>
    );
  }

  const prompts = (
    <>
      <p className="muted small">Say one of these in Korean:</p>
      <ul className="prompts">
        {choices.map((c, i) => (
          <li key={i}>“{c.en}” <span className={`peek ko ${peek ? '' : 'hidden'}`}>{c.ko}</span></li>
        ))}
      </ul>
      <button type="button" className="link small" onClick={() => setPeek(!peek)}>👀 Peek at the Korean</button>
    </>
  );

  if (mode === 'type') {
    const submit = (v: string) => {
      if (!v.trim()) return;
      const { best, score } = matchBest([v], choices);
      if (best && score >= 0.8) return onChoose(best, v, score);
      setFeedback(
        best && score >= 0.5 ? (
          <>Close! Did you mean <b className="ko">{best.ko}</b>? <button type="button" className="btn small" onClick={() => onChoose(best)}>Use it</button></>
        ) : (
          "Hmm, that doesn't match any reply. Try again or peek at the Korean."
        )
      );
    };
    return (
      <>
        {prompts}
        <KoreanInput value={text} onChange={setText} onEnter={submit} placeholder="Type your reply in Korean…" send="Send" autoFocus />
        <div className="rp-fb">{feedback}</div>
      </>
    );
  }

  const speakReply = async () => {
    if (listening) return; // a second tap would only interrupt the first
    setListening(true);
    setFeedback(null);
    try {
      const alts = await listen();
      const { best, score } = matchBest(alts, choices);
      if (best && score >= 0.65) {
        setListening(false);
        return onChoose(best, alts[0], similarity(alts[0], best.ko));
      }
      setFeedback(
        <>Heard “<b>{alts[0]}</b>” — {best && score > 0.4 ? (<>closest is <span className="ko">{best.ko}</span> <SpeakButton text={best.ko} />. Try again!</>) : 'try again.'}</>
      );
    } catch (err) {
      if (!isListenCancelled(err)) setFeedback(<span className="bad-text">{(err as Error).message}</span>);
    }
    setListening(false);
  };
  return (
    <>
      {prompts}
      <div className="center">
        <button type="button" className={`btn primary big-mic ${listening ? 'listening' : ''}`} onClick={speakReply}>
          {listening ? 'Listening…' : '🎤 Tap and speak'}
        </button>
      </div>
      <div className="rp-fb center">{feedback}</div>
    </>
  );
}

/** Turns the learner's replies into custom study words. */
function AddPhrasesButton({ phrases, source, lexAll }: { phrases: { ko: string; en: string }[]; source: string; lexAll: ReturnType<typeof useLexicon> }) {
  const [added, setAdded] = useState<number | null>(null);
  if (added !== null) return <span className="pill ok">Added {added} new phrase{added === 1 ? '' : 's'} ✓</span>;
  return (
    <button
      type="button"
      className="btn"
      onClick={() => {
        let n = 0;
        update((draft) => {
          for (const ph of phrases) {
            const w = addCustomWord(draft, lexAll, { ko: ph.ko, en: ph.en, source });
            if (w && ensureStudyCard(draft, w.id)) n++;
          }
        });
        setAdded(n);
      }}
    >
      + Add my {phrases.length} phrases to study cards
    </button>
  );
}
