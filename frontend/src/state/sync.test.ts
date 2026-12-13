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

  it('on conflict, keeps local edits made after the server copy and saves on top of it', async () => {
    const sync = make();
    await sync.start();
    server.saveFromElsewhere({ xp: 50 }, Date.now() - 60_000); // older than our next edit
    store.update((p) => (p.xp = 7));
    await settle();
    expect(server.doc.revision).toBe(2);
    expect((server.doc.data as { xp: number }).xp).toBe(7);
    expect(sync.getStatus()).toBe('saved');
  });

  it('on conflict, adopts a server copy saved after our last edit', async () => {
    const onReplaced = vi.fn();
    const sync = make(onReplaced);
    await sync.start();
    store.update((p) => (p.xp = 7));
    server.saveFromElsewhere({ xp: 50 }, Date.now() + 60_000); // newer than our edit
    await settle();
    expect(store.progress.xp).toBe(50);
    expect(onReplaced).toHaveBeenCalled();
    expect(sync.getStatus()).toBe('saved');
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

  it('stops syncing after dispose', async () => {
    const sync = make();
    await sync.start();
    sync.dispose();
    store.update((p) => (p.xp = 1));
    await settle();
    expect(server.puts).toBe(0);
  });
});
