/**
 * The mistakes list: wrong grammar-quiz answers, AI chat corrections and missed dictations, kept so the
 * learner can practise them until they stick. Plain functions over `Progress` (they mutate it), like srs.ts.
 */
import type { Mistake, MistakeSource, Progress } from '../types';
import { similarity } from './hangul';
import { stripPunct } from './util';

/** The list never grows past this; the oldest resolved mistakes go first, then the oldest unresolved. */
export const MAX_MISTAKES = 200;

/** Correct answers in a row that resolve a mistake. */
export const FIXED_AFTER = 2;

/** How close a typed answer must be to the correct Korean (jamo similarity) to count as right. */
export const PASS = 0.9;

/**
 * Records a mistake. Making the same one again (same source and correct Korean) counts it again and
 * brings it back if it was resolved. Mutates `p`; returns the stored mistake, or null if `right` is empty.
 */
export function recordMistake(
  p: Progress,
  m: { source: MistakeSource; wrong: string; right: string; note: string },
  now: number = Date.now()
): Mistake | null {
  const right = m.right.trim();
  if (!right) return null;
  const id = `${m.source}:${stripPunct(right)}`;
  const existing = p.mistakes.find((x) => x.id === id);
  if (existing) {
    Object.assign(existing, { wrong: m.wrong.trim(), note: m.note.trim() || existing.note, last: now, count: existing.count + 1, streak: 0, resolved: false });
    return existing;
  }
  const mistake: Mistake = { id, source: m.source, wrong: m.wrong.trim(), right, note: m.note.trim(), created: now, last: now, count: 1, streak: 0, resolved: false };
  p.mistakes.push(mistake);
  trim(p);
  return mistake;
}

function trim(p: Progress): void {
  while (p.mistakes.length > MAX_MISTAKES) {
    const resolved = p.mistakes.findIndex((x) => x.resolved);
    p.mistakes.splice(resolved >= 0 ? resolved : 0, 1);
  }
}

/** Mistakes still to practise, most often made first, then most recent. */
export function openMistakes(p: Progress): Mistake[] {
  return p.mistakes.filter((m) => !m.resolved).sort((a, b) => b.count - a.count || b.last - a.last);
}

/** Whether a typed answer matches the correct Korean closely enough. */
export function isRight(typed: string, right: string): boolean {
  const a = stripPunct(typed);
  if (!a) return false;
  return a === stripPunct(right) || similarity(a, right) >= PASS;
}

/**
 * Records one answer in the mistakes review. Two right answers in a row resolve the mistake; a wrong
 * answer starts the count again. Mutates `p`; returns whether the mistake is now resolved.
 */
export function practise(p: Progress, id: string, right: boolean, now: number = Date.now()): boolean {
  const m = p.mistakes.find((x) => x.id === id);
  if (!m) return false;
  m.last = now;
  m.streak = right ? m.streak + 1 : 0;
  m.resolved = m.streak >= FIXED_AFTER;
  return m.resolved;
}
