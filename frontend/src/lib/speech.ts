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
  abort(): void;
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

/** Thrown by `listen` when a newer `listen` call took over the microphone. Callers show nothing for it. */
export class ListenCancelled extends Error {
  constructor() {
    super('Listening was replaced by a newer request.');
    this.name = 'ListenCancelled';
  }
}

/** True for the error a superseded `listen` call rejects with. */
export function isListenCancelled(err: unknown): boolean {
  return err instanceof ListenCancelled;
}

/** Learner-facing text for a recognition error code. */
function listenMessage(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission denied.';
    case 'no-speech':
      return 'No speech heard — try again.';
    case 'audio-capture':
      return 'No microphone found. Check that one is connected.';
    case 'network':
      return 'Speech recognition needs an internet connection. Try again.';
    case 'aborted':
      return 'Listening was interrupted — tap the mic and try again.';
    default:
      return 'Speech recognition failed (' + code + '). Try again.';
  }
}

/** The recognition in progress, so a new `listen` call can stop it instead of colliding with it. */
let current: { cancel: () => void } | null = null;

/**
 * Listens for one Korean utterance and resolves with up to 5 alternative transcripts, best first.
 * Rejects with a message suitable for showing to the learner, or with `ListenCancelled` when a newer
 * call takes over (show nothing then).
 *
 * Chrome reports "aborted" when recognition collides with something else using audio: another
 * recognition, or text-to-speech that is still playing (Talk reads each line aloud). So any speech is
 * stopped first, only one recognition runs at a time, and an unexplained abort is retried once.
 */
export function listen(): Promise<string[]> {
  return new Promise((resolve, reject) => {
    if (!Recognition) return reject(new Error('Speech recognition is not supported in this browser. Use Chrome or Edge.'));
    current?.cancel();
    stopSpeaking();
    let settled = false;
    let retried = false;
    let r: InstanceType<RecognitionCtor>;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      if (current === me) current = null;
      fn();
    };
    const me = {
      cancel: () => {
        finish(() => reject(new ListenCancelled()));
        try { r.abort(); } catch { /* already stopped */ }
      }
    };
    current = me;
    const start = () => {
      r = new Recognition();
      r.lang = 'ko-KR';
      r.interimResults = false;
      r.maxAlternatives = 5;
      let errored = false;
      r.onresult = (e) => finish(() => resolve(Array.from(e.results[0], (alt) => alt.transcript)));
      r.onerror = (e) => {
        errored = true;
        if (settled) return;
        if (e.error === 'aborted' && !retried) {
          retried = true;
          setTimeout(() => { if (!settled) start(); }, 250);
          return;
        }
        finish(() => reject(new Error(listenMessage(e.error))));
      };
      r.onend = () => {
        if (!errored) finish(() => reject(new Error(listenMessage('no-speech'))));
      };
      r.start();
    };
    start();
  });
}
