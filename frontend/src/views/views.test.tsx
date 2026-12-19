/**
 * Screen-level tests: render a screen with the test course and drive it like a learner would.
 */
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../api/client';
import { content, renderScreen, aiOn } from '../test/fixtures';
import { store } from '../state/store';
import { today } from '../lib/util';
import { Review } from './Review';
import { Grammar, filledSentence, passMark } from './Grammar';
import { RolePlay, matchBest } from './RolePlay';
import { Stories, parseGloss } from './Stories';
import { Words, filterWords } from './Words';
import { Home } from './Home';
import { AiPartner } from './AiPartner';
import { buildQuiz } from './Hangul';
import { buildLexicon } from '../lib/words';

beforeEach(() => {
  store.reset();
  vi.restoreAllMocks();
});

describe('Study', () => {
  it('teaches a new word, then tests it, then grades it', async () => {
    renderScreen(<Review />, { url: '/review', path: '/review' });
    expect(screen.getByText('NEW WORD')).toBeInTheDocument();
    expect(screen.getByText('안녕하세요')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Got it/ }));
    expect(store.progress.cards['u1-01:rec'].state).toBe('learning');
    expect(store.progress.xp).toBe(3);
    // The next new word is taught next.
    expect(screen.getByText('감사합니다')).toBeInTheDocument();
  });

  it('"I already know this" grades Easy and unlocks the typed card', async () => {
    renderScreen(<Review />, { url: '/review', path: '/review' });
    await userEvent.click(screen.getByRole('button', { name: 'I already know this' }));
    expect(store.progress.cards['u1-01:rec'].state).toBe('review');
    expect(store.progress.cards['u1-01:prod'].state).toBe('new');
  });

  const dueRec = () => {
    const now = Date.now();
    store.update((p) => {
      p.settings.newPerDay = 0;
      p.cards['u1-03:rec'] = { id: 'u1-03:rec', wordId: 'u1-03', dir: 'rec', state: 'review', step: 0, s: 5, d: 5, due: now - 1000, reps: 2, lapses: 0, last: now - 5 * 86400000, created: 0, ivl: 5 };
    });
  };

  it('needs a typed meaning before showing a Korean → English answer', async () => {
    dueRec();
    renderScreen(<Review />, { url: '/review', path: '/review' });
    expect(screen.getByText('KOREAN → ENGLISH')).toBeInTheDocument();
    // Space no longer peeks, and Check with nothing typed only nudges.
    await userEvent.keyboard(' ');
    await userEvent.click(screen.getByRole('button', { name: /Check/ }));
    expect(screen.queryByText('school')).not.toBeInTheDocument();
    expect(screen.getByText(/Type an answer first/)).toBeInTheDocument();

    // A typo still counts as correct and suggests Good; a number key grades.
    await userEvent.type(screen.getByLabelText('Meaning in English'), 'schol{Enter}');
    expect(screen.getByText('school')).toBeInTheDocument();
    expect(screen.getByText('✓ Correct!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Good/ })).toHaveClass('suggest');
    await userEvent.keyboard('3');
    expect(store.progress.cards['u1-03:rec'].ivl).toBeGreaterThan(5);
    expect(screen.getByText('수고했어요! Great work!')).toBeInTheDocument();
  });

  it('"Don\'t know" shows the answer and suggests Again', async () => {
    dueRec();
    renderScreen(<Review />, { url: '/review', path: '/review' });
    await userEvent.click(screen.getByRole('button', { name: "Don't know" }));
    expect(screen.getByText('school')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Again/ })).toHaveClass('suggest');
  });

  it('typed English → Korean answers suggest a grade', async () => {
    const now = Date.now();
    store.update((p) => {
      p.settings.newPerDay = 0;
      p.cards['u1-03:prod'] = { id: 'u1-03:prod', wordId: 'u1-03', dir: 'prod', state: 'review', step: 0, s: 5, d: 5, due: now - 1000, reps: 2, lapses: 0, last: now - 5 * 86400000, created: 0, ivl: 5 };
    });
    renderScreen(<Review />, { url: '/review', path: '/review' });
    await userEvent.type(screen.getByPlaceholderText('Type the Korean word…'), 'gkrry{Enter}');
    expect(screen.getByText('✓ Correct!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Good/ })).toHaveClass('suggest');
  });

  it('shows the done screen and "Learn 5 more" when the daily limit is reached', async () => {
    store.update((p) => (p.settings.newPerDay = 0));
    renderScreen(<Review />, { url: '/review', path: '/review' });
    expect(screen.getByText('Nothing due right now')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Learn 5 more new words' }));
    expect(screen.getByText('NEW WORD')).toBeInTheDocument();
  });
});

describe('Grammar', () => {
  it('helpers: pass mark and the filled-in sentence', () => {
    expect(passMark(3)).toBe(2);
    expect(filledSentence({ q: '저___ 학생이에요. (I)', opts: ['는', '은'], a: 0, en: '' })).toBe('저는 학생이에요.');
    expect(filledSentence({ q: '가다 → ___', opts: ['가요'], a: 0, en: '' })).toBe('가요');
  });

  it('passing the quiz completes the lesson once', async () => {
    const { container } = renderScreen(<Grammar />, { url: '/grammar/g1', path: '/grammar/:id' });
    // The quiz is shuffled, so find each question by the text before its blank.
    for (let i = 0; i < 3; i++) {
      const shown = container.querySelector('.q-sentence')!.textContent!;
      const q = content.grammar[0].quiz.find((x) => shown.startsWith(x.q.split('___')[0]))!;
      await userEvent.click(within(container.querySelector<HTMLElement>('.q-opts')!).getByRole('button', { name: q.opts[q.a] }));
      await userEvent.click(screen.getByRole('button', { name: /Next/ }));
    }
    expect(screen.getByText('Lesson complete!')).toBeInTheDocument();
    expect(store.progress.done.grammar.g1).toBe(true);
    expect(store.progress.xp).toBe(3 + 15);
  });
});

describe('Role-play', () => {
  it('matchBest picks the closest choice', () => {
    const choices = content.dialogues[0].nodes.start.choices;
    expect(matchBest(['안녕하세요'], choices).best?.ko).toBe('안녕하세요!');
    expect(matchBest(['안녕히 가세요'], choices).score).toBe(1);
  });

  it('a bad choice explains itself and a good path completes the dialogue', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderScreen(<RolePlay id="d1" />, { url: '/talk/d1', path: '/talk/:id' });
    await userEvent.click(screen.getByRole('button', { name: /안녕히 가세요!/ }));
    expect(screen.getByText(/That means goodbye/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^안녕하세요! Hello!$/ }));
    await act(() => vi.advanceTimersByTimeAsync(800));
    await userEvent.click(screen.getByRole('button', { name: /저도 반가워요/ }));
    expect(screen.getByText(/Conversation complete · \+15 XP/)).toBeInTheDocument();
    expect(store.progress.done.dialogues.d1).toBe(true);

    await userEvent.click(screen.getByRole('button', { name: /Add my 2 phrases/ }));
    expect(store.progress.custom.words.map((w) => w.ko)).toEqual(['저도 반가워요.']); // 안녕하세요 is already built in
    vi.useRealTimers();
  });
});

