/* App shell & router */
(function (K) {
  'use strict';
  const { Store, UI, Speech, SRS } = K;

  const NAV = [
    ['home', '🏠', 'Home'], ['review', '🃏', 'Study'], ['hangul', '🔤', 'Hangul'], ['stories', '📖', 'Stories'],
    ['talk', '💬', 'Talk'], ['grammar', '📐', 'Grammar'], ['words', '📚', 'Words'], ['settings', '⚙️', 'Settings']
  ];

  K.applyTheme = function () {
    const t = Store.s.theme;
    const dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  };

  function navBadge() {
    const c = SRS.counts();
    const n = c.learning + c.review;
    UI.$$('.nav-review .badge-n').forEach((b) => { b.textContent = n || ''; b.style.display = n ? '' : 'none'; });
    const xp = UI.$('#xpToday');
    if (xp) xp.textContent = Store.day().xp + ' XP';
  }

  function route() {
    const [, view, param] = (location.hash || '#/home').split('/');
    const name = K.Views[view] ? view : 'home';
    UI.closeGloss();
    Speech.stop();
    UI.$$('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.v === name));
    const main = UI.$('#main');
    main.className = 'view-' + name;
    main.innerHTML = '';
    try { K.Views[name].render(main, param ? decodeURIComponent(param) : undefined); }
    catch (err) { console.error(err); main.innerHTML = `<div class="card"><h2>Something went wrong</h2><pre>${K.U.esc(err.stack || err.message)}</pre></div>`; }
    window.scrollTo(0, 0);
    navBadge();
  }

  function shell() {
    document.body.innerHTML = `
      <aside class="side">
        <div class="brand"><span class="logo">한</span><div><b>Hanbit</b><small>한빛 · Korean</small></div></div>
        <nav class="nav">${NAV.map(([v, i, t]) => `<a href="#/${v}" data-v="${v}" class="nav-${v}"><span class="ni">${i}</span><span class="nt">${t}</span>${v === 'review' ? '<span class="badge-n"></span>' : ''}</a>`).join('')}</nav>
        <div class="side-foot"><span id="xpToday"></span></div>
      </aside>
      <main id="main"></main>`;
  }

  K.onXP = () => navBadge();

  function start() {
    Store.load();
    K.applyTheme();
    Speech.init();
    shell();
    window.addEventListener('hashchange', route);
    if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', K.applyTheme);
    route();
    setInterval(navBadge, 60000);
    if (!Store.data.welcomed) welcome();
  }

  function welcome() {
    const m = UI.modal(`<div class="center"><div class="logo big">한</div><h2>환영합니다! Welcome to Hanbit</h2></div>
      <p>Your complete Korean study system. A balanced daily routine:</p>
      <ol class="welcome-list">
        <li><b>🔤 Hangul first</b> — learn the alphabet (about an hour).</li>
        <li><b>🃏 Study cards daily</b> — spaced repetition shows each word right before you'd forget it. ~15 minutes a day.</li>
        <li><b>📐 Grammar + 📖 Stories</b> — see your words in real sentences. Tap any word for its meaning.</li>
        <li><b>💬 Talk</b> — role-play real situations by choosing, typing, then <i>speaking</i> your replies.</li>
      </ol>
      <p class="muted small">No Korean keyboard? Just type on your normal keyboard — the <b>한</b> button converts it (r→ㄱ, k→ㅏ = 가). Use <b>Chrome or Edge</b> for the best voices and speech recognition.</p>
      <div class="actions center"><button class="btn primary" data-go="#/hangul">Start with Hangul</button><button class="btn" data-skip>I can already read Hangul</button></div>`, { onClose: () => { Store.data.welcomed = true; Store.save(); } });
    UI.$('[data-go]', m).addEventListener('click', () => m.close());
    UI.$('[data-skip]', m).onclick = () => { Store.data.done.hangul.vowels = Store.data.done.hangul.consonants = true; Store.save(); m.close(); location.hash = '#/review'; route(); };
  }

  document.addEventListener('DOMContentLoaded', start);
})(window.K);
