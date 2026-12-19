import { day, defaultProgress } from '../state/progress';
import { content } from '../test/fixtures';
import { recordMistake } from './mistakes';
import { MISTAKES_TARGET, todayPlan } from './today';
import { buildLexicon } from './words';
import type { Progress } from '../types';

const NOW = new Date(2026, 11, 19, 10).getTime();
const plan = (p: Progress) => todayPlan(content, p, buildLexicon(content, p), NOW);
const readsHangul = () => {
  const p = defaultProgress();
  p.done.hangul.vowels = p.done.hangul.consonants = true;
  return p;
};

describe("today's lesson", () => {
  it('is only Hangul until the learner can read', () => {
    expect(plan(defaultProgress()).map((s) => s.id)).toEqual(['hangul']);
  });

  it('plans new words, a lesson and listening for a new learner', () => {
    const steps = plan(readsHangul());
    expect(steps.map((s) => s.id)).toEqual(['new', 'lesson', 'listening']);
    expect(steps.every((s) => !s.done)).toBe(true);
    expect(steps[0]).toMatchObject({ go: '/review', unit: 'u1' });
    expect(steps[1]).toMatchObject({ title: 'Topic marker 은/는', go: '/grammar/g1' });
  });

  it('ticks steps off from today\'s log', () => {
    const p = readsHangul();
    p.settings.newPerDay = 2;
    const log = day(p, '2026-12-19');
    log.newCards = 2;
    log.lessons = 1;
    log.listening = 1;
    expect(plan(p).every((s) => s.done)).toBe(true);
  });

  it('adds mistakes while any are open, done after enough practice', () => {
    const p = readsHangul();
    recordMistake(p, { source: 'grammar', wrong: 'a', right: '저는', note: '' });
    expect(plan(p).find((s) => s.id === 'mistakes')?.done).toBe(false);
    day(p, '2026-12-19').fixes = MISTAKES_TARGET;
    expect(plan(p).find((s) => s.id === 'mistakes')?.done).toBe(true);
  });

  it('shows due reviews first', () => {
    const p = readsHangul();
    p.cards['u1-01:rec'] = { id: 'u1-01:rec', wordId: 'u1-01', dir: 'rec', state: 'review', step: 0, s: 3, d: 5, due: NOW - 1000, reps: 2, lapses: 0, last: NOW - 3 * 86_400_000, created: 0 };
    const steps = plan(p);
    expect(steps[0]).toMatchObject({ id: 'reviews', title: 'Review 1 due card', done: false });
  });
});
