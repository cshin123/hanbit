/**
 * Shared data types.
 *
 * Two families of data flow through the app:
 *  - Content: read-only course material served by `GET /api/content` (words, Hangul, grammar, stories, dialogues).
 *  - Progress: the learner's own state (cards, XP, settings...), kept in localStorage and synced to `/api/progress`.
 */

// ───────────────────────── Content ─────────────────────────

/** A vocabulary item. Built-in ids look like `u3-07` (unit 3, line 7); custom ones like `c-lq2x8a1b`. */
export interface Word {
  id: string;
  /** Unit id (`u1`…`u9`), or `custom` for words the learner added. */
  unit: string;
  ko: string;
  en: string;
  exKo?: string;
  exEn?: string;
  /** Where a custom word came from: `manual`, `story`, `AI chat`, `dialogue: …`. */
  source?: string;
  added?: number;
}

/** One of the nine themed units of the learning path. */
export interface Unit {
  id: string;
  title: string;
  ko: string;
  icon: string;
  wordIds: string[];
}

/** A Hangul letter: [letter, romanisation, sound hint, example syllable]. */
export type HangulLetter = [string, string, string, string];

export interface HangulGroup {
  /** `v…` groups are vowels, `c…` groups are consonants. */
  id: string;
  title: string;
  note: string;
  letters: HangulLetter[];
}

export interface HangulData {
  groups: HangulGroup[];
  /** Final consonant table rows: [written, sounds like, comma-separated examples]. */
  batchim: [string, string, string][];
  /** Reading practice: [Korean loanword, English]. */
  reading: [string, string][];
}

/** A fill-in-the-blank question; `q` contains `___` for the blank, `a` is the index of the right option. */
export interface QuizItem {
  q: string;
  opts: string[];
  a: number;
  en: string;
}

export interface GrammarLesson {
  id: string;
  unit: string;
  title: string;
  pattern: string;
  /** Trusted HTML written by the course author (bold, line breaks). */
  explain: string;
  examples: [string, string][];
  quiz: QuizItem[];
}

export interface StoryQuestion {
  q: string;
  opts: string[];
  a: number;
}

export interface Story {
  id: string;
  /** Unit id, or `ai` for generated stories. */
  unit: string;
  /** 1 beginner, 2 elementary, 3 pre-intermediate. */
  level: number;
  emoji?: string;
  title: string;
  titleEn?: string;
  /** [Korean sentence, English translation] pairs. */
  sentences: [string, string][];
  /** One `surface form=meaning` per line, so every word in the story can be tapped. */
  gloss: string;
  questions?: StoryQuestion[];
  generated?: number;
  topic?: string;
}

/** A reply the learner can give. `bad` marks an unnatural reply: show the explanation and stay on the node. */
export interface DialogueChoice {
  ko: string;
  en: string;
  next?: string;
  bad?: string;
}

export interface DialogueNode {
  ko: string;
  en: string;
  choices: DialogueChoice[];
}

/** A branching role-play: a graph of nodes starting at `start`, ending at `next: 'END'` or a node without choices. */
export interface Dialogue {
  id: string;
  unit: string;
  emoji: string;
  title: string;
  titleEn: string;
  npc: string;
  setting: string;
  nodes: Record<string, DialogueNode>;
}

/** Everything `GET /api/content` returns. */
export interface Content {
  units: Unit[];
  vocab: Word[];
  hangul: HangulData;
  grammar: GrammarLesson[];
  stories: Story[];
  dialogues: Dialogue[];
}

// ───────────────────────── Progress ─────────────────────────

export type CardState = 'new' | 'learning' | 'relearning' | 'review';
/** `rec` = recognition (Korean → English), `prod` = production (English → Korean, typed). */
export type CardDir = 'rec' | 'prod';
/** Grade buttons: 1 Again, 2 Hard, 3 Good, 4 Easy. */
export type Grade = 1 | 2 | 3 | 4;

