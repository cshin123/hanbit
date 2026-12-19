import { defaultProgress } from '../state/progress';
import { content } from '../test/fixtures';
import type { Card } from '../types';
import { chatContext, studiedGrammar, weakWords } from './aiContext';
import { buildLexicon } from './words';

const card = (wordId: string, dir: 'rec' | 'prod', over: Partial<Card>): Card => ({
  id: `${wordId}:${dir}`, wordId, dir, state: 'review', step: 0, s: 5, d: 5, due: 0, reps: 3, lapses: 0, last: 0, created: 0, ...over
});

describe('AI chat context', () => {
  it('ranks forgotten words by lapses across both directions, then by most recent review', () => {
    const p = defaultProgress();
    for (const c of [
      card('u1-01', 'rec', { lapses: 1, last: 100 }),
      card('u1-02', 'rec', { lapses: 1, last: 50 }),
      card('u1-02', 'prod', { lapses: 1, last: 60 }), // 감사합니다: 2 lapses in total
      card('u1-03', 'rec', { lapses: 0, state: 'relearning', last: 200 }),
      card('u2-01', 'rec', { lapses: 0 }), // never forgotten: not weak
      card('gone', 'rec', { lapses: 4 }) // deleted word: skipped
    ]) p.cards[c.id] = c;
    const lex = buildLexicon(content, p);

    expect(weakWords(p, lex)).toEqual(['감사합니다 (thank you)', '안녕하세요 (hello)', '학교 (school)']);
    expect(weakWords(p, lex, 1)).toEqual(['감사합니다 (thank you)']);
  });

  it('lists only finished grammar lessons', () => {
    const p = defaultProgress();
    expect(studiedGrammar(p, content.grammar)).toEqual([]);
    p.done.grammar.g1 = true;
    expect(studiedGrammar(p, content.grammar)).toEqual(['Topic marker 은/는 (N + 은/는)']);
  });

  it('is empty for a brand-new learner', () => {
    const p = defaultProgress();
    expect(chatContext(p, buildLexicon(content, p), content.grammar)).toEqual({ knownWords: [], weakWords: [], grammar: [] });
  });
});