describe('Stories', () => {
  it('parseGloss reads word=meaning lines', () => {
    expect(parseGloss('저는=I (+ topic)\n학교에=to school\nbad line')).toEqual({ 저는: 'I (+ topic)', 학교에: 'to school' });
  });

  it('tapping a word opens its gloss and can add it to study cards', async () => {
    renderScreen(<Stories />, { url: '/stories/s1', path: '/stories/:id?' });
    await userEvent.click(screen.getByRole('button', { name: '학교에' }));
    const pop = screen.getByRole('dialog', { name: 'Meaning of 학교에' });
    expect(within(pop).getByText('to school')).toBeInTheDocument();
    // 학교에 → dictionary entry 학교 (particle stripped), which is a built-in word.
    expect(within(pop).getByText('학교', { selector: 'b' })).toBeInTheDocument();
    await userEvent.click(within(pop).getByRole('button', { name: '+ Add to study cards' }));
    expect(store.progress.cards['u1-03:rec']).toBeDefined();
  });

  it('marking as read gives XP once', async () => {
    renderScreen(<Stories />, { url: '/stories/s1', path: '/stories/:id?' });
    await userEvent.click(screen.getByRole('button', { name: 'Mark as read (+20 XP)' }));
    await userEvent.click(screen.getByRole('button', { name: '✓ Read — mark again' }));
    expect(store.progress.xp).toBe(20);
  });
});

