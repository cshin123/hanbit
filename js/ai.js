/* Optional AI features (conversation partner, story generator, explanations).
   Uses the user's own Anthropic API key, stored only in this browser. */
(function (K) {
  'use strict';
  const LEVELS = {
    beginner: 'absolute beginner (knows Hangul and ~100 basic words; use very short sentences, 해요체, present tense mostly)',
    elementary: 'elementary (TOPIK 1–2; short sentences, 해요체, common grammar like -고 싶어요, -았/었어요, -(으)ㄹ 거예요, -아서/어서)',
    intermediate: 'intermediate (TOPIK 3–4; natural 해요체 with connective endings, some idioms)'
  };

  const AI = (K.AI = {
    LEVELS,
    hasKey() { return !!(K.Store.s.apiKey || '').trim(); },
    async call(system, messages, maxTokens) {
      const key = (K.Store.s.apiKey || '').trim();
      if (!key) throw new Error('Add your Anthropic API key in Settings to use AI features.');
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({ model: K.Store.s.model || 'claude-sonnet-5-5', max_tokens: maxTokens || 1200, system, messages })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data.error && data.error.message) || 'API error ' + res.status);
      return (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
    },
    parseJSON(text) {
      const a = text.indexOf('{'), b = text.lastIndexOf('}');
      if (a < 0 || b < 0) throw new Error('The AI reply was not in the expected format. Try again.');
      return JSON.parse(text.slice(a, b + 1));
    },
    knownWords(limit) {
      const cards = K.Store.data.cards;
      return K.Words.all().filter((w) => cards[w.id + ':rec'] && cards[w.id + ':rec'].state !== 'new').slice(-(limit || 150)).map((w) => w.ko);
    },

    // ── Conversation partner ──
    async chat(history, scenario, level) {
      const known = AI.knownWords(120);
      const system = `You are a warm, encouraging Korean conversation partner for an English-speaking learner.
Learner level: ${LEVELS[level] || LEVELS.beginner}.
Scenario: ${scenario}
Words the learner has studied (prefer these): ${known.join(', ') || '(very few yet)'}.

Rules:
- Stay in character for the scenario and keep the conversation moving with a question or prompt.
- Reply in natural Korean suited to the level: 1–3 short sentences. Use 해요체 unless the scenario demands otherwise.
- Check the learner's LAST message. If it has a mistake or sounds unnatural, give a corrected version and a one-sentence explanation in English. If it was in English, show how to say it in Korean. If it is fine, correction is null.
- Offer 3 short replies the learner could say next, at their level.
- List up to 3 useful words from YOUR reply that a learner at this level may not know.
Respond with ONLY a JSON object, no markdown:
{"reply":"…Korean…","reply_en":"…English translation…","correction":null or {"corrected":"…","explanation":"…"},"suggestions":[{"ko":"…","en":"…"}],"new_words":[{"ko":"dictionary form","en":"meaning"}]}`;
      const messages = history.length ? history : [{ role: 'user', content: '(The learner has just joined. Open the conversation for this scenario.)' }];
      const text = await AI.call(system, messages, 900);
      return AI.parseJSON(text);
    },

    // ── Story generator ──
    async story(level, topic) {
      const known = AI.knownWords(200);
      const system = `You write short graded reading stories in Korean for English-speaking learners. Accuracy of the Korean and of the glosses is essential.`;
      const prompt = `Write an original short story in Korean.
Level: ${LEVELS[level] || LEVELS.beginner}
Topic: ${topic || 'everyday life in Korea'}
Length: 8–12 sentences. Reuse these known words where natural: ${known.join(', ') || '(beginner basics)'}.
Gloss EVERY space-separated word exactly as it appears in the sentences (without punctuation), with its meaning and a short breakdown of particles/endings.
Write 3 multiple-choice comprehension questions in English.
Return ONLY JSON:
{"title":"Korean title","titleEn":"English title","emoji":"one emoji","sentences":[["Korean sentence.","English translation."]],"gloss":{"word":"meaning (breakdown)"},"questions":[{"q":"…","opts":["…","…","…"],"a":0}]}`;
      const text = await AI.call(system, [{ role: 'user', content: prompt }], 3500);
      const st = AI.parseJSON(text);
      st.id = 'ai-' + K.U.uid();
      st.level = level === 'intermediate' ? 3 : level === 'elementary' ? 2 : 1;
      st.unit = 'ai';
      st.generated = Date.now();
      st.topic = topic;
      if (st.gloss && typeof st.gloss === 'object') st.gloss = Object.keys(st.gloss).map((k) => k + '=' + st.gloss[k]).join('\n');
      return st;
    },

    // ── Explain a sentence or grammar point ──
    async explain(sentence, context) {
      const system = 'You are a concise, accurate Korean teacher. Explain for an English-speaking learner. Use short markdown-free plain text with line breaks. No more than 140 words.';
      const prompt = `Break down this Korean ${context || 'sentence'} word by word (meaning, particles, verb endings), then note any grammar pattern worth remembering:\n\n${sentence}`;
      return AI.call(system, [{ role: 'user', content: prompt }], 600);
    },
    async moreExamples(grammarTitle, pattern) {
      const system = 'You are an accurate Korean teacher. Return ONLY JSON.';
      const prompt = `Give 5 new, natural example sentences for the Korean grammar point "${grammarTitle}" (${pattern}) at beginner-to-elementary level, each with an English translation. JSON: {"examples":[["Korean","English"]]}`;
      return AI.parseJSON(await AI.call(system, [{ role: 'user', content: prompt }], 700)).examples || [];
    },
    async test() { return AI.call('Reply with exactly: 연결됐어요!', [{ role: 'user', content: 'ping' }], 20); }
  });
})(window.K);
