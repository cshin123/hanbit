(function (K) {
  'use strict';
  const { U, Store, UI, Speech } = K;
  K.Views = K.Views || {};

  K.Views.grammar = {
    render(el, id) {
      if (id) return this.lesson(el, id);
      el.innerHTML = `<h1>Grammar <span class="ko muted">문법</span></h1>
        <p class="lead">Short, practical lessons. Each one ends with a quick quiz.</p>
        ${KDATA.units.map((u) => {
          const gs = KDATA.grammar.filter((g) => g.unit === u.id);
          if (!gs.length) return '';
          return `<h3 class="unit-h">${u.icon} ${U.esc(u.title)}</h3><div class="g-list">${gs.map((g) => `
            <a class="g-item ${Store.data.done.grammar[g.id] ? 'done' : ''}" href="#/grammar/${g.id}">
              <span class="g-check">${Store.data.done.grammar[g.id] ? '✓' : '📐'}</span>
              <span><b>${U.esc(g.title)}</b><small class="muted">${U.esc(g.pattern)}</small></span></a>`).join('')}</div>`;
        }).join('')}`;
    },

    lesson(el, id) {
      const list = KDATA.grammar;
      const idx = list.findIndex((g) => g.id === id);
      const g = list[idx];
      if (!g) { el.innerHTML = '<p>Lesson not found.</p>'; return; }
      const next = list[idx + 1];
      const quiz = U.shuffle(g.quiz.map((q) => Object.assign({}, q)));
      let qi = 0, right = 0, answered = false;

      el.innerHTML = `<a href="#/grammar" class="btn ghost small">← All grammar</a>
        <h1>${U.esc(g.title)}</h1>
        <div class="pattern">${U.esc(g.pattern)}</div>
        <div class="card explain">${g.explain}</div>
        <h3>Examples</h3>
        <div class="examples">${g.examples.map((e) => `<div class="ex-line"><div><span class="ko">${U.esc(e[0])}</span> ${UI.spk(e[0])} ${UI.mic(e[0])}</div><div class="muted">${U.esc(e[1])}</div></div>`).join('')}</div>
        <div class="ai-more"></div>
        ${K.AI.hasKey() ? '<button class="btn ghost small" data-more>✨ More examples (AI)</button>' : ''}
        <h3>Quick quiz</h3>
        <div class="card quiz-card"></div>`;

      const qc = UI.$('.quiz-card', el);
      const drawQ = () => {
        if (qi >= quiz.length) {
          const pass = right >= Math.ceil(quiz.length * 0.66);
          if (pass && !Store.data.done.grammar[g.id]) { Store.data.done.grammar[g.id] = true; Store.addXP(15); }
          qc.innerHTML = `<div class="center"><div class="done-emoji">${pass ? '🎯' : '🔁'}</div><h3>${right} / ${quiz.length}</h3>
            <p>${pass ? 'Lesson complete!' : 'Review the explanation and try again.'}</p>
            <div class="actions center"><button class="btn" data-retry>Retry quiz</button>${next ? `<a class="btn primary" href="#/grammar/${next.id}">Next: ${U.esc(next.title)} →</a>` : '<a class="btn primary" href="#/grammar">All lessons</a>'}</div></div>`;
          UI.$('[data-retry]', qc).onclick = () => { qi = 0; right = 0; drawQ(); };
          return;
        }
        const q = quiz[qi];
        answered = false;
        qc.innerHTML = `<div class="q-progress">${UI.bar(qi / quiz.length)}<small>${qi + 1} / ${quiz.length}</small></div>
          <div class="q-sentence">${U.esc(q.q).replace('___', '<span class="blank">___</span>')}</div>
          <div class="muted">${U.esc(q.en)}</div>
          <div class="q-opts">${q.opts.map((o, j) => `<button class="opt" data-o="${j}">${U.esc(o)}</button>`).join('')}</div>
          <div class="q-fb"></div>`;
        UI.$$('[data-o]', qc).forEach((b) => (b.onclick = () => {
          if (answered) return;
          answered = true;
          const ok = +b.dataset.o === q.a;
          if (ok) { right++; Store.addXP(1); }
          b.classList.add(ok ? 'right' : 'wrong');
          UI.$(`[data-o="${q.a}"]`, qc).classList.add('right');
          const full = q.q.includes('→') ? q.opts[q.a] : q.q.replace('___', q.opts[q.a]).replace(/\s*\(.*?\)\s*$/, '');
          UI.$('.blank', qc).textContent = q.opts[q.a];
          UI.$('.q-fb', qc).innerHTML = `${ok ? '<span class="ok-text">✓ Correct</span>' : '<span class="bad-text">✗ Not quite</span>'} — <span class="ko">${U.esc(full)}</span> ${UI.spk(full)}
            <button class="btn small primary" data-next>Next →</button>`;
          Speech.speak(full);
          UI.$('[data-next]', qc).onclick = () => { qi++; drawQ(); };
        }));
      };
      drawQ();

      const more = UI.$('[data-more]', el);
      if (more) more.onclick = async () => {
        more.disabled = true; more.textContent = 'Generating…';
        try {
          const ex = await K.AI.moreExamples(g.title, g.pattern);
          UI.$('.ai-more', el).innerHTML = `<div class="examples ai">${ex.map((e) => `<div class="ex-line"><div><span class="ko">${U.esc(e[0])}</span> ${UI.spk(e[0])}</div><div class="muted">${U.esc(e[1])}</div></div>`).join('')}</div>`;
          more.remove();
        } catch (err) { UI.toast(err.message, 'bad'); more.disabled = false; more.textContent = '✨ More examples (AI)'; }
      };
    }
  };
})(window.K);
