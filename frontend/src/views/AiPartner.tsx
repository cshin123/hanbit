/**
 * The AI conversation partner: free conversation in a chosen scenario.
 *
 * Each turn sends the conversation so far to `POST /api/ai/chat`; the server adds the system prompt,
 * calls Claude and returns the reply with a translation, an optional correction of the learner's last
 * message, three suggested replies and up to three new words. The API key stays on the server.
 *
 * The conversation is kept in memory while the app is open, so leaving Talk and coming back resumes it.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { MicButton, SpeakButton, Tokens } from '../components/common';
import { useTokenGloss } from '../components/Gloss';
import { KoreanInput } from '../components/KoreanInput';
import { hasHangul } from '../lib/hangul';
import { speak } from '../lib/speech';
import { chatContext } from '../lib/aiContext';
import { recordMistake } from '../lib/mistakes';
import { addCustomWord, ensureStudyCard } from '../lib/words';
import { useAi, useContent, useLexicon } from '../state/AppContext';
import { addXP } from '../state/progress';
import { store, update, useProgress } from '../state/store';
import type { ChatReply, ChatTurn, Level } from '../types';

export interface Scenario {
  id: string;
  icon: string;
  title: string;
  desc: string;
  /** The instructions the partner gets; empty for "custom", where the learner writes it. */
  prompt: string;
}

export const SCENARIOS: Scenario[] = [
  { id: 'free', icon: '☕', title: 'Get to know someone', desc: 'Casual chat with 민지, a friendly 25-year-old in Seoul.', prompt: 'You are 민지, a friendly 25-year-old Korean office worker living in Seoul, chatting with the learner to get to know them. Ask about their life, hobbies and why they study Korean.' },
  { id: 'cafe', icon: '🧋', title: 'Order at a café', desc: "You're the customer; the AI is the barista.", prompt: 'You are a barista at a busy café in Seoul. The learner is a customer. Take their order, ask about size, temperature, for-here/to-go, and payment. Use polite service language (드릴까요, -(으)세요).' },
  { id: 'friend', icon: '🎓', title: 'Meet a classmate', desc: 'First day as an exchange student.', prompt: 'You are 준호, a Korean university student. The learner is a new exchange student you just met in class. Introduce yourself and ask friendly questions.' },
  { id: 'directions', icon: '🗺️', title: 'Ask for directions', desc: "You're a tourist; the AI is a local.", prompt: 'You are a kind local in Seoul. The learner is a tourist who needs directions and recommendations (places, food, transport). Give simple directions with 쭉 가세요, 오른쪽/왼쪽, 지하철 lines.' },
  { id: 'restaurant', icon: '🍖', title: 'Korean BBQ restaurant', desc: 'Order food, ask about spice, pay the bill.', prompt: 'You are a server at a Korean BBQ restaurant. The learner is a customer. Seat them, take orders, answer questions about the menu and spiciness, bring the bill.' },
  { id: 'weekend', icon: '🎉', title: 'Weekend plans', desc: 'Talk about last weekend and make plans.', prompt: "You are the learner's Korean friend 수진. Ask what they did last weekend (past tense) and make plans for this weekend together (future tense, -(으)ㄹ까요?)." },
  { id: 'shopping', icon: '🛍️', title: 'Clothes shopping', desc: 'Sizes, colours, prices, and a discount?', prompt: 'You are a shop assistant at a clothing store in Myeongdong. Help the learner find clothes: size, colour, trying on, price, and payment.' },
  { id: 'custom', icon: '✏️', title: 'Your own scenario', desc: 'Describe any situation you want to practise.', prompt: '' }
];

/** Must match the server's opening turn (Prompts.OPENING) so the history stays consistent. */
export const OPENING = '(The learner has just joined. Open the conversation for this scenario.)';

type Msg =
  | { who: 'me'; text: string; correction?: ChatReply['correction'] }
  | ({ who: 'ai' } & ChatReply)
  | { who: 'err'; text: string };

interface Session {
  scn: Scenario;
  prompt: string;
  level: Level;
  /** What the server sees: user turns and the partner's earlier replies as JSON. */
  history: ChatTurn[];
  /** What the learner sees. */
  log: Msg[];
}

let savedSession: Session | null = null;

