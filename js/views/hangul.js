(function (K) {
  'use strict';
  const { U, Store, UI, Speech, Hangul } = K;
  K.Views = K.Views || {};
  const H = () => window.KDATA.hangul;

  const TABS = [['learn', 'Letters'], ['build', 'Syllable builder'], ['batchim', 'Final consonants'], ['quiz', 'Quiz'], ['read', 'Reading practice']];

  function letterSet(which) {
    const g = H().groups;
    const pick = which === 'vowels' ? g.filter((x) => x.id[0] === 'v') : which === 'consonants' ? g.filter((x) => x.id[0] === 'c') : g;
    return pick.flatMap((x) => x.letters.map((l) => ({ ch: l[0], rom: l[1], desc: l[2], ex: l[3], group: x.id })));
  }

  function learn() {
    return `<p class="lead">Korean syllables are written in <b>blocks</b>: a consonant + a vowel (+ an optional final consonant). Tap any letter to hear it.</p>
      ${H().groups.map((g) => `
        <div class="card">
          <h3>${g.title}</h3><p class="muted">${g.note}</p>
          <div class="letters">${g.letters.map((l) => `
            <button class="letter" data-say="${U.attr(l[3])}" title="${U.esc(l[2])}">
              <span class="lt">${l[0]}</span><span class="lr">${l[1]}</span><span class="lx">${l[3]}</span>
            </button>`).join('')}</div>
          <details><summary>Pronunciation tips</summary><ul>${g.letters.map((l) => `<li><b>${l[0]}</b> (${l[1]}) — ${U.esc(l[2])}</li>`).join('')}</ul></details>
        </div>`).join('')}
      <div class="actions center"><button class="btn primary" data-tab="quiz">Test yourself →</button></div>`;
  }

  function build() {
    const finals = ['', 'ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ', 'ㄲ', 'ㅆ'];
    return `<p class="lead">Build a syllable block. Vowels with a <b>tall</b> line (ㅏ ㅓ ㅣ) sit to the <b>right</b> of the consonant; vowels with a <b>flat</b> line (ㅗ ㅜ ㅡ) sit <b>below</b>. A final consonant (받침) always goes at the bottom.</p>
      <div class="builder">
        <div class="b-out"><div class="b-syl" id="bSyl">가</div><div class="b-rom" id="bRom">ga</div><button class="btn" id="bSay">🔊 Listen</button></div>
        <div class="b-pick"><h4>1 · First consonant</h4><div class="b-row" data-part="cho">${Hangul.CHO.map((c, i) => `<button class="bk ${i === 0 ? 'on' : ''}" data-v="${c}">${c}</button>`).join('')}</div>
        <h4>2 · Vowel</h4><div class="b-row" data-part="jung">${Hangul.JUNG.map((c, i) => `<button class="bk ${i === 0 ? 'on' : ''}" data-v="${c}">${c}</button>`).join('')}</div>
        <h4>3 · Final consonant (optional)</h4><div class="b-row" data-part="jong">${finals.map((c, i) => `<button class="bk ${i === 0 ? 'on' : ''}" data-v="${c}">${c || '—'}</button>`).join('')}</div></div>
      </div>`;
  }

  function batchim() {
    return `<p class="lead">At the end of a syllable, consonants are pronounced <b>unreleased</b> and collapse into just <b>7 sounds</b>.</p>
      <table class="tbl"><thead><tr><th>Written</th><th>Sounds like</th><th>Examples</th></tr></thead><tbody>
      ${H().batchim.map((b) => `<tr><td class="ko big">${b[0]}</td><td>${b[1]}</td><td>${b[2].split(', ').map((w) => `<button class="chip" data-say="${U.attr(w)}">${w} 🔊</button>`).join(' ')}</td></tr>`).join('')}
      </tbody></table>
      <div class="card"><h3>Linking (연음)</h3><p>When a syllable ending in a consonant is followed by one starting with silent <b>ㅇ</b>, the consonant slides over:</p>
      <div class="examples">${[['한국어', 'han-gu-geo'], ['음악', 'eu-mak'], ['읽어요', 'il-geo-yo'], ['있어요', 'i-sseo-yo']].map((x) => `<div class="ex-line"><span class="ko">${x[0]}</span> → <i>${x[1]}</i> ${UI.spk(x[0])}</div>`).join('')}</div></div>
      <div class="actions center"><button class="btn primary" data-batchim-done>${Store.data.done.hangul.batchim ? '✓ Completed' : 'Mark as learned'}</button></div>`;
  }

  // ── quiz ──
  let Q = null;
  function quizStart(set) {
    const letters = letterSet(set);
    const qs = U.sample(letters, Math.min(12, letters.length)).map((l, i) => {
      const type = i % 2 === 0 ? 'see' : 'hear';
      // ㅐ/ㅔ, ㅒ/ㅖ and ㅙ/ㅞ/ㅚ sound the same for most speakers — never pit them against each other
      const same = ['ㅐㅔ', 'ㅒㅖ', 'ㅙㅞㅚ'].find((g) => g.includes(l.ch)) || l.ch;
      const pool = letters.filter((x) => !same.includes(x.ch));
      const opts = U.shuffle([l].concat(U.sample(pool, 3)));
      return { l, type, opts };
    });
    Q = { set, qs, i: 0, right: 0, answered: false };
  }
  function quiz() {
    if (!Q) return `<p class="lead">Choose what to practise. Score 80%+ to complete a section.</p>
      <div class="tiles">
        <button class="tile" data-quiz="vowels">ㅏ<b>Vowels</b><small>${Store.data.done.hangul.vowels ? '✓ completed' : '21 letters'}</small></button>
        <button class="tile" data-quiz="consonants">ㄱ<b>Consonants</b><small>${Store.data.done.hangul.consonants ? '✓ completed' : '19 letters'}</small></button>
        <button class="tile" data-quiz="all">가<b>Everything</b><small>mixed review</small></button>
      </div>`;
    if (Q.i >= Q.qs.length) {
      const pct = Math.round((Q.right / Q.qs.length) * 100);
      const pass = pct >= 80;
      if (pass && Q.set !== 'all') { Store.data.done.hangul[Q.set] = true; Store.save(); }
      if (pass && Q.set === 'all') { Store.data.done.hangul.vowels = Store.data.done.hangul.consonants = true; Store.save(); }
      return `<div class="done-screen"><div class="done-emoji">${pass ? '🏆' : '💪'}</div><h2>${pct}%</h2>
        <p>${pass ? 'Excellent — section complete!' : 'Keep practising — you need 80% to complete it.'}</p>
        <div class="actions center"><button class="btn" data-quiz="${Q.set}">Try again</button><button class="btn primary" data-quizmenu>Done</button></div></div>`;
    }
    const q = Q.qs[Q.i];
    return `<div class="quiz-box">
      <div class="q-progress">${UI.bar(Q.i / Q.qs.length)}<small>${Q.i + 1} / ${Q.qs.length}</small></div>
      ${q.type === 'see' ? `<p class="muted">What sound does this letter make?</p><div class="q-letter">${q.l.ch}</div>`
        : `<p class="muted">Listen. Which letter is it?</p><div class="q-letter">${UI.spk(q.l.ex, 'huge')}</div>`}
      <div class="q-opts">${q.opts.map((o, j) => `<button class="opt" data-o="${j}">${q.type === 'see' ? o.rom : o.ch}</button>`).join('')}</div>
      <div class="q-fb"></div>
    </div>`;
  }

  // ── reading ──
  let RD = null;
  function readStart() {
    const words = H().reading;
    RD = { list: U.sample(words, 10), i: 0, right: 0, answered: false };
  }
  function read() {
    if (!RD) readStart();
    if (RD.i >= RD.list.length) {
      Store.data.done.hangul.reading = true; Store.save();
      return `<div class="done-screen"><div class="done-emoji">📚</div><h2>${RD.right} / ${RD.list.length}</h2><p>You can read Korean! Many everyday words are borrowed from English.</p>
        <div class="actions center"><button class="btn" data-readagain>Another round</button><a class="btn primary" href="#/review">Start learning words →</a></div></div>`;
    }
    const [ko, en] = RD.list[RD.i];
    const opts = U.shuffle([en].concat(U.sample(H().reading.filter((x) => x[1] !== en).map((x) => x[1]), 3)));
    RD.opts = opts;
    return `<div class="quiz-box">
      <div class="q-progress">${UI.bar(RD.i / RD.list.length)}<small>${RD.i + 1} / ${RD.list.length}</small></div>
      <p class="muted">Sound it out, letter by letter. What is it?</p>
      <div class="q-letter word">${ko}</div>
      <div class="q-opts">${opts.map((o, j) => `<button class="opt" data-r="${j}">${U.esc(o)}</button>`).join('')}</div>
      <div class="q-fb"></div></div>`;
  }

  K.Views.hangul = {
    tab: 'learn',
    render(el) {
      const self = this;
      const draw = () => {
        el.innerHTML = `<h1>Hangul <span class="ko muted">한글</span></h1>
          <div class="tabs">${TABS.map(([k, t]) => `<button class="tab ${self.tab === k ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>
          <div class="tab-body">${{ learn, build, batchim, quiz, read }[self.tab]()}</div>`;
        bind();
      };
      const bind = () => {
        UI.$$('[data-tab]', el).forEach((b) => (b.onclick = () => { self.tab = b.dataset.tab; draw(); }));
        if (self.tab === 'build') {
          const sel = { cho: 'ㄱ', jung: 'ㅏ', jong: '' };
          const upd = () => {
            const s = Hangul.syllable(sel.cho, sel.jung, sel.jong);
            UI.$('#bSyl', el).textContent = s; UI.$('#bRom', el).textContent = Hangul.romanize(s);
          };
          UI.$$('.b-row', el).forEach((row) => row.addEventListener('click', (e) => {
            const b = e.target.closest('.bk'); if (!b) return;
            UI.$$('.bk', row).forEach((x) => x.classList.remove('on')); b.classList.add('on');
            sel[row.dataset.part] = b.dataset.v; upd(); Speech.speak(UI.$('#bSyl', el).textContent);
          }));
          UI.$('#bSay', el).onclick = () => Speech.speak(UI.$('#bSyl', el).textContent);
        }
        const bd = UI.$('[data-batchim-done]', el);
        if (bd) bd.onclick = () => { Store.data.done.hangul.batchim = true; Store.save(); Store.addXP(10); draw(); };
        UI.$$('[data-quiz]', el).forEach((b) => (b.onclick = () => { quizStart(b.dataset.quiz); draw(); autoplayQ(); }));
        const qm = UI.$('[data-quizmenu]', el); if (qm) qm.onclick = () => { Q = null; draw(); };
        UI.$$('[data-o]', el).forEach((b) => (b.onclick = () => {
          if (Q.answered) return;
          Q.answered = true;
          const q = Q.qs[Q.i], o = q.opts[+b.dataset.o];
          const ok = o.ch === q.l.ch;
          if (ok) { Q.right++; Store.addXP(1); }
          b.classList.add(ok ? 'right' : 'wrong');
          UI.$$('[data-o]', el).forEach((x) => { if (q.opts[+x.dataset.o].ch === q.l.ch) x.classList.add('right'); });
          UI.$('.q-fb', el).innerHTML = `<b>${q.l.ch}</b> = ${q.l.rom} — ${U.esc(q.l.desc)} ${UI.spk(q.l.ex)} <button class="btn small primary" data-next>Next →</button>`;
          Speech.speak(q.l.ex);
          UI.$('[data-next]', el).onclick = () => { Q.i++; Q.answered = false; draw(); autoplayQ(); };
        }));
        UI.$$('[data-r]', el).forEach((b) => (b.onclick = () => {
          if (RD.answered) return;
          RD.answered = true;
          const [ko, en] = RD.list[RD.i];
          const ok = RD.opts[+b.dataset.r] === en;
          if (ok) { RD.right++; Store.addXP(1); }
          b.classList.add(ok ? 'right' : 'wrong');
          UI.$$('[data-r]', el).forEach((x) => { if (RD.opts[+x.dataset.r] === en) x.classList.add('right'); });
          UI.$('.q-fb', el).innerHTML = `<b>${ko}</b> <i>${Hangul.romanize(ko)}</i> = ${U.esc(en)} ${UI.spk(ko)} <button class="btn small primary" data-next>Next →</button>`;
          Speech.speak(ko);
          UI.$('[data-next]', el).onclick = () => { RD.i++; RD.answered = false; draw(); };
        }));
        const ra = UI.$('[data-readagain]', el); if (ra) ra.onclick = () => { readStart(); draw(); };
      };
      const autoplayQ = () => { if (Q && Q.qs[Q.i] && Q.qs[Q.i].type === 'hear') setTimeout(() => Speech.speak(Q.qs[Q.i].l.ex), 250); };
      draw();
    }
  };
})(window.K);
