import type { Card, Mistake } from '../types';
import { mergeProgress } from './merge';
import { defaultProgress } from './progress';

const card = (wordId: string, last: number, reps = 1): Card => ({ id: `${wordId}:rec`, wordId, dir: 'rec', state: 'review', step: 0, s: 3, d: 5, due: last + 1, reps, lapses: 0, last, created: 0 });
const mistake = (right: string, last: number, resolved = false): Mistake => ({ id: `grammar:${right}`, source: 'grammar', wrong: 'x', right, note: '', created: 0, last, count: 1, streak: 0, resolved });

describe('mergeProgress', () => {
  it('keeps every card, taking the most recently reviewed copy', () => {
    const a = defaultProgress();
    const b = defaultProgress();
    a.cards['w1:rec'] = card('w1', 100);
    a.cards['w2:rec'] = card('w2', 500);
    b.cards['w2:rec'] = card('w2', 300, 9);
    b.cards['w3:rec'] = card('w3', 200);
    const m = mergeProgress(a, b, false);
    expect(Object.keys(m.cards).sort()).toEqual(['w1:rec', 'w2:rec', 'w3:rec']);
    expect(m.cards['w2:rec'].last).toBe(500);
  });

  it('merges history by day with the larger counters, and never lowers XP', () => {
    const a = defaultProgress();
    const b = defaultProgress();
    a.history['2026-12-18'] = { xp: 30, reviews: 10, newCards: 5, minutes: 0 };
    b.history['2026-12-18'] = { xp: 20, reviews: 15, newCards: 5, minutes: 0, listening: 1 };
    b.history['2026-12-19'] = { xp: 40, reviews: 0, newCards: 0, minutes: 0 };
    a.xp = 30;
    b.xp = 60;
    const m = mergeProgress(a, b, true);
    expect(m.history['2026-12-18']).toEqual({ xp: 30, reviews: 15, newCards: 5, minutes: 0, listening: 1 });
    expect(m.history['2026-12-19'].xp).toBe(40);
    expect(m.xp).toBe(70); // the merged history adds up to more than either total
  });

  it('keeps lessons finished on either device and takes settings from the newer copy', () => {
    const a = defaultProgress();
    const b = defaultProgress();
    a.done.grammar.g1 = true;
    b.done.stories.s1 = true;
    a.settings.newPerDay = 5;
    b.settings.newPerDay = 20;
    b.welcomed = true;
    expect(mergeProgress(a, b, true)).toMatchObject({ done: { grammar: { g1: true }, stories: { s1: true } }, welcomed: true });
    expect(mergeProgress(a, b, true).settings.newPerDay).toBe(5);
    expect(mergeProgress(a, b, false).settings.newPerDay).toBe(20);
  });

  it('takes the streak from the copy that studied last, with the best of both', () => {
    const a = defaultProgress();
    const b = defaultProgress();
    a.streak = { count: 2, last: '2026-12-19', best: 2 };
    b.streak = { count: 9, last: '2026-12-10', best: 9 };
    expect(mergeProgress(a, b, false).streak).toEqual({ count: 2, last: '2026-12-19', best: 9 });
  });

  it('unions custom words and mistakes, preferring the most recently practised mistake', () => {
    const a = defaultProgress();
    const b = defaultProgress();
    a.custom.words.push({ id: 'c-1', unit: 'custom', ko: '고양이', en: 'cat' });
    b.custom.words.push({ id: 'c-2', unit: 'custom', ko: '개', en: 'dog' });
    a.mistakes.push(mistake('저는', 100, true));
    b.mistakes.push(mistake('저는', 50), mistake('학교', 10));
    const m = mergeProgress(a, b, false);
    expect(m.custom.words.map((w) => w.ko)).toEqual(['고양이', '개']);
    expect(m.mistakes.map((x) => [x.right, x.resolved])).toEqual([['저는', true], ['학교', false]]);
  });

  it('does not change its inputs', () => {
    const a = defaultProgress();
    const b = defaultProgress();
    b.cards['w1:rec'] = card('w1', 1);
    const m = mergeProgress(a, b, true);
    m.cards['w1:rec'].reps = 99;
    expect(b.cards['w1:rec'].reps).toBe(1);
    expect(a.cards).toEqual({});
  });
});
