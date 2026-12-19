/**
 * Screen tests for today's lesson, listening practice and the mistakes review.
 * Speech is mocked so listening works in the test browser, which has no text-to-speech.
 */
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { content, renderScreen } from '../test/fixtures';
import { store } from '../state/store';
import { recordMistake } from '../lib/mistakes';
import { Grammar } from './Grammar';
import { Listen } from './Listen';
import { Mistakes } from './Mistakes';
import { Today } from './Today';

vi.mock('../lib/speech', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/speech')>()),
  canSpeak: true,
  speak: vi.fn(() => Promise.resolve())
}));

beforeEach(() => store.reset());

describe('Mistakes', () => {
  it('a wrong grammar answer is saved as a mistake', async () => {
    const { container } = renderScreen(<Grammar />, { url: '/grammar/g1', path: '/grammar/:id' });
    const sentence = container.querySelector('.q-sentence')!.textContent!;
    const q = content.grammar[0].quiz.find((x) => sentence.startsWith(x.q.split('___')[0]))!;
    const bad = q.opts.find((_, j) => j !== q.a)!;
    await userEvent.click(within(container.querySelector<HTMLElement>('.q-opts')!).getByRole('button', { name: bad }));
    expect(store.progress.mistakes).toHaveLength(1);
    expect(store.progress.mistakes[0]).toMatchObject({ source: 'grammar', right: q.q.replace('___', q.opts[q.a]) });
  });

  it('practising a mistake right twice clears it', async () => {
    store.update((p) => recordMistake(p, { source: 'chat', wrong: '커피 한 개 주세요', right: '커피 한 잔 주세요.', note: 'Use 잔 for cups.' }));
    renderScreen(<Mistakes />, { url: '/mistakes', path: '/mistakes' });
    expect(screen.getByText('커피 한 개 주세요')).toBeInTheDocument();

    for (let round = 0; round < 2; round++) {
      await userEvent.click(screen.getByRole('button', { name: /Practise 1 mistake/ }));
      await userEvent.type(screen.getByPlaceholderText('Type the correct Korean…'), '커피 한 잔 주세요');
      await userEvent.click(screen.getByRole('button', { name: /Check/ }));
      expect(screen.getByText(round ? '✓ Right — cleared!' : '✓ Right')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /Next/ }));
      await userEvent.click(screen.getByRole('button', { name: 'Back to mistakes' }));
    }
    expect(store.progress.mistakes[0].resolved).toBe(true);
    expect(screen.getByText(/No open mistakes/)).toBeInTheDocument();
  });
});

describe('Listening', () => {
  it('runs a round, saves misses as mistakes and logs it for today', async () => {
    renderScreen(<Listen />, { url: '/listen', path: '/listen' });
    await userEvent.click(screen.getByRole('button', { name: 'Start listening' }));

    let answered = 0;
    while (!screen.queryByText(/right$/)) {
      const opts = document.querySelector<HTMLElement>('.flash .q-opts');
      if (opts) {
        // Always pick the first option; some will be wrong.
        await userEvent.click(within(opts).getAllByRole('button')[0]);
      } else {
        await userEvent.click(screen.getByRole('button', { name: 'Show answer' }));
      }
      answered++;
      await userEvent.click(screen.getByRole('button', { name: /Next|Finish/ }));
    }
    expect(answered).toBeGreaterThan(0);
    const log = Object.values(store.progress.history)[0];
    expect(log.listening).toBe(1);
    // Every "Show answer" dictation is a miss.
    expect(store.progress.mistakes.some((m) => m.source === 'listening')).toBe(true);
  });
});

describe("Today's lesson", () => {
  it('lists the plan and marks the current step', () => {
    store.update((p) => (p.done.hangul.vowels = p.done.hangul.consonants = true));
    renderScreen(<Today />, { url: '/today', path: '/today' });
    const steps = screen.getAllByRole('listitem');
    expect(steps).toHaveLength(3);
    expect(within(steps[0]).getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(within(steps[2]).getByText('Listening practice')).toBeInTheDocument();
  });
});