export function AiPartner() {
  const ai = useAi();
  const [session, setSession] = useState<Session | null>(savedSession);

  useEffect(() => {
    savedSession = session;
  }, [session]);

  if (!ai.enabled) {
    return (
      <>
        <Link to="/talk" className="btn ghost small">← Conversations</Link>
        <h1>✨ AI conversation partner</h1>
        <div className="card">
          <p>Have open-ended conversations in Korean with an AI partner who adapts to your level, corrects your mistakes gently, suggests replies, and teaches you new words.</p>
          <p>
            AI runs on the Hanbit server, so your API key never reaches the browser. To turn it on, sign in on the machine running the server with <code>ant auth login</code> (or set <code>ANTHROPIC_API_KEY</code>), then restart it.
          </p>
          <Link className="btn primary" to="/settings">See AI status in Settings →</Link>
        </div>
      </>
    );
  }
  if (!session) return <Setup onStart={setSession} />;
  return <Chat session={session} setSession={setSession} />;
}

function Setup({ onStart }: { onStart: (s: Session) => void }) {
  const p = useProgress();
  const [custom, setCustom] = useState<string | null>(null);
  const level = p.settings.level || 'beginner';
  const start = (scn: Scenario, prompt: string) => onStart({ scn, prompt, level, history: [], log: [] });
  return (
    <>
      <Link to="/talk" className="btn ghost small">← Conversations</Link>
      <h1>✨ AI conversation partner</h1>
      <p className="lead">Pick a situation. Your partner speaks at your level, corrects you, and suggests what to say next.</p>
      <div className="toolbar">
        <label>
          Level{' '}
          <select value={level} onChange={(e) => update((d) => (d.settings.level = e.target.value as Level))}>
            <option value="beginner">Beginner</option>
            <option value="elementary">Elementary</option>
            <option value="intermediate">Intermediate</option>
          </select>
        </label>
      </div>
      <div className="scenario-grid">
        {SCENARIOS.map((s) => (
          <button type="button" key={s.id} className="tile scen" onClick={() => (s.id === 'custom' ? setCustom('') : start(s, s.prompt))}>
            <span>{s.icon}</span>
            <b>{s.title}</b>
            <small>{s.desc}</small>
          </button>
        ))}
      </div>
      {custom !== null && (
        <div className="custom-scn">
          <textarea className="inp" rows={3} autoFocus value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="e.g. I'm returning a broken phone to a shop in Seoul. You are the shop clerk." />
          <button type="button" className="btn primary" onClick={() => custom.trim() && start(SCENARIOS[SCENARIOS.length - 1], custom.trim())}>
            Start
          </button>
        </div>
      )}
    </>
  );
}

