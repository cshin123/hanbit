import { defaultProgress } from '../state/progress';
import { content } from '../test/fixtures';
import { MAX_DICTATION, buildListening, distractors } from './listening';
import { buildLexicon } from './words';

describe('listening practice', () => {
  it('gives a beginner word drills and short dictations', () => {
    const p = defaultProgress();
    const items = buildListening(content, p, buildLexicon(content, p));
    const words = items.filter((i) => i.kind === 'word');
    const dictations = items.filter((i) => i.kind === 'dictation');
    expect(words.length).toBeGreaterThan(0);
    for (const w of words) {
      if (w.kind !== 'word') continue;
      expect(w.options).toContain(w.ko);
      expect(new Set(w.options).size).toBe(w.options.length);
    }
    expect(dictations.length).toBeGreaterThan(0);
    expect(dictations.every((d) => d.ko.length <= MAX_DICTATION)).toBe(true);
    // Words come before dictations.
    expect(items.findIndex((i) => i.kind === 'dictation')).toBe(words.length);
  });

  it('picks distractors from the most look-alike words', () => {
    const p = defaultProgress();
    const near = ['학고', '학교요', '하교', '학과'];
    const far = ['아이스크림', '컴퓨터게임', '도서관에서', '지하철역', '냉장고문', '운동화끈', '비행기표', '세탁기통', '자전거길', '텔레비전', '오토바이', '햄버거집'];
    [...near, ...far].forEach((ko, i) => p.custom.words.push({ id: `c-${i}`, unit: 'custom', ko, en: ko }));
    const lex = buildLexicon(content, p);
    for (const seed of [0, 0.3, 0.6, 0.99]) {
      const d = distractors('학교', lex, () => seed);
      expect(d).toHaveLength(3);
      expect(d).not.toContain('학교');
      // Three picks from the five closest words, four of which are look-alikes.
      expect(d.filter((x) => near.includes(x)).length).toBeGreaterThanOrEqual(2);
    }
  });
});
