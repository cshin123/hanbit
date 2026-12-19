import { defaultProgress } from '../state/progress';
import { MAX_MISTAKES, isRight, openMistakes, practise, recordMistake } from './mistakes';

const wrong = { source: 'grammar' as const, wrong: '저은 학생이에요', right: '저는 학생이에요.', note: 'I am a student.' };

describe('mistakes', () => {
  it('records a mistake once and counts repeats', () => {
    const p = defaultProgress();
    recordMistake(p, wrong, 1);
    recordMistake(p, { ...wrong, wrong: '저이 학생이에요' }, 2);
    expect(p.mistakes).toHaveLength(1);
    expect(p.mistakes[0]).toMatchObject({ id: 'grammar:저는 학생이에요', count: 2, wrong: '저이 학생이에요', last: 2, resolved: false });
    expect(recordMistake(p, { ...wrong, right: ' ' })).toBeNull();
  });

  it('two right answers in a row resolve it; a wrong one starts over', () => {
    const p = defaultProgress();
    const m = recordMistake(p, wrong)!;
    expect(practise(p, m.id, true)).toBe(false);
    expect(practise(p, m.id, false)).toBe(false);
    expect(practise(p, m.id, true)).toBe(false);
    expect(practise(p, m.id, true)).toBe(true);
    expect(openMistakes(p)).toEqual([]);
    // Making it again brings it back.
    recordMistake(p, wrong);
    expect(openMistakes(p)).toHaveLength(1);
    expect(p.mistakes[0].streak).toBe(0);
  });

  it('lists the most repeated mistakes first', () => {
    const p = defaultProgress();
    recordMistake(p, { ...wrong, right: 'A' }, 1);
    recordMistake(p, { ...wrong, right: 'B' }, 2);
    recordMistake(p, { ...wrong, right: 'A' }, 3);
    recordMistake(p, { ...wrong, right: 'C' }, 4);
    expect(openMistakes(p).map((m) => m.right)).toEqual(['A', 'C', 'B']);
  });

  it('drops resolved mistakes first when the list is full', () => {
    const p = defaultProgress();
    for (let i = 0; i < MAX_MISTAKES; i++) recordMistake(p, { ...wrong, right: `문장 ${i}` }, i);
    p.mistakes[5].resolved = true;
    recordMistake(p, { ...wrong, right: '새 문장' });
    expect(p.mistakes).toHaveLength(MAX_MISTAKES);
    expect(p.mistakes.some((m) => m.right === '문장 5')).toBe(false);
    expect(p.mistakes.some((m) => m.right === '문장 0')).toBe(true);
  });

  it('accepts answers that differ only in punctuation or a tiny slip', () => {
    expect(isRight('저는 학생이에요', '저는 학생이에요.')).toBe(true);
    expect(isRight('저는학생이에요', '저는 학생이에요.')).toBe(true);
    expect(isRight('저은 학생이에요', '저는 학생이에요.')).toBe(true); // one jamo off in a long sentence
    expect(isRight('저은', '저는')).toBe(false);
    expect(isRight('', '저는')).toBe(false);
  });
});