function Chat({ session, setSession }: { session: Session; setSession: (s: Session | null) => void }) {
  const p = useProgress();
  const lex = useLexicon();
  const content = useContent();
  const hints = p.settings.aiHints !== false;
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  /** Asks the partner for its next turn, given the history to send. */
  const ask = async (base: Session) => {
    setPending(true);
    let next: Session;
    try {
      const r = await api.aiChat({ scenario: base.prompt, level: base.level, history: base.history, ...chatContext(store.progress, lex, content.grammar) });
      const opening: ChatTurn[] = [{ role: 'user', content: OPENING }];
      const history: ChatTurn[] = [
        ...(base.history.length ? base.history : opening),
        { role: 'assistant', content: JSON.stringify({ reply: r.reply, reply_en: r.reply_en }) }
      ];
      const log = [...base.log];
      // A correction belongs to the learner's most recent message.
      if (r.correction) {
        const idx = log.map((m) => m.who).lastIndexOf('me');
        if (idx >= 0) {
          const mine = log[idx] as Extract<Msg, { who: 'me' }>;
          log[idx] = { ...mine, correction: r.correction };
          const { corrected, explanation } = r.correction;
          update((d) => recordMistake(d, { source: 'chat', wrong: mine.text, right: corrected, note: explanation }));
        }
      }
      log.push({ who: 'ai', ...r });
      next = { ...base, history, log };
      void speak(r.reply);
    } catch (err) {
      next = { ...base, log: [...base.log, { who: 'err', text: (err as Error).message }] };
    }
    setPending(false);
    setSession(next);
  };

  // Open the conversation the first time.
  useEffect(() => {
    if (!session.log.length) void ask(session);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [session.log.length, pending]);

  const send = (value: string) => {
    const t = value.trim();
    if (!t || pending) return;
    // If the opening request failed there is no history yet; add the opening turn so roles still alternate.
    const prefix: ChatTurn[] = session.history.length ? session.history : [{ role: 'user', content: OPENING }, { role: 'assistant', content: '{}' }];
    const next: Session = { ...session, history: [...prefix, { role: 'user', content: t }], log: [...session.log, { who: 'me', text: t }] };
    setText('');
    update((d) => addXP(d, 2));
    setSession(next);
    void ask(next);
  };

  const last = session.log[session.log.length - 1];
  return (
    <>
      <div className="rp-top">
        <Link to="/talk" className="btn ghost small">← Conversations</Link>
        <button type="button" className="btn ghost small" onClick={() => setSession(null)}>New conversation</button>
      </div>
      <div className="rp-head">
        <span className="st-emoji big">{session.scn.icon}</span>
        <div>
          <h1>{session.scn.title}</h1>
          <p className="muted">{session.scn.id === 'custom' ? session.prompt : session.scn.desc} · {session.level}</p>
        </div>
      </div>
      <div className="toolbar">
        <label className="small">
          <input type="checkbox" checked={hints} onChange={(e) => update((d) => (d.settings.aiHints = e.target.checked))} /> Show translations
        </label>
        <span className="muted small">Tip: write in English if you're stuck — your partner will show you how to say it.</span>
      </div>
      <div className="chat ai" ref={chatRef}>
        {session.log.map((m, i) => <ChatMessage key={i} m={m} hints={hints} />)}
        {pending && <div className="msg them pending"><div className="typing"><i /><i /><i /></div></div>}
      </div>
      <div className="suggest">
        {last?.who === 'ai' && last.suggestions.length > 0 && (
          <>
            <span className="muted small">Ideas:</span>{' '}
            {last.suggestions.map((s, i) => (
              <button type="button" key={i} className="chip sg" title={s.en} onClick={() => { setText(s.ko); inputRef.current?.focus(); }}>
                {s.ko}{hints && <> <small>{s.en}</small></>}
              </button>
            ))}
          </>
        )}
      </div>
      <div className="reply">
        <KoreanInput value={text} onChange={setText} onEnter={send} placeholder="Reply in Korean (or English if stuck)…" send="Send" mic autoFocus inputRef={inputRef} />
      </div>
    </>
  );
}

function ChatMessage({ m, hints }: { m: Msg; hints: boolean }) {
  const lex = useLexicon();
  const [revealed, setRevealed] = useState(false);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const openGloss = useTokenGloss(m.who === 'ai' ? m.reply : undefined);

  if (m.who === 'err') return <div className="fb-bubble bad">⚠️ {m.text}</div>;
  if (m.who === 'me') {
    return (
      <div className="msg me">
        <div className="bubble">
          <div className="b-ko">{m.text}</div>
          {hasHangul(m.text) && <SpeakButton text={m.text} />}
        </div>
        {m.correction && (
          <div className="correction">
            <b>✏️ Better:</b> <span className="ko">{m.correction.corrected}</span> <SpeakButton text={m.correction.corrected} />
            <div className="muted small">{m.correction.explanation}</div>
          </div>
        )}
      </div>
    );
  }
  const addWord = (ko: string, en: string) => {
    update((d) => {
      const w = addCustomWord(d, lex, { ko, en, source: 'AI chat' });
      if (w) ensureStudyCard(d, w.id);
    });
    setAdded((s) => new Set(s).add(ko));
  };
  return (
    <div className="msg them">
      <div className="bubble">
        <div className="b-ko"><Tokens sentence={m.reply} onTap={openGloss} /></div>
        <div className={`b-en ${hints || revealed ? '' : 'hidden'}`}>{m.reply_en}</div>
        <div className="b-tools">
          <SpeakButton text={m.reply} />
          <MicButton target={m.reply} />
          {!hints && !revealed && <button type="button" className="link small" onClick={() => setRevealed(true)}>EN</button>}
        </div>
        {m.new_words.length > 0 && (
          <div className="nw">
            {m.new_words.map((w) => (
              <button type="button" key={w.ko} className={`chip ${added.has(w.ko) ? 'done' : ''}`} title="Add to study cards" onClick={() => addWord(w.ko, w.en)} disabled={added.has(w.ko)}>
                {added.has(w.ko) ? `✓ ${w.ko}` : `+ ${w.ko} · ${w.en}`}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
