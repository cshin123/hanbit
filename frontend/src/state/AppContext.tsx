/**
 * App-wide read-only data shared through React context: the course content and the AI status.
 * Both are loaded once at startup by `AppDataProvider` (see App.tsx).
 */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { AiStatus, Content, Story } from '../types';
import { buildLexicon, type Lexicon } from '../lib/words';
import { useProgress } from './store';

interface AppData {
  content: Content;
  ai: AiStatus;
}

const AppDataContext = createContext<AppData | null>(null);

export function AppDataProvider({ content, ai, children }: AppData & { children: ReactNode }) {
  const value = useMemo(() => ({ content, ai }), [content, ai]);
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

function useAppData(): AppData {
  const v = useContext(AppDataContext);
  if (!v) throw new Error('useAppData must be used inside <AppDataProvider>');
  return v;
}

/** Course content: units, vocabulary, Hangul, grammar, stories and dialogues. */
export const useContent = (): Content => useAppData().content;

/** Whether AI features are available on the server, and which model they use. */
export const useAi = (): AiStatus => useAppData().ai;

/** Built-in plus custom words, rebuilt when the learner adds or deletes a word. */
export function useLexicon(): Lexicon {
  const { content } = useAppData();
  const p = useProgress();
  const customCount = p.custom.words.length;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- custom words are mutated in place; their count is the change signal
  return useMemo(() => buildLexicon(content, p), [content, customCount]);
}

/** Built-in stories followed by the learner's AI-generated ones. */
export function useAllStories(): Story[] {
  const { content } = useAppData();
  const p = useProgress();
  return [...content.stories, ...(p.custom.stories || [])];
}