describe('Words', () => {
  it('filters by search, unit and status', () => {
    const lex = buildLexicon(content, store.progress);
    expect(filterWords(store.progress, lex, { q: 'SCHOOL', unit: 'all', status: 'all' }).map((w) => w.ko)).toEqual(['학교']);
    expect(filterWords(store.progress, lex, { q: '', unit: 'u2', status: 'all' })).toHaveLength(1);
    expect(filterWords(store.progress, lex, { q: '', unit: 'all', status: 'mature' })).toHaveLength(0);
  });

  it('adds a custom word typed with the Hangul keyboard', async () => {
    renderScreen(<Words />, { url: '/words', path: '/words' });
    await userEvent.click(screen.getByRole('button', { name: '+ Add word' }));
    await userEvent.type(screen.getByPlaceholderText('e.g. 고양이'), 'rhdiddl');
    await userEvent.type(screen.getByPlaceholderText('e.g. cat'), 'cat');
    await userEvent.click(screen.getByRole('button', { name: 'Save & study' }));
    expect(store.progress.custom.words[0]).toMatchObject({ ko: '고양이', en: 'cat', unit: 'custom' });
    expect(screen.getByText('고양이')).toBeInTheDocument();
  });
});

describe('Home', () => {
  it('recommends Hangul to a brand-new learner and shows today\'s XP', () => {
    store.update((p) => (p.history[today()] = { xp: 12, reviews: 0, newCards: 0, minutes: 0 }));
    renderScreen(<Home />, { url: '/home', path: '/home' });
    expect(screen.getByText('Learn Hangul, the Korean alphabet')).toBeInTheDocument();
    expect(screen.getByText('XP today')).toBeInTheDocument();
    expect(screen.getByText('1. First Words')).toBeInTheDocument();
  });
});

describe('Hangul quiz', () => {
  it('never offers same-sounding vowels as distractors', () => {
    for (let i = 0; i < 20; i++) {
      for (const q of buildQuiz(content.hangul, 'vowels')) {
        const chars = q.opts.map((o) => o.ch);
        if (q.l.ch === 'ㅐ') expect(chars).not.toContain('ㅔ');
        if (q.l.ch === 'ㅔ') expect(chars).not.toContain('ㅐ');
        expect(chars).toContain(q.l.ch);
      }
    }
  });
});

describe('AI partner', () => {
  it('explains how to enable AI when the server has no credentials', () => {
    renderScreen(<AiPartner />, { url: '/talk/ai', path: '/talk/:id' });
    expect(screen.getByText(/ant auth login/)).toBeInTheDocument();
  });

  it('opens the conversation, sends the history, and shows a correction on the learner\'s message', async () => {
    const chat = vi.spyOn(api, 'aiChat')
      .mockResolvedValueOnce({ reply: '어서 오세요!', reply_en: 'Welcome!', correction: null, suggestions: [{ ko: '커피 주세요', en: 'Coffee please' }], new_words: [] })
      .mockResolvedValueOnce({ reply: '네, 알겠습니다.', reply_en: 'OK.', correction: { corrected: '커피 한 잔 주세요.', explanation: 'Use 잔 for cups.' }, suggestions: [], new_words: [{ ko: '잔', en: 'cup (counter)' }] });
    renderScreen(<AiPartner />, { url: '/talk/ai', path: '/talk/:id', ai: aiOn });

    await userEvent.click(screen.getByRole('button', { name: /Order at a café/ }));
    expect(await screen.findByText('Welcome!')).toBeInTheDocument();
    expect(chat.mock.calls[0][0].history).toEqual([]); // the server adds the opening turn

    await userEvent.click(screen.getByRole('button', { name: /커피 주세요/ })); // a suggestion fills the input
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('커피 한 잔 주세요.')).toBeInTheDocument();
    const sent = chat.mock.calls[1][0].history;
    expect(sent.map((t) => t.role)).toEqual(['user', 'assistant', 'user']);
    expect(sent[2].content).toBe('커피 주세요');

    await userEvent.click(screen.getByRole('button', { name: /\+ 잔/ }));
    expect(store.progress.custom.words.map((w) => w.ko)).toContain('잔');
  });
});
