/**
 * The learning path: per-unit progress and the "Up next" recommendation on Home.
 */
import type { Content, Progress, Unit } from '../types';
import type { Lexicon } from './words';
import { counts } from './srs';

export interface PathItem {
  type: 'grammar' | 'dialogue' | 'story';
  id: string;
  title: string;
  done: boolean;
  /** Route to open it, e.g. `/grammar/g-topic`. */
  go: string;
  icon: string;
}

export interface UnitProgress {
  /** Words started (recognition card past "new"). */
  seen: number;
  /** Words whose recognition card reached review. */
  mature: number;
  total: number;
  items: PathItem[];
  /** Overall completion: 60% words started, 40% lessons finished. */
  pct: number;
}

export function unitProgress(u: Unit, content: Content, p: Progress): UnitProgress {
  const cards = p.cards;
  const seen = u.wordIds.filter((id) => cards[`${id}:rec`] && cards[`${id}:rec`].state !== 'new').length;
  const mature = u.wordIds.filter((id) => cards[`${id}:rec`]?.state === 'review').length;
  const d = p.done;
  const items: PathItem[] = [
    ...content.grammar.filter((g) => g.unit === u.id).map((g) => ({ type: 'grammar' as const, id: g.id, title: g.title, done: !!d.grammar[g.id], go: `/grammar/${g.id}`, icon: '📐' })),
    ...content.dialogues.filter((x) => x.unit === u.id).map((x) => ({ type: 'dialogue' as const, id: x.id, title: x.titleEn, done: !!d.dialogues[x.id], go: `/talk/${x.id}`, icon: '💬' })),
    ...content.stories.filter((x) => x.unit === u.id).map((x) => ({ type: 'story' as const, id: x.id, title: x.titleEn ?? x.title, done: !!d.stories[x.id], go: `/stories/${x.id}`, icon: '📖' }))
  ];
  const total = u.wordIds.length;
  // Words count for 60% and lessons for 40%; a unit with only words (the topic units) is all words.
  const wordPct = seen / total;
  const pct = items.length ? wordPct * 0.6 + (items.filter((i) => i.done).length / items.length) * 0.4 : wordPct;
  return { seen, mature, total, items, pct };
}

export interface NextStep {
  icon: string;
  title: string;
  sub: string;
  go: string;
  /** When set, opening the step focuses new cards on this unit. */
  unit?: string;
}

/**
 * The single most useful thing to do now, in priority order:
 *  1. learn Hangul (nothing else works without reading)
 *  2. clear due reviews (they protect what is already learned)
 *  3. walk the units in order: first words, then grammar, then the unit's other lessons once half the
 *     words are started, then the rest of the words
 *  4. everything done: free conversation with the AI partner
 */
export function nextStep(content: Content, p: Progress, lex: Lexicon, now: number = Date.now()): NextStep {
  const hd = p.done.hangul;
  if (!hd.vowels || !hd.consonants) return { icon: '🔤', title: 'Learn Hangul, the Korean alphabet', sub: 'It takes about an hour — and unlocks everything else.', go: '/hangul' };
  const c = counts(p, lex, now);
  const due = c.learning + c.review;
  if (due > 0) return { icon: '🃏', title: `Review ${due} due card${due > 1 ? 's' : ''}`, sub: "Reviews first — they keep what you've learned from slipping away.", go: '/review' };
  for (const u of content.units) {
    const pr = unitProgress(u, content, p);
    const g = pr.items.find((i) => i.type === 'grammar' && !i.done);
    if (pr.seen < 5 && c.newCount > 0) return { icon: u.icon, title: `Start ${u.title}: learn new words`, sub: `${pr.total} words in this unit`, go: '/review', unit: u.id };
    if (g) return { icon: '📐', title: g.title, sub: `Grammar · ${u.title}`, go: g.go };
    const rest = pr.items.find((i) => !i.done);
    if (pr.seen >= pr.total * 0.5 && rest) return { icon: rest.icon, title: rest.title, sub: `${rest.type[0].toUpperCase() + rest.type.slice(1)} · ${u.title}`, go: rest.go };
    if (pr.seen < pr.total) return { icon: u.icon, title: `Keep going with ${u.title}`, sub: `${pr.total - pr.seen} new words left in this unit`, go: '/review', unit: u.id };
  }
  return { icon: '✨', title: 'Chat with your AI partner', sub: 'Put everything together in real conversation.', go: '/talk/ai' };
}

/** XP level of a heatmap cell: 0 none, then 1–4 at <20, <50, <100 and 100+ XP. */
export function heatLevel(xp: number): number {
  return xp === 0 ? 0 : xp < 20 ? 1 : xp < 50 ? 2 : xp < 100 ? 3 : 4;
}
