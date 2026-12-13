import { defaultProgress } from '../state/progress';
import { content } from '../test/fixtures';
import { heatLevel, nextStep, unitProgress } from './path';
import { addCustomWord, buildLexicon, ensureStudyCard, knownWords, lookupWord } from './words';

describe('lexicon', () => {
  it('puts custom words before built-in ones', () => {
    const p = defaultProgress();
    p.custom.words.push({ id: 'c-1', unit: 'custom', ko: '고양이', en: 'cat' });
    const lex = buildLexicon(content, p);
    expect(lex.all[0].ko).toBe('고양이');
    expect(lex.byId.get('u1-03')?.en).toBe('school');
  });

  it('strips one particle to find the dictionary form', () => {
    const lex = buildLexicon(content, defaultProgress());
    expect(lookupWord(lex, '학교')).toEqual({ meaning: 'school', base: '학교' });
    expect(lookupWord(lex, '학교에서')).toEqual({ meaning: 'school (+ 에서)', base: '학교' });
    expect(lookupWord(lex, '밥을')).toEqual({ meaning: 'rice; meal (+ 을)', base: '밥' });
    expect(lookupWord(lex, '고양이')).toBeNull();
  });

  it('adds custom words once, even within one update', () => {
    const p = defaultProgress();
    const lex = buildLexicon(content, p);
    const a = addCustomWord(p, lex, { ko: '고양이', en: 'cat' });
    const b = addCustomWord(p, lex, { ko: '고양이.', en: 'cat' });
    expect(a).toBe(b);
    expect(p.custom.words).toHaveLength(1);
    expect(addCustomWord(p, lex, { ko: '학교', en: 'school' })?.id).toBe('u1-03'); // already built in
    expect(addCustomWord(p, lex, { ko: ' ', en: 'x' })).toBeNull();
  });

  it('queues a word for the next session only once', () => {
    const p = defaultProgress();
    expect(ensureStudyCard(p, 'u1-01')).toBe(true);
    expect(ensureStudyCard(p, 'u1-01')).toBe(false);
    expect(p.cards['u1-01:rec']).toMatchObject({ state: 'new', created: 0 });
  });

  it('known words are those started, not merely queued', () => {
    const p = defaultProgress();
    const lex = buildLexicon(content, p);
    ensureStudyCard(p, 'u1-01');
    p.cards['u1-02:rec'] = { ...p.cards['u1-01:rec'], id: 'u1-02:rec', wordId: 'u1-02', state: 'review' };
    expect(knownWords(p, lex)).toEqual(['감사합니다']);
  });
});

describe('learning path', () => {
  const lex = buildLexicon(content, defaultProgress());

  it('recommends Hangul first', () => {
    expect(nextStep(content, defaultProgress(), lex).go).toBe('/hangul');
  });

  it('then new words from the first unit', () => {
    const p = defaultProgress();
    p.done.hangul.vowels = p.done.hangul.consonants = true;
    expect(nextStep(content, p, lex)).toMatchObject({ go: '/review', unit: 'u1' });
  });

  it('then the unit\'s grammar once a few words are started', () => {
    const p = defaultProgress();
    p.done.hangul.vowels = p.done.hangul.consonants = true;
    p.settings.newPerDay = 0;
    expect(nextStep(content, p, lex)).toMatchObject({ go: '/grammar/g1' });
  });

  it('weights unit progress 60% words, 40% lessons', () => {
    const p = defaultProgress();
    p.done.grammar.g1 = true;
    const pr = unitProgress(content.units[0], content, p);
    expect(pr.items.map((i) => i.type)).toEqual(['grammar', 'dialogue', 'story']);
    expect(pr.pct).toBeCloseTo(0.4 / 3);
  });

  it('heatmap levels', () => {
    expect([0, 5, 20, 60, 150].map(heatLevel)).toEqual([0, 1, 2, 3, 4]);
  });
});
