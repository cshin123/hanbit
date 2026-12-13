/* Shared UI components */
(function (K) {
  'use strict';
  const { U, Hangul, Speech, Store } = K;

  const UI = (K.UI = {
    $(sel, root) { return (root || document).querySelector(sel); },
    $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); },

    toast(msg, kind) {
      let box = document.getElementById('toasts');
      if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
      const t = document.createElement('div');
      t.className = 'toast ' + (kind || '');
      t.innerHTML = msg;
      box.appendChild(t);
      setTimeout(() => t.classList.add('out'), 2600);
      setTimeout(() => t.remove(), 3100);
    },

    modal(html, opts) {
      opts = opts || {};
      const wrap = document.createElement('div');
      wrap.className = 'modal-wrap';
      wrap.innerHTML = `<div class="modal ${opts.wide ? 'wide' : ''}" role="dialog"><button class="modal-x" aria-label="Close">✕</button>${html}</div>`;
      document.body.appendChild(wrap);
      const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); if (opts.onClose) opts.onClose(); };
      const onKey = (e) => { if (e.key === 'Escape') close(); };
      document.addEventListener('keydown', onKey);
      wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.classList.contains('modal-x')) close(); });
      wrap.close = close;
      return wrap;
    },

    spk(text, cls) {
      if (!text) return '';
      return `<button class="spk ${cls || ''}" data-say="${U.attr(text)}" title="Listen (R)" aria-label="Listen">🔊</button>`;
    },
    mic(target, cls) {
      if (!Speech.canListen) return '';
      return `<button class="mic ${cls || ''}" data-pron="${U.attr(target)}" title="Say it — get a pronunciation score" aria-label="Speak">🎤</button>`;
    },
    roman(text, force) {
      if (!force && !Store.s.romanization) return '';
      return `<div class="roman">${U.esc(Hangul.romanize(text))}</div>`;
    },
    ring(pct, size, label, sub) {
      size = size || 120;
      const r = size / 2 - 8, c = 2 * Math.PI * r, off = c * (1 - U.clamp(pct, 0, 1));
      return `<div class="ring" style="width:${size}px;height:${size}px">
        <svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-bg"/>
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>
        <div class="ring-label"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
    },
    bar(pct, cls) { return `<div class="bar ${cls || ''}"><i style="width:${Math.round(U.clamp(pct, 0, 1) * 100)}%"></i></div>`; },

    // ── Korean text input (works with or without a Korean keyboard installed) ──
    kinput(opts) {
      opts = opts || {};
      return `<div class="kinput-wrap">
        <div class="kinput">
          <input class="kfield" type="text" lang="ko" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${U.esc(opts.placeholder || 'Type in Korean…')}">
          <button type="button" class="ktoggle ${Store.s.hangulMode !== false ? 'on' : ''}" title="Hangul mode: type Korean with your English keyboard (2-beolsik layout). Turn off if you use a Korean IME.">한</button>
          <button type="button" class="kkbd-btn" title="On-screen Korean keyboard">⌨️</button>
          ${opts.mic && Speech.canListen ? '<button type="button" class="kvoice" title="Speak instead of typing">🎤</button>' : ''}
          ${opts.send ? `<button type="button" class="ksend btn primary">${opts.send}</button>` : ''}
        </div>
        <div class="kkbd hidden"></div>
      </div>`;
    },
    bindKinput(root, opts) {
      opts = opts || {};
      const input = root.querySelector('.kfield');
      const toggle = root.querySelector('.ktoggle');
      const kbd = root.querySelector('.kkbd');
      if (!input) return null;
      const mode = () => Store.s.hangulMode !== false;

      const insert = (jamo) => {
        const s = input.selectionStart, e = input.selectionEnd;
        const before = input.value.slice(0, s), after = input.value.slice(e);
        const nb = /[ㄱ-ㅣ]/.test(jamo) ? Hangul.compose(Hangul.decompose(before).concat(jamo)) : before + jamo;
        input.value = nb + after;
        input.setSelectionRange(nb.length, nb.length);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      const backspace = () => {
        const s = input.selectionStart, e = input.selectionEnd;
        if (s !== e) {
          input.value = input.value.slice(0, s) + input.value.slice(e);
          input.setSelectionRange(s, s);
        } else if (s > 0) {
          const before = input.value.slice(0, s), after = input.value.slice(s);
          let nb;
          if (Hangul.hasHangul(before.slice(-1))) { const seq = Hangul.decompose(before); seq.pop(); nb = Hangul.compose(seq); }
          else nb = before.slice(0, -1);
          input.value = nb + after;
          input.setSelectionRange(nb.length, nb.length);
        }
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); if (opts.onEnter) opts.onEnter(input.value, input); return; }
        if (e.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey || e.altKey || !mode()) return;
        if (e.key === 'Backspace') {
          const s = input.selectionStart;
          if (s === input.selectionEnd && s > 0 && Hangul.hasHangul(input.value.slice(s - 1, s))) { e.preventDefault(); backspace(); }
          return;
        }
        if (e.key.length === 1) {
          const j = Hangul.KEYMAP[e.key] || Hangul.KEYMAP[e.key.toLowerCase()];
          if (j) { e.preventDefault(); insert(j); }
        }
      });
      if (toggle) toggle.addEventListener('click', () => {
        Store.s.hangulMode = !mode(); Store.save();
        UI.$$('.ktoggle').forEach((t) => t.classList.toggle('on', mode()));
        UI.toast(mode() ? 'Hangul mode on — your English keys type Korean (r=ㄱ, k=ㅏ…)' : 'Hangul mode off — use your own Korean keyboard');
        input.focus();
      });

      // On-screen keyboard
      const rows = [['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'], ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '⌫'], ['space', '⏎']];
      let shift = false;
      const drawKbd = () => {
        kbd.innerHTML = rows.map((r) => `<div class="krow">${r.map((k) => {
          if (k === '⇧') return `<button type="button" class="kk wide ${shift ? 'on' : ''}" data-k="shift">⇧</button>`;
          if (k === '⌫') return '<button type="button" class="kk wide" data-k="bs">⌫</button>';
          if (k === 'space') return '<button type="button" class="kk space" data-k=" ">space</button>';
          if (k === '⏎') return '<button type="button" class="kk wide" data-k="enter">⏎</button>';
          const key = shift && Hangul.KEYMAP[k.toUpperCase()] ? k.toUpperCase() : k;
          return `<button type="button" class="kk" data-k="${Hangul.KEYMAP[key]}"><span>${Hangul.KEYMAP[key]}</span><small>${k}</small></button>`;
        }).join('')}</div>`).join('');
      };
      if (kbd) {
        drawKbd();
        kbd.addEventListener('mousedown', (e) => e.preventDefault());
        kbd.addEventListener('click', (e) => {
          const b = e.target.closest('.kk'); if (!b) return;
          const k = b.dataset.k;
          if (k === 'shift') { shift = !shift; drawKbd(); return; }
          if (k === 'bs') backspace();
          else if (k === 'enter') { if (opts.onEnter) opts.onEnter(input.value, input); }
          else { insert(k); if (shift) { shift = false; drawKbd(); } }
          input.focus();
        });
        root.querySelector('.kkbd-btn').addEventListener('click', () => {
          kbd.classList.toggle('hidden');
          Store.s.showKbd = !kbd.classList.contains('hidden'); Store.save();
          input.focus();
        });
        if (Store.s.showKbd) kbd.classList.remove('hidden');
      }
      const voice = root.querySelector('.kvoice');
      if (voice) voice.addEventListener('click', async () => {
        voice.classList.add('listening');
        try {
          const alts = await Speech.listen();
          input.value = alts[0] || '';
          if (opts.onVoice) opts.onVoice(alts, input);
        } catch (err) { UI.toast(err.message, 'bad'); }
        voice.classList.remove('listening');
      });
      const send = root.querySelector('.ksend');
      if (send) send.addEventListener('click', () => opts.onEnter && opts.onEnter(input.value, input));
      return input;
    },

    // ── Word gloss popover ──
    gloss(anchor, ko, meaning, extra) {
      UI.closeGloss();
      extra = extra || {};
      const word = K.Words.findByKo(ko) || (extra.base && K.Words.findByKo(extra.base));
      const card = word && Store.data.cards[word.id + ':rec'];
      const pop = document.createElement('div');
      pop.className = 'gloss-pop';
      pop.innerHTML = `<div class="gp-head"><span class="gp-ko">${U.esc(ko)}</span>${UI.spk(ko)}</div>
        ${UI.roman(ko)}
        <div class="gp-mean">${meaning ? U.esc(meaning) : '<i>No gloss available</i>'}</div>
        ${word && word.ko !== ko ? `<div class="gp-dict">Dictionary entry: <b>${U.esc(word.ko)}</b> — ${U.esc(word.en)}</div>` : ''}
        <div class="gp-actions">
          ${card ? `<span class="pill ok">In your cards · ${K.SRS.status(card)}</span>` : meaning || word ? '<button class="btn small" data-act="add">+ Add to study cards</button>' : ''}
          ${!meaning && K.AI.hasKey() && extra.sentence ? '<button class="btn small ghost" data-act="ai">✨ Explain</button>' : ''}
        </div>`;
      document.body.appendChild(pop);
      const r = anchor.getBoundingClientRect();
      const pw = Math.min(320, window.innerWidth - 16);
      pop.style.width = pw + 'px';
      pop.style.left = Math.max(8, Math.min(window.scrollX + r.left + r.width / 2 - pw / 2, window.scrollX + window.innerWidth - pw - 8)) + 'px';
      pop.style.top = window.scrollY + r.bottom + 8 + 'px';
      if (Store.s.autoplay) Speech.speak(ko);
      pop.addEventListener('click', async (e) => {
        const act = e.target.dataset.act;
        if (act === 'add') {
          if (word) {
            if (!Store.data.cards[word.id + ':rec']) { const c = K.SRS.newCard(word.id, 'rec'); c.created = 0; Store.data.cards[c.id] = c; Store.save(); }
          } else {
            const w = K.Words.addCustom(extra.base || ko, (meaning || '').replace(/\s*\(.*\)\s*$/, '') || meaning, extra.sentence || '', extra.sentenceEn || '', 'story');
            if (w && !Store.data.cards[w.id + ':rec']) { const c = K.SRS.newCard(w.id, 'rec'); c.created = 0; Store.data.cards[c.id] = c; Store.save(); }
          }
          e.target.outerHTML = '<span class="pill ok">Added ✓ — it\'ll appear in your next review</span>';
        } else if (act === 'ai') {
          e.target.disabled = true; e.target.textContent = 'Thinking…';
          try { const t = await K.AI.explain(extra.sentence + '\n\nFocus on the word: ' + ko); pop.querySelector('.gp-mean').innerHTML = U.esc(t).replace(/\n/g, '<br>'); }
          catch (err) { UI.toast(err.message, 'bad'); }
          e.target.remove();
        }
      });
      setTimeout(() => document.addEventListener('click', UI._glossOutside), 0);
    },
    _glossOutside(e) { if (!e.target.closest('.gloss-pop') && !e.target.closest('.tok')) UI.closeGloss(); },
    closeGloss() { UI.$$('.gloss-pop').forEach((p) => p.remove()); document.removeEventListener('click', UI._glossOutside); },

    // ── Pronunciation scoring ──
    async pronounce(btn, target) {
      if (btn.classList.contains('listening')) return;
      btn.classList.add('listening');
      let out = btn.parentElement.querySelector('.pron-out');
      if (!out) { out = document.createElement('div'); out.className = 'pron-out'; btn.parentElement.appendChild(out); }
      out.innerHTML = '<span class="muted">Listening… speak now</span>';
      try {
        const alts = await Speech.listen();
        let best = alts[0], score = 0;
        alts.forEach((a) => { const sc = Hangul.similarity(a, target); if (sc > score) { score = sc; best = a; } });
        const pct = Math.round(score * 100);
        const cls = pct >= 85 ? 'ok' : pct >= 60 ? 'mid' : 'bad';
        const msg = pct >= 95 ? 'Perfect! 완벽해요!' : pct >= 85 ? 'Great! 잘했어요!' : pct >= 60 ? 'Close — listen and try again' : 'Not quite — listen and try again';
        out.innerHTML = `<span class="score ${cls}">${pct}%</span> ${msg}<div class="heard">Heard: <b>${U.esc(best)}</b></div>`;
        if (pct >= 85) Store.addXP(1);
      } catch (err) { out.innerHTML = `<span class="bad-text">${U.esc(err.message)}</span>`; }
      btn.classList.remove('listening');
    },

    // Render a sentence as tappable tokens
    tokens(sentence, glossLookup) {
      return sentence.split(/(\s+)/).map((part) => {
        if (/^\s+$/.test(part) || !part) return part;
        const clean = U.stripPunct(part);
        if (!clean || !Hangul.hasHangul(clean)) return U.esc(part);
        const pre = part.slice(0, part.indexOf(clean[0]));
        const post = part.slice(part.indexOf(clean[0]) + clean.length);
        return `${U.esc(pre)}<span class="tok" data-tok="${U.attr(clean)}">${U.esc(clean)}</span>${U.esc(post)}`;
      }).join('');
    }
  });

  // Particle-stripping fallback for glossing words not in a story glossary
  UI.lookupWord = function (tok) {
    const w = K.Words.findByKo(tok);
    if (w) return { meaning: w.en, base: w.ko };
    const particles = ['에서는', '에서', '에게', '까지', '부터', '하고', '으로', '은', '는', '이', '가', '을', '를', '에', '도', '의', '와', '과', '로', '요'];
    for (const p of particles) {
      if (tok.length > p.length && tok.endsWith(p)) {
        const stem = tok.slice(0, -p.length);
        const w2 = K.Words.findByKo(stem);
        if (w2) return { meaning: w2.en + ' (+ ' + p + ')', base: w2.ko };
      }
    }
    return null;
  };

  // ── Global delegated handlers ──
  document.addEventListener('click', (e) => {
    const say = e.target.closest('[data-say]');
    if (say) { e.preventDefault(); e.stopPropagation(); say.classList.add('playing'); Speech.speak(U.unattr(say.dataset.say)).then(() => say.classList.remove('playing')); return; }
    const pron = e.target.closest('[data-pron]');
    if (pron) { e.preventDefault(); UI.pronounce(pron, U.unattr(pron.dataset.pron)); return; }
    const go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); location.hash = go.dataset.go; }
  });
})(window.K);
