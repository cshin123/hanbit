/**
 * The progress document: its defaults, how older or partial documents are upgraded, and the small
 * mutations every screen shares (daily log, XP and streak).
 *
 * Everything here is a plain function over a `Progress` object, with no React and no storage, so it is
 * easy to unit-test. `store.ts` decides when to persist and notify.
 */
import type { DayLog, Progress, Settings } from '../types';
import { dayOffset, today } from '../lib/util';

/** Settings a brand-new learner starts with. */
export function defaultSettings(): Settings {
  return {
    newPerDay: 10,
    dailyGoal: 60,
    romanization: false,
    autoplay: true,
    listening: false,
    typeProduction: true,
    rate: 0.9,
    voice: '',
    level: 'beginner',
    theme: 'light',
    hangulMode: true,
    showKbd: false,
    rpMode: 'choose',
    rpHints: true,
    aiHints: true
  };
}

/** An empty progress document. */
export function defaultProgress(): Progress {
  return {
    version: 1,
    cards: {},
    xp: 0,
    streak: { count: 0, last: null, best: 0 },
    history: {},
    settings: defaultSettings(),
    done: { grammar: {}, stories: {}, dialogues: {}, hangul: {} },
    custom: { words: [], stories: [] },
    mistakes: [],
    unitFocus: null
  };
}

const isPlainObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * Deep-merges `over` into `base` (objects merge key by key, arrays and scalars replace).
 * Merging saved data over the defaults means a setting added in a later version appears for existing
 * learners without a migration step.
 */
export function merge<T>(base: T, over: unknown): T {
  if (!isPlainObject(over)) return base;
  const b = base as Record<string, unknown>;
  for (const [k, v] of Object.entries(over)) {
    if (isPlainObject(b[k]) && isPlainObject(v)) merge(b[k], v);
    else b[k] = v;
  }
  return base;
}

/**
 * Turns anything loaded from storage, the server or a backup file into a complete `Progress`.
 * Fields the original app kept in settings but the server now owns (the API key and model) are dropped,
 * so a backup from the old app never re-introduces a key into browser storage.
 */
export function normalizeProgress(raw: unknown): Progress {
  const p = merge(defaultProgress(), raw);
  const s = p.settings as Settings & { apiKey?: unknown; model?: unknown };
  delete s.apiKey;
  delete s.model;
  return p;
}

/** The log for a day (today by default), created on first use. Mutates `p`. */
export function day(p: Progress, date: string = today()): DayLog {
  if (!p.history[date]) p.history[date] = { xp: 0, reviews: 0, newCards: 0, minutes: 0 };
  return p.history[date];
}

/**
 * Awards XP and advances the streak. Mutates `p`.
 * Streak rule: studying on consecutive days adds one; a gap of more than one day restarts it at 1.
 */
export function addXP(p: Progress, n: number, now: Date = new Date()): void {
  const t = today(now);
  const st = p.streak;
  if (st.last !== t) {
    st.count = st.last === dayOffset(-1, now) ? st.count + 1 : 1;
    st.last = t;
    st.best = Math.max(st.best || 0, st.count);
  }
  day(p, t).xp += n;
  p.xp += n;
}

/**
 * Marks a grammar lesson, story or dialogue finished and counts it in today's log. Mutates `p`.
 * Returns true only the first time, so callers award completion XP once.
 */
export function finishLesson(p: Progress, kind: 'grammar' | 'stories' | 'dialogues', id: string, now: Date = new Date()): boolean {
  if (p.done[kind][id]) return false;
  p.done[kind][id] = true;
  const log = day(p, today(now));
  log.lessons = (log.lessons ?? 0) + 1;
  return true;
}

/** The streak to display: it only counts while the learner studied today or yesterday. */
export function currentStreak(p: Progress, now: Date = new Date()): number {
  const { last, count } = p.streak;
  return last === today(now) || last === dayOffset(-1, now) ? count : 0;
}
