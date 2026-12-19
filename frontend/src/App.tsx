/**
 * The root component.
 *
 * Startup sequence:
 *  1. Progress is already loaded synchronously from localStorage (store.ts), so nothing is lost if the
 *     server is unreachable.
 *  2. Fetch course content and AI status from the server. Content is cached in localStorage, so a
 *     previously visited app still opens offline.
 *  3. Ask the server who is signed in (`/api/auth/me`). Signed out: show the sign-in screen. Server down:
 *     carry on with this browser's copy if we know whose it is.
 *  4. While someone is signed in, sync their progress (sync.ts) and render the routes.
 *
 * Routing uses hash URLs (#/review, #/stories/s1, ...) like the original app, so old bookmarks keep
 * working and the static build needs no server-side route configuration.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ApiError, api, type Account } from './api/client';
import { Modal } from './components/common';
import { GlossProvider } from './components/Gloss';
import { Layout } from './components/Layout';
import { ToastProvider, useToast } from './components/Toasts';
import { initSpeech } from './lib/speech';
import { AccountProvider, claimLocalProgress, forgetLocalProgress, hasUnclaimedProgress, localOwner } from './state/account';
import { AppDataProvider } from './state/AppContext';
import { store, update, useProgress } from './state/store';
import { ProgressSync, type SyncStatus } from './state/sync';
import type { AiStatus, Content } from './types';
import { Grammar } from './views/Grammar';
import { Hangul } from './views/Hangul';
import { Home } from './views/Home';
import { Listen } from './views/Listen';
import { Mistakes } from './views/Mistakes';
import { Review } from './views/Review';
import { Settings } from './views/Settings';
import { SignIn } from './views/SignIn';
import { Stories } from './views/Stories';
import { Talk } from './views/Talk';
import { Today } from './views/Today';
import { Words } from './views/Words';

const CONTENT_CACHE_KEY = 'hanbit.content.v1';

/** Loads content from the server, falling back to the last cached copy when offline. */
async function loadContent(): Promise<Content> {
  try {
    const content = await api.content();
    try {
      localStorage.setItem(CONTENT_CACHE_KEY, JSON.stringify(content));
    } catch {
      /* cache is optional */
    }
    return content;
  } catch (err) {
    const cached = localStorage.getItem(CONTENT_CACHE_KEY);
    if (cached) return JSON.parse(cached) as Content;
    throw err;
  }
}

export default function App() {
  return (
    <ToastProvider>
      <Boot />
    </ToastProvider>
  );
}

type AuthState =
  | { status: 'checking' }
  | { status: 'signed-out' }
  | { status: 'signed-in'; account: Account; offline: boolean };

