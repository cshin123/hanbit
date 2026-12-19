/**
 * listen() against a fake SpeechRecognition: aborts are retried once, a newer call takes over the
 * microphone, and error codes become learner-facing messages.
 */

/** A stand-in for the browser recognizer; each test drives the instances it creates. */
class FakeRecognition {
  static made: FakeRecognition[] = [];
  lang = '';
  interimResults = true;
  maxAlternatives = 1;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  started = false;
  aborted = false;
  constructor() {
    FakeRecognition.made.push(this);
  }
  start() {
    this.started = true;
  }
  abort() {
    this.aborted = true;
    this.onerror?.({ error: 'aborted' });
    this.onend?.();
  }
  hear(...alts: string[]) {
    this.onresult?.({ results: [alts.map((transcript) => ({ transcript }))] });
    this.onend?.();
  }
  fail(error: string) {
    this.onerror?.({ error });
    this.onend?.();
  }
}

async function loadSpeech() {
  vi.resetModules();
  (window as unknown as Record<string, unknown>).webkitSpeechRecognition = FakeRecognition;
  return import('./speech');
}

beforeEach(() => {
  FakeRecognition.made = [];
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});

describe('listen', () => {
  it('resolves with the alternatives heard, in Korean', async () => {
    const { listen } = await loadSpeech();
    const p = listen();
    expect(FakeRecognition.made[0].lang).toBe('ko-KR');
    FakeRecognition.made[0].hear('안녕하세요', '안녕하세오');
    await expect(p).resolves.toEqual(['안녕하세요', '안녕하세오']);
  });

  it('retries once when Chrome aborts, then succeeds', async () => {
    const { listen } = await loadSpeech();
    const p = listen();
    FakeRecognition.made[0].fail('aborted');
    await vi.advanceTimersByTimeAsync(300);
    expect(FakeRecognition.made).toHaveLength(2);
    FakeRecognition.made[1].hear('네');
    await expect(p).resolves.toEqual(['네']);
  });

  it('explains a second abort instead of showing the raw code', async () => {
    const { listen } = await loadSpeech();
    const p = listen();
    const caught = p.catch((e: Error) => e.message);
    FakeRecognition.made[0].fail('aborted');
    await vi.advanceTimersByTimeAsync(300);
    FakeRecognition.made[1].fail('aborted');
    expect(await caught).toBe('Listening was interrupted — tap the mic and try again.');
  });

  it('lets a newer call take over the microphone; the older one is cancelled quietly', async () => {
    const { listen, isListenCancelled } = await loadSpeech();
    const first = listen().catch((e) => e);
    const second = listen();
    expect(FakeRecognition.made[0].aborted).toBe(true);
    expect(isListenCancelled(await first)).toBe(true);
    // The cancelled recognizer's own abort must not trigger a retry.
    await vi.advanceTimersByTimeAsync(300);
    expect(FakeRecognition.made).toHaveLength(2);
    FakeRecognition.made[1].hear('감사합니다');
    await expect(second).resolves.toEqual(['감사합니다']);
  });

  it('turns error codes into messages', async () => {
    const { listen } = await loadSpeech();
    const denied = listen().catch((e: Error) => e.message);
    FakeRecognition.made[0].fail('not-allowed');
    expect(await denied).toBe('Microphone permission denied.');

    const silent = listen().catch((e: Error) => e.message);
    FakeRecognition.made[1].onend?.();
    expect(await silent).toBe('No speech heard — try again.');
  });
});
