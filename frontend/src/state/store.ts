/**
 * The progress store: one mutable `Progress` object shared by the whole app.
 *
 * Why not React state or a library? Progress is a single document (about 100 KB for an active learner) that
 * many screens read and mutate in small ways: answer a card, award XP, flip a setting. Keeping it as one
 * object with a version counter is simple to reason about and easy to save whole, which is exactly what
 * localStorage and the server's `/api/progress` expect.
 *
 * How it works:
 *  1. Screens call `store.update(p => { ...mutate p... })`.
 *  2. The store bumps its version, writes localStorage synchronously (so a refresh never loses work),
 *     and notifies subscribers.
 *  3. Components read through `useProgress()`, which uses React's `useSyncExternalStore` to re-render
 *     whenever the version changes.
 *  4. `ProgressSync` (sync.ts) listens for local changes and saves them to the server shortly after.
 */
import { useSyncExternalStore } from 'react';
import type { Progress } from '../types';
import { defaultProgress, normalizeProgress } from './progress';
import { configureSpeech } from '../lib/speech';

/** Same key as the original app, so a learner's existing browser progress carries over. */
export const STORAGE_KEY = 'hanbit.korean.v1';

/** Where a change came from: local edits are synced to the server, server copies are not sent back. */
export type ChangeSource = 'local' | 'server';

export class ProgressStore {
  private data: Progress;
  private version = 0;
  private listeners = new Set<() => void>();
  private changeListeners = new Set<(source: ChangeSource) => void>();

  constructor(private readonly storage: Storage | null) {
    this.data = this.read();
    this.afterChange();
  }

  /** The live progress object. Treat it as read-only outside `update`. */
  get progress(): Progress {
    return this.data;
  }

  /** Increases on every change; React compares it to decide whether to re-render. */
  getVersion = (): number => this.version;

  /** For `useSyncExternalStore`: re-render on any change. */
  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  /** For the sync engine: runs after each change with where it came from. */
  onChange(fn: (source: ChangeSource) => void): () => void {
    this.changeListeners.add(fn);
    return () => this.changeListeners.delete(fn);
  }

  /** Applies a mutation, saves it locally and notifies everyone. */
  update(mutate: (p: Progress) => void): void {
    mutate(this.data);
    this.commit('local');
  }

  /** Replaces the whole document (a server copy, an imported backup, or a reset). */
  replace(raw: unknown, source: ChangeSource = 'local'): void {
    this.data = normalizeProgress(raw);
    this.commit(source);
  }

  reset(): void {
    this.replace(defaultProgress());
  }

  /** A JSON backup of everything, as offered by Settings → Export. */
  exportJson(): string {
    return JSON.stringify(this.data, null, 1);
  }

  private read(): Progress {
    try {
      const raw = this.storage?.getItem(STORAGE_KEY);
      return normalizeProgress(raw ? JSON.parse(raw) : {});
    } catch {
      return defaultProgress(); // unreadable or blocked storage: start fresh rather than crash
    }
  }

  private commit(source: ChangeSource): void {
    try {
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) {
      console.warn('Saving progress to this browser failed', e);
    }
    this.version++;
    this.afterChange();
    this.listeners.forEach((fn) => fn());
    this.changeListeners.forEach((fn) => fn(source));
  }

  /** Side effects that follow settings: speech voice and rate, and the colour theme. */
  private afterChange(): void {
    const s = this.data.settings;
    configureSpeech({ rate: s.rate, voice: s.voice });
    applyTheme(s.theme);
  }
}

/** Sets `data-theme` on <html>, which the stylesheet uses to switch colour variables. */
export function applyTheme(theme: Progress['settings']['theme']): void {
  if (typeof document === 'undefined') return;
  const dark = theme === 'dark' || (theme === 'auto' && typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

/** The app-wide store instance. */
export const store = new ProgressStore(typeof localStorage === 'undefined' ? null : localStorage);

/** Reads progress in a component and re-renders it whenever progress changes. */
export function useProgress(): Progress {
  useSyncExternalStore(store.subscribe, store.getVersion);
  return store.progress;
}

/** Shorthand for `store.update`. */
export const update = (mutate: (p: Progress) => void): void => store.update(mutate);
