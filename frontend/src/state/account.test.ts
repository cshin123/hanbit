import { ProgressStore } from './store';
import { OWNER_KEY, claimLocalProgress, forgetLocalProgress, hasUnclaimedProgress, localOwner } from './account';
import { SYNC_KEY } from './sync';

const me = { id: 'u1', email: 'me@example.com' };
const you = { id: 'u2', email: 'you@example.com' };

describe('local progress per account', () => {
  let store: ProgressStore;
  beforeEach(() => {
    localStorage.clear();
    store = new ProgressStore(localStorage);
    store.update((p) => (p.xp = 42));
    localStorage.setItem(SYNC_KEY, JSON.stringify({ revision: 3, dirty: false, modifiedAt: 1 }));
  });

  it('keeps progress made before accounts and gives it to whoever signs in first', () => {
    expect(hasUnclaimedProgress(store, localStorage)).toBe(true);
    expect(claimLocalProgress(store, localStorage, me)).toBe('kept');
    expect(store.progress.xp).toBe(42);
    expect(localOwner(localStorage)).toEqual(me);
    expect(hasUnclaimedProgress(store, localStorage)).toBe(false);
  });

  it('keeps the copy when its owner signs in again', () => {
    claimLocalProgress(store, localStorage, me);
    expect(claimLocalProgress(store, localStorage, me)).toBe('kept');
    expect(store.progress.xp).toBe(42);
    expect(localStorage.getItem(SYNC_KEY)).not.toBeNull();
  });

  it("clears someone else's copy, including its sync state", () => {
    claimLocalProgress(store, localStorage, me);
    expect(claimLocalProgress(store, localStorage, you)).toBe('cleared');
    expect(store.progress.xp).toBe(0);
    expect(localStorage.getItem(SYNC_KEY)).toBeNull();
    expect(localOwner(localStorage)).toEqual(you);
  });

  it('forgets everything on sign-out', () => {
    claimLocalProgress(store, localStorage, me);
    forgetLocalProgress(store, localStorage);
    expect(store.progress.xp).toBe(0);
    expect(localStorage.getItem(OWNER_KEY)).toBeNull();
    expect(localStorage.getItem(SYNC_KEY)).toBeNull();
  });
});
