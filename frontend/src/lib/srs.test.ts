import { defaultProgress } from '../state/progress';
import type { Card } from '../types';
import { buildLexicon } from './words';
import { DAY, MIN, answer, checkMeaning, checkSpoken, checkTyped, counts, dueCards, forecast, introduce, newCard, newRemaining, nextNewCards, pickNext, preview, schedule, stats, status } from './srs';
import { today } from './util';
import { content } from '../test/fixtures';

const NOW = new Date('2026-12-12T09:00:00').getTime();
const fixed = () => 0.5;

function reviewCard(over: Partial<Card> = {}): Card {
  return { ...newCard('u1-01', 'rec', NOW), state: 'review', s: 10, d: 5, ivl: 10, reps: 3, last: NOW - 10 * DAY, due: NOW, ...over };
}

describe('schedule: new cards', () => {
  it.each([
    [1, 'learning', 1 * MIN],
    [2, 'learning', 6 * MIN],
    [3, 'learning', 10 * MIN]
  ] as const)('grade %i → %s in a few minutes', (g, state, delay) => {
    const c = schedule(newCard('w', 'rec', NOW), g, NOW, fixed);
    expect(c.state).toBe(state);
    expect(c.due - NOW).toBe(delay);
    expect(c.reps).toBe(1);
    expect(c.last).toBe(NOW);
  });

  it('Easy skips learning but caps the first interval at 5 days', () => {
    const c = schedule(newCard('w', 'rec', NOW), 4, NOW, fixed);
    expect(c.state).toBe('review');
    expect(c.ivl).toBeLessThanOrEqual(5);
    expect(c.due).toBe(NOW + c.ivl! * DAY);
  });

  it('does not modify the card passed in', () => {
    const card = newCard('w', 'rec', NOW);
    schedule(card, 3, NOW, fixed);
    expect(card.state).toBe('new');
    expect(card.reps).toBe(0);
  });
});

describe('schedule: learning steps', () => {
  const learning = (over: Partial<Card> = {}) => ({ ...schedule(newCard('w', 'rec', NOW), 3, NOW, fixed), ...over });

  it('Good on the second step graduates to review after at most 3 days', () => {
    const c = schedule(learning(), 3, NOW + 10 * MIN, fixed);
    expect(c.state).toBe('review');
    expect(c.ivl).toBeGreaterThanOrEqual(1);
    expect(c.ivl).toBeLessThanOrEqual(3);
  });

  it('a card that lapsed before comes back after 1 day when it graduates', () => {
    const c = schedule(learning({ state: 'relearning', lapses: 1 }), 3, NOW, fixed);
    expect(c.ivl).toBe(1);
  });

  it('Again restarts the steps: 1 minute while learning, 5 while relearning', () => {
    expect(schedule(learning(), 1, NOW, fixed).due - NOW).toBe(MIN);
    expect(schedule(learning({ state: 'relearning' }), 1, NOW, fixed).due - NOW).toBe(5 * MIN);
  });
});

describe('schedule: review cards', () => {
  it('Again is a lapse: stability drops and the card relearns in 10 minutes', () => {
    const c = schedule(reviewCard(), 1, NOW, fixed);
    expect(c.state).toBe('relearning');
    expect(c.lapses).toBe(1);
    expect(c.s).toBeLessThan(10);
    expect(c.due - NOW).toBe(10 * MIN);
  });

  it('keeps the buttons ordered: Hard < Good < Easy', () => {
    const [h, g, e] = ([2, 3, 4] as const).map((grade) => schedule(reviewCard(), grade, NOW, fixed).ivl!);
    expect(h).toBeLessThan(g);
    expect(g).toBeLessThan(e);
  });

  it('Good always grows the interval and stability', () => {
    const c = schedule(reviewCard(), 3, NOW, fixed);
    expect(c.ivl).toBeGreaterThan(10);
    expect(c.s).toBeGreaterThan(10);
  });

  it('fuzzes long intervals by ±5% using the injected random source', () => {
    const lo = schedule(reviewCard(), 3, NOW, () => 0).ivl!;
    const hi = schedule(reviewCard(), 3, NOW, () => 0.999).ivl!;
    expect(hi).toBeGreaterThan(lo);
    // ±5% each way, plus whole-day rounding of a ~35-day interval.
    expect(hi / lo).toBeLessThan(1.15);
  });

  it('never schedules beyond 10 years', () => {
    expect(schedule(reviewCard({ s: 50_000, ivl: 3000 }), 4, NOW, fixed).ivl).toBeLessThanOrEqual(3650);
  });
});

