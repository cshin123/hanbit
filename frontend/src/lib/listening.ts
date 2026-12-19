/**
 * Listening practice: builds a round of drills from what the learner has studied.
 *
 *  - word:      hear a word, pick it from four look-alike options (distractors are among the five most similar
 *               words by jamo, so 사과/사가/수건 style near-misses train the ear, not just vocabulary)
 *  - dictation: hear a short sentence and type it
 *
 * A brand-new learner still gets a round, taken from the first unit.
 */
import type { Content, Progress } from '../types';
import { similarity } from './hangul';
import { shuffle } from './util';
import type { Lexicon } from './words';

export type ListenItem =
  | { kind: 'word'; ko: string; en: string; options: string[] }
  | { kind: 'dictation'; ko: string; en: string };

export const WORD_ITEMS = 6;
export const DICTATION_ITEMS = 4;
/** Longest sentence offered for dictation, in characters. */
export const MAX_DICTATION = 24;

/** Words the learner has started, or the first unit's words for a beginner. */
function wordPool(content: Content, p: Progress, lex: Lexicon): { ko: string; en: string }[] {
  const studied = lex.all.filter((w) => {
    const c = p.cards[`${w.id}:rec`];
    return c && c.state !== 'new';
  });
  if (studied.length >= WORD_ITEMS) return studied;
  const first = content.units[0]?.wordIds.map((id) => lex.byId.get(id)).filter((w) => !!w) ?? [];
  const seen = new Set(studied.map((w) => w.ko));
  return [...studied, ...first.filter((w) => !seen.has(w.ko))];
}

/** Example sentences from studied words, finished grammar lessons and read stories (or beginner basics). */
function sentencePool(content: Content, p: Progress, lex: Lexicon): { ko: string; en: string }[] {
  const out: { ko: string; en: string }[] = [];
  for (const w of wordPool(content, p, lex)) {
    const full = lex.all.find((x) => x.ko === w.ko);
    if (full?.exKo && full.exEn) out.push({ ko: full.exKo, en: full.exEn });
  }
  for (const g of content.grammar) if (p.done.grammar[g.id]) g.examples.forEach(([ko, en]) => out.push({ ko, en }));
  for (const s of content.stories) if (p.done.stories[s.id]) s.sentences.forEach(([ko, en]) => out.push({ ko, en }));
  if (out.length < DICTATION_ITEMS) content.grammar.slice(0, 2).forEach((g) => g.examples.forEach(([ko, en]) => out.push({ ko, en })));
  const seen = new Set<string>();
  return out.filter((s) => s.ko.length <= MAX_DICTATION && !seen.has(s.ko) && !!seen.add(s.ko));
}

/** Three options most likely to be confused with `ko`, picked with some randomness from the closest five. */
export function distractors(ko: string, lex: Lexicon, rand: () => number = Math.random): string[] {
  const unique = [...new Set(lex.all.map((w) => w.ko))].filter((x) => x !== ko);
  const closest = unique.map((x) => ({ x, s: similarity(x, ko) + rand() * 0.05 })).sort((a, b) => b.s - a.s).slice(0, 5);
  return shuffle(closest, rand).slice(0, 3).map((c) => c.x);
}

/** A round of word drills followed by dictations. */
export function buildListening(content: Content, p: Progress, lex: Lexicon, rand: () => number = Math.random): ListenItem[] {
  const words: ListenItem[] = shuffle(wordPool(content, p, lex), rand)
    .slice(0, WORD_ITEMS)
    .map((w) => ({ kind: 'word', ko: w.ko, en: w.en, options: shuffle([w.ko, ...distractors(w.ko, lex, rand)], rand) }));
  const sentences: ListenItem[] = shuffle(sentencePool(content, p, lex), rand)
    .slice(0, DICTATION_ITEMS)
    .map((s) => ({ kind: 'dictation', ko: s.ko, en: s.en }));
  return [...words, ...sentences];
}
