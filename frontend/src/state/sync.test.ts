import { ApiError, type ProgressDocument } from '../api/client';
import { ProgressStore } from './store';
import { ProgressSync, SYNC_KEY, type ProgressApi } from './sync';

/** An in-memory fake of the server's revision rule. */
class FakeServer implements ProgressApi {
  doc: ProgressDocument = { data: null, revision: 0, updatedAt: null };
  puts = 0;
  down = false;
  getProgress = vi.fn(async () => {
    if (this.down) throw new ApiError(0, 'offline');
    return this.doc;
  });
  putProgress = vi.fn(async (data: unknown, baseRevision: number) => {
    if (this.down) throw new ApiError(0, 'offline');
    this.puts++;
    if (baseRevision !== this.doc.revision) throw new ApiError(409, 'conflict', { current: this.doc });
    this.doc = { data: JSON.parse(JSON.stringify(data)), revision: this.doc.revision + 1, updatedAt: new Date().toISOString() };
    return this.doc;
  });
  /** Simulates another device saving. */
  saveFromElsewhere(data: unknown, when: number) {
    this.doc = { data, revision: this.doc.revision + 1, updatedAt: new Date(when).toISOString() };
  }
}

const settle = () => vi.runAllTimersAsync();

describe('ProgressSync', () => {
  let server: FakeServer;
  let store: ProgressStore;

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    server = new FakeServer();
    store = new ProgressStore(localStorage);
  });
  afterEach(() => vi.useRealTimers());

  const make = (onReplaced = vi.fn()) => new ProgressSync(store, server, localStorage, { debounceMs: 100, retryMs: 1000, onReplaced });

  it('uploads existing local progress when the server has none', async () => {
    store.update((p) => (p.xp = 10));
    const sync = make();
    await sync.start();
    await settle();
    expect(server.doc.revision).toBe(1);
    expect((server.doc.data as { xp: number }).xp).toBe(10);
    expect(sync.getStatus()).toBe('saved');
  });

  it('does not upload an untouched empty profile', async () => {
    await make().start();
    expect(server.puts).toBe(0);
  });

  it('adopts the server copy on a new device', async () => {
    server.saveFromElsewhere({ xp: 99 }, Date.now());
    await make().start();
    expect(store.progress.xp).toBe(99);
  });

  it('debounces bursts of edits into one save', async () => {
    const sync = make();
    await sync.start();
    store.update((p) => (p.xp = 1));
    store.update((p) => (p.xp = 2));
    store.update((p) => (p.xp = 3));
    await settle();
    expect(server.puts).toBe(1);
    expect((server.doc.data as { xp: number }).xp).toBe(3);
    expect(JSON.parse(localStorage.getItem(SYNC_KEY)!)).toMatchObject({ revision: 1, dirty: false });
  });

  const card = (wordId: string, last: number) => ({ id: `${wordId}:rec`, wordId, dir: 'rec', state: 'review', step: 0, s: 3, d: 5, due: last + 86_400_000, reps: 2, lapses: 0, last, created: 0 });

  it('on conflict, merges both devices\' work and saves it on top of the server copy', async () => {
    const onMerged = vi.fn();
    const sync = new ProgressSync(store, server, localStorage, { debounceMs: 100, retryMs: 1000, onMerged });
    await sync.start();
    server.saveFromElsewhere({ xp: 50, cards: { 'u2-01:rec': card('u2-01', 1000) }, done: { grammar: { g1: true } }, settings: { newPerDay: 20 } }, Date.now() - 60_000);
    store.update((p) => {
      p.xp = 7;
      p.cards['u1-01:rec'] = card('u1-01', 2000) as never;
      p.settings.newPerDay = 5;
    });
    await settle();

    expect(onMerged).toHaveBeenCalled();
    expect(server.doc.revision).toBe(2);
    const saved = server.doc.data as { xp: number; cards: Record<string, unknown>; done: { grammar: Record<string, boolean> }; settings: { newPerDay: number } };
    expect(Object.keys(saved.cards).sort()).toEqual(['u1-01:rec', 'u2-01:rec']);
    expect(saved.done.grammar.g1).toBe(true);
    expect(saved.xp).toBe(50); // XP never goes down
    expect(saved.settings.newPerDay).toBe(5); // our edit is newer
    expect(store.progress.cards['u2-01:rec']).toBeDefined();
    expect(sync.getStatus()).toBe('saved');
  });

  it('on conflict with a newer server copy, takes its settings but keeps our cards', async () => {
    const sync = make();
    await sync.start();
    store.update((p) => {
      p.cards['u1-01:rec'] = card('u1-01', 2000) as never;
      p.settings.newPerDay = 5;
    });
    server.saveFromElsewhere({ settings: { newPerDay: 20 } }, Date.now() + 60_000); // newer than our edit
    await settle();
    expect(store.progress.settings.newPerDay).toBe(20);
    expect(store.progress.cards['u1-01:rec']).toBeDefined();
    expect((server.doc.data as { cards: Record<string, unknown> }).cards['u1-01:rec']).toBeDefined();
  });

  it('keeps working offline and retries later', async () => {
    server.down = true;
    const sync = make();
    await sync.start();
    expect(sync.getStatus()).toBe('offline');
    store.update((p) => (p.xp = 4));
    await vi.advanceTimersByTimeAsync(150);
    expect(store.progress.xp).toBe(4); // still saved locally
    server.down = false;
    await vi.advanceTimersByTimeAsync(1100);
    expect((server.doc.data as { xp: number }).xp).toBe(4);
    expect(sync.getStatus()).toBe('saved');
  });

  it('reports an ended session instead of retrying', async () => {
    const onUnauthorized = vi.fn();
    const sync = new ProgressSync(store, server, localStorage, { debounceMs: 100, retryMs: 1000, onUnauthorized });
    server.getProgress.mockRejectedValueOnce(new ApiError(401, 'Request failed (401)'));
    await sync.start();
    expect(onUnauthorized).toHaveBeenCalled();
    expect(sync.getStatus()).toBe('error');
    await vi.advanceTimersByTimeAsync(5000);
    expect(server.getProgress).toHaveBeenCalledTimes(1);
  });

  it('stops syncing after dispose', async () => {
    const sync = make();
    await sync.start();
    sync.dispose();
    store.update((p) => (p.xp = 1));
    await settle();
    expect(server.puts).toBe(0);
  });
});
