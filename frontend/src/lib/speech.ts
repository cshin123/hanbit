/**
 * Text-to-speech and speech recognition through the browser's Web Speech API.
 *
 * Both run entirely in the browser (Chrome and Edge have the best Korean voices and recognition), so the
 * server is not involved. The voice and rate come from the learner's settings via `configureSpeech`, which
 * the store calls whenever settings change.
 */

/* Speech recognition is still prefixed in Chromium and missing from TypeScript's DOM types. */
type RecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
};

const w = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : {};
const Recognition = (w.SpeechRecognition || w.webkitSpeechRecognition) as RecognitionCtor | undefined;

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
export const canListen = !!Recognition;

let config = { rate: 0.9, voice: '' };
let voices: SpeechSynthesisVoice[] = [];
const voiceListeners = new Set<() => void>();

/** Updates the rate and preferred voice used by `speak`. */
export function configureSpeech(next: { rate: number; voice: string }): void {
  config = { rate: next.rate, voice: next.voice };
}

/** Korean voices installed in this browser; the list loads asynchronously, so subscribe for changes. */
export function koreanVoices(): SpeechSynthesisVoice[] {
  return voices;
}

export function onVoicesChanged(fn: () => void): () => void {
  voiceListeners.add(fn);
  return () => {
    voiceListeners.delete(fn);
  };
}

/** Starts loading voices. Called once at startup. */
export function initSpeech(): void {
  if (!canSpeak) return;
  const load = () => {
    voices = speechSynthesis.getVoices().filter((v) => /^ko/i.test(v.lang));
    voiceListeners.forEach((fn) => fn());
  };
  load();
  speechSynthesis.onvoiceschanged = load;
}

/** The preferred voice, else the best-sounding one: "natural"/"neural"/"online" voices beat Google's, which beat the rest. */
function pickVoice(): SpeechSynthesisVoice | null {
  if (config.voice) {
    const v = voices.find((x) => x.name === config.voice);
    if (v) return v;
  }
  const rank = (v: SpeechSynthesisVoice) => (/natural|neural|online/i.test(v.name) ? 0 : /google/i.test(v.name) ? 1 : 2);
  return voices.slice().sort((a, b) => rank(a) - rank(b))[0] ?? null;
}

/**
 * Speaks Korean text and resolves when it finishes. Text in parentheses (stage directions such as
 * "(smiling)") is not read. Resolves anyway after a timeout, because some browsers never fire `onend`.
 */
export function speak(text: string, opts: { rate?: number } = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!canSpeak || !text) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/\([^)]*\)/g, '').trim());
    u.lang = 'ko-KR';
    const v = pickVoice();
    if (v) u.voice = v;
    u.rate = opts.rate || config.rate || 0.9;
    u.onend = u.onerror = () => resolve();
    speechSynthesis.speak(u);
    setTimeout(resolve, 1500 + text.length * 260);
  });
}

export function stopSpeaking(): void {
  if (canSpeak) speechSynthesis.cancel();
}

/**
 * Listens for one Korean utterance and resolves with up to 5 alternative transcripts, best first.
 * Rejects with a message suitable for showing to the learner.
 */
export function listen(): Promise<string[]> {
  return new Promise((resolve, reject) => {
    if (!Recognition) return reject(new Error('Speech recognition is not supported in this browser. Use Chrome or Edge.'));
    const r = new Recognition();
    r.lang = 'ko-KR';
    r.interimResults = false;
    r.maxAlternatives = 5;
    let done = false;
    r.onresult = (e) => {
      done = true;
      resolve(Array.from(e.results[0], (alt) => alt.transcript));
    };
    r.onerror = (e) => {
      done = true;
      reject(new Error(e.error === 'not-allowed' ? 'Microphone permission denied.' : e.error === 'no-speech' ? 'No speech heard — try again.' : 'Speech error: ' + e.error));
    };
    r.onend = () => {
      if (!done) reject(new Error('No speech heard — try again.'));
    };
    r.start();
  });
}
