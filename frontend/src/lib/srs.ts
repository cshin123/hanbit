/**
 * Spaced repetition: the FSRS-4.5 scheduler and the study queue.
 *
 * FSRS models each card's memory with two numbers:
 *  - stability S, in days: how long until the chance of recalling the card falls to 90%
 *  - difficulty D, from 1 to 10: how hard the card is for this learner
 * Recall probability after t days is R(t) = (1 + FACTOR·t/S)^DECAY. Each answer updates S and D, and the
 * next review is scheduled for when R drops to the target retention (90%).
 *
 * New cards first go through short "learning" steps (1–10 minutes); once graduated they become "review"
 * cards on day-scale intervals. A failed review ("Again") sends a card to "relearning".
 *
 * Every function here is pure or mutates only the `Progress` passed in. The clock (`now`) and randomness
 * (`rand`) are parameters, so the scheduler is fully deterministic under test.
 */
import type { Card, CardDir, Grade, Progress, Word } from '../types';
import type { Lexicon } from './words';
import { addXP, day } from '../state/progress';
import { clamp, fmtInterval, normalizeAnswer, today } from './util';
import { similarity } from './hangul';

/** FSRS-4.5 default weights, fitted by the FSRS authors on millions of reviews. */
const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
const DECAY = -0.5;
const FACTOR = 19 / 81;
/** Target probability of recall at review time. */
const RETENTION = 0.9;
export const MIN = 60_000;
export const DAY = 86_400_000;

/** Initial stability after the first answer with grade g. */
const initS = (g: Grade) => W[g - 1];
/** Initial difficulty after the first answer with grade g. */
const initD = (g: Grade) => clamp(W[4] - (g - 3) * W[5], 1, 10);
/** Difficulty after an answer, pulled slightly back towards the default ("mean reversion"). */
const nextD = (d: number, g: Grade) => clamp(W[7] * initD(3) + (1 - W[7]) * (d - W[6] * (g - 3)), 1, 10);
/** Probability of recall after t days with stability s. */
const retrievability = (t: number, s: number) => Math.pow(1 + (FACTOR * t) / s, DECAY);
/** Stability after a successful recall: grows more for hard-but-remembered cards (low r). */
const recallS = (d: number, s: number, r: number, g: Grade) =>
  s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1));
/** Stability after forgetting (never higher than before). */
const forgetS = (d: number, s: number, r: number) =>
  Math.min(s, W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r)));
/** Days until recall probability drops to RETENTION, at least 1. */
const ivlDays = (s: number) => Math.max(1, Math.round((s / FACTOR) * (Math.pow(RETENTION, 1 / DECAY) - 1)));

/** A fresh, never-seen card for a word in one direction. */
export function newCard(wordId: string, dir: CardDir, now: number = Date.now()): Card {
  return { id: `${wordId}:${dir}`, wordId, dir, state: 'new', step: 0, s: 0, d: 0, due: 0, reps: 0, lapses: 0, last: 0, created: now };
}

/**
 * Returns a new card scheduled after answering with grade `g` (1 Again, 2 Hard, 3 Good, 4 Easy).
 * The input card is not modified.
 *
 * @param rand used to "fuzz" long intervals by ±5%, so cards learned together don't stay bunched forever
 */
