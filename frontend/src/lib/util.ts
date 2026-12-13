/**
 * Small, dependency-free helpers shared by the whole app.
 * (HTML escaping is gone compared with the original app: React escapes text it renders.)
 */

/** A calendar date as `YYYY-MM-DD` in the learner's local time zone. */
export function today(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** The local date `n` days from `from` (negative for the past), as `YYYY-MM-DD`. */
export function dayOffset(n: number, from: Date = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + n);
  return today(d);
}

export function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

/** A shuffled copy (Fisher–Yates). `rand` is injectable so tests can be deterministic. */
export function shuffle<T>(arr: readonly T[], rand: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Up to `n` distinct random items. */
export function sample<T>(arr: readonly T[], n: number, rand: () => number = Math.random): T[] {
  return shuffle(arr, rand).slice(0, n);
}

/** A duration in milliseconds as a short label: `5m`, `3h`, `12d`, `1.5mo`, `2y`. */
export function fmtInterval(ms: number): string {
  const m = ms / 60000;
  if (m < 60) return Math.max(1, Math.round(m)) + 'm';
  const h = m / 60;
  if (h < 24) return Math.round(h) + 'h';
  const d = h / 24;
  if (d < 30) return Math.round(d) + 'd';
  if (d < 365) return (d / 30).toFixed(d < 60 ? 1 : 0).replace('.0', '') + 'mo';
  return (d / 365).toFixed(1).replace('.0', '') + 'y';
}

/** Removes punctuation that should not affect answer checking or word lookup. */
export function stripPunct(s: string): string {
  return String(s).replace(/[.,!?"'“”‘’…~()[\]:;]/g, '').trim();
}

/** Punctuation removed and whitespace collapsed: the form typed answers are compared in. */
export function normalizeAnswer(s: string): string {
  return stripPunct(s).replace(/\s+/g, ' ').trim();
}

/** A short unique-enough id for custom words and generated stories. */
export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
