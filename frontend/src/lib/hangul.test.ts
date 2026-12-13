import { backspaceKey, compose, decompose, hasBatchim, insertKey, parts, romanize, similarity, syllable } from './hangul';

describe('syllable arithmetic', () => {
  it('builds syllables from jamo', () => {
    expect(syllable('ㄱ', 'ㅏ')).toBe('가');
    expect(syllable('ㅎ', 'ㅏ', 'ㄴ')).toBe('한');
    expect(syllable('ㅎ', 'ㅣ', 'ㅎ')).toBe('힣'); // the last syllable in Unicode
  });

  it('splits syllables into jamo', () => {
    expect(parts('한')).toEqual({ cho: 'ㅎ', jung: 'ㅏ', jong: 'ㄴ' });
    expect(parts('가')).toEqual({ cho: 'ㄱ', jung: 'ㅏ', jong: '' });
  });

  it('detects a final consonant, which decides particles like 은/는', () => {
    expect(hasBatchim('책')).toBe(true);
    expect(hasBatchim('학교')).toBe(false);
    expect(hasBatchim('abc')).toBe(false);
  });
});

describe('decompose and compose', () => {
  it('splits compound vowels and double finals into keystrokes', () => {
    expect(decompose('왔')).toEqual(['ㅇ', 'ㅗ', 'ㅏ', 'ㅆ']);
    expect(decompose('읽')).toEqual(['ㅇ', 'ㅣ', 'ㄹ', 'ㄱ']);
  });

  it('round-trips real words', () => {
    for (const w of ['한국어', '감사합니다', '읽어요', '괜찮아요', '없어요', '뭐 해요?']) {
      expect(compose(decompose(w))).toBe(w);
    }
  });

  it('moves a consonant to the next syllable when a vowel follows, like a Korean IME', () => {
    expect(compose(['ㅎ', 'ㅏ', 'ㄴ'])).toBe('한');
    expect(compose(['ㅎ', 'ㅏ', 'ㄴ', 'ㅏ'])).toBe('하나');
  });

  it('leaves loose jamo and other characters alone', () => {
    expect(compose(['ㄱ'])).toBe('ㄱ');
    expect(compose(['a', 'ㅏ'])).toBe('aㅏ');
  });
});

describe('similarity', () => {
  it('is 1 for identical text, ignoring spaces and punctuation', () => {
    expect(similarity('안녕하세요!', '안녕 하세요')).toBe(1);
  });

  it('gives partial credit at jamo level: one wrong vowel is a small penalty', () => {
    const s = similarity('감사합니다', '검사합니다');
    expect(s).toBeGreaterThan(0.9);
    expect(s).toBeLessThan(1);
  });

  it('is low for unrelated words', () => {
    expect(similarity('안녕하세요', '고양이')).toBeLessThan(0.3);
  });

  it('treats two empty strings as identical', () => {
    expect(similarity('', '...')).toBe(1);
  });
});

describe('romanize', () => {
  it.each([
    ['한국어', 'hangugeo'], // linking: ㄱ moves onto the silent ㅇ
    ['합니다', 'hamnida'], // nasalisation: ㅂ before ㄴ sounds like ㅁ
    ['설날', 'seollal'], // liquidisation: ㄹ + ㄴ → ll
    ['김치', 'gimchi']
  ])('%s → %s', (ko, rom) => {
    expect(romanize(ko)).toBe(rom);
  });
});

describe('IME editing helpers', () => {
  it('composes a key into the syllable before the caret', () => {
    expect(insertKey('하', 1, 1, 'ㄴ')).toEqual({ value: '한', caret: 1 });
    expect(insertKey('한', 1, 1, 'ㅏ')).toEqual({ value: '하나', caret: 2 });
  });

  it('keeps text after the caret and replaces a selection', () => {
    expect(insertKey('가 요', 1, 1, 'ㄴ')).toEqual({ value: '간 요', caret: 1 });
    expect(insertKey('abc', 0, 3, 'ㄱ')).toEqual({ value: 'ㄱ', caret: 1 });
  });

  it('inserts non-jamo characters as they are', () => {
    expect(insertKey('한', 1, 1, ' ')).toEqual({ value: '한 ', caret: 2 });
  });

  it('backspace removes one jamo at a time from Hangul', () => {
    expect(backspaceKey('한', 1, 1)).toEqual({ value: '하', caret: 1 });
    expect(backspaceKey('하', 1, 1)).toEqual({ value: 'ㅎ', caret: 1 });
    expect(backspaceKey('ab', 2, 2)).toEqual({ value: 'a', caret: 1 });
    expect(backspaceKey('', 0, 0)).toEqual({ value: '', caret: 0 });
  });
});
