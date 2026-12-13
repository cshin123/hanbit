(function (K) {
  'use strict';
  const { U, Store, UI, Speech, Hangul } = K;
  K.Views = K.Views || {};

  const SCENARIOS = [
    { id: 'free', icon: '☕', title: 'Get to know someone', desc: 'Casual chat with 민지, a friendly 25-year-old in Seoul.', prompt: 'You are 민지, a friendly 25-year-old Korean office worker living in Seoul, chatting with the learner to get to know them. Ask about their life, hobbies and why they study Korean.' },
    { id: 'cafe', icon: '🧋', title: 'Order at a café', desc: 'You\'re the customer; the AI is the barista.', prompt: 'You are a barista at a busy café in Seoul. The learner is a customer. Take their order, ask about size, temperature, for-here/to-go, and payment. Use polite service language (드릴까요, -(으)세요).' },
    { id: 'friend', icon: '🎓', title: 'Meet a classmate', desc: 'First day as an exchange student.', prompt: 'You are 준호, a Korean university student. The learner is a new exchange student you just met in class. Introduce yourself and ask friendly questions.' },
    { id: 'directions', icon: '🗺️', title: 'Ask for directions', desc: 'You\'re a tourist; the AI is a local.', prompt: 'You are a kind local in Seoul. The learner is a tourist who needs directions and recommendations (places, food, transport). Give simple directions with 쭉 가세요, 오른쪽/왼쪽, 지하철 lines.' },
    { id: 'restaurant', icon: '🍖', title: 'Korean BBQ restaurant', desc: 'Order food, ask about spice, pay the bill.', prompt: 'You are a server at a Korean BBQ restaurant. The learner is a customer. Seat them, take orders, answer questions about the menu and spiciness, bring the bill.' },
    { id: 'weekend', icon: '🎉', title: 'Weekend plans', desc: 'Talk about last weekend and make plans.', prompt: 'You are the learner\'s Korean friend 수진. Ask what they did last weekend (past tense) and make plans for this weekend together (future tense, -(으)ㄹ까요?).' },
    { id: 'shopping', icon: '🛍️', title: 'Clothes shopping', desc: 'Sizes, colours, prices, and a discount?', prompt: 'You are a shop assistant at a clothing store in Myeongdong. Help the learner find clothes: size, colour, trying on, price, and payment.' },
    { id: 'custom', icon: '✏️', title: 'Your own scenario', desc: 'Describe any situation you want to practise.', prompt: '' }
  ];

  // ───────── scripted role-play ─────────
  function rolePlay(el, id) {
    const d = KDATA.dialogues.find((x) => x.id === id);
    if (!d) { el.innerHTML = '<p>Dialogue not found.</p>'; return; }
    const R = { node: 'start', log: [], mode: Store.s.rpMode || 'choose', hints: Store.s.rpHints !== false, finished: false };

    el.innerHTML = `<a href="#/talk" class="btn ghost small">← Conversations</a>
      <div class="rp-head"><span class="st-emoji big">${d.emoji}</span><div><h1 class="ko">${U.esc(d.title)}</h1><p class="muted">${U.esc(d.titleEn)} · with ${U.esc(d.npc)}</p></div></div>
      <div class="scene">🎬 ${U.esc(d.setting)}</div>
      <div class="toolbar">
        <div class="seg" data-mode>${[['choose', '👆 Choose'], ['type', '⌨️ Type'], ['speak', '🎤 Speak']].filter((m) => m[0] !== 'speak' || Speech.canListen).map((m) => `<button data-m="${m[0]}" class="${R.mode === m[0] ? 'on' : ''}">${m[1]}</button>`).join('')}</div>
        <label class="small"><input type="checkbox" data-hints ${R.hints ? 'checked' : ''}> Show English hints</label>
      </div>
      <div class="chat" data-chat></div>
      <div class="reply" data-reply></div>`;
    const chat = UI.$('[data-chat]', el), reply = UI.$('[data-reply]', el);

    const bubble = (m) => {
      if (m.who === 'fb') return `<div class="fb-bubble">💡 ${U.esc(m.text)}</div>`;
      const mine = m.who === 'me';
      return `<div class="msg ${mine ? 'me' : 'them'} ${m.bad ? 'bad' : ''}">
        ${mine ? '' : `<div class="who">${U.esc(d.npc.split(' ')[0])}</div>`}
        <div class="bubble"><div class="b-ko">${UI.tokens(m.ko)}</div>
        <div class="b-en ${mine || R.hints ? '' : 'hidden'}">${U.esc(m.en)}</div>
        <div class="b-tools">${UI.spk(m.ko)}${mine ? '' : UI.mic(m.ko)}${!mine && !R.hints ? '<button class="link small" data-reveal>EN</button>' : ''}</div></div></div>`;
    };
    const drawChat = () => {
      chat.innerHTML = R.log.map(bubble).join('');
      chat.scrollTop = chat.scrollHeight;
      const last = chat.lastElementChild; if (last) last.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    chat.addEventListener('click', (e) => {
      const rv = e.target.closest('[data-reveal]');
      if (rv) { rv.closest('.bubble').querySelector('.b-en').classList.remove('hidden'); rv.remove(); return; }
      const tok = e.target.closest('.tok');
      if (tok) { const w = U.unattr(tok.dataset.tok); const f = UI.lookupWord(w); UI.gloss(tok, w, f && f.meaning, { base: f && f.base, sentence: tok.closest('.b-ko').textContent }); }
    });

    const npcSay = (nodeId) => {
      const n = d.nodes[nodeId];
      R.log.push({ who: 'npc', ko: n.ko.replace(/^\(.*?\)\s*/, ''), en: n.en });
      drawChat();
      Speech.speak(n.ko.replace(/^\(.*?\)\s*/, ''));
      drawReply();
    };

    const choose = (c, said, score) => {
      R.log.push({ who: 'me', ko: c.ko, en: c.en, bad: !!c.bad });
      if (said && score < 0.97 && !c.bad) R.log.push({ who: 'fb', text: 'Accepted! You ' + (R.mode === 'speak' ? 'said' : 'typed') + ' “' + said + '” — compare it with the exact form above.' });
      Speech.speak(c.ko);
      if (c.bad) { R.log.push({ who: 'fb', text: c.bad }); drawChat(); drawReply(); return; }
      Store.addXP(2);
      drawChat();
      const n = c.next && d.nodes[c.next];
      if (c.next === 'END' || !n) return finish();
      R.node = c.next;
      reply.innerHTML = '<div class="typing"><i></i><i></i><i></i></div>';
      setTimeout(() => { npcSay(c.next); if (!d.nodes[c.next].choices.length) finish(); }, 700);
    };

    const matchBest = (texts) => {
      const ch = d.nodes[R.node].choices;
      let best = null, score = 0;
      texts.forEach((t) => ch.forEach((c) => { const s = Hangul.similarity(t, c.ko); if (s > score) { score = s; best = c; } }));
      return { best, score };
    };

    const drawReply = () => {
      if (R.finished) return;
      const n = d.nodes[R.node];
      if (!n.choices.length) return;
      const ch = n.choices;
      if (R.mode === 'choose') {
        reply.innerHTML = `<p class="muted small">Choose your reply:</p><div class="choices">${ch.map((c, i) => `
          <button class="choice" data-c="${i}"><span class="ko">${U.esc(c.ko)}</span>${R.hints ? `<small>${U.esc(c.en)}</small>` : ''}</button>`).join('')}</div>`;
        UI.$$('[data-c]', reply).forEach((b) => (b.onclick = () => choose(ch[+b.dataset.c])));
        return;
      }
      const prompts = `<p class="muted small">Say one of these in Korean:</p><ul class="prompts">${ch.map((c) => `<li>“${U.esc(c.en)}” <span class="peek hidden ko">${U.esc(c.ko)}</span></li>`).join('')}</ul>
        <button class="link small" data-peek>👀 Peek at the Korean</button>`;
      if (R.mode === 'type') {
        reply.innerHTML = prompts + UI.kinput({ placeholder: 'Type your reply in Korean…', send: 'Send' }) + '<div class="rp-fb"></div>';
        const input = UI.bindKinput(reply, {
          onEnter: (v) => {
            if (!v.trim()) return;
            const { best, score } = matchBest([v]);
            if (best && score >= 0.8) choose(best, v, score);
            else UI.$('.rp-fb', reply).innerHTML = best && score >= 0.5 ? `Close! Did you mean <b class="ko">${U.esc(best.ko)}</b>? <button class="btn small" data-use>Use it</button>` : 'Hmm, that doesn\'t match any reply. Try again or peek at the Korean.';
            const use = UI.$('[data-use]', reply); if (use) use.onclick = () => choose(best);
          }
        });
        setTimeout(() => input.focus(), 50);
      } else {
        reply.innerHTML = prompts + `<div class="center"><button class="btn primary big-mic" data-listen>🎤 Tap and speak</button></div><div class="rp-fb center"></div>`;
        UI.$('[data-listen]', reply).onclick = async (e) => {
          const b = e.currentTarget; b.classList.add('listening'); b.textContent = 'Listening…';
          try {
            const alts = await Speech.listen();
            const { best, score } = matchBest(alts);
            if (best && score >= 0.65) choose(best, alts[0], Hangul.similarity(alts[0], best.ko));
            else UI.$('.rp-fb', reply).innerHTML = `Heard “<b>${U.esc(alts[0])}</b>” — ${best && score > 0.4 ? `closest is <span class="ko">${U.esc(best.ko)}</span> ${UI.spk(best.ko)}. Try again!` : 'try again.'}`;
          } catch (err) { UI.$('.rp-fb', reply).innerHTML = `<span class="bad-text">${U.esc(err.message)}</span>`; }
          b.classList.remove('listening'); b.textContent = '🎤 Tap and speak';
        };
      }
      UI.$('[data-peek]', reply).onclick = () => UI.$$('.peek', reply).forEach((p) => p.classList.toggle('hidden'));
    };

    const finish = () => {
      R.finished = true;
      const first = !Store.data.done.dialogues[d.id];
      if (first) { Store.data.done.dialogues[d.id] = true; Store.addXP(15); }
      Store.save();
      const phrases = R.log.filter((m) => m.who === 'me' && !m.bad);
      reply.innerHTML = `<div class="card center finish">
        <div class="done-emoji">🎉</div><h3>대화 완료! Conversation complete${first ? ' · +15 XP' : ''}</h3>
        <p class="muted">Try it again in ${R.mode === 'choose' ? '⌨️ Type or 🎤 Speak mode for a real challenge' : 'another mode, or take a different path'}.</p>
        <div class="actions center">
          <button class="btn" data-addphr>+ Add my ${phrases.length} phrases to study cards</button>
          <button class="btn" data-again>↻ Replay</button>
          <a class="btn primary" href="#/talk">More conversations</a>
        </div></div>`;
      UI.$('[data-again]', reply).onclick = () => rolePlay(el, id);
      UI.$('[data-addphr]', reply).onclick = (e) => {
        let n = 0;
        phrases.forEach((p) => {
          const w = K.Words.addCustom(p.ko, p.en, '', '', 'dialogue: ' + d.titleEn);
          if (w && !Store.data.cards[w.id + ':rec']) { const c = K.SRS.newCard(w.id, 'rec'); c.created = 0; Store.data.cards[c.id] = c; n++; }
        });
        Store.save();
        e.target.outerHTML = `<span class="pill ok">Added ${n} new phrase${n === 1 ? '' : 's'} ✓</span>`;
      };
    };

    UI.$$('[data-m]', el).forEach((b) => (b.onclick = () => {
      R.mode = b.dataset.m; Store.s.rpMode = R.mode; Store.save();
      UI.$$('[data-m]', el).forEach((x) => x.classList.toggle('on', x === b)); drawReply();
    }));
    UI.$('[data-hints]', el).onchange = (e) => { R.hints = e.target.checked; Store.s.rpHints = R.hints; Store.save(); drawChat(); drawReply(); };
    npcSay('start');
  }

  // ───────── AI conversation partner ─────────
  const AIS = { session: null };
  function aiPartner(el) {
    if (!K.AI.hasKey()) {
      el.innerHTML = `<a href="#/talk" class="btn ghost small">← Conversations</a><h1>✨ AI conversation partner</h1>
        <div class="card"><p>Have open-ended conversations in Korean with an AI partner who adapts to your level, corrects your mistakes gently, suggests replies, and teaches you new words.</p>
        <p>This uses your own <b>Anthropic API key</b> (stored only in this browser). Get one at console.anthropic.com, then add it in Settings.</p>
        <a class="btn primary" href="#/settings">Go to Settings →</a></div>`;
      return;
    }
    if (!AIS.session) return aiSetup(el);
    aiChat(el);
  }

  function aiSetup(el) {
    el.innerHTML = `<a href="#/talk" class="btn ghost small">← Conversations</a><h1>✨ AI conversation partner</h1>
      <p class="lead">Pick a situation. Your partner speaks at your level, corrects you, and suggests what to say next.</p>
      <div class="toolbar"><label>Level <select data-level>${Object.keys(K.AI.LEVELS).map((k) => `<option value="${k}">${k[0].toUpperCase() + k.slice(1)}</option>`).join('')}</select></label></div>
      <div class="scenario-grid">${SCENARIOS.map((s) => `<button class="tile scen" data-s="${s.id}"><span>${s.icon}</span><b>${s.title}</b><small>${s.desc}</small></button>`).join('')}</div>
      <div class="custom-scn hidden"><textarea class="inp" rows="3" placeholder="e.g. I'm returning a broken phone to a shop in Seoul. You are the shop clerk."></textarea><button class="btn primary" data-startcustom>Start</button></div>`;
    UI.$('[data-level]', el).value = Store.s.level || 'beginner';
    UI.$('[data-level]', el).onchange = (e) => { Store.s.level = e.target.value; Store.save(); };
    const start = (scn, prompt) => { AIS.session = { scn, prompt, level: Store.s.level || 'beginner', history: [], log: [] }; aiChat(el, true); };
    UI.$$('[data-s]', el).forEach((b) => (b.onclick = () => {
      const s = SCENARIOS.find((x) => x.id === b.dataset.s);
      if (s.id === 'custom') { UI.$('.custom-scn', el).classList.remove('hidden'); UI.$('textarea', el).focus(); return; }
      start(s, s.prompt);
    }));
    UI.$('[data-startcustom]', el).onclick = () => {
      const t = UI.$('textarea', el).value.trim(); if (!t) return;
      start(SCENARIOS.find((x) => x.id === 'custom'), t);
    };
  }

  function aiChat(el, opening) {
    const S = AIS.session;
    el.innerHTML = `<div class="rp-top"><a href="#/talk" class="btn ghost small">← Conversations</a><button class="btn ghost small" data-new>New conversation</button></div>
      <div class="rp-head"><span class="st-emoji big">${S.scn.icon}</span><div><h1>${U.esc(S.scn.title)}</h1><p class="muted">${U.esc(S.scn.id === 'custom' ? S.prompt : S.scn.desc)} · ${S.level}</p></div></div>
      <div class="toolbar"><label class="small"><input type="checkbox" data-hints ${Store.s.aiHints !== false ? 'checked' : ''}> Show translations</label><span class="muted small">Tip: write in English if you're stuck — your partner will show you how to say it.</span></div>
      <div class="chat ai" data-chat></div>
      <div class="suggest" data-sugg></div>
      <div class="reply" data-reply>${UI.kinput({ placeholder: 'Reply in Korean (or English if stuck)…', send: 'Send', mic: true })}</div>`;
    const chat = UI.$('[data-chat]', el), sugg = UI.$('[data-sugg]', el);
    const hints = () => Store.s.aiHints !== false;

    const draw = () => {
      chat.innerHTML = S.log.map((m) => {
        if (m.who === 'me') return `<div class="msg me"><div class="bubble"><div class="b-ko">${U.esc(m.text)}</div>${UI.spk(Hangul.hasHangul(m.text) ? m.text : '')}</div>
          ${m.correction ? `<div class="correction"><b>✏️ Better:</b> <span class="ko">${U.esc(m.correction.corrected)}</span> ${UI.spk(m.correction.corrected)}<div class="muted small">${U.esc(m.correction.explanation || '')}</div></div>` : ''}</div>`;
        if (m.who === 'err') return `<div class="fb-bubble bad">⚠️ ${U.esc(m.text)}</div>`;
        return `<div class="msg them"><div class="bubble"><div class="b-ko">${UI.tokens(m.reply || '')}</div>
          <div class="b-en ${hints() ? '' : 'hidden'}">${U.esc(m.reply_en || '')}</div>
          <div class="b-tools">${UI.spk(m.reply)}${UI.mic(m.reply)}${hints() ? '' : '<button class="link small" data-reveal>EN</button>'}</div>
          ${m.new_words && m.new_words.length ? `<div class="nw">${m.new_words.map((w) => `<button class="chip" data-addw="${U.attr(w.ko)}" data-en="${U.attr(w.en)}" title="Add to study cards">+ ${U.esc(w.ko)} · ${U.esc(w.en)}</button>`).join('')}</div>` : ''}
        </div></div>`;
      }).join('');
      const last = S.log[S.log.length - 1];
      sugg.innerHTML = last && last.suggestions ? `<span class="muted small">Ideas:</span> ${last.suggestions.map((s) => `<button class="chip sg" data-sg="${U.attr(s.ko)}" title="${U.esc(s.en)}">${U.esc(s.ko)}${hints() ? ` <small>${U.esc(s.en)}</small>` : ''}</button>`).join('')}` : '';
      chat.scrollTop = chat.scrollHeight;
    };

    const ask = async () => {
      chat.insertAdjacentHTML('beforeend', '<div class="msg them pending"><div class="typing"><i></i><i></i><i></i></div></div>');
      chat.scrollTop = chat.scrollHeight;
      try {
        const r = await K.AI.chat(S.history.length ? S.history : [], S.prompt, S.level);
        if (!S.history.length) S.history.push({ role: 'user', content: '(The learner has just joined. Open the conversation for this scenario.)' });
        S.history.push({ role: 'assistant', content: JSON.stringify({ reply: r.reply, reply_en: r.reply_en }) });
        const lastMe = [...S.log].reverse().find((m) => m.who === 'me');
        if (lastMe && r.correction && r.correction.corrected) lastMe.correction = r.correction;
        S.log.push(Object.assign({ who: 'ai' }, r));
        draw();
        Speech.speak(r.reply);
      } catch (err) {
        S.log.push({ who: 'err', text: err.message });
        draw();
      }
    };

    const send = (text, input) => {
      text = (text || '').trim(); if (!text) return;
      if (!S.history.length) S.history.push({ role: 'user', content: '(The learner has just joined. Open the conversation for this scenario.)' }, { role: 'assistant', content: '{}' });
      S.history.push({ role: 'user', content: text });
      S.log.push({ who: 'me', text });
      if (input) input.value = '';
      Store.addXP(2);
      draw();
      ask();
    };

    const input = UI.bindKinput(UI.$('[data-reply]', el), { onEnter: (v, i) => send(v, i) });
    chat.addEventListener('click', (e) => {
      const rv = e.target.closest('[data-reveal]');
      if (rv) { rv.closest('.bubble').querySelector('.b-en').classList.remove('hidden'); rv.remove(); return; }
      const aw = e.target.closest('[data-addw]');
      if (aw) {
        const w = K.Words.addCustom(U.unattr(aw.dataset.addw), U.unattr(aw.dataset.en), '', '', 'AI chat');
        if (w && !Store.data.cards[w.id + ':rec']) { const c = K.SRS.newCard(w.id, 'rec'); c.created = 0; Store.data.cards[c.id] = c; Store.save(); }
        aw.classList.add('done'); aw.textContent = '✓ ' + U.unattr(aw.dataset.addw);
        return;
      }
      const tok = e.target.closest('.tok');
      if (tok) { const w = U.unattr(tok.dataset.tok); const f = UI.lookupWord(w); UI.gloss(tok, w, f && f.meaning, { base: f && f.base, sentence: tok.closest('.b-ko').textContent }); }
    });
    sugg.addEventListener('click', (e) => {
      const b = e.target.closest('[data-sg]'); if (!b) return;
      input.value = U.unattr(b.dataset.sg); input.focus();
    });
    UI.$('[data-hints]', el).onchange = (e) => { Store.s.aiHints = e.target.checked; Store.save(); draw(); };
    UI.$('[data-new]', el).onclick = () => { AIS.session = null; aiSetup(el); };
    draw();
    if (opening || !S.log.length) ask();
    setTimeout(() => input.focus(), 50);
  }

  K.Views.talk = {
    render(el, id) {
      if (id === 'ai') return aiPartner(el);
      if (id) return rolePlay(el, id);
      el.innerHTML = `<h1>Conversations <span class="ko muted">대화</span></h1>
        <a class="ai-banner" href="#/talk/ai"><span>✨</span><div><b>AI conversation partner</b><small>Open-ended practice that adapts to you — with corrections and suggested replies${K.AI.hasKey() ? '' : ' (needs an API key)'}</small></div><span class="ns-go">→</span></a>
        <h2>Role-plays</h2>
        <p class="lead">Real situations with branching paths. Start by choosing replies, then level up: <b>type</b> them, then <b>say</b> them out loud.</p>
        <div class="story-grid">${KDATA.dialogues.map((d) => {
          const u = KDATA.units.find((x) => x.id === d.unit);
          return `<a class="story-tile ${Store.data.done.dialogues[d.id] ? 'done' : ''}" href="#/talk/${d.id}">
            <span class="st-emoji">${d.emoji}</span><b class="ko">${U.esc(d.title)}</b><span>${U.esc(d.titleEn)}</span>
            <small class="muted">${u ? u.icon + ' ' + U.esc(u.title) : ''}</small>
            ${Store.data.done.dialogues[d.id] ? '<span class="pill ok">✓ done</span>' : ''}</a>`;
        }).join('')}</div>`;
    }
  };
})(window.K);
