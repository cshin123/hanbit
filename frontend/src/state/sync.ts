/**
 * Keeps the browser's progress and the server's copy in step.
 *
 * The browser is the working copy: every change is saved to localStorage first, so the app keeps working
 * when the server is down. This class then pushes the whole document to `PUT /api/progress`.
 *
 * Conflicts are detected with a revision number (optimistic concurrency): each save sends the revision it
 * started from (`baseRevision`). If another device saved in the meantime, the server answers 409 with its
 * copy. The two copies are then merged (merge.ts): cards keep their most recent review, finished lessons
 * stay finished, and settings come from whichever copy was edited last. The merged document is saved on
 * top of the server's revision, so neither device's study is lost.
 *
 * Sync bookkeeping is stored next to the progress (`hanbit.sync.v1`):
 *  - revision:   the server revision our local copy is based on
 *  - dirty:      local edits not yet saved to the server
 *  - modifiedAt: time of the last local edit, used to resolve conflicts
 */
import { ApiError, type ProgressDocument } from '../api/client';
import { mergeProgress } from './merge';
import { normalizeProgress } from './progress';
import type { ProgressStore } from './store';

export const SYNC_KEY = 'hanbit.sync.v1';

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error';

interface SyncMeta {
  revision: number;
  dirty: boolean;
  modifiedAt: number;
}

/** The two server calls the sync engine needs; injected so tests can fake the server. */
export interface ProgressApi {
  getProgress(): Promise<ProgressDocument>;
  putProgress(data: unknown, baseRevision: number): Promise<ProgressDocument>;
}

export interface SyncOptions {
  /** How long to wait after the last change before saving, so a burst of answers is one request. */
  debounceMs?: number;
  /** How long to wait before retrying after a network failure. */
  retryMs?: number;
  now?: () => number;
  /** Called when a newer server copy replaced local progress, so the UI can say so. */
  onReplaced?: () => void;
  /** Called when local progress was combined with work saved on another device. */
  onMerged?: () => void;
  /** Called when the server says the session has ended (401), so the app can ask the learner to sign in. */
  onUnauthorized?: () => void;
}

export class ProgressSync {
  private meta: SyncMeta;
  private status: SyncStatus = 'idle';
  private statusListeners = new Set<(s: SyncStatus) => void>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight: Promise<void> | null = null;
  /** Counts local edits, so a save that finishes after newer edits doesn't mark them as saved. */
  private editSeq = 0;
  private readonly debounceMs: number;
  private readonly retryMs: number;
  private readonly now: () => number;
  private readonly offStore: () => void;

  constructor(
    private readonly store: ProgressStore,
    private readonly api: ProgressApi,
    private readonly storage: Storage | null,
    private readonly options: SyncOptions = {}
  ) {
    this.debounceMs = options.debounceMs ?? 1500;
    this.retryMs = options.retryMs ?? 30_000;
    this.now = options.now ?? Date.now;
    this.meta = this.readMeta();
    this.offStore = store.onChange((source) => {
      if (source !== 'local') return;
      this.editSeq++;
      this.setMeta({ dirty: true, modifiedAt: this.now() });
      this.schedule();
    });
  }

  /** Stops listening and cancels pending saves (used when React unmounts the app). */
  dispose(): void {
    this.offStore();
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.statusListeners.clear();
  }

  getStatus(): SyncStatus {
    return this.status;
  }

  onStatus(fn: (s: SyncStatus) => void): () => void {
    this.statusListeners.add(fn);
    return () => this.statusListeners.delete(fn);
  }

  /**
   * First contact with the server after page load:
   *  - nothing on the server yet: upload local progress if there is any
   *  - no unsaved local edits: take the server copy if it is newer
   *  - unsaved local edits: push them (a conflict, if any, is resolved by `push`)
   */
  async start(): Promise<void> {
    let doc: ProgressDocument;
    try {
      doc = await this.api.getProgress();
    } catch (e) {
      this.handleFailure(e);
      return;
    }
    if (doc.data == null) {
      this.setMeta({ revision: 0 });
      if (this.meta.dirty || hasProgress(this.store)) await this.push();
      else this.setStatus('saved');
      return;
    }
    if (!this.meta.dirty) {
      if (doc.revision !== this.meta.revision) this.adopt(doc, false);
      this.setStatus('saved');
      return;
    }
    await this.push();
  }

