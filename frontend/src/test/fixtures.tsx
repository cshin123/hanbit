/**
 * Shared test helpers: a tiny course and a render function that provides everything a screen needs
 * (content, toasts, gloss popover and a router at a chosen URL).
 */
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { GlossProvider } from '../components/Gloss';
import { ToastProvider } from '../components/Toasts';
import { AppDataProvider } from '../state/AppContext';
import type { AiStatus, Content } from '../types';

export const content: Content = {
  units: [
    { id: 'u1', title: 'First Words', ko: '첫 단어', icon: '👋', wordIds: ['u1-01', 'u1-02', 'u1-03'] },
    { id: 'u2', title: 'Food', ko: '음식', icon: '🍚', wordIds: ['u2-01'] }
  ],
  vocab: [
    { id: 'u1-01', unit: 'u1', ko: '안녕하세요', en: 'hello', exKo: '안녕하세요, 저는 민수예요.', exEn: "Hello, I'm Minsu." },
    { id: 'u1-02', unit: 'u1', ko: '감사합니다', en: 'thank you' },
    { id: 'u1-03', unit: 'u1', ko: '학교', en: 'school' },
    { id: 'u2-01', unit: 'u2', ko: '밥', en: 'rice; meal' }
  ],
  hangul: {
    groups: [
      { id: 'v1', title: 'Basic vowels', note: '', letters: [['ㅏ', 'a', 'as in father', '아'], ['ㅓ', 'eo', 'as in up', '어'], ['ㅗ', 'o', 'as in go', '오'], ['ㅜ', 'u', 'as in moon', '우'], ['ㅐ', 'ae', 'as in bed', '애'], ['ㅔ', 'e', 'as in bed', '에']] },
      { id: 'c1', title: 'Basic consonants', note: '', letters: [['ㄱ', 'g/k', 'g', '가'], ['ㄴ', 'n', 'n', '나'], ['ㄷ', 'd/t', 'd', '다'], ['ㄹ', 'r/l', 'r', '라']] }
    ],
    batchim: [['ㄱ', 'k', '책, 부엌']],
    reading: [['커피', 'coffee'], ['버스', 'bus'], ['택시', 'taxi'], ['피자', 'pizza'], ['컴퓨터', 'computer']]
  },
  grammar: [
    {
      id: 'g1', unit: 'u1', title: 'Topic marker 은/는', pattern: 'N + 은/는', explain: '<b>은</b> after a consonant, <b>는</b> after a vowel.',
      examples: [['저는 학생이에요.', 'I am a student.']],
      quiz: [
        { q: '저___ 학생이에요.', opts: ['는', '은'], a: 0, en: 'I am a student.' },
        { q: '선생님___ 한국 사람이에요.', opts: ['은', '는'], a: 0, en: 'The teacher is Korean.' },
        { q: '이것___ 책이에요.', opts: ['은', '는'], a: 0, en: 'This is a book.' }
      ]
    }
  ],
  stories: [
    { id: 's1', unit: 'u1', level: 1, emoji: '🏫', title: '학교', titleEn: 'School', sentences: [['저는 학교에 가요.', 'I go to school.']], gloss: '저는=I (+ topic)\n학교에=to school\n가요=go', questions: [{ q: 'Where?', opts: ['School', 'Home'], a: 0 }] }
  ],
  dialogues: [
    {
      id: 'd1', unit: 'u1', emoji: '👋', title: '인사', titleEn: 'Greetings', npc: '민수 (classmate)', setting: 'A classroom.',
      nodes: {
        start: { ko: '안녕하세요!', en: 'Hello!', choices: [{ ko: '안녕하세요!', en: 'Hello!', next: 'n2' }, { ko: '안녕히 가세요!', en: 'Goodbye!', bad: 'That means goodbye.' }] },
        n2: { ko: '반가워요.', en: 'Nice to meet you.', choices: [{ ko: '저도 반가워요.', en: 'Nice to meet you too.', next: 'END' }] }
      }
    }
  ]
};

export const aiOff: AiStatus = { enabled: false, model: 'claude-sonnet-5-5' };
export const aiOn: AiStatus = { enabled: true, model: 'claude-sonnet-5-5' };

/**
 * Renders a screen at `url`. `path` is the route pattern, so params such as `:id` work.
 */
export function renderScreen(ui: ReactElement, { url = '/', path = '/', ai = aiOff }: { url?: string; path?: string; ai?: AiStatus } = {}) {
  return render(
    <ToastProvider>
      <AppDataProvider content={content} ai={ai}>
        <MemoryRouter initialEntries={[url]}>
          <GlossProvider>
            <Routes>
              <Route path={path} element={ui} />
              <Route path="*" element={<div data-testid="elsewhere" />} />
            </Routes>
          </GlossProvider>
        </MemoryRouter>
      </AppDataProvider>
    </ToastProvider>
  );
}