function Boot() {
  const toast = useToast();
  const [state, setState] = useState<{ content: Content; ai: AiStatus } | { error: string } | null>(null);
  const [auth, setAuth] = useState<AuthState>({ status: 'checking' });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const syncRef = useRef<ProgressSync | null>(null);

  const signedIn = useCallback((account: Account, offline = false) => {
    if (claimLocalProgress(store, localStorage, account) === 'cleared') window.location.hash = '#/home';
    setAuth({ status: 'signed-in', account, offline });
  }, []);

  // Course content, AI status and who is signed in, once at startup.
  useEffect(() => {
    initSpeech();
    let cancelled = false;
    Promise.all([loadContent(), api.aiStatus().catch(() => ({ enabled: false, model: '' }))])
      .then(([content, ai]) => !cancelled && setState({ content, ai }))
      .catch((err: Error) => !cancelled && setState({ error: err.message }));
    api
      .me()
      .then((account) => !cancelled && signedIn(account))
      .catch((err: unknown) => {
        if (cancelled) return;
        // Server unreachable: carry on with this browser's copy if we know whose it is.
        const owner = err instanceof ApiError && err.status === 0 ? localOwner(localStorage) : null;
        if (owner) signedIn(owner, true);
        else setAuth({ status: 'signed-out' });
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  // Progress sync, for as long as someone is signed in.
  const accountId = auth.status === 'signed-in' ? auth.account.id : null;
  useEffect(() => {
    if (!accountId) return;
    const sync = new ProgressSync(store, api, localStorage, {
      onReplaced: () => toast('Loaded newer progress saved on another device'),
      onMerged: () => toast('Combined with progress saved on another device'),
      onUnauthorized: () => {
        toast('Your session ended. Sign in again to keep saving.', 'bad');
        setAuth({ status: 'signed-out' });
      }
    });
    syncRef.current = sync;
    const off = sync.onStatus(setSyncStatus);
    void sync.start();
    // Try to save pending changes when the tab is hidden or closed.
    const onHide = () => document.visibilityState === 'hidden' && void sync.flush();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      off();
      sync.dispose();
      syncRef.current = null;
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [accountId, toast]);

  const signOut = useCallback(async () => {
    const sync = syncRef.current;
    if (sync) {
      await sync.flush();
      if (sync.getStatus() !== 'saved') throw new Error("Can't save your progress to the server right now. Sign out once you're back online, so nothing is lost.");
    }
    await api.logout().catch(() => undefined);
    setAuth({ status: 'signed-out' });
    forgetLocalProgress(store, localStorage);
  }, []);

  if (!state || auth.status === 'checking') return <div className="boot muted" style={{ margin: 'auto' }}>Loading Hanbit…</div>;
  if ('error' in state) {
    return (
      <div className="card" style={{ margin: 'auto', maxWidth: 520 }}>
        <h2>Can't load the course</h2>
        <p>{state.error}</p>
        <p className="muted small">Start the backend (<code>cd backend</code> then <code>mvnw spring-boot:run</code>) and reload this page.</p>
      </div>
    );
  }
  if (auth.status === 'signed-out') return <SignIn onSignedIn={signedIn} unclaimed={hasUnclaimedProgress(store, localStorage)} />;
  return (
    <AccountProvider value={{ account: auth.account, offline: auth.offline, signOut }}>
    <AppDataProvider content={state.content} ai={state.ai}>
      <HashRouter>
        <GlossProvider>
          <Layout syncStatus={syncStatus}>
            <Routes>
              <Route path="/" element={<Navigate to="/home" replace />} />
              <Route path="/home" element={<Home />} />
              <Route path="/today" element={<Today />} />
              <Route path="/review" element={<Review />} />
              <Route path="/listen" element={<Listen />} />
              <Route path="/mistakes" element={<Mistakes />} />
              <Route path="/hangul" element={<Hangul />} />
              <Route path="/stories/:id?" element={<Stories />} />
              <Route path="/talk/:id?" element={<Talk />} />
              <Route path="/grammar/:id?" element={<Grammar />} />
              <Route path="/words" element={<Words />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/home" replace />} />
            </Routes>
          </Layout>
          <Welcome />
          <ScrollToTop />
        </GlossProvider>
      </HashRouter>
    </AppDataProvider>
    </AccountProvider>
  );
}

/** First-run introduction; closing it (any way) marks the learner as welcomed. */
function Welcome() {
  const p = useProgress();
  const navigate = useNavigate();
  if (p.welcomed) return null;
  const close = () => update((d) => (d.welcomed = true));
  return (
    <Modal onClose={close}>
      <div className="center">
        <div className="logo big">한</div>
        <h2>환영합니다! Welcome to Hanbit</h2>
      </div>
      <p>Your complete Korean study system. A balanced daily routine:</p>
      <ol className="welcome-list">
        <li><b>🔤 Hangul first</b> — learn the alphabet (about an hour).</li>
        <li><b>🃏 Study cards daily</b> — spaced repetition shows each word right before you'd forget it. ~15 minutes a day.</li>
        <li><b>📐 Grammar + 📖 Stories</b> — see your words in real sentences. Tap any word for its meaning.</li>
        <li><b>💬 Talk</b> — role-play real situations by choosing, typing, then <i>speaking</i> your replies.</li>
      </ol>
      <p className="muted small">
        No Korean keyboard? Just type on your normal keyboard — the <b>한</b> button converts it (r→ㄱ, k→ㅏ = 가). Use <b>Chrome or Edge</b> for the best voices and speech recognition.
      </p>
      <div className="actions center">
        <button type="button" className="btn primary" onClick={() => { close(); navigate('/hangul'); }}>Start with Hangul</button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            update((d) => {
              d.welcomed = true;
              d.done.hangul.vowels = d.done.hangul.consonants = true;
            });
            navigate('/review');
          }}
        >
          I can already read Hangul
        </button>
      </div>
    </Modal>
  );
}

/** Scrolls to the top on navigation, like the original router. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Block body on purpose: newer browsers return a Promise from scrollTo, and an effect's return
    // value is treated as its cleanup function.
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