  /** Saves now instead of waiting for the debounce (used before the page unloads). */
  flush(): Promise<void> {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    return this.meta.dirty ? this.push() : Promise.resolve();
  }

  private schedule(delay = this.debounceMs): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.push();
    }, delay);
  }

  /** Uploads the current document; one request at a time. */
  private async push(): Promise<void> {
    if (this.inFlight) {
      await this.inFlight;
      if (this.meta.dirty) return this.push();
      return;
    }
    this.inFlight = this.doPush(true).finally(() => (this.inFlight = null));
    return this.inFlight;
  }

  private async doPush(retryOnConflict: boolean): Promise<void> {
    const seq = this.editSeq;
    this.setStatus('saving');
    try {
      const saved = await this.api.putProgress(this.store.progress, this.meta.revision);
      this.setMeta({ revision: saved.revision, dirty: this.editSeq !== seq });
      this.setStatus('saved');
      if (this.meta.dirty) this.schedule();
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        const current = (e.body as { current?: ProgressDocument } | undefined)?.current;
        if (!current) return this.handleFailure(e);
        const serverTime = current.updatedAt ? Date.parse(current.updatedAt) : 0;
        const merged = mergeProgress(this.store.progress, normalizeProgress(current.data), this.meta.modifiedAt >= serverTime);
        // 'server' so the store change isn't counted as a new local edit; the merge is saved below.
        this.store.replace(merged, 'server');
        this.setMeta({ revision: current.revision, dirty: true });
        this.options.onMerged?.();
        if (retryOnConflict) return this.doPush(false);
        // Another device saved again in the meantime: try once more after the usual pause.
        this.setStatus('idle');
        this.schedule();
        return;
      }
      this.handleFailure(e);
    }
  }

  /** Replaces local progress with a server copy. */
  private adopt(doc: ProgressDocument, notify: boolean): void {
    this.store.replace(doc.data, 'server');
    this.setMeta({ revision: doc.revision, dirty: false });
    if (notify) this.options.onReplaced?.();
  }

  private handleFailure(e: unknown): void {
    if (e instanceof ApiError && e.status === 401) {
      this.setStatus('error');
      this.options.onUnauthorized?.();
      return;
    }
    const offline = e instanceof ApiError && (e.status === 0 || e.status >= 500);
    this.setStatus(offline ? 'offline' : 'error');
    if (!offline) console.warn('Progress sync failed', e);
    if (this.meta.dirty || offline) this.schedule(this.retryMs);
  }

  private setStatus(s: SyncStatus): void {
    if (s === this.status) return;
    this.status = s;
    this.statusListeners.forEach((fn) => fn(s));
  }

  private readMeta(): SyncMeta {
    try {
      const raw = this.storage?.getItem(SYNC_KEY);
      if (raw) return { revision: 0, dirty: false, modifiedAt: 0, ...JSON.parse(raw) };
    } catch {
      /* fall through to defaults */
    }
    return { revision: 0, dirty: false, modifiedAt: 0 };
  }

  private setMeta(patch: Partial<SyncMeta>): void {
    this.meta = { ...this.meta, ...patch };
    try {
      this.storage?.setItem(SYNC_KEY, JSON.stringify(this.meta));
    } catch {
      /* storage full or blocked: sync still works for this session */
    }
  }
}

/** True if the learner has done anything worth uploading. */
function hasProgress(store: ProgressStore): boolean {
  const p = store.progress;
  return p.xp > 0 || Object.keys(p.cards).length > 0 || p.custom.words.length > 0 || !!p.welcomed;
}