/** A spaced-repetition card. Times are epoch milliseconds; `s` (stability) and `ivl` are in days. */
export interface Card {
  /** `<wordId>:<dir>` */
  id: string;
  wordId: string;
  dir: CardDir;
  state: CardState;
  /** Learning step: 0 or 1. */
  step: number;
  /** FSRS stability in days: how long until recall probability falls to 90%. */
  s: number;
  /** FSRS difficulty, 1 (easy) to 10 (hard). */
  d: number;
  due: number;
  reps: number;
  lapses: number;
  last: number;
  created: number;
  /** Current review interval in days (review cards only). */
  ivl?: number;
}

/** Totals for one calendar day, keyed by `YYYY-MM-DD` in `Progress.history`. */
export interface DayLog {
  xp: number;
  reviews: number;
  newCards: number;
  minutes: number;
  /** Listening sessions finished. */
  listening?: number;
  /** Mistakes answered in the mistakes review. */
  fixes?: number;
  /** Grammar lessons, stories and dialogues finished for the first time. */
  lessons?: number;
}

/** Where a mistake was made. */
export type MistakeSource = 'grammar' | 'chat' | 'listening';

/**
 * Something the learner got wrong, kept so it can be practised until it sticks.
 * The same mistake made again (same `id`) bumps `count` instead of adding a duplicate.
 */
export interface Mistake {
  /** `<source>:<correct Korean>`. */
  id: string;
  source: MistakeSource;
  /** What the learner said, typed or picked. */
  wrong: string;
  /** The correct Korean. */
  right: string;
  /** English meaning or the explanation of the error. */
  note: string;
  created: number;
  /** Last time it was made or practised. */
  last: number;
  /** How many times it was made. */
  count: number;
  /** Correct answers in a row in the mistakes review; two in a row resolve it. */
  streak: number;
  resolved: boolean;
}

export type Level = 'beginner' | 'elementary' | 'intermediate';
export type Theme = 'light' | 'dark' | 'auto';
export type RolePlayMode = 'choose' | 'type' | 'speak';

export interface Settings {
  newPerDay: number;
  dailyGoal: number;
  romanization: boolean;
  autoplay: boolean;
  /** Korean → English cards play audio instead of showing the word. */
  listening: boolean;
  /** English → Korean cards ask the learner to type the answer. */
  typeProduction: boolean;
  /** Speech rate for text-to-speech, 0.5–1.3. */
  rate: number;
  /** Preferred voice name; empty means "best available". */
  voice: string;
  level: Level;
  theme: Theme;
  /** Korean input: map Latin keys to jamo (2-beolsik). Off when the learner has an OS Korean keyboard. */
  hangulMode: boolean;
  showKbd: boolean;
  rpMode: RolePlayMode;
  rpHints: boolean;
  aiHints: boolean;
}

/** The whole progress document. This exact shape is what `/api/progress` stores. */
export interface Progress {
  version: 1;
  cards: Record<string, Card>;
  xp: number;
  streak: { count: number; last: string | null; best: number };
  history: Record<string, DayLog>;
  settings: Settings;
  done: {
    grammar: Record<string, boolean>;
    stories: Record<string, boolean>;
    dialogues: Record<string, boolean>;
    hangul: Record<string, boolean>;
  };
  custom: { words: Word[]; stories: Story[] };
  mistakes: Mistake[];
  /** When set, new cards come from this unit first. */
  unitFocus: string | null;
  welcomed?: boolean;
}

// ───────────────────────── AI ─────────────────────────

export interface Phrase {
  ko: string;
  en: string;
}

/** A turn of the AI conversation as sent to the server. Assistant turns carry the model's earlier JSON reply. */
export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatReply {
  reply: string;
  reply_en: string;
  correction: { corrected: string; explanation: string } | null;
  suggestions: Phrase[];
  new_words: Phrase[];
}

export interface AiStatus {
  enabled: boolean;
  model: string;
}
