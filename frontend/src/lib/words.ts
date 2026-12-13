/**
 * The lexicon: built-in vocabulary plus the learner's own words, with lookups used by cards, glosses and AI.
 */
import type { Content, Progress, Word } from '../types';
import { stripPunct, uid } from './util';

/** All words in study order (custom words first, then units in order), plus an index by id. */
export interface Lexicon {
  all: Word[];
  byId: Map<string, Word>;
}

/** Builds the lexicon. Cheap enough (a few hundred words) to rebuild whenever progress changes. */
export function buildLexicon(content: Pick<Content, 'vocab'>, progress: Pick<Progress, 'custom'>): Lexicon {
  const all = [...(progress.custom.words || []), ...content.vocab];
  return { all, byId: new Map(all.map((w) => [w.id, w])) };
}

/** Finds a word by its Korean form, ignoring punctuation. */
export function findByKo(lex: Lexicon, ko: string): Word | undefined {
  const k = stripPunct(ko);
  return lex.all.find((w) => stripPunct(w.ko) === k);
}

/** Common particles, longest first so 에서는 is tried before 는. */
const PARTICLES = ['에서는', '에서', '에게', '까지', '부터', '하고', '으로', '은', '는', '이', '가', '을', '를', '에', '도', '의', '와', '과', '로', '요'];

/**
 * Meaning of a word as it appears in a sentence. If the exact form is not in the lexicon, it strips one
 * common particle and tries the stem, so 학교에서 finds 학교 and returns "school (+ 에서)".
 */
export function lookupWord(lex: Lexicon, token: string): { meaning: string; base: string } | null {
  const w = findByKo(lex, token);
  if (w) return { meaning: w.en, base: w.ko };
  for (const p of PARTICLES) {
    if (token.length > p.length && token.endsWith(p)) {
      const stem = findByKo(lex, token.slice(0, -p.length));
      if (stem) return { meaning: `${stem.en} (+ ${p})`, base: stem.ko };
    }
  }
  return null;
}

/**
 * Adds a custom word to the progress document, unless a word with the same Korean already exists
 * (built-in or custom), in which case that word is returned. Mutates `p`.
 */
export function addCustomWord(
  p: Progress,
  lex: Lexicon,
  w: { ko: string; en: string; exKo?: string; exEn?: string; source?: string }
): Word | null {
  const ko = (w.ko || '').trim();
  const en = (w.en || '').trim();
  if (!ko || !en) return null;
  // Also check words added since the lexicon was built (e.g. earlier in the same update).
  const existing = findByKo(lex, ko) ?? p.custom.words.find((x) => stripPunct(x.ko) === stripPunct(ko));
  if (existing) return existing;
  const word: Word = { id: 'c-' + uid(), unit: 'custom', ko, en, exKo: w.exKo || '', exEn: w.exEn || '', source: w.source || 'manual', added: Date.now() };
  p.custom.words.push(word);
  return word;
}

/** Korean forms of words the learner has started studying, most recent last (used to personalise AI output). */
export function knownWords(p: Progress, lex: Lexicon, limit = 150): string[] {
  return lex.all
    .filter((w) => {
      const c = p.cards[w.id + ':rec'];
      return c && c.state !== 'new';
    })
    .slice(-limit)
    .map((w) => w.ko);
}

/**
 * Queues a word for study by creating its recognition card, unless it already has one. The card gets
 * `created: 0` so it sorts before other pending new cards and appears in the very next session.
 * Mutates `p`; returns true if a card was created.
 */
export function ensureStudyCard(p: Progress, wordId: string): boolean {
  const id = `${wordId}:rec`;
  if (p.cards[id]) return false;
  p.cards[id] = { id, wordId, dir: 'rec', state: 'new', step: 0, s: 0, d: 0, due: 0, reps: 0, lapses: 0, last: 0, created: 0 };
  return true;
}
