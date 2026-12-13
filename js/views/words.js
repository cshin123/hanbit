(function (K) {
  'use strict';
  const { U, Store, SRS, UI } = K;
  K.Views = K.Views || {};

  const STATUS = { new: 'Not started', learning: 'Learning', young: 'Young', mature: 'Mature' };

  K.Views.words = {
    q: '', unit: 'all', status: 'all',
    render(el) {
      const self = this;
      el.innerHTML = `<h1>Words <span class="ko muted">단어</span></h1>
        <div class="toolbar">
          <input class="search" type="search" placeholder="Search Korean or English…" value="${U.esc(self.q)}">
          <select data-f="unit"><option value="all">All units</option>${KDATA.units.map((u) => `<option value="${u.id}">${u.icon} ${U.esc(u.title)}</option>`).join('')}<option value="custom">⭐ My words</option></select>
          <select data-f="status"><option value="all">Any status</option>${Object.keys(STATUS).map((k) => `<option value="${k}">${STATUS[k]}</option>`).join('')}</select>
          <button class="btn primary" data-add>+ Add word</button>
        </div>
        <div class="word-list"></div>`;
      UI.$('[data-f="unit"]', el).value = self.unit;
      UI.$('[data-f="status"]', el).value = self.status;
      const list = UI.$('.word-list', el);
      const draw = () => {
        const q = self.q.trim().toLowerCase();
        const words = K.Words.all().filter((w) => {
          if (self.unit !== 'all' && w.unit !== self.unit) return false;
          if (self.status !== 'all' && SRS.wordStatus(w.id) !== self.status) return false;
          return !q || w.ko.includes(q) || w.en.toLowerCase().includes(q);
        });
        if (!words.length) { list.innerHTML = '<p class="muted center">No words match.</p>'; return; }
        list.innerHTML = words.slice(0, 400).map((w) => {
          const st = SRS.wordStatus(w.id);
          return `<div class="word-row" data-w="${w.id}">
            <span class="wr-ko">${U.esc(w.ko)}</span>${UI.spk(w.ko)}
            <span class="wr-en">${U.esc(w.en)}</span>
            <span class="pill st-${st}">${STATUS[st]}</span></div>`;
        }).join('') + (self.unit !== 'all' && self.unit !== 'custom' ? `<div class="actions center"><button class="btn primary" data-studyunit>Study new words from this unit</button></div>` : '');
        const su = UI.$('[data-studyunit]', list);
        if (su) su.onclick = () => { Store.data.unitFocus = self.unit; Store.save(); location.hash = '#/review'; };
      };
      UI.$('.search', el).addEventListener('input', (e) => { self.q = e.target.value; draw(); });
      UI.$$('select', el).forEach((s) => s.addEventListener('change', () => { self[s.dataset.f] = s.value; draw(); }));
      list.addEventListener('click', (e) => {
        if (e.target.closest('[data-say]')) return;
        const row = e.target.closest('[data-w]');
        if (row) self.detail(row.dataset.w, draw);
      });
      UI.$('[data-add]', el).onclick = () => self.addForm(draw);
      draw();
    },

    detail(id, redraw) {
      const w = K.Words.get(id);
      const rec = Store.data.cards[id + ':rec'], prod = Store.data.cards[id + ':prod'];
      const unit = KDATA.units.find((u) => u.id === w.unit);
      const info = (c, label) => c ? `<tr><td>${label}</td><td>${STATUS[SRS.status(c)]}</td><td>${c.state === 'new' ? '—' : c.due <= Date.now() ? 'due now' : 'in ' + U.fmtInterval(c.due - Date.now())}</td><td>${c.reps} reviews · ${c.lapses} lapses</td></tr>` : '';
      const m = UI.modal(`
        <div class="wd-ko">${U.esc(w.ko)} ${UI.spk(w.ko, 'big')} ${UI.mic(w.ko)}</div>
        ${UI.roman(w.ko, true)}
        <div class="wd-en">${U.esc(w.en)}</div>
        ${w.exKo ? `<div class="example"><div>${U.esc(w.exKo)} ${UI.spk(w.exKo)} ${UI.mic(w.exKo)}</div><div class="muted">${U.esc(w.exEn)}</div></div>` : ''}
        <p class="muted small">${unit ? unit.icon + ' ' + U.esc(unit.title) : '⭐ Your word'}${w.source ? ' · added from ' + w.source : ''}</p>
        ${rec || prod ? `<table class="tbl small"><thead><tr><th>Card</th><th>Status</th><th>Next</th><th>History</th></tr></thead><tbody>${info(rec, 'Korean → English')}${info(prod, 'English → Korean')}</tbody></table>` : ''}
        <div class="actions">
          ${!rec ? '<button class="btn primary" data-learn>Add to my next session</button>' : '<button class="btn ghost" data-reset>Reset progress</button>'}
          ${w.unit === 'custom' ? '<button class="btn ghost danger" data-del>Delete word</button>' : ''}
        </div>`);
      const on = (sel, fn) => { const b = UI.$(sel, m); if (b) b.onclick = () => { fn(); Store.save(); m.close(); redraw(); }; };
      on('[data-learn]', () => { const c = SRS.newCard(id, 'rec'); c.created = 0; Store.data.cards[c.id] = c; UI.toast('Added — it\'ll show up in your next study session'); });
      on('[data-reset]', () => { delete Store.data.cards[id + ':rec']; delete Store.data.cards[id + ':prod']; UI.toast('Progress reset'); });
      on('[data-del]', () => {
        delete Store.data.cards[id + ':rec']; delete Store.data.cards[id + ':prod'];
        Store.data.custom.words = Store.data.custom.words.filter((x) => x.id !== id);
      });
    },

    addForm(redraw) {
      const m = UI.modal(`<h2>Add a word</h2>
        <label>Korean</label><div class="f-ko">${UI.kinput({ placeholder: 'e.g. 고양이' })}</div>
        <label>English meaning</label><input class="inp" data-en placeholder="e.g. cat">
        <label>Example sentence (optional)</label><div class="f-ex">${UI.kinput({ placeholder: 'e.g. 고양이를 좋아해요.' })}</div>
        <label>Example translation (optional)</label><input class="inp" data-exen placeholder="e.g. I like cats.">
        <div class="actions"><button class="btn primary" data-save>Save & study</button></div>`);
      const ko = UI.bindKinput(UI.$('.f-ko', m));
      const ex = UI.bindKinput(UI.$('.f-ex', m));
      ko.focus();
      UI.$('[data-save]', m).onclick = () => {
        const en = UI.$('[data-en]', m).value;
        if (!ko.value.trim() || !en.trim()) return UI.toast('Korean and English are required', 'bad');
        const w = K.Words.addCustom(ko.value, en, ex.value, UI.$('[data-exen]', m).value, 'manual');
        if (w && !Store.data.cards[w.id + ':rec']) { const c = SRS.newCard(w.id, 'rec'); c.created = 0; Store.data.cards[c.id] = c; Store.save(); }
        UI.toast('Saved ✓');
        m.close(); redraw();
      };
    }
  };
})(window.K);
