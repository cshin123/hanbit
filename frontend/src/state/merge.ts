/**
 * Combines two copies of the progress document, used when two devices saved different work.
 *
 * Replacing one copy with the other would throw away whatever the other device studied, so each part is
 * merged on its own terms:
 *  - cards:          per card, the copy reviewed most recently (then the one with more reviews)
 *  - history:        per day, the larger value of each counter
 *  - xp:             the largest of the two totals and the sum of the merged history (XP never goes down)
 *  - streak:         from the copy that studied most recently; best streak is the larger
 *  - done lessons:   anything finished on either device stays finished
 *  - custom words, stories, mistakes: union by id; for mistakes the copy practised most recently wins
 *  - settings and unit focus: from the copy edited most recently (`preferA`)
 *
 * Counters that both devices increased on the same day are merged with "max", so they can come out a little
 * low; that is the price of not storing every event.
 */
import type { Card, DayLog, Mistake, Progress } from '../types';

/** Union of two lists by `id`; on a clash `pick` chooses. Keeps A's order, then B's new items. */
function unionById<T extends { id: string }>(a: T[], b: T[], pick: (x: T, y: T) => T): T[] {
  const out = new Map<string, T>();
  for (const x of a) out.set(x.id, x);
  for (const y of b) {
    const x = out.get(y.id);
    out.set(y.id, x ? pick(x, y) : y);
  }
  return [...out.values()];
}

const newerCard = (x: Card, y: Card): Card => (y.last > x.last || (y.last === x.last && y.reps > x.reps) ? y : x);
const newerMistake = (x: Mistake, y: Mistake): Mistake => (y.last > x.last ? y : x);

function mergeDay(x: DayLog | undefined, y: DayLog | undefined): DayLog {
  if (!x || !y) return { ...(x ?? y)! };
  const out = { ...x };
  for (const [k, v] of Object.entries(y) as [keyof DayLog, number | undefined][]) {
    if (typeof v === 'number') out[k] = Math.max(out[k] ?? 0, v);
  }
  return out;
}

function orFlags(x: Record<string, boolean>, y: Record<string, boolean>): Record<string, boolean> {
  const out = { ...x };
  for (const [k, v] of Object.entries(y)) if (v) out[k] = true;
  return out;
}

/**
 * Merges two complete progress documents (run both through `normalizeProgress` first).
 * `preferA` says A was edited more recently; it decides settings and unit focus. Neither input is changed.
 */
export function mergeProgress(a: Progress, b: Progress, preferA: boolean): Progress {
  const recent = preferA ? a : b;

  const cards: Record<string, Card> = { ...a.cards };
  for (const [id, y] of Object.entries(b.cards)) cards[id] = cards[id] ? newerCard(cards[id], y) : y;

  const history: Record<string, DayLog> = {};
  for (const day of new Set([...Object.keys(a.history), ...Object.keys(b.history)])) history[day] = mergeDay(a.history[day], b.history[day]);
  const historyXp = Object.values(history).reduce((n, d) => n + (d.xp || 0), 0);

  const streakFrom = (a.streak.last ?? '') >= (b.streak.last ?? '') ? a.streak : b.streak;

  return structuredClone({
    ...recent,
    cards,
    history,
    xp: Math.max(a.xp, b.xp, historyXp),
    streak: { ...streakFrom, best: Math.max(a.streak.best || 0, b.streak.best || 0, streakFrom.count) },
    done: {
      grammar: orFlags(a.done.grammar, b.done.grammar),
      stories: orFlags(a.done.stories, b.done.stories),
      dialogues: orFlags(a.done.dialogues, b.done.dialogues),
      hangul: orFlags(a.done.hangul, b.done.hangul)
    },
    custom: {
      words: unionById(a.custom.words, b.custom.words, (x, y) => (preferA ? x : y)),
      stories: unionById(a.custom.stories, b.custom.stories, (x, y) => (preferA ? x : y))
    },
    mistakes: unionById(a.mistakes, b.mistakes, newerMistake),
    welcomed: !!(a.welcomed || b.welcomed)
  });
}
