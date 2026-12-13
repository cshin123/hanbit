(function (K) {
  'use strict';
  const { U, Store, UI, Speech } = K;
  K.Views = K.Views || {};

  K.Views.settings = {
    render(el) {
      const s = Store.s;
      const voices = Speech.voices;
      el.innerHTML = `<h1>Settings <span class="ko muted">설정</span></h1>

      <div class="card"><h3>Daily study</h3>
        <div class="field"><label>New words per day</label><input type="number" min="0" max="100" data-k="newPerDay" value="${s.newPerDay}" class="inp short"><small class="muted">10 is a sustainable pace (~15 min/day). Each new word creates reviews for weeks.</small></div>
        <div class="field"><label>Daily XP goal</label><input type="number" min="10" max="500" step="10" data-k="dailyGoal" value="${s.dailyGoal}" class="inp short"></div>
        <div class="field check"><label><input type="checkbox" data-k="typeProduction" ${s.typeProduction !== false ? 'checked' : ''}> Type answers on English → Korean cards</label><small class="muted">Typing is harder but builds much stronger recall.</small></div>
        <div class="field check"><label><input type="checkbox" data-k="listening" ${s.listening ? 'checked' : ''}> Listening mode for Korean → English cards</label><small class="muted">Hear the word instead of reading it — great for training your ear.</small></div>
        <div class="field check"><label><input type="checkbox" data-k="romanization" ${s.romanization ? 'checked' : ''}> Show romanization</label><small class="muted">Helpful at the very start, but switch it off once you can read Hangul.</small></div>
      </div>

      <div class="card"><h3>Audio</h3>
        <div class="field check"><label><input type="checkbox" data-k="autoplay" ${s.autoplay ? 'checked' : ''}> Play audio automatically</label></div>
        <div class="field"><label>Korean voice</label>
          ${voices.length ? `<select data-k="voice" class="inp"><option value="">Best available</option>${voices.map((v) => `<option value="${U.esc(v.name)}" ${s.voice === v.name ? 'selected' : ''}>${U.esc(v.name)}</option>`).join('')}</select>`
            : '<p class="bad-text small">No Korean voice found. On Windows: Settings → Time & language → Language & region → Add a language → 한국어 (Korean), and include "Text-to-speech". Microsoft Edge also has built-in natural Korean voices.</p>'}
          <button class="btn small" data-test>🔊 Test voice</button></div>
        <div class="field"><label>Speech speed: <b data-ratev>${s.rate}</b></label><input type="range" min="0.5" max="1.3" step="0.05" value="${s.rate}" data-k="rate"></div>
        <div class="field"><small class="muted">Speech recognition (🎤): ${Speech.canListen ? '✓ available' : '✗ not available — use Chrome or Edge'}.</small></div>
      </div>

      <div class="card"><h3>✨ AI features (optional)</h3>
        <p class="muted small">Unlocks the AI conversation partner, AI-generated stories, and sentence explanations. Your key is stored only in this browser's local storage and sent only to api.anthropic.com. Create a key at console.anthropic.com — usage is billed to your Anthropic account.</p>
        <div class="field"><label>Anthropic API key</label><input type="password" class="inp" data-k="apiKey" value="${U.esc(s.apiKey)}" placeholder="sk-ant-…" autocomplete="off"></div>
        <div class="field"><label>Model</label><input class="inp" data-k="model" value="${U.esc(s.model)}"><small class="muted">Default: claude-sonnet-5-5. Use claude-haiku-5-5 for cheaper, faster replies.</small></div>
        <div class="field"><label>Your level (for AI)</label><select class="inp" data-k="level">${Object.keys(K.AI.LEVELS).map((k) => `<option value="${k}" ${s.level === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
        <button class="btn" data-testai>Test connection</button> <span data-airesult class="small"></span>
      </div>

      <div class="card"><h3>Appearance</h3>
        <div class="field"><label>Theme</label><select class="inp" data-k="theme"><option value="light" ${s.theme === 'light' ? 'selected' : ''}>Light (hanji)</option><option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>Dark (night)</option><option value="auto" ${s.theme === 'auto' ? 'selected' : ''}>Follow system</option></select></div>
      </div>

      <div class="card"><h3>Your data</h3>
        <p class="muted small">Progress is saved in this browser. Export a backup now and then — especially before clearing browser data or switching computers.</p>
        <div class="actions"><button class="btn" data-export>⬇ Export backup</button>
        <label class="btn">⬆ Import backup<input type="file" accept=".json,application/json" data-import hidden></label>
        <button class="btn ghost danger" data-reset>Reset all progress</button></div>
      </div>`;

      UI.$$('[data-k]', el).forEach((inp) => {
        const k = inp.dataset.k;
        const ev = inp.type === 'range' || inp.type === 'text' || inp.type === 'password' || inp.type === 'number' ? 'input' : 'change';
        inp.addEventListener(ev, () => {
          let v = inp.type === 'checkbox' ? inp.checked : inp.value;
          if (inp.type === 'number' || inp.type === 'range') v = +v;
          s[k] = v; Store.save();
          if (k === 'rate') UI.$('[data-ratev]', el).textContent = v;
          if (k === 'theme') K.applyTheme();
        });
      });
      UI.$('[data-test]', el).onclick = () => Speech.speak('안녕하세요! 한국어 공부를 시작해 볼까요?');
      UI.$('[data-testai]', el).onclick = async () => {
        const out = UI.$('[data-airesult]', el);
        out.textContent = 'Testing…';
        try { const t = await K.AI.test(); out.innerHTML = `<span class="ok-text">✓ ${U.esc(t)}</span>`; }
        catch (err) { out.innerHTML = `<span class="bad-text">${U.esc(err.message)}</span>`; }
      };
      UI.$('[data-export]', el).onclick = () => {
        const blob = new Blob([Store.export()], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'korean-progress-' + U.today() + '.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      };
      UI.$('[data-import]', el).onchange = (e) => {
        const f = e.target.files[0]; if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          try { Store.import(r.result); UI.toast('Backup restored ✓'); K.applyTheme(); this.render(el); }
          catch (err) { UI.toast('That file is not a valid backup', 'bad'); }
        };
        r.readAsText(f);
      };
      UI.$('[data-reset]', el).onclick = () => {
        const m = UI.modal(`<h2>Reset all progress?</h2><p>This deletes every card, streak, XP and completed lesson in this browser. It cannot be undone — export a backup first if you might want it back.</p>
          <div class="actions"><button class="btn" data-no>Cancel</button><button class="btn danger" data-yes>Yes, reset everything</button></div>`);
        UI.$('[data-no]', m).onclick = () => m.close();
        UI.$('[data-yes]', m).onclick = () => { Store.reset(); m.close(); K.applyTheme(); location.hash = '#/home'; UI.toast('Progress reset'); };
      };
    }
  };
})(window.K);