export function schedule(card: Card, g: Grade, now: number = Date.now(), rand: () => number = Math.random): Card {
  const c: Card = { ...card };
  c.reps++;
  if (c.state === 'new') {
    c.s = initS(g);
    c.d = initD(g);
    if (g === 1) Object.assign(c, { state: 'learning', step: 0, due: now + MIN });
    else if (g === 2) Object.assign(c, { state: 'learning', step: 0, due: now + 6 * MIN });
    else if (g === 3) Object.assign(c, { state: 'learning', step: 1, due: now + 10 * MIN });
    else {
      // Easy on first sight skips learning, but the first interval is capped at 5 days.
      c.state = 'review';
      c.ivl = Math.min(ivlDays(c.s), 5);
      c.due = now + c.ivl * DAY;
    }
  } else if (c.state === 'learning' || c.state === 'relearning') {
    c.d = nextD(c.d, g);
    if (g === 1) {
      c.step = 0;
      c.due = now + (c.state === 'learning' ? MIN : 5 * MIN);
    } else if (g === 2) {
      c.due = now + 6 * MIN;
    } else if (g === 3 && c.state === 'learning' && c.step < 1) {
      c.step = 1;
      c.due = now + 10 * MIN;
    } else {
      // Graduate to review. A card that has lapsed before comes back after 1 day; otherwise up to 3.
      if (g === 4) c.s = Math.max(c.s * 1.5, initS(3));
      c.state = 'review';
      c.step = 0;
      c.ivl = g === 4 ? Math.max(ivlDays(c.s), 2) : Math.max(1, Math.min(ivlDays(c.s), c.lapses ? 1 : 3));
      c.due = now + c.ivl * DAY;
    }
  } else {
    const t = Math.max(0, (now - c.last) / DAY);
    const r = retrievability(t, c.s);
    if (g === 1) {
      c.lapses++;
      c.s = Math.max(0.1, forgetS(c.d, c.s, r));
      c.d = nextD(c.d, g);
      Object.assign(c, { state: 'relearning', step: 0, due: now + 10 * MIN });
    } else {
      c.s = recallS(c.d, c.s, r, g);
      c.d = nextD(c.d, g);
      let ivl = ivlDays(c.s);
      const prev = c.ivl || 1;
      // Keep the button order meaningful: Hard ≤ 1.2× previous, Good > previous, Easy well beyond it.
      if (g === 2) ivl = Math.max(1, Math.min(ivl, Math.round(prev * 1.2) || 1));
      if (g === 3) ivl = Math.max(ivl, prev + 1);
      if (g === 4) ivl = Math.max(ivl, Math.round(prev * 1.3) + 2);
      if (ivl > 4) ivl = Math.round(ivl * (0.95 + rand() * 0.1));
      c.ivl = Math.min(ivl, 3650);
      c.due = now + c.ivl * DAY;
    }
  }
  c.last = now;
  return c;
}

/** The interval each grade button would give, as labels like `10m` or `4d` (fuzz fixed at its midpoint). */
export function preview(card: Card, now: number = Date.now()): Record<Grade, string> {
  const label = (g: Grade) => fmtInterval(schedule(card, g, now, () => 0.5).due - now);
  return { 1: label(1), 2: label(2), 3: label(3), 4: label(4) };
}

export type WordStatus = 'new' | 'learning' | 'young' | 'mature';

/** Coarse status for display: review cards with an interval of 21+ days count as "mature". */
export function status(card: Card | undefined): WordStatus {
  if (!card || card.state === 'new') return 'new';
  if (card.state !== 'review') return 'learning';
  return (card.ivl || 0) >= 21 ? 'mature' : 'young';
}

/** A word's status is that of its recognition (Korean → English) card. */
export function wordStatus(p: Progress, wordId: string): WordStatus {
  return status(p.cards[`${wordId}:rec`]);
}

/**
 * Records an answer: schedules the card, logs the review, awards XP, and unlocks the production card
 * (English → Korean) once the recognition card graduates to review. Mutates `p`; returns the new card.
 */
export function answer(p: Progress, card: Card, g: Grade, now: number = Date.now(), rand: () => number = Math.random): Card {
  const wasNew = card.state === 'new';
  const next = schedule(card, g, now, rand);
  p.cards[next.id] = next;
  const d = day(p, today(new Date(now)));
  d.reviews++;
  if (wasNew) d.newCards++;
  const prodId = `${next.wordId}:prod`;
  if (next.dir === 'rec' && next.state === 'review' && !p.cards[prodId]) {
    p.cards[prodId] = newCard(next.wordId, 'prod', now);
  }
  addXP(p, wasNew ? 3 : g === 1 ? 1 : 2, new Date(now));
  return next;
}

/**
 * Marks a new card as introduced after the "teach" screen: a short first learning step (3 minutes) with
 * the stability and difficulty of a "Good" first answer. Mutates `p`.
 */
export function introduce(p: Progress, card: Card, now: number = Date.now()): Card {
  const c: Card = { ...card, state: 'learning', step: 0, s: 3.71, d: 5.16, due: now + 3 * MIN, reps: 1, last: now };
  p.cards[c.id] = c;
  day(p, today(new Date(now))).newCards++;
  addXP(p, 3, new Date(now));
  return c;
}

// ───────────────────────── queue ─────────────────────────

