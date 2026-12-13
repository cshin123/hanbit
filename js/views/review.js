(function (K) {
  'use strict';
  const { U, Store, SRS, UI, Speech, Hangul } = K;
  K.Views = K.Views || {};

  const MIN = 60000;
  let S = null; // session state

  function introduce(card) {
    const c = Object.assign({}, card, { state: 'learning', step: 0, s: 3.71, d: 5.16, due: Date.now() + 3 * MIN, reps: 1, last: Date.now() });
    Store.data.cards[c.id] = c;
    Store.day().newCards++;
    Store.addXP(3);
  }

  function pick() {
    const now = Date.now();
    const due = SRS.dueCards(now);
    const learning = due.filter((c) => c.state !== 'review').sort((a, b) => a.due - b.due);
    const reviews = due.filter((c) => c.state === 'review').sort((a, b) => a.due - b.due);
    const newAllowed = SRS.newRemaining() + S.extraNew > 0;
    const news = newAllowed ? SRS.nextNewCards(2, Store.data.unitFocus) : [];
    const notLast = (arr) => arr.find((c) => c.id !== S.lastId) || null;
    let c = null;
    if (learning.length && (learning[0].id !== S.lastId || (!reviews.length && !news.length))) c = learning[0];
    else if (reviews.length && news.length) c = S.count % 4 === 3 ? notLast(news) : notLast(reviews);
    else c = notLast(reviews) || notLast(news) || notLast(learning);
    if (!c) {
      // learn ahead: learning cards due within 20 minutes
      const ahead = Object.values(Store.data.cards).filter((x) => (x.state === 'learning' || x.state === 'relearning') && x.due - now < 20 * MIN).sort((a, b) => a.due - b.due);
      c = notLast(ahead) || ahead[0] || null;
    }
    return c;
  }

  function header() {
    const c = SRS.counts();
    const w = Store.data.unitFocus && KDATA.units.find((u) => u.id === Store.data.unitFocus);
    return `<div class="rv-top">
      <a href="#/home" class="btn ghost small">← Home</a>
      <div class="due-mini"><span class="learning">${c.learning}</span><span class="review">${c.review}</span><span class="new">${Math.min(SRS.newRemaining() + S.extraNew, c.newCount + S.extraNew)}</span></div>
      <span class="muted small">${S.done} done</span>
    </div>
    ${w ? `<div class="focus-banner">New words from <b>${w.icon} ${U.esc(w.title)}</b> <button class="link" data-clearfocus>show all units</button></div>` : ''}`;
  }

  function render() {
    const el = S.el;
    UI.closeGloss();
    const card = pick();
    S.card = card;
    S.flipped = false;
    if (!card) return renderDone();
    S.lastId = card.id;
    const w = K.Words.get(card.wordId);
    const isNew = card.state === 'new';

    if (isNew && card.dir === 'rec') {
      // Teach first, then test.
      el.innerHTML = header() + `
      <div class="flash teach">
        <div class="badge new">NEW WORD</div>
        <div class="fl-ko">${U.esc(w.ko)} ${UI.spk(w.ko, 'big')}</div>
        ${UI.roman(w.ko)}
        <div class="fl-en">${U.esc(w.en)}</div>
        ${w.exKo ? `<div class="example"><div>${U.esc(w.exKo)} ${UI.spk(w.exKo)}</div><div class="muted">${U.esc(w.exEn)}</div></div>` : ''}
        <div class="say-it">Say it out loud: ${UI.mic(w.ko)}</div>
      </div>
      <div class="actions">
        <button class="btn ghost" data-know>I already know this</button>
        <button class="btn primary" data-teach>Got it → <kbd>Space</kbd></button>
      </div>`;
      if (Store.s.autoplay) Speech.speak(w.ko);
      UI.$('[data-teach]', el).onclick = () => { introduce(card); next(); };
      UI.$('[data-know]', el).onclick = () => { SRS.answer(card, 4); next(); };
      S.onSpace = () => { introduce(card); next(); };
      bindCommon();
      return;
    }

    if (card.dir === 'rec') {
      const listen = Store.s.listening;
      el.innerHTML = header() + `
      <div class="flash" data-flip>
        <div class="badge">${listen ? 'LISTEN' : 'KOREAN → ENGLISH'}</div>
        ${listen ? `<div class="fl-listen">${UI.spk(w.ko, 'huge')}<p class="muted">What does this mean?</p></div>`
          : `<div class="fl-ko">${U.esc(w.ko)} ${UI.spk(w.ko, 'big')}</div>${UI.roman(w.ko)}`}
        <div class="answer hidden">
          ${listen ? `<div class="fl-ko small">${U.esc(w.ko)}</div>${UI.roman(w.ko)}` : ''}
          <div class="fl-en">${U.esc(w.en)}</div>
          ${w.exKo ? `<div class="example"><div>${U.esc(w.exKo)} ${UI.spk(w.exKo)}</div><div class="muted">${U.esc(w.exEn)}</div></div>` : ''}
          <div class="say-it">Practice saying it: ${UI.mic(w.ko)}</div>
        </div>
      </div>
      <div class="actions" data-actions><button class="btn primary block" data-show>Show answer <kbd>Space</kbd></button></div>`;
      if (Store.s.autoplay || listen) Speech.speak(w.ko);
      UI.$('[data-show]', el).onclick = flip;
      S.onSpace = flip;
    } else {
      const typing = Store.s.typeProduction !== false;
      el.innerHTML = header() + `
      <div class="flash">
        <div class="badge prod">ENGLISH → KOREAN</div>
        <div class="fl-en big">${U.esc(w.en)}</div>
        ${w.exEn ? `<div class="muted hint">e.g. “${U.esc(w.exEn)}”</div>` : ''}
        ${typing ? `<div class="type-area">${UI.kinput({ placeholder: 'Type the Korean word…' })}<div class="check-out"></div></div>` : '<p class="muted">Say or think of the Korean, then reveal.</p>'}
        <div class="answer hidden">
          <div class="fl-ko">${U.esc(w.ko)} ${UI.spk(w.ko, 'big')}</div>${UI.roman(w.ko)}
          ${w.exKo ? `<div class="example"><div>${U.esc(w.exKo)} ${UI.spk(w.exKo)}</div><div class="muted">${U.esc(w.exEn)}</div></div>` : ''}
        </div>
      </div>
      <div class="actions" data-actions>
        ${typing ? '<button class="btn primary block" data-check>Check <kbd>Enter</kbd></button>' : `${UI.mic(w.ko, 'big')} <button class="btn primary" data-show>Show answer <kbd>Space</kbd></button>`}
      </div>`;
      if (typing) {
        const input = UI.bindKinput(UI.$('.type-area', el), { onEnter: (v) => check(v) });
        setTimeout(() => input.focus(), 30);
        UI.$('[data-check]', el).onclick = () => check(input.value);
        S.onSpace = null;
      } else {
        UI.$('[data-show]', el).onclick = flip;
        S.onSpace = flip;
      }
    }
    bindCommon();
  }

  function check(value) {
    if (S.flipped) return;
    const w = K.Words.get(S.card.wordId);
    const ans = U.normalizeAnswer(w.ko);
    const v = U.normalizeAnswer(value || '');
    const sim = v ? Hangul.similarity(v, ans) : 0;
    let verdict, suggest;
    if (v === ans || v.replace(/\s/g, '') === ans.replace(/\s/g, '')) { verdict = '<span class="ok-text">✓ Correct!</span>'; suggest = 3; }
    else if (sim >= 0.75) { verdict = `<span class="mid-text">Almost!</span> You typed <b>${U.esc(value)}</b>`; suggest = 2; }
    else { verdict = v ? `<span class="bad-text">✗</span> You typed <b>${U.esc(value)}</b>` : '<span class="muted">Revealed</span>'; suggest = 1; }
    UI.$('.check-out', S.el).innerHTML = verdict;
    UI.$('.kfield', S.el).disabled = true;
    flip(suggest);
  }

  function flip(suggest) {
    if (S.flipped) return;
    S.flipped = true;
    const el = S.el;
    const ans = UI.$('.answer', el);
    if (ans) ans.classList.remove('hidden');
    const w = K.Words.get(S.card.wordId);
    if (S.card.dir === 'prod' || Store.s.listening) Speech.speak(w.ko);
    const pv = SRS.preview(S.card);
    const labels = { 1: 'Again', 2: 'Hard', 3: 'Good', 4: 'Easy' };
    UI.$('[data-actions]', el).innerHTML = `<div class="grades">${[1, 2, 3, 4].map((g) => `
      <button class="grade g${g} ${typeof suggest === 'number' && suggest === g ? 'suggest' : ''}" data-g="${g}">
        <small>${pv[g]}</small><b>${labels[g]}</b><kbd>${g}</kbd></button>`).join('')}</div>`;
    UI.$$('[data-g]', el).forEach((b) => (b.onclick = () => grade(+b.dataset.g)));
    S.onSpace = () => grade(typeof suggest === 'number' ? suggest : 3);
  }

  function grade(g) {
    if (!S.flipped) return;
    SRS.answer(S.card, g);
    S.graded.push(g);
    next();
  }

  function next() { S.count++; S.done++; render(); }

  function bindCommon() {
    const cf = UI.$('[data-clearfocus]', S.el);
    if (cf) cf.onclick = () => { Store.data.unitFocus = null; Store.save(); render(); };
  }

  function renderDone() {
    const c = SRS.counts();
    const correct = S.graded.filter((g) => g > 1).length;
    const later = Object.values(Store.data.cards).filter((x) => x.state === 'learning' || x.state === 'relearning').sort((a, b) => a.due - b.due)[0];
    S.el.innerHTML = `
      <div class="done-screen">
        <div class="done-emoji">🎉</div>
        <h2>${S.done ? '수고했어요! Great work!' : 'Nothing due right now'}</h2>
        ${S.done ? `<p>You studied <b>${S.done}</b> card${S.done > 1 ? 's' : ''}${S.graded.length ? ` with <b>${Math.round((correct / S.graded.length) * 100)}%</b> recall` : ''}.</p>` : '<p>Your memory is fresh. Come back later, or learn some new words.</p>'}
        ${later ? `<p class="muted">Next learning card is due in ${U.fmtInterval(later.due - Date.now())}.</p>` : ''}
        ${Store.data.unitFocus ? '<p class="muted">You\'re focused on one unit — <button class="link" data-clearfocus>switch to all units</button>.</p>' : ''}
        <div class="actions center">
          ${SRS.nextNewCards(1, Store.data.unitFocus).length ? '<button class="btn" data-more>Learn 5 more new words</button>' : ''}
          <a class="btn primary" href="#/home">Back home</a>
        </div>
        <div class="suggest-row">
          <a class="tile" href="#/stories">📖<b>Read a story</b><small>See your words in context</small></a>
          <a class="tile" href="#/talk">💬<b>Have a conversation</b><small>Use them for real</small></a>
        </div>
      </div>`;
    const more = UI.$('[data-more]', S.el);
    if (more) more.onclick = () => { S.extraNew += 5; Store.s.newPerDay = (Store.s.newPerDay | 0); render(); };
    bindCommon();
    S.onSpace = null;
  }

  function onKey(e) {
    if (!S || !document.body.contains(S.el)) return document.removeEventListener('keydown', onKey);
    if (UI.$('.modal-wrap')) return;
    const typing = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA';
    if ((e.key === ' ' || (e.key === 'Enter' && !typing)) && S.onSpace) { if (typing && e.key === ' ') return; e.preventDefault(); S.onSpace(); return; }
    if (typing && !S.flipped) return;
    if (S.flipped && ['1', '2', '3', '4'].includes(e.key)) { e.preventDefault(); grade(+e.key); }
    if ((e.key === 'r' || e.key === 'R') && S.card && !typing) Speech.speak(K.Words.get(S.card.wordId).ko);
  }

  K.Views.review = {
    render(el) {
      const prevExtra = S && S.el === el ? S.extraNew : 0;
      S = { el, count: 0, done: 0, graded: [], extraNew: prevExtra, lastId: null };
      document.removeEventListener('keydown', onKey);
      document.addEventListener('keydown', onKey);
      render();
    }
  };
})(window.K);
