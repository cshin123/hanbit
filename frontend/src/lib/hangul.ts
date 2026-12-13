/**
 * Hangul engine: compose and decompose syllables, IME-style typing, jamo similarity, romanisation.
 *
 * Every Hangul syllable (가 … 힣, U+AC00–U+D7A3) is laid out algorithmically in Unicode:
 *
 *     code = 0xAC00 + (initial × 21 + medial) × 28 + final
 *
 * where initial ∈ 19 consonants (CHO), medial ∈ 21 vowels (JUNG) and final ∈ 28 options (JONG, index 0 = none).
 * So converting between a syllable and its letters (jamo) is arithmetic, not a lookup table.
 */
import { stripPunct } from './util';

/** The 19 initial consonants, in Unicode order. */
export const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
/** The 21 vowels, in Unicode order. */
export const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
/** The 28 finals, in Unicode order; index 0 is "no final consonant". */
export const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

/** Compound vowels typed as two keys, e.g. ㅗ + ㅏ = ㅘ. */
const VCOMB: Record<string, string> = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
/** Double final consonants typed as two keys, e.g. ㄹ + ㄱ = ㄺ. */
const JCOMB: Record<string, string> = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
/** Reverse maps: compound → the two keys that make it. */
const VSPLIT: Record<string, string[]> = Object.fromEntries(Object.entries(VCOMB).map(([k, v]) => [v, k.split('')]));
const JSPLIT: Record<string, string[]> = Object.fromEntries(Object.entries(JCOMB).map(([k, v]) => [v, k.split('')]));

const isVowel = (c: string) => JUNG.includes(c);

/**
 * The standard Korean keyboard layout (2-beolsik): which jamo each Latin key types.
 * Shift gives the tense consonants ㅃ ㅉ ㄸ ㄲ ㅆ and the vowels ㅒ ㅖ.
 */
export const KEYMAP: Record<string, string> = {
  q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ',
  a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ',
  z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ',
  Q: 'ㅃ', W: 'ㅉ', E: 'ㄸ', R: 'ㄲ', T: 'ㅆ', O: 'ㅒ', P: 'ㅖ'
};

/** True for a precomposed syllable (가–힣). */
export function isSyllable(ch: string): boolean {
  const c = ch.charCodeAt(0);
  return c >= 0xac00 && c <= 0xd7a3;
}

/** True if the text contains any Hangul syllable or jamo. */
export function hasHangul(s: string): boolean {
  return /[가-힣ㄱ-ㆎ]/.test(s);
}

/** Builds a syllable from its parts, e.g. syllable('ㄱ', 'ㅏ', 'ㄴ') = '간'. */
export function syllable(cho: string, jung: string, jong = ''): string {
  return String.fromCharCode(0xac00 + (CHO.indexOf(cho) * 21 + JUNG.indexOf(jung)) * 28 + JONG.indexOf(jong));
}

/** Splits a syllable into its parts, e.g. parts('한') = { cho: 'ㅎ', jung: 'ㅏ', jong: 'ㄴ' }. */
export function parts(ch: string): { cho: string; jung: string; jong: string } {
  const c = ch.charCodeAt(0) - 0xac00;
  return { cho: CHO[Math.floor(c / 588)], jung: JUNG[Math.floor((c % 588) / 28)], jong: JONG[c % 28] };
}

/** True if the word's last syllable ends in a consonant (받침), which decides particles like 은/는. */
export function hasBatchim(word: string): boolean {
  const ch = String(word).trim().slice(-1);
  return isSyllable(ch) && parts(ch).jong !== '';
}

/**
 * Breaks text into the key sequence that would type it: compound vowels and double finals are split.
 * decompose('왔') = ['ㅇ', 'ㅗ', 'ㅏ', 'ㅆ']. Non-Hangul characters pass through.
 */
export function decompose(str: string): string[] {
  const out: string[] = [];
  for (const ch of String(str)) {
    if (isSyllable(ch)) {
      const p = parts(ch);
      out.push(p.cho, ...(VSPLIT[p.jung] || [p.jung]));
      if (p.jong) out.push(...(JSPLIT[p.jong] || [p.jong]));
    } else if (VSPLIT[ch]) out.push(...VSPLIT[ch]);
    else if (JSPLIT[ch]) out.push(...JSPLIT[ch]);
    else out.push(ch);
  }
  return out;
}