/** Started cards that are due now, ignoring cards whose word was deleted. */
export function dueCards(p: Progress, lex: Lexicon, now: number = Date.now()): Card[] {
  return Object.values(p.cards).filter((c) => c.state !== 'new' && c.due <= now && lex.byId.has(c.wordId));
}

/** How many new words may still be introduced today. */
export function newRemaining(p: Progress, now: number = Date.now()): number {
  const introduced = p.history[today(new Date(now))]?.newCards ?? 0;
  return Math.max(0, (p.settings.newPerDay | 0) - introduced);
}

/**
 * The next `n` new cards to study, in order:
 *  1. production cards already unlocked (oldest first)
 *  2. words never introduced: custom words first, then units in course order
 * With `unitFilter`, words from that unit come first. Returned cards for unintroduced words are not stored
 * until they are answered.
 */
export function nextNewCards(p: Progress, lex: Lexicon, n: number, unitFilter: string | null = null, now: number = Date.now()): Card[] {
  const out: Card[] = Object.values(p.cards).filter((c) => c.state === 'new' && lex.byId.has(c.wordId));
  out.sort((a, b) => a.created - b.created);
  for (const w of lex.all) {
    if (out.length >= n * 3) break;
    if (unitFilter && w.unit !== unitFilter) continue;
    if (!p.cards[`${w.id}:rec`]) out.push(newCard(w.id, 'rec', now));
  }
  if (unitFilter) {
    const rank = (c: Card) => (lex.byId.get(c.wordId)?.unit === unitFilter ? 0 : 1);
    out.sort((a, b) => rank(a) - rank(b)); // Array.sort is stable, so the order within each group is kept.
  }
  return out.slice(0, n);
}

export interface QueueCounts {
  learning: number;
  review: number;
  newCount: number;
}

/** The three counters shown on Home and the Study header. */
export function counts(p: Progress, lex: Lexicon, now: number = Date.now()): QueueCounts {
  const due = dueCards(p, lex, now);
  const remaining = newRemaining(p, now);
  return {
    learning: due.filter((c) => c.state !== 'review').length,
    review: due.filter((c) => c.state === 'review').length,
    newCount: Math.min(remaining, nextNewCards(p, lex, remaining, null, now).length)
  };
}

/** Words by status (recognition cards only), plus `unseen` for words never started. */
export function stats(p: Progress, lex: Lexicon): Record<WordStatus | 'unseen', number> {
  const cards = Object.values(p.cards).filter((c) => c.dir === 'rec');
  const by = { new: 0, learning: 0, young: 0, mature: 0, unseen: 0 };
  cards.forEach((c) => by[status(c)]++);
  by.unseen = lex.all.length - cards.length;
  return by;
}

/** Reviews due on each of the next `days` days; overdue cards count towards today. */
export function forecast(p: Progress, days: number, now: number = Date.now()): number[] {
  const out = Array<number>(days).fill(0);
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  for (const c of Object.values(p.cards)) {
    if (c.state === 'new') continue;
    const idx = Math.floor((c.due - start.getTime()) / DAY);
    if (idx < days) out[Math.max(0, idx)]++;
  }
  return out;
}

/**
 * Picks the next card for a study session.
 *  - Learning cards come first (they are due within minutes), unless the same card was just shown.
 *  - When both reviews and new cards are waiting, every fourth card is new, so new words are spread out.
 *  - If nothing is due, it "learns ahead" with learning cards due within the next 20 minutes.
 *
 * @param session the running session: how many cards were shown, the last card's id, extra new cards granted
 */
export function pickNext(
  p: Progress,
  lex: Lexicon,
  session: { count: number; lastId: string | null; extraNew: number },
  now: number = Date.now()
): Card | null {
  const due = dueCards(p, lex, now);
  const learning = due.filter((c) => c.state !== 'review').sort((a, b) => a.due - b.due);
  const reviews = due.filter((c) => c.state === 'review').sort((a, b) => a.due - b.due);
  const newAllowed = newRemaining(p, now) + session.extraNew > 0;
  const news = newAllowed ? nextNewCards(p, lex, 2, p.unitFocus, now) : [];
  const notLast = (arr: Card[]) => arr.find((c) => c.id !== session.lastId) ?? null;

  let c: Card | null;
  if (learning.length && (learning[0].id !== session.lastId || (!reviews.length && !news.length))) c = learning[0];
  else if (reviews.length && news.length) c = session.count % 4 === 3 ? notLast(news) : notLast(reviews);
  else c = notLast(reviews) ?? notLast(news) ?? notLast(learning);

  if (!c) {
    const ahead = Object.values(p.cards)
      .filter((x) => (x.state === 'learning' || x.state === 'relearning') && x.due - now < 20 * MIN && lex.byId.has(x.wordId))
      .sort((a, b) => a.due - b.due);
    c = notLast(ahead) ?? ahead[0] ?? null;
  }
  return c;
}

