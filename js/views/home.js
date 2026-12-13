(function (K) {
  'use strict';
  const { U, Store, SRS, UI } = K;
  K.Views = K.Views || {};

  function unitProgress(u) {
    const cards = Store.data.cards;
    const seen = u.wordIds.filter((id) => cards[id + ':rec'] && cards[id + ':rec'].state !== 'new').length;
    const mature = u.wordIds.filter((id) => { const c = cards[id + ':rec']; return c && c.state === 'review'; }).length;
    const grammar = KDATA.grammar.filter((g) => g.unit === u.id);
    const dialogues = KDATA.dialogues.filter((d) => d.unit === u.id);
    const stories = KDATA.stories.filter((s) => s.unit === u.id);
    const d = Store.data.done;
    const items = [
      ...grammar.map((g) => ({ type: 'grammar', id: g.id, title: g.title, done: !!d.grammar[g.id], go: '#/grammar/' + g.id, icon: '📐' })),
      ...dialogues.map((x) => ({ type: 'dialogue', id: x.id, title: x.titleEn, done: !!d.dialogues[x.id], go: '#/talk/' + x.id, icon: '💬' })),
      ...stories.map((x) => ({ type: 'story', id: x.id, title: x.titleEn, done: !!d.stories[x.id], go: '#/stories/' + x.id, icon: '📖' }))
    ];
    return { seen, mature, total: u.wordIds.length, items, pct: (seen / u.wordIds.length) * 0.6 + (items.filter((i) => i.done).length / Math.max(1, items.length)) * 0.4 };
  }
  K.unitProgress = unitProgress;

  function nextStep() {
    const hd = Store.data.done.hangul;
    if (!hd.vowels || !hd.consonants) return { icon: '🔤', title: 'Learn Hangul, the Korean alphabet', sub: 'It takes about an hour — and unlocks everything else.', go: '#/hangul' };
    const c = SRS.counts();
    if (c.learning + c.review > 0) return { icon: '🃏', title: `Review ${c.learning + c.review} due card${c.learning + c.review > 1 ? 's' : ''}`, sub: 'Reviews first — they keep what you\'ve learned from slipping away.', go: '#/review' };
    for (const u of KDATA.units) {
      const p = unitProgress(u);
      const g = p.items.find((i) => i.type === 'grammar' && !i.done);
      if (p.seen < 5 && c.newCount > 0) return { icon: u.icon, title: `Start ${u.title}: learn new words`, sub: `${p.total} words in this unit`, go: '#/review', unit: u.id };
      if (g) return { icon: '📐', title: g.title, sub: `Grammar · ${u.title}`, go: g.go };
      const rest = p.items.find((i) => !i.done);
      if (p.seen >= p.total * 0.5 && rest) return { icon: rest.icon, title: rest.title, sub: `${rest.type[0].toUpperCase() + rest.type.slice(1)} · ${u.title}`, go: rest.go };
      if (p.seen < p.total) return { icon: u.icon, title: `Keep going with ${u.title}`, sub: `${p.total - p.seen} new words left in this unit`, go: '#/review', unit: u.id };
    }
    return { icon: '✨', title: 'Chat with your AI partner', sub: 'Put everything together in real conversation.', go: '#/talk/ai' };
  }

  function heatmap() {
    const weeks = 17, cells = [];
    const start = new Date(); start.setDate(start.getDate() - (weeks * 7 - 1) - start.getDay());
    for (let i = 0; i < weeks * 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      if (d > new Date()) { cells.push('<i class="hm-empty"></i>'); continue; }
      const key = U.today(d), h = Store.data.history[key];
      const xp = h ? h.xp : 0;
      const lvl = xp === 0 ? 0 : xp < 20 ? 1 : xp < 50 ? 2 : xp < 100 ? 3 : 4;
      cells.push(`<i class="hm l${lvl}" title="${key}: ${xp} XP"></i>`);
    }
    return `<div class="heatmap">${cells.join('')}</div>`;
  }

  K.Views.home = {
    render(el) {
      const day = Store.day();
      const goal = Store.s.dailyGoal || 60;
      const c = SRS.counts();
      const st = SRS.stats();
      const ns = nextStep();
      const fc = SRS.forecast(14);
      const fmax = Math.max(1, ...fc);
      const hour = new Date().getHours();
      const greet = hour < 12 ? '좋은 아침이에요' : hour < 18 ? '안녕하세요' : '좋은 저녁이에요';
      const greetEn = hour < 12 ? 'Good morning' : hour < 18 ? 'Hello' : 'Good evening';
      el.innerHTML = `
      <section class="hero">
        <div>
          <h1 class="ko-title">${greet}! ${UI.spk(greet)}</h1>
          <p class="muted">${greetEn} · ${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <div class="hero-stats">
            <div class="stat"><span class="big">🔥 ${Store.data.streak.last === U.today() || Store.data.streak.last === U.dayOffset(-1) ? Store.data.streak.count : 0}</span><small>day streak</small></div>
            <div class="stat"><span class="big">${Store.data.xp}</span><small>total XP</small></div>
            <div class="stat"><span class="big">${st.young + st.mature}</span><small>words learned</small></div>
          </div>
        </div>
        ${UI.ring(day.xp / goal, 132, day.xp + '<span class="of">/' + goal + '</span>', 'XP today')}
      </section>

      <a class="next-step" href="${ns.go}" data-unit="${ns.unit || ''}">
        <span class="ns-icon">${ns.icon}</span>
        <span><small>UP NEXT</small><b>${U.esc(ns.title)}</b><span class="muted">${U.esc(ns.sub)}</span></span>
        <span class="ns-go">→</span>
      </a>

      <section class="grid-2">
        <div class="card">
          <h3>Study cards</h3>
          <div class="due-row">
            <div class="due learning"><b>${c.learning}</b><small>learning</small></div>
            <div class="due review"><b>${c.review}</b><small>review</small></div>
            <div class="due new"><b>${c.newCount}</b><small>new</small></div>
          </div>
          <button class="btn primary block" data-go="#/review">${c.learning + c.review + c.newCount ? 'Start studying' : 'All caught up — study extra'}</button>
          <div class="forecast" title="Reviews due over the next 14 days">
            ${fc.map((n, i) => `<div class="fc-col" title="${i === 0 ? 'Today' : '+' + i + 'd'}: ${n}"><i style="height:${(n / fmax) * 100}%"></i></div>`).join('')}
          </div>
          <small class="muted">Upcoming reviews · next 14 days</small>
        </div>
        <div class="card">
          <h3>Your words</h3>
          <div class="stack-bar">
            ${['mature', 'young', 'learning', 'unseen'].map((k) => `<i class="sb-${k}" style="flex:${st[k] + (k === 'unseen' ? st.new : 0)}"></i>`).join('')}
          </div>
          <div class="legend">
            <span><i class="sb-mature"></i>Mature ${st.mature}</span><span><i class="sb-young"></i>Young ${st.young}</span>
            <span><i class="sb-learning"></i>Learning ${st.learning}</span><span><i class="sb-unseen"></i>Unseen ${st.unseen + st.new}</span>
          </div>
          <h3 style="margin-top:18px">Activity</h3>
          ${heatmap()}
          <small class="muted">Best streak: ${Store.data.streak.best || 0} days</small>
        </div>
      </section>

      <section>
        <h2>Learning path</h2>
        <div class="path">
          <a class="unit-card ${Store.data.done.hangul.vowels && Store.data.done.hangul.consonants ? 'done' : ''}" href="#/hangul">
            <span class="u-icon">🔤</span>
            <div class="u-body"><b>Hangul</b> <span class="ko muted">한글</span>
              ${UI.bar(['vowels', 'consonants', 'batchim', 'reading'].filter((k) => Store.data.done.hangul[k]).length / 4)}
              <small class="muted">Letters, sounds, syllable blocks</small></div>
          </a>
          ${KDATA.units.map((u, i) => {
            const p = unitProgress(u);
            return `<div class="unit-card">
              <span class="u-icon">${u.icon}</span>
              <div class="u-body">
                <div class="u-title"><b>${i + 1}. ${U.esc(u.title)}</b> <span class="ko muted">${u.ko}</span></div>
                ${UI.bar(p.pct)}
                <div class="u-items">
                  <button class="chip" data-study="${u.id}">🃏 Words ${p.seen}/${p.total}</button>
                  ${p.items.map((it) => `<a class="chip ${it.done ? 'done' : ''}" href="${it.go}">${it.done ? '✓' : it.icon} ${U.esc(it.title)}</a>`).join('')}
                </div>
              </div>
            </div>`;
          }).join('')}
        </div>
      </section>`;

      UI.$$('[data-study]', el).forEach((b) => b.addEventListener('click', () => { Store.data.unitFocus = b.dataset.study; Store.save(); location.hash = '#/review'; }));
      const nsEl = UI.$('.next-step', el);
      nsEl.addEventListener('click', () => { if (nsEl.dataset.unit) { Store.data.unitFocus = nsEl.dataset.unit; Store.save(); } });
    }
  };
})(window.K);
