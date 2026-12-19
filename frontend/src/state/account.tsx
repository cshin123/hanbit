/**
 * The signed-in account, and keeping each account's progress apart in this browser.
 *
 * The browser keeps one local copy of progress (store.ts). To stop one person's copy being uploaded into
 * someone else's account, the copy is tagged with its owner (`hanbit.owner.v1`):
 *  - signing in as the owner, or on a browser whose copy has no owner yet (made before accounts): keep it,
 *    and sync merges it with the account
 *  - signing in as someone else: start from an empty copy, then sync loads that account's progress
 *  - signing out: clear the copy (it's on the server)
 */
import { createContext, useContext, type ReactNode } from 'react';
import type { Account } from '../api/client';
import { defaultProgress } from './progress';
import type { ProgressStore } from './store';
import { SYNC_KEY } from './sync';

export const OWNER_KEY = 'hanbit.owner.v1';

/** The account the local progress belongs to, if known. */
export function localOwner(storage: Storage | null): Account | null {
  try {
    const raw = storage?.getItem(OWNER_KEY);
    return raw ? (JSON.parse(raw) as Account) : null;
  } catch {
    return null;
  }
}

/**
 * Makes the local progress belong to `account`. Returns `cleared` if it belonged to someone else and was
 * emptied, `kept` otherwise.
 */
export function claimLocalProgress(store: ProgressStore, storage: Storage | null, account: Account): 'kept' | 'cleared' {
  const owner = localOwner(storage);
  let result: 'kept' | 'cleared' = 'kept';
  if (owner && owner.id !== account.id) {
    // 'server' so the empty copy isn't treated as a local edit to upload.
    store.replace(defaultProgress(), 'server');
    storage?.removeItem(SYNC_KEY);
    result = 'cleared';
  }
  storage?.setItem(OWNER_KEY, JSON.stringify({ id: account.id, email: account.email }));
  return result;
}

/** Clears the local copy after signing out. */
export function forgetLocalProgress(store: ProgressStore, storage: Storage | null): void {
  store.replace(defaultProgress(), 'server');
  storage?.removeItem(SYNC_KEY);
  storage?.removeItem(OWNER_KEY);
}

/** True if the local copy has progress that isn't tagged with an account (made before accounts existed). */
export function hasUnclaimedProgress(store: ProgressStore, storage: Storage | null): boolean {
  const p = store.progress;
  return !localOwner(storage) && (p.xp > 0 || Object.keys(p.cards).length > 0);
}

interface AccountState {
  account: Account;
  /** True when the server couldn't be reached at startup and the app runs on the local copy. */
  offline: boolean;
  /** Saves pending progress, signs out and clears the local copy. Rejects if progress couldn't be saved. */
  signOut: () => Promise<void>;
}

const AccountContext = createContext<AccountState | null>(null);

export function AccountProvider({ value, children }: { value: AccountState; children: ReactNode }) {
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountState | null {
  return useContext(AccountContext);
}