/**
 * Grades a typed production answer. Exact matches (ignoring punctuation and spacing) suggest Good,
 * near misses (jamo similarity ≥ 0.75, e.g. one wrong vowel) suggest Hard, anything else suggests Again.
 */
export function checkTyped(word: Pick<Word, 'ko'>, typed: string): { verdict: 'correct' | 'almost' | 'wrong' | 'empty'; suggest: Grade } {
  const ans = normalizeAnswer(word.ko);
  const v = normalizeAnswer(typed || '');
  if (!v) return { verdict: 'empty', suggest: 1 };
  if (v === ans || v.replace(/\s/g, '') === ans.replace(/\s/g, '')) return { verdict: 'correct', suggest: 3 };
  if (similarity(v, ans) >= 0.75) return { verdict: 'almost', suggest: 2 };
  return { verdict: 'wrong', suggest: 1 };
}

/**
 * Lower case, apostrophes dropped, other punctuation to spaces, and filler words removed, unless the
 * answer is nothing but filler (the particle meaning "to" has to stay "to").
 */
function normMeaning(s: string): string {
  const squash = (x: string) => x.replace(/\s+/g, ' ').trim();
  const plain = squash(s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\s]/g, ' '));
  return squash(plain.replace(/\b(to|is|are|be|a|an|the|it|its)\b/g, ' ')) || plain;
}

/**
 * The English answers accepted for a card's meaning. A meaning such as "is cool, stylish (멋있다)" or
 * "tea (also: car)" accepts each alternative split on "/", "," or ";", with and without its English note
 * ("korean" and "korean language"), and anything listed after "also:". Korean in the note is ignored.
 */
export function meaningAnswers(en: string): string[] {
  const out = new Set<string>();
  const add = (text: string) => text.split(/[/,;]/).forEach((part) => { const n = normMeaning(part); if (n) out.add(n); });
  for (const m of en.matchAll(/\(also:\s*([^)]*)\)/gi)) add(m[1]);
  const noAlso = en.replace(/\(also:[^)]*\)/gi, ' ');
  add(noAlso.replace(/\([^)]*\)/g, ' '));
  add(noAlso.replace(/\([^)]*[가-힣][^)]*\)/g, ' ').replace(/[()]/g, ' '));
  return [...out];
}

/**
 * Grades a typed English meaning on a Korean → English card. Typos are forgiven: similarity ≥ 0.8 (one
 * slip in a six-letter word) counts as correct, and a looser match (≥ 0.6) suggests Hard. Synonyms the card doesn't list are marked
 * wrong, so the grade is only a suggestion: the learner still picks it.
 */
export function checkMeaning(word: Pick<Word, 'en'>, typed: string): { verdict: 'correct' | 'almost' | 'wrong' | 'empty'; suggest: Grade } {
  const v = normMeaning(typed || '');
  if (!v) return { verdict: 'empty', suggest: 1 };
  const best = Math.max(0, ...meaningAnswers(word.en).map((a) => (a === v ? 1 : similarity(a, v))));
  if (best >= 0.8) return { verdict: 'correct', suggest: 3 };
  if (best >= 0.6) return { verdict: 'almost', suggest: 2 };
  return { verdict: 'wrong', suggest: 1 };
}

/** Turns a spoken attempt's best similarity (0–1) into a verdict, with the mic button's thresholds. */
export function checkSpoken(score: number): { verdict: 'correct' | 'almost' | 'wrong'; suggest: Grade } {
  if (score >= 0.85) return { verdict: 'correct', suggest: 3 };
  if (score >= 0.6) return { verdict: 'almost', suggest: 2 };
  return { verdict: 'wrong', suggest: 1 };
}
