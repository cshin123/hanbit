/**
 * What the AI partner is told about the learner, so its conversation fits what they have studied
 * and gives extra practice on what they find hard. Built from the progress document on every turn.
 */
import type { GrammarLesson, Progress } from '../types';
import { knownWords, type Lexicon } from './words';

export interface ChatContext {
  /** Korean forms of words the learner has started studying. */
  knownWords: string[];
  /** Words the learner keeps forgetting, as `한국어 (English)`, hardest first. */
  weakWords: string[];
  /** Grammar lessons the learner has finished, as `title (pattern)`. */
  grammar: string[];
}

/**
 * Words the learner has forgotten at least once (a lapse) or is relearning now. Both card directions
 * count; words are ranked by total lapses, then by how recently they were reviewed.
 */
export function weakWords(p: Progress, lex: Lexicon, limit = 15): string[] {
  const byWord = new Map<string, { lapses: number; last: number }>();
  for (const c of Object.values(p.cards)) {
    if (c.lapses <= 0 && c.state !== 'relearning') continue;
    const prev = byWord.get(c.wordId) ?? { lapses: 0, last: 0 };
    byWord.set(c.wordId, { lapses: prev.lapses + c.lapses, last: Math.max(prev.last, c.last) });
  }
  return [...byWord.entries()]
    .filter(([id]) => lex.byId.has(id))
    .sort(([, a], [, b]) => b.lapses - a.lapses || b.last - a.last)
    .slice(0, limit)
    .map(([id]) => {
      const w = lex.byId.get(id)!;
      return `${w.ko} (${w.en})`;
    });
}

/** Finished grammar lessons, in course order. */
export function studiedGrammar(p: Progress, grammar: GrammarLesson[], limit = 40): string[] {
  return grammar
    .filter((g) => p.done.grammar[g.id])
    .slice(-limit)
    .map((g) => `${g.title} (${g.pattern})`);
}

export function chatContext(p: Progress, lex: Lexicon, grammar: GrammarLesson[]): ChatContext {
  return { knownWords: knownWords(p, lex, 120), weakWords: weakWords(p, lex), grammar: studiedGrammar(p, grammar) };
}
