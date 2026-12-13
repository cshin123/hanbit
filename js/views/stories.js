(function (K) {
  'use strict';
  const { U, Store, UI, Speech } = K;
  K.Views = K.Views || {};

  const LEVEL = { 1: 'Beginner', 2: 'Elementary', 3: 'Pre-intermediate' };
  const all = () => KDATA.stories.concat(Store.data.custom.stories || []);
  const parseGloss = (g) => {
    const map = {};
    String(g || '').trim().split('\n').forEach((l) => { const i = l.indexOf('='); if (i > 0) map[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
    return map;
  };

  K.Views.stories = {
    render(el, id) {
      if (id) return this.reader(el, id);
      const mine = Store.data.custom.stories || [];
      el.innerHTML = `<h1>Stories <span class="ko muted">이야기</span></h1>
        <p class="lead">Read with audio. Tap any word for its meaning, shadow sentences with the mic, then check your understanding.</p>
        <div class="story-grid">${KDATA.stories.map((s) => this.tile(s)).join('')}</div>
        <h2>✨ AI stories ${K.AI.hasKey() ? '' : '<small class="muted">(needs an API key)</small>'}</h2>
        <div class="card gen">
          <p>Generate a fresh story at your level that recycles words you've studied.</p>
          <div class="toolbar">
            <select data-level><option value="beginner">Beginner</option><option value="elementary">Elementary</option><option value="intermediate">Intermediate</option></select>
            <input class="inp" data-topic placeholder="Topic (optional) — e.g. a cat who loves coffee">
            <button class="btn primary" data-gen ${K.AI.hasKey() ? '' : 'disabled'}>Generate</button>
          </div>
          ${K.AI.hasKey() ? '' : '<p class="muted small">Add your Anthropic API key in <a href="#/settings">Settings</a> to unlock this.</p>'}
        </div>
        ${mine.length ? `<div class="story-grid">${mine.slice().reverse().map((s) => this.tile(s, true)).join('')}</div>` : ''}`;
      UI.$('[data-level]', el).value = Store.s.level || 'beginner';
      const gen = UI.$('[data-gen]', el);
      gen.onclick = async () => {
        gen.disabled = true; gen.textContent = 'Writing your story…';
        try {
          const level = UI.$('[data-level]', el).value;
          const st = await K.AI.story(level, UI.$('[data-topic]', el).value.trim());
          Store.data.custom.stories.push(st); Store.save();
          location.hash = '#/stories/' + st.id;
        } catch (err) { UI.toast(err.message, 'bad'); gen.disabled = false; gen.textContent = 'Generate'; }
      };
      UI.$$('[data-delstory]', el).forEach((b) => (b.onclick = (e) => {
        e.preventDefault(); e.stopPropagation();
        Store.data.custom.stories = Store.data.custom.stories.filter((s) => s.id !== b.dataset.delstory); Store.save(); this.render(el);
      }));
    },

    tile(s, mine) {
      const unit = KDATA.units.find((u) => u.id === s.unit);
      return `<a class="story-tile ${Store.data.done.stories[s.id] ? 'done' : ''}" href="#/stories/${s.id}">
        <span class="st-emoji">${s.emoji || '📖'}</span>
        <b class="ko">${U.esc(s.title)}</b><span>${U.esc(s.titleEn || '')}</span>
        <small class="muted">${LEVEL[s.level] || ''}${unit ? ' · ' + unit.icon + ' ' + U.esc(unit.title) : mine ? ' · AI' + (s.topic ? ': ' + U.esc(s.topic) : '') : ''}</small>
        ${Store.data.done.stories[s.id] ? '<span class="pill ok">✓ read</span>' : ''}
        ${mine ? `<button class="x" data-delstory="${s.id}" title="Delete">✕</button>` : ''}</a>`;
    },

    reader(el, id) {
      const s = all().find((x) => x.id === id);
      if (!s) { el.innerHTML = '<p>Story not found. <a href="#/stories">Back</a></p>'; return; }
      const gloss = parseGloss(s.gloss);
      const st = { showEn: false, playing: false };
      el.innerHTML = `<a href="#/stories" class="btn ghost small">← Stories</a>
        <div class="story-head"><span class="st-emoji big">${s.emoji || '📖'}</span><div><h1 class="ko">${U.esc(s.title)} ${UI.spk(s.title)}</h1><p class="muted">${U.esc(s.titleEn || '')} · ${LEVEL[s.level] || ''}</p></div></div>
        <div class="toolbar sticky">
          <button class="btn primary" data-play>▶ Read aloud</button>
          <button class="btn" data-en>Show translations</button>
          <label class="muted small">Speed <input type="range" min="0.5" max="1.2" step="0.05" value="${Store.s.rate}" data-rate></label>
        </div>
        <p class="muted small">Tip: tap a word for its meaning · 🔊 listen · 🎤 shadow the sentence${K.AI.hasKey() ? ' · ✨ break it down' : ''}</p>
        <div class="story-body">${s.sentences.map((x, i) => `
          <div class="sent" data-i="${i}">
            <div class="sent-ko">${UI.tokens(x[0])}</div>
            <div class="sent-tools">${UI.spk(x[0])}${UI.mic(x[0])}${K.AI.hasKey() ? `<button class="ai-ex" data-explain="${i}" title="Explain this sentence">✨</button>` : ''}</div>
            <div class="sent-en hidden">${U.esc(x[1])}</div>
            <div class="sent-ai"></div>
          </div>`).join('')}</div>
        ${s.questions && s.questions.length ? `<h2>Comprehension check</h2><div class="card story-quiz">${s.questions.map((q, qi) => `
          <div class="sq" data-q="${qi}"><p><b>${qi + 1}.</b> ${U.esc(q.q)}</p><div class="q-opts">${q.opts.map((o, j) => `<button class="opt" data-a="${j}">${U.esc(o)}</button>`).join('')}</div></div>`).join('')}
          <div class="sq-result"></div></div>` : ''}
        <div class="actions center"><button class="btn primary" data-finish>${Store.data.done.stories[s.id] ? '✓ Read — mark again' : 'Mark as read (+20 XP)'}</button></div>`;

      UI.$('.story-body', el).addEventListener('click', (e) => {
        const tok = e.target.closest('.tok');
        if (tok) {
          const word = U.unattr(tok.dataset.tok);
          const sent = s.sentences[+tok.closest('.sent').dataset.i];
          let meaning = gloss[word], base;
          if (!meaning) { const f = UI.lookupWord(word); if (f) { meaning = f.meaning; base = f.base; } }
          UI.gloss(tok, word, meaning, { sentence: sent[0], sentenceEn: sent[1], base });
          return;
        }
        const ex = e.target.closest('[data-explain]');
        if (ex) {
          const box = ex.closest('.sent').querySelector('.sent-ai');
          if (box.innerHTML) { box.innerHTML = ''; return; }
          box.innerHTML = '<span class="muted">Thinking…</span>';
          K.AI.explain(s.sentences[+ex.dataset.explain][0]).then((t) => (box.innerHTML = U.esc(t).replace(/\n/g, '<br>'))).catch((err) => (box.innerHTML = `<span class="bad-text">${U.esc(err.message)}</span>`));
          return;
        }
        const sent = e.target.closest('.sent');
        if (sent && !e.target.closest('button') && !st.showEn) sent.querySelector('.sent-en').classList.toggle('hidden');
      });
      UI.$('[data-en]', el).onclick = (e) => {
        st.showEn = !st.showEn;
        UI.$$('.sent-en', el).forEach((x) => x.classList.toggle('hidden', !st.showEn));
        e.target.textContent = st.showEn ? 'Hide translations' : 'Show translations';
      };
      UI.$('[data-rate]', el).oninput = (e) => { Store.s.rate = +e.target.value; Store.save(); };
      const playBtn = UI.$('[data-play]', el);
      playBtn.onclick = async () => {
        if (st.playing) { st.playing = false; Speech.stop(); playBtn.textContent = '▶ Read aloud'; return; }
        st.playing = true; playBtn.textContent = '⏸ Stop';
        const sents = UI.$$('.sent', el);
        for (let i = 0; i < s.sentences.length && st.playing && document.body.contains(el); i++) {
          sents.forEach((x) => x.classList.remove('reading'));
          sents[i].classList.add('reading');
          sents[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
          await Speech.speak(s.sentences[i][0]);
          await new Promise((r) => setTimeout(r, 350));
        }
        sents.forEach((x) => x.classList.remove('reading'));
        st.playing = false; playBtn.textContent = '▶ Read aloud';
      };

      let answered = 0, right = 0;
      UI.$$('.sq', el).forEach((box) => box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-a]'); if (!b || box.dataset.done) return;
        box.dataset.done = 1; answered++;
        const q = s.questions[+box.dataset.q];
        const ok = +b.dataset.a === q.a;
        if (ok) right++;
        b.classList.add(ok ? 'right' : 'wrong');
        UI.$(`[data-a="${q.a}"]`, box).classList.add('right');
        if (answered === s.questions.length) UI.$('.sq-result', el).innerHTML = `<b>${right} / ${answered}</b> correct ${right === answered ? '— 완벽해요! 🎉' : ''}`;
      }));
      UI.$('[data-finish]', el).onclick = (e) => {
        if (!Store.data.done.stories[s.id]) Store.addXP(20);
        Store.data.done.stories[s.id] = true; Store.save();
        e.target.textContent = '✓ Read';
        UI.toast('Story complete! +20 XP');
      };
    }
  };
})(window.K);
