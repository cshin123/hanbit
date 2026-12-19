/**
 * Today's lesson: one ordered plan that mixes the day's study so a learner never has to choose between
 * seven screens. Each step is worked out from progress and today's log, so it ticks itself off as the
 * learner finishes it anywhere in the app.
 *
 *  1. Due reviews      — done when nothing is due
 *  2. New words        — done when today's new-word allowance is used
 *  3. Fix mistakes     — done after practising MISTAKES_TARGET of them (or none are left)
 *  4. One lesson       — the next grammar lesson, story or dialogue; done when any is finished today
 *  5. Listening        — done after one listening round
 *
 * Until Hangul is learned the plan is just that, because nothing else works without reading.
 */
import type { Content, Progress } from '../types';
import { openMistakes } from './mistakes';
import { unitProgress, type PathItem } from './path';
import { counts, newRemaining, nextNewCards } from './srs';
import { today } from './util';
import type { Lexicon } from './words';

export type StepId = 'hangul' | 'reviews' | 'new' | 'mistakes' | 'lesson' | 'listening';

export interface TodayStep {
  id: StepId;
  icon: string;
  title: string;
  sub: string;
  /** Route that does this step. */
  go: string;
  done: boolean;
  /** When set, opening the step focuses new cards on this unit. */
  unit?: string;
}

/** Mistakes to practise for the step to count. */
export const MISTAKES_TARGET = 5;

/** The first unfinished grammar lesson, dialogue or story, in course order, and its unit. */
export function nextLesson(content: Content, p: Progress): { item: PathItem; unit: string } | null {
  for (const u of content.units) {
    const item = unitProgress(u, content, p).items.find((i) => !i.done);
    if (item) return { item, unit: u.title };
  }
  return null;
}

export function todayPlan(content: Content, p: Progress, lex: Lexicon, now: number = Date.now()): TodayStep[] {
  const hd = p.done.hangul;
  if (!hd.vowels || !hd.consonants) {
    return [{ id: 'hangul', icon: '🔤', title: 'Learn Hangul, the Korean alphabet', sub: 'About an hour, and it unlocks everything else.', go: '/hangul', done: false }];
  }
  const log = p.history[today(new Date(now))];
  const steps: TodayStep[] = [];

  const c = counts(p, lex, now);
  const due = c.learning + c.review;
  if (due > 0 || (log?.reviews ?? 0) > 0) {
    steps.push({ id: 'reviews', icon: '🃏', title: due ? `Review ${due} due card${due > 1 ? 's' : ''}` : 'Reviews done', sub: 'Keep what you have learned from slipping away.', go: '/review', done: due === 0 });
  }

  const left = newRemaining(p, now);
  const introduced = log?.newCards ?? 0;
  if (introduced > 0 || nextNewCards(p, lex, 1, null, now).length > 0) {
    const firstUnit = content.units.find((u) => u.wordIds.some((id) => !p.cards[`${id}:rec`]));
    steps.push({
      id: 'new',
      icon: '🌱',
      title: left ? `Learn ${left} new word${left > 1 ? 's' : ''}` : `${introduced} new word${introduced === 1 ? '' : 's'} learned`,
      sub: firstUnit ? `From ${firstUnit.icon} ${firstUnit.title}` : 'Your daily new words',
      go: '/review',
      done: left === 0,
      unit: firstUnit?.id
    });
  }

  const open = openMistakes(p).length;
  const fixes = log?.fixes ?? 0;
  if (open > 0 || fixes > 0) {
    steps.push({ id: 'mistakes', icon: '🩹', title: open ? `Fix your mistakes (${open} open)` : 'Mistakes cleared', sub: 'Practise what you got wrong until it sticks.', go: '/mistakes', done: open === 0 || fixes >= MISTAKES_TARGET });
  }

  const lessonsToday = log?.lessons ?? 0;
  const next = nextLesson(content, p);
  if (lessonsToday > 0 || next) {
    steps.push(
      lessonsToday > 0 || !next
        ? { id: 'lesson', icon: '📐', title: 'Lesson done', sub: 'You finished a lesson today.', go: next?.item.go ?? '/grammar', done: true }
        : { id: 'lesson', icon: next.item.icon, title: next.item.title, sub: `${next.item.type[0].toUpperCase() + next.item.type.slice(1)} · ${next.unit}`, go: next.item.go, done: false }
    );
  }

  const rounds = log?.listening ?? 0;
  steps.push({ id: 'listening', icon: '🎧', title: rounds ? 'Listening done' : 'Listening practice', sub: 'Pick the word you hear, then write short sentences.', go: '/listen', done: rounds > 0 });

  return steps;
}