describe('preview and status', () => {
  it('labels each grade with its interval', () => {
    expect(preview(newCard('w', 'rec', NOW), NOW)).toMatchObject({ 1: '1m', 2: '6m', 3: '10m' });
  });

  it('maps cards to display statuses', () => {
    expect(status(undefined)).toBe('new');
    expect(status(newCard('w', 'rec'))).toBe('new');
    expect(status({ ...newCard('w', 'rec'), state: 'learning' })).toBe('learning');
    expect(status(reviewCard({ ivl: 5 }))).toBe('young');
    expect(status(reviewCard({ ivl: 21 }))).toBe('mature');
  });
});

describe('answer and introduce', () => {
  it('logs the review, awards XP and unlocks the production card on graduation', () => {
    const p = defaultProgress();
    answer(p, newCard('u1-01', 'rec', NOW), 4, NOW, fixed);
    expect(p.cards['u1-01:rec'].state).toBe('review');
    expect(p.cards['u1-01:prod']).toMatchObject({ state: 'new', dir: 'prod' });
    expect(p.history[today(new Date(NOW))]).toMatchObject({ reviews: 1, newCards: 1, xp: 3 });
    expect(p.xp).toBe(3);
  });

  it('XP is 1 for Again and 2 for other reviews', () => {
    const p = defaultProgress();
    answer(p, reviewCard(), 1, NOW, fixed);
    answer(p, reviewCard({ id: 'u1-02:rec', wordId: 'u1-02' }), 3, NOW, fixed);
    expect(p.xp).toBe(3);
  });

  it('introduce starts a 3-minute learning step', () => {
    const p = defaultProgress();
    const c = introduce(p, newCard('u1-01', 'rec', NOW), NOW);
    expect(c).toMatchObject({ state: 'learning', reps: 1, due: NOW + 3 * MIN });
    expect(p.history[today(new Date(NOW))].newCards).toBe(1);
  });
});

