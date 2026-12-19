/**
 * The app shell: sidebar navigation (with the due-card badge, today's XP and sync status) around the
 * current screen.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { counts } from '../lib/srs';
import { useLexicon } from '../state/AppContext';
import { useProgress } from '../state/store';
import type { SyncStatus } from '../state/sync';
import { today } from '../lib/util';

const NAV: [path: string, icon: string, label: string][] = [
  ['home', '🏠', 'Home'],
  ['today', '☀️', 'Today'],
  ['review', '🃏', 'Study'],
  ['hangul', '🔤', 'Hangul'],
  ['stories', '📖', 'Stories'],
  ['talk', '💬', 'Talk'],
  ['listen', '🎧', 'Listen'],
  ['grammar', '📐', 'Grammar'],
  ['words', '📚', 'Words'],
  ['mistakes', '🩹', 'Mistakes'],
  ['settings', '⚙️', 'Settings']
];

const SYNC_LABEL: Record<SyncStatus, string> = {
  idle: '',
  saving: '⟳ Saving…',
  saved: '☁ Synced',
  offline: '⚠ Offline — saved in this browser',
  error: '⚠ Sync error'
};

export function Layout({ syncStatus, children }: { syncStatus: SyncStatus; children: ReactNode }) {
  const p = useProgress();
  const lex = useLexicon();
  // Cards become due as time passes, so refresh the badge every minute even without other changes.
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const view = useLocation().pathname.split('/')[1] || 'home';
  const c = counts(p, lex, now);
  const due = c.learning + c.review;
  const openCount = p.mistakes.filter((m) => !m.resolved).length;

  return (
    <>
      <aside className="side">
        <div className="brand">
          <span className="logo">한</span>
          <div>
            <b>Hanbit</b>
            <small>한빛 · Korean</small>
          </div>
        </div>
        <nav className="nav">
          {NAV.map(([path, icon, label]) => (
            <NavLink key={path} to={`/${path}`} className={({ isActive }) => `nav-${path} ${isActive ? 'on' : ''}`}>
              <span className="ni">{icon}</span>
              <span className="nt">{label}</span>
              {path === 'review' && due > 0 && <span className="badge-n">{due}</span>}
              {path === 'mistakes' && openCount > 0 && <span className="badge-n">{openCount}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <span id="xpToday">{p.history[today()]?.xp ?? 0} XP</span>
          <small className="muted" style={{ display: 'block' }} title="Progress is saved in this browser and synced to the Hanbit server">
            {SYNC_LABEL[syncStatus]}
          </small>
        </div>
      </aside>
      {/* view-<name> lets the stylesheet adjust individual screens, as in the original app. */}
      <main id="main" className={`view-${view}`}>
        {children}
      </main>
    </>
  );
}
