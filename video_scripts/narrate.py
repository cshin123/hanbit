import json, wave, subprocess, os
import numpy as np
from kokoro_tts import say
LINES = {
 'TITLE': "Welcome to Hanbit, your complete Korean learning system. Here's a quick tour.",
 'Getting started': "To start, double-click index dot H T M L in your Korean learning folder. It opens in your browser, works offline, and saves your progress automatically.",
 'First launch': "The first time, a welcome screen explains the routine. If you can already read Hangul, skip straight to studying.",
 'Home dashboard': "This is your home dashboard. Your daily X P goal, your streak, and how many words you've learned.",
 'Up next': "The green bar always shows your best next step. If you don't want to think, just click it.",
 'Study cards & progress': "Here are the cards due today, a two week review forecast, and your activity history.",
 'Learning path': "Below is the learning path. Nine themed units, each with words, grammar, a role play, and a story.",
 'Hangul — the alphabet': "New to Korean? Start with Hangul, the alphabet. Tap any letter to hear its sound.",
 'Syllable builder': "Korean is written in blocks. Pick a consonant, a vowel, and an optional final consonant, and watch the syllable form.",
 'Quizzes': "Then test yourself by sight and by sound. Score eighty percent to complete a section.",
 'Study cards — learning a new word': "Study cards are the heart of the system. New words are taught first. Listen, read the example, and say it into the microphone for a pronunciation score.",
 'Reviews': "Later, the word comes back as a test. Recall the meaning, then press space to reveal.",
 'Grade yourself honestly': "Grade yourself honestly. Again, hard, good, or easy. The scheduler brings each word back right before you would forget it.",
 'English → Korean: type it': "Once you know a word, a reverse card unlocks, where you type the Korean yourself.",
 'Typing Korean': "No Korean keyboard? No problem. Your normal keys type Korean letters, and they snap together into syllables as you type.",
 'Instant feedback': "You get instant feedback and a suggested grade. Press space to continue.",
 'Stories': "Next, stories. Eight graded stories, plus A I stories built from the words you already know.",
 'Tap any word': "Tap any word to see its meaning, hear it, and add it to your study cards.",
 'Listen & shadow': "Click a sentence to peek at the translation, or use the microphone to repeat it and get a score.",
 'Read aloud': "Press read aloud to hear the whole story, with each sentence highlighted.",
 'Check your understanding': "Finish with a few comprehension questions.",
 'Conversations': "Now, conversations. Role plays of real situations, like a cafe, a taxi, or a pharmacy.",
 'Choose your reply': "Pick what you would say. A wrong answer is not punished. You get a short explanation, and try again.",
 'Level up: Type mode': "When you're ready, switch to type mode, and write your reply in Korean yourself.",
 'Then: Speak mode': "Finally, try speak mode, and say your reply out loud. That's real conversation practice.",
 '✨ AI conversation partner (optional)': "For open ended practice, there is an optional A I conversation partner, using your own Anthropic A P I key.",
 'Talk naturally': "Pick a scenario and just talk. Here, we make a common mistake on purpose.",
 'Gentle corrections': "Your partner replies in character, shows you a better way to say it, suggests what to say next, and offers new words to save.",
 'Grammar': "The grammar section has seventeen short lessons, in learning order.",
 'Learn → practise': "Each lesson gives a clear rule, examples with audio, and a quick quiz.",
 'Words': "In words, browse your whole vocabulary, see when each word is due, and add your own.",
 'Settings': "And in settings, choose your daily pace, the voice and speed, add your A P I key, and back up your progress.",
 'OUTRO': "Your daily routine. Study your cards, read a story or do a grammar lesson, then have a conversation. A little every day. Good luck!",
}
F = json.load(open('frames.json')); M = json.load(open('marks.json'))
os.makedirs('vo', exist_ok=True)
SR = 24000
clips = []
for i, (scene, idx, key) in enumerate(M):
    path = f'vo/{i:02d}.wav'
    say(LINES[key], path, 'af_heart')
    with wave.open(path) as w:
        assert w.getframerate() == SR
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32)
    clips.append(a)
# fit segments
LEAD, TAIL = 0.25, 0.45
for i, (scene, idx, key) in enumerate(M):
    fr = F[scene]
    end = M[i+1][1] if i+1 < len(M) and M[i+1][0] == scene else len(fr)
    seg = sum(d for _, d in fr[idx:end])
    need = len(clips[i]) / SR + LEAD + TAIL
    if need > seg:
        j = max(range(idx, end), key=lambda k: fr[k][1])
        fr[j][1] += need - seg
# timeline
starts, t = {}, 0.0
for scene, fr in F.items():
    starts[scene] = t; t += sum(max(d, 1/30) for _, d in fr)
total = t
audio = np.zeros(int((total + 1) * SR), np.float32)
for i, (scene, idx, key) in enumerate(M):
    at = starts[scene] + sum(max(d, 1/30) for _, d in F[scene][:idx]) + LEAD
    s = int(at * SR); audio[s:s+len(clips[i])] += clips[i]
audio = np.clip(audio, -32767, 32767).astype(np.int16)
with wave.open('vo/voice.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(audio.tobytes())
json.dump(F, open('frames_vo.json', 'w'))
print('total', round(total, 1))
