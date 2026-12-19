/**
 * Checks the real course content the server ships (backend/src/main/resources/content), which is edited
 * by hand: ids line up, no two cards share a spelling, and every card can be answered.
 */
import { checkMeaning, checkTyped } from './lib/srs';
import type { Unit, Word } from './types';
import vocabJson from '../../backend/src/main/resources/content/vocab.json';
import unitsJson from '../../backend/src/main/resources/content/units.json';

const vocab = vocabJson as Word[];
const units = unitsJson as Unit[];

describe('course content', () => {
  it('has unique word ids, and every unit lists only its own existing words', () => {
    const ids = new Set(vocab.map((w) => w.id));
    expect(ids.size).toBe(vocab.length);
    const listed = units.flatMap((u) => u.wordIds);
    expect(new Set(listed).size).toBe(listed.length);
    for (const u of units) {
      for (const id of u.wordIds) expect(vocab.find((w) => w.id === id)?.unit, id).toBe(u.id);
    }
    expect(listed.length).toBe(vocab.length);
  });

  it('never gives two cards the same Korean (extra meanings go in "also:")', () => {
    const seen = new Map<string, string>();
    for (const w of vocab) {
      expect(seen.get(w.ko), `${w.id} repeats ${w.ko}`).toBeUndefined();
      seen.set(w.ko, w.id);
    }
  });

  it('gives every word an example sentence and translation', () => {
    for (const w of vocab) {
      expect(w.exKo?.trim(), w.id).toBeTruthy();
      expect(w.exEn?.trim(), w.id).toBeTruthy();
    }
  });

  it('accepts each card’s own answer in both directions', () => {
    for (const w of vocab) {
      expect(checkTyped(w, w.ko).verdict, w.id).toBe('correct');
      const firstMeaning = w.en.split(/[/,;(]/)[0];
      expect(checkMeaning(w, firstMeaning).verdict, `${w.id} ${w.en}`).toBe('correct');
    }
  });
});