describe('queue', () => {
  const lex = buildLexicon(content, { custom: { words: [], stories: [] } });

  it('new cards follow course order, limited by newPerDay minus today\'s introductions', () => {
    const p = defaultProgress();
    p.settings.newPerDay = 3;
    expect(nextNewCards(p, lex, 2, null, NOW).map((c) => c.wordId)).toEqual(['u1-01', 'u1-02']);
    introduce(p, newCard('u1-01', 'rec', NOW), NOW);
    expect(newRemaining(p, NOW)).toBe(2);
  });

  it('unit focus puts that unit\'s words first', () => {
    const p = defaultProgress();
    expect(nextNewCards(p, lex, 1, 'u2', NOW)[0].wordId).toBe('u2-01');
  });

  it('due cards exclude new cards, future cards and deleted words', () => {
    const p = defaultProgress();
    p.cards['u1-01:rec'] = reviewCard();
    p.cards['u1-02:rec'] = reviewCard({ id: 'u1-02:rec', wordId: 'u1-02', due: NOW + DAY });
    p.cards['gone:rec'] = reviewCard({ id: 'gone:rec', wordId: 'gone' });
    expect(dueCards(p, lex, NOW).map((c) => c.id)).toEqual(['u1-01:rec']);
    expect(counts(p, lex, NOW)).toMatchObject({ review: 1, learning: 0 });
  });

  it('stats count unseen words', () => {
    const p = defaultProgress();
    p.cards['u1-01:rec'] = reviewCard({ ivl: 30 });
    expect(stats(p, lex)).toMatchObject({ mature: 1, unseen: 3 });
  });

  it('forecast puts overdue cards on today', () => {
    const p = defaultProgress();
    p.cards.a = reviewCard({ id: 'a', due: NOW - 5 * DAY });
    p.cards.b = reviewCard({ id: 'b', due: NOW + 2 * DAY });
    expect(forecast(p, 4, NOW)).toEqual([1, 0, 1, 0]);
  });

  it('pickNext prefers due learning cards, but not the same card twice in a row', () => {
    const p = defaultProgress();
    p.cards['u1-01:rec'] = { ...reviewCard(), state: 'learning', due: NOW - MIN };
    p.cards['u1-02:rec'] = reviewCard({ id: 'u1-02:rec', wordId: 'u1-02' });
    const session = { count: 0, lastId: null, extraNew: 0 };
    expect(pickNext(p, lex, session, NOW)?.id).toBe('u1-01:rec');
    expect(pickNext(p, lex, { ...session, lastId: 'u1-01:rec' }, NOW)?.id).toBe('u1-02:rec');
  });

  it('pickNext mixes in a new card every fourth pick', () => {
    const p = defaultProgress();
    p.cards['u1-02:rec'] = reviewCard({ id: 'u1-02:rec', wordId: 'u1-02' });
    expect(pickNext(p, lex, { count: 0, lastId: null, extraNew: 0 }, NOW)?.state).toBe('review');
    expect(pickNext(p, lex, { count: 3, lastId: null, extraNew: 0 }, NOW)?.state).toBe('new');
  });

  it('pickNext returns null when nothing is due and no new cards are allowed', () => {
    const p = defaultProgress();
    p.settings.newPerDay = 0;
    expect(pickNext(p, lex, { count: 0, lastId: null, extraNew: 0 }, NOW)).toBeNull();
    // "Learn 5 more" raises the allowance for the session.
    expect(pickNext(p, lex, { count: 0, lastId: null, extraNew: 5 }, NOW)?.state).toBe('new');
  });
});

describe('checkTyped', () => {
  const word = { ko: '감사합니다' };
  it.each([
    ['감사합니다', 'correct', 3],
    ['감사 합니다.', 'correct', 3],
    ['검사합니다', 'almost', 2],
    ['고양이', 'wrong', 1],
    ['', 'empty', 1]
  ] as const)('%j → %s', (typed, verdict, suggest) => {
    expect(checkTyped(word, typed)).toEqual({ verdict, suggest });
  });
});

describe('checkMeaning', () => {
  const v = (en: string, typed: string) => checkMeaning({ en }, typed).verdict;

  it('accepts any listed alternative, with or without its note', () => {
    expect(v('hello (polite)', 'Hello')).toBe('correct');
    expect(v('is cool, stylish (멋있다)', 'stylish')).toBe('correct');
    expect(v('is cool, stylish (멋있다)', 'is cool')).toBe('correct');
    expect(v("it's okay / I'm fine", 'im fine')).toBe('correct');
    expect(v('Korean (language)', 'korean language')).toBe('correct');
    expect(v('tea (also: car)', 'car')).toBe('correct');
    expect(v('eat (먹다)', 'to eat')).toBe('correct');
    expect(v('to, until (particle)', 'to')).toBe('correct'); // all filler, so kept as is
  });

  it('forgives typos, half-credits near misses and rejects the rest', () => {
    expect(v('restaurant', 'resturant')).toBe('correct');
    expect(v('chopsticks', 'chopstick s')).toBe('correct');
    expect(v('pharmacy', 'pharma')).toBe('almost');
    expect(v('school', 'hospital')).toBe('wrong');
    expect(checkMeaning({ en: 'school' }, '  ').verdict).toBe('empty');
  });

  it('suggests a grade from the verdict', () => {
    expect(checkMeaning({ en: 'school' }, 'school').suggest).toBe(3);
    expect(checkMeaning({ en: 'school' }, 'bank').suggest).toBe(1);
    expect(checkSpoken(0.9).suggest).toBe(3);
    expect(checkSpoken(0.7).suggest).toBe(2);
    expect(checkSpoken(0.3).suggest).toBe(1);
  });
});
