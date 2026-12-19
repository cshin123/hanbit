/**
 * Settings: account, daily study, audio, AI status, appearance and data (export, import, reset).
 *
 * Unlike the original app there is no API key field: AI runs on the server, which reads its own
 * credentials. This screen just reports whether the server has AI available.
 */
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../components/common';
import { useToast } from '../components/Toasts';
import { canListen, koreanVoices, onVoicesChanged, speak } from '../lib/speech';
import { today } from '../lib/util';
import { useAccount } from '../state/account';
import { useAi } from '../state/AppContext';
import { store, update, useProgress } from '../state/store';
import type { Level, Settings as S, Theme } from '../types';

export function Settings() {
  const p = useProgress();
  const s = p.settings;
  const ai = useAi();
  const toast = useToast();
  const navigate = useNavigate();
  const [voices, setVoices] = useState(koreanVoices());
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const account = useAccount();
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    if (!account) return;
    setSigningOut(true);
    try {
      await account.signOut();
    } catch (err) {
      toast((err as Error).message, 'bad');
      setSigningOut(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onVoicesChanged(() => setVoices(koreanVoices()));
    return () => {
      unsubscribe();
    };
  }, []);

  /** Sets one setting; every control on this page goes through here. */
  const set = <K extends keyof S>(k: K, v: S[K]) => update((d) => (d.settings[k] = v));

  const exportBackup = () => {
    const url = URL.createObjectURL(new Blob([store.exportJson()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `korean-progress-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importBackup = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        store.replace(JSON.parse(String(r.result)));
        toast('Backup restored ✓');
      } catch {
        toast('That file is not a valid backup', 'bad');
      }
    };
    r.readAsText(f);
    e.target.value = '';
  };

  return (
    <>
      <h1>Settings <span className="ko muted">설정</span></h1>

      <div className="card">
        <h3>Daily study</h3>
        <div className="field">
          <label htmlFor="newPerDay">New words per day</label>
          <input id="newPerDay" type="number" min={0} max={100} className="inp short" value={s.newPerDay} onChange={(e) => set('newPerDay', Number(e.target.value))} />
          <small className="muted">10 is a sustainable pace (~15 min/day). Each new word creates reviews for weeks.</small>
        </div>
        <div className="field">
          <label htmlFor="dailyGoal">Daily XP goal</label>
          <input id="dailyGoal" type="number" min={10} max={500} step={10} className="inp short" value={s.dailyGoal} onChange={(e) => set('dailyGoal', Number(e.target.value))} />
        </div>
        <Check label="Type answers on English → Korean cards" hint="Typing builds the strongest recall. Turned off, you say the answer into the microphone instead." checked={s.typeProduction !== false} onChange={(v) => set('typeProduction', v)} />
        <Check label="Listening mode for Korean → English cards" hint="Hear the word instead of reading it — great for training your ear." checked={s.listening} onChange={(v) => set('listening', v)} />
        <Check label="Show romanization" hint="Helpful at the very start, but switch it off once you can read Hangul." checked={s.romanization} onChange={(v) => set('romanization', v)} />
      </div>

      <div className="card">
        <h3>Audio</h3>
        <Check label="Play audio automatically" checked={s.autoplay} onChange={(v) => set('autoplay', v)} />
        <div className="field">
          <label htmlFor="voice">Korean voice</label>
          {voices.length ? (
            <select id="voice" className="inp" value={s.voice} onChange={(e) => set('voice', e.target.value)}>
              <option value="">Best available</option>
              {voices.map((v) => <option key={v.name} value={v.name}>{v.name}</option>)}
            </select>
          ) : (
            <p className="bad-text small">
              No Korean voice found. On Windows: Settings → Time &amp; language → Language &amp; region → Add a language → 한국어 (Korean), and include "Text-to-speech". Microsoft Edge also has built-in natural Korean voices.
            </p>
          )}
          <button type="button" className="btn small" onClick={() => void speak('안녕하세요! 한국어 공부를 시작해 볼까요?')}>🔊 Test voice</button>
        </div>
        <div className="field">
          <label htmlFor="rate">Speech speed: <b>{s.rate}</b></label>
          <input id="rate" type="range" min="0.5" max="1.3" step="0.05" value={s.rate} onChange={(e) => set('rate', Number(e.target.value))} />
        </div>
        <div className="field">
          <small className="muted">Speech recognition (🎤): {canListen ? '✓ available' : '✗ not available — use Chrome or Edge'}.</small>
        </div>
      </div>

      <div className="card">
        <h3>✨ AI features</h3>
        <p className="small">
          Status: {ai.enabled ? <span className="ok-text">✓ available on the server</span> : <span className="bad-text">not set up</span>} · model <code>{ai.model}</code>
        </p>
        <p className="muted small">
          The conversation partner, AI stories and explanations run on the Hanbit server, which holds the Anthropic credentials, so no key is ever stored in this browser.
          {!ai.enabled && <> To enable them, run <code>ant auth login</code> (or set <code>ANTHROPIC_API_KEY</code>) where the server runs, then restart it.</>}
        </p>
        <div className="field">
          <label htmlFor="level">Your level (for AI)</label>
          <select id="level" className="inp" value={s.level} onChange={(e) => set('level', e.target.value as Level)}>
            <option value="beginner">beginner</option>
            <option value="elementary">elementary</option>
            <option value="intermediate">intermediate</option>
          </select>
        </div>
      </div>

      <div className="card">
        <h3>Appearance</h3>
        <div className="field">
          <label htmlFor="theme">Theme</label>
          <select id="theme" className="inp" value={s.theme} onChange={(e) => set('theme', e.target.value as Theme)}>
            <option value="light">Light (hanji)</option>
            <option value="dark">Dark (night)</option>
            <option value="auto">Follow system</option>
          </select>
        </div>
      </div>

      {account && (
        <div className="card">
          <h3>Account</h3>
          <p>
            Signed in as <b>{account.account.email}</b>
            {account.offline && <span className="muted small"> · offline, saving in this browser</span>}
          </p>
          <button type="button" className="btn" onClick={signOut} disabled={signingOut}>
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      )}

      <div className="card">
        <h3>Your data</h3>
        <p className="muted small">Progress is saved in this browser and synced to your account on the Hanbit server. You can also keep a backup file.</p>
        <div className="actions">
          <button type="button" className="btn" onClick={exportBackup}>⬇ Export backup</button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>⬆ Import backup</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={importBackup} data-testid="import-file" />
          <button type="button" className="btn ghost danger" onClick={() => setConfirmReset(true)}>Reset all progress</button>
        </div>
      </div>

      {confirmReset && (
        <Modal onClose={() => setConfirmReset(false)}>
          <h2>Reset all progress?</h2>
          <p>This deletes every card, streak, XP and completed lesson, here and on the server. It cannot be undone — export a backup first if you might want it back.</p>
          <div className="actions">
            <button type="button" className="btn" onClick={() => setConfirmReset(false)}>Cancel</button>
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                store.reset();
                setConfirmReset(false);
                navigate('/home');
                toast('Progress reset');
              }}
            >
              Yes, reset everything
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

function Check({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="field check">
      <label>
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {label}
      </label>
      {hint && <small className="muted">{hint}</small>}
    </div>
  );
}
