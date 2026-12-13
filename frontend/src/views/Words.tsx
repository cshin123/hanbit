/**
 * Words: search and filter the whole lexicon, open a word's details (cards, schedule, reset/delete),
 * and add custom words.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Example, MicButton, Modal, Roman, SpeakButton } from '../components/common';
import { KoreanInput } from '../components/KoreanInput';
import { useToast } from '../components/Toasts';
import { status, wordStatus, type WordStatus } from '../lib/srs';
import { fmtInterval } from '../lib/util';
import { addCustomWord, ensureStudyCard, type Lexicon } from '../lib/words';
import { useContent, useLexicon } from '../state/AppContext';
import { update, useProgress } from '../state/store';
import type { Card, Progress, Word } from '../types';

const STATUS: Record<WordStatus, string> = { new: 'Not started', learning: 'Learning', young: 'Young', mature: 'Mature' };

/** Filters kept while the app is open, as in the original. */
const filters = { q: '', unit: 'all', status: 'all' };

/** Words matching a search (Korean substring or English, case-insensitive), unit and status. */
export function filterWords(p: Progress, lex: Lexicon, f: { q: string; unit: string; status: string }): Word[] {
  const q = f.q.trim().toLowerCase();
  return lex.all.filter((w) => {
    if (f.unit !== 'all' && w.unit !== f.unit) return false;
    if (f.status !== 'all' && wordStatus(p, w.id) !== f.status) return false;
    return !q || w.ko.includes(q) || w.en.toLowerCase().includes(q);
  });
}

export function Words() {
  const p = useProgress();
  const content = useContent();
  const lex = useLexicon();
  const navigate = useNavigate();
  const [f, setF] = useState(filters);
  const [detail, setDetail] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const set = (patch: Partial<typeof f>) => {
    const next = { ...f, ...patch };
    Object.assign(filters, next);
    setF(next);
  };
  const words = filterWords(p, lex, f);

  return (
    <>
      <h1>Words <span className="ko muted">단어</span></h1>
      <div className="toolbar">
        <input className="search" type="search" placeholder="Search Korean or English…" value={f.q} onChange={(e) => set({ q: e.target.value })} aria-label="Search words" />
        <select value={f.unit} onChange={(e) => set({ unit: e.target.value })} aria-label="Unit">
          <option value="all">All units</option>
          {content.units.map((u) => <option key={u.id} value={u.id}>{u.icon} {u.title}</option>)}
          <option value="custom">⭐ My words</option>
        </select>
        <select value={f.status} onChange={(e) => set({ status: e.target.value })} aria-label="Status">
          <option value="all">Any status</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button type="button" className="btn primary" onClick={() => setAdding(true)}>+ Add word</button>
      </div>
      <div className="word-list">
        {words.length === 0 && <p className="muted center">No words match.</p>}
        {words.slice(0, 400).map((w) => {
          const st = wordStatus(p, w.id);
          return (
            <div className="word-row" key={w.id} role="button" tabIndex={0} onClick={() => setDetail(w.id)} onKeyDown={(e) => e.key === 'Enter' && setDetail(w.id)}>
              <span className="wr-ko">{w.ko}</span>
              <SpeakButton text={w.ko} />
              <span className="wr-en">{w.en}</span>
              <span className={`pill st-${st}`}>{STATUS[st]}</span>
            </div>
          );
        })}
        {words.length > 0 && f.unit !== 'all' && f.unit !== 'custom' && (
          <div className="actions center">
            <button type="button" className="btn primary" onClick={() => { update((d) => (d.unitFocus = f.unit)); navigate('/review'); }}>
              Study new words from this unit
            </button>
          </div>
        )}
      </div>
      {detail && <WordDetail id={detail} onClose={() => setDetail(null)} />}
      {adding && <AddWord onClose={() => setAdding(false)} />}
    </>
  );
}

function WordDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const p = useProgress();
  const lex = useLexicon();
  const content = useContent();
  const toast = useToast();
  const w = lex.byId.get(id);
  if (!w) return null;
  const rec = p.cards[`${id}:rec`];
  const prod = p.cards[`${id}:prod`];
  const unit = content.units.find((u) => u.id === w.unit);
  const row = (c: Card | undefined, label: string) =>
    c && (
      <tr>
        <td>{label}</td>
        <td>{STATUS[status(c)]}</td>
        <td>{c.state === 'new' ? '—' : c.due <= Date.now() ? 'due now' : `in ${fmtInterval(c.due - Date.now())}`}</td>
        <td>{c.reps} reviews · {c.lapses} lapses</td>
      </tr>
    );
  const act = (fn: (d: Progress) => void, msg?: string) => {
    update(fn);
    if (msg) toast(msg);
    onClose();
  };
  return (
    <Modal onClose={onClose}>
      <div className="wd-ko">{w.ko} <SpeakButton text={w.ko} className="big" /> <MicButton target={w.ko} /></div>
      <Roman text={w.ko} force />
      <div className="wd-en">{w.en}</div>
      <Example ko={w.exKo} en={w.exEn} mic />
      <p className="muted small">{unit ? `${unit.icon} ${unit.title}` : '⭐ Your word'}{w.source ? ` · added from ${w.source}` : ''}</p>
      {(rec || prod) && (
        <table className="tbl small">
          <thead><tr><th>Card</th><th>Status</th><th>Next</th><th>History</th></tr></thead>
          <tbody>{row(rec, 'Korean → English')}{row(prod, 'English → Korean')}</tbody>
        </table>
      )}
      <div className="actions">
        {!rec ? (
          <button type="button" className="btn primary" onClick={() => act((d) => ensureStudyCard(d, id), "Added — it'll show up in your next study session")}>Add to my next session</button>
        ) : (
          <button type="button" className="btn ghost" onClick={() => act((d) => { delete d.cards[`${id}:rec`]; delete d.cards[`${id}:prod`]; }, 'Progress reset')}>Reset progress</button>
        )}
        {w.unit === 'custom' && (
          <button
            type="button"
            className="btn ghost danger"
            onClick={() => act((d) => {
              delete d.cards[`${id}:rec`];
              delete d.cards[`${id}:prod`];
              d.custom.words = d.custom.words.filter((x) => x.id !== id);
            })}
          >
            Delete word
          </button>
        )}
      </div>
    </Modal>
  );
}

function AddWord({ onClose }: { onClose: () => void }) {
  const lex = useLexicon();
  const toast = useToast();
  const [ko, setKo] = useState('');
  const [en, setEn] = useState('');
  const [exKo, setExKo] = useState('');
  const [exEn, setExEn] = useState('');
  const save = () => {
    if (!ko.trim() || !en.trim()) return toast('Korean and English are required', 'bad');
    update((d) => {
      const w = addCustomWord(d, lex, { ko, en, exKo, exEn, source: 'manual' });
      if (w) ensureStudyCard(d, w.id);
    });
    toast('Saved ✓');
    onClose();
  };
  return (
    <Modal onClose={onClose}>
      <h2>Add a word</h2>
      <label>Korean</label>
      <KoreanInput value={ko} onChange={setKo} placeholder="e.g. 고양이" autoFocus />
      <label>English meaning</label>
      <input className="inp" value={en} onChange={(e) => setEn(e.target.value)} placeholder="e.g. cat" />
      <label>Example sentence (optional)</label>
      <KoreanInput value={exKo} onChange={setExKo} placeholder="e.g. 고양이를 좋아해요." />
      <label>Example translation (optional)</label>
      <input className="inp" value={exEn} onChange={(e) => setExEn(e.target.value)} placeholder="e.g. I like cats." />
      <div className="actions">
        <button type="button" className="btn primary" onClick={save}>Save &amp; study</button>
      </div>
    </Modal>
  );
}
