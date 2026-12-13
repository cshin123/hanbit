# Hanbit 한빛 — Korean learning system

A complete, interactive Korean study app that runs in your browser. No installs needed. It works offline, and your progress is saved automatically.

## Start

- **Easiest:** double-click `index.html` (it opens in your browser).
- **Better (if you have Python):** double-click `start.bat`. It serves the app at `http://localhost:8765`, which makes microphone permission stick between sessions.

Use **Chrome or Microsoft Edge**: they have the best Korean voices and the only working speech recognition. Edge's "Microsoft … Online (Natural)" Korean voices sound especially good.

> Progress is stored per browser *and* per address: `file://…/index.html` and `http://localhost:8765` keep separate progress. Pick one and stick with it, or move between them with **Settings → Export / Import backup**.

## What's inside

| Section | What it does |
|---|---|
| 🏠 **Home** | Daily XP goal, streak, "Up next" suggestion, review forecast, activity heatmap, and a 9-unit learning path. |
| 🃏 **Study** | Spaced-repetition flashcards using the **FSRS** algorithm (the modern scheduler used by Anki). New words are *taught first*, then tested. Once you know a word Korean → English, an **English → Korean** card unlocks where you *type* the answer. You can also say each word and get a pronunciation score. |
| 🔤 **Hangul** | Every letter with audio, an interactive syllable-block builder, final consonants (받침) and sound linking, quizzes for seeing and hearing letters, and reading practice. |
| 📖 **Stories** | 8 graded stories. Tap **any word** for its meaning and add it to your cards. Includes read-aloud with highlighting, a speed control, sentence-by-sentence shadowing with the mic, and comprehension questions. With an API key, the AI writes new stories that reuse *your* known words. |
| 💬 **Talk** | 8 branching role-plays (café, taxi, pharmacy, hotel…). Progress from **Choose** → **Type** → **Speak** your replies. Unnatural answers get a friendly explanation. There's also an **AI conversation partner** (optional) that corrects you, suggests replies and teaches new words. |
| 📐 **Grammar** | 17 core grammar lessons with audio examples and quizzes. |
| 📚 **Words** | Browse all ~250 words by unit and status, see each card's schedule, and add your own words. |

## Typing Korean without a Korean keyboard

Every Korean text box has a **한** button. When it's on (red), your normal keys type Korean using the standard 2-beolsik layout: `r`=ㄱ `s`=ㄴ `e`=ㄷ `k`=ㅏ `j`=ㅓ `h`=ㅗ … For example, `dkssudgktpdy` → 안녕하세요. Hold Shift for ㄲ ㄸ ㅃ ㅆ ㅉ ㅒ ㅖ. Press **⌨️** to show an on-screen keyboard with the labels. If you already use a Korean keyboard (IME), switch 한 off.

## Keyboard shortcuts (Study)

`Space` reveals the answer or picks the suggested grade · `1` `2` `3` `4` = Again / Hard / Good / Easy · `R` replays the audio

## AI features (optional)

Settings → paste an Anthropic API key (from console.anthropic.com) → **Test connection**. This unlocks:

- the AI conversation partner, in 7 scenarios or your own
- AI-generated graded stories
- ✨ sentence breakdowns in stories
- extra grammar examples

The key stays in your browser's local storage and is sent only to `api.anthropic.com`. Usage is billed to your Anthropic account. The default model is `claude-sonnet-5-5`; change it to `claude-haiku-5-5` for cheaper, faster chats.

## A daily routine that works

1. **Study cards** (10–15 min): clear all reviews and learn 10 new words.
2. **One "input" activity**: a story or a grammar lesson from your current unit.
3. **One "output" activity**: a role-play (try Type or Speak mode) or 5 minutes with the AI partner.

## Adding content

All content is plain JavaScript in `data/`:

- `vocab.js`: one word per line, `Korean|English|Example|Example translation`, grouped by unit.
- `grammar.js`, `stories.js`, `dialogues.js`: follow the existing entries. Every story word needs a gloss line `word=meaning`.

## Files

```
index.html          app entry point
start.bat           optional local server launcher (Windows)
css/style.css       styling (light & dark themes)
data/               vocabulary, Hangul, grammar, stories, dialogues
js/core.js          storage, FSRS scheduler, Hangul engine (compose/decompose/romanize), speech
js/ui.js            shared components (Korean input, keyboard, word popups, pronunciation scoring)
js/ai.js            optional Claude API features
js/views/*.js       one file per screen
js/app.js           navigation
```