/**
 * Composes a key sequence into syllables, the way a Korean IME does.
 *
 * It greedily builds initial + vowel (+ second vowel) + final (+ second final), with one exception that makes
 * typing work: a consonant followed by a vowel always starts a new syllable instead of closing the previous
 * one. So ㅎㅏㄴㄱㅜㄱ gives 한국, but ㅎㅏㄴㅏ gives 하나 (the ㄴ moves to the second syllable).
 */
export function compose(seq: readonly string[]): string {
  let out = '';
  let i = 0;
  const vowelAt = (k: number) => k < seq.length && isVowel(seq[k]);
  while (i < seq.length) {
    const c = seq[i];
    if (CHO.includes(c) && vowelAt(i + 1)) {
      const cho = c;
      i++;
      let v = seq[i++];
      if (i < seq.length && VCOMB[v + seq[i]]) v = VCOMB[v + seq[i++]];
      let jong = '';
      // A final is only taken if the next key does not start a new syllable.
      if (i < seq.length && seq[i] !== '' && JONG.includes(seq[i]) && !vowelAt(i + 1)) {
        jong = seq[i++];
        if (i < seq.length && JCOMB[jong + seq[i]] && !vowelAt(i + 1)) jong = JCOMB[jong + seq[i++]];
      }
      out += syllable(cho, v, jong);
    } else if (isVowel(c) && i + 1 < seq.length && VCOMB[c + seq[i + 1]]) {
      out += VCOMB[c + seq[i + 1]];
      i += 2;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/**
 * How alike two Korean strings are, from 0 to 1.
 *
 * Computed as 1 − (Levenshtein distance ÷ longer length) over jamo rather than syllables, with spaces and
 * punctuation ignored. Working at jamo level means one wrong vowel costs a fraction of a syllable:
 * similarity('감사합니다', '검사합니다') ≈ 0.92, not 0.8. It drives pronunciation scores, typed-answer
 * grading and matching speech to dialogue choices.
 */
export function similarity(a: string, b: string): number {
  const A = decompose(stripPunct(a).replace(/\s+/g, ''));
  const B = decompose(stripPunct(b).replace(/\s+/g, ''));
  if (!A.length && !B.length) return 1;
  // Single-row dynamic programming: dp[j] = distance between A[0..i) and B[0..j).
  const dp = Array.from({ length: B.length + 1 }, (_, j) => j);
  for (let i = 1; i <= A.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= B.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (A[i - 1] === B[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return 1 - dp[B.length] / Math.max(A.length, B.length);
}

// Revised Romanization tables: initials, vowels, and how finals are pronounced at the end of a syllable.
const R_INITIAL: Record<string, string> = { 'ㄱ': 'g', 'ㄲ': 'kk', 'ㄴ': 'n', 'ㄷ': 'd', 'ㄸ': 'tt', 'ㄹ': 'r', 'ㅁ': 'm', 'ㅂ': 'b', 'ㅃ': 'pp', 'ㅅ': 's', 'ㅆ': 'ss', 'ㅇ': '', 'ㅈ': 'j', 'ㅉ': 'jj', 'ㅊ': 'ch', 'ㅋ': 'k', 'ㅌ': 't', 'ㅍ': 'p', 'ㅎ': 'h' };
const R_VOWEL: Record<string, string> = { 'ㅏ': 'a', 'ㅐ': 'ae', 'ㅑ': 'ya', 'ㅒ': 'yae', 'ㅓ': 'eo', 'ㅔ': 'e', 'ㅕ': 'yeo', 'ㅖ': 'ye', 'ㅗ': 'o', 'ㅘ': 'wa', 'ㅙ': 'wae', 'ㅚ': 'oe', 'ㅛ': 'yo', 'ㅜ': 'u', 'ㅝ': 'wo', 'ㅞ': 'we', 'ㅟ': 'wi', 'ㅠ': 'yu', 'ㅡ': 'eu', 'ㅢ': 'ui', 'ㅣ': 'i' };
const R_FINAL: Record<string, string> = { 'ㄱ': 'k', 'ㄲ': 'k', 'ㅋ': 'k', 'ㄳ': 'k', 'ㄺ': 'k', 'ㄴ': 'n', 'ㄵ': 'n', 'ㄶ': 'n', 'ㄷ': 't', 'ㅅ': 't', 'ㅆ': 't', 'ㅈ': 't', 'ㅊ': 't', 'ㅌ': 't', 'ㅎ': 't', 'ㄹ': 'l', 'ㄼ': 'l', 'ㄽ': 'l', 'ㄾ': 'l', 'ㅀ': 'l', 'ㄻ': 'm', 'ㅁ': 'm', 'ㅂ': 'p', 'ㅍ': 'p', 'ㅄ': 'p', 'ㄿ': 'p', 'ㅇ': 'ng' };

/**
 * Approximate Revised Romanization with the common sound changes:
 *  - linking: a final moves onto a following silent ㅇ (한국어 → hangugeo)
 *  - liquidisation: ㄴ/ㄹ next to ㄹ become l (설날 → seollal)
 *  - nasalisation: k/t/p before ㄴ/ㅁ become ng/n/m (합니다 → hamnida)
 * It is a reading aid, not a full implementation of the standard.
 */
export function romanize(str: string): string {
  const chars = Array.from(String(str));
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (!isSyllable(ch)) {
      out += ch;
      continue;
    }
    const p = parts(ch);
    const next = chars[i + 1] && isSyllable(chars[i + 1]) ? parts(chars[i + 1]) : null;
    const prev = i > 0 && isSyllable(chars[i - 1]) ? parts(chars[i - 1]) : null;

    // Initial consonant, adjusted by the previous syllable's final.
    let ini = R_INITIAL[p.cho];
    if (p.cho === 'ㄹ' && prev && (prev.jong === 'ㄹ' || prev.jong === 'ㄴ')) ini = 'l';
    if (p.cho === 'ㄴ' && prev && prev.jong === 'ㄹ') ini = 'l';
    if (p.cho === 'ㅇ' && prev && prev.jong && prev.jong !== 'ㅇ' && prev.jong !== 'ㅎ') {
      // Linking: the previous final (or the second half of a double final) is pronounced here.
      const single = JSPLIT[prev.jong] ? JSPLIT[prev.jong][1] : prev.jong;
      ini = single === 'ㄹ' ? 'r' : single === 'ㅎ' ? '' : R_INITIAL[single];
    }
    out += ini + R_VOWEL[p.jung];

    // Final consonant, adjusted by the next syllable's initial.
    if (p.jong) {
      const links = next && next.cho === 'ㅇ' && p.jong !== 'ㅇ';
      if (links) {
        // The final moved to the next syllable; a double final keeps its first half here.
        if (JSPLIT[p.jong]) out += R_FINAL[JSPLIT[p.jong][0]] || '';
      } else if (next && ((next.cho === 'ㄹ' && (p.jong === 'ㄹ' || p.jong === 'ㄴ')) || (next.cho === 'ㄴ' && p.jong === 'ㄹ'))) {
        out += 'l';
      } else if (next && (next.cho === 'ㄴ' || next.cho === 'ㅁ')) {
        const f = R_FINAL[p.jong] || '';
        out += f === 'k' ? 'ng' : f === 't' ? 'n' : f === 'p' ? 'm' : f;
      } else {
        out += R_FINAL[p.jong] || '';
      }
    }
  }
  return out;
}

/** The result of an edit made by the Korean input: the new text and where the caret goes. */
export interface Edit {
  value: string;
  caret: number;
}

/**
 * Types one key into `value` at the selection [start, end), IME-style: a jamo is merged into the
 * syllables before the caret (ㅎ,ㅏ,ㄴ then ㄱ → 한ㄱ; then ㅜ → 한구), anything else is inserted as is.
 */
export function insertKey(value: string, start: number, end: number, key: string): Edit {
  const before = value.slice(0, start);
  const after = value.slice(end);
  const merged = /[ㄱ-ㅣ]/.test(key) ? compose([...decompose(before), key]) : before + key;
  return { value: merged + after, caret: merged.length };
}

/**
 * Backspace that removes one jamo instead of a whole syllable when the character before the caret is
 * Hangul (한 → 하), like a real Korean keyboard. A selection is simply deleted.
 */
export function backspaceKey(value: string, start: number, end: number): Edit {
  if (start !== end) return { value: value.slice(0, start) + value.slice(end), caret: start };
  if (start === 0) return { value, caret: 0 };
  const before = value.slice(0, start);
  const after = value.slice(start);
  let nb: string;
  if (hasHangul(before.slice(-1))) {
    const seq = decompose(before);
    seq.pop();
    nb = compose(seq);
  } else nb = before.slice(0, -1);
  return { value: nb + after, caret: nb.length };
}
