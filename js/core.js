/* Core: storage, utilities, Hangul engine, speech, spaced repetition (FSRS). */
window.K = window.K || {};
(function (K) {
  'use strict';

  // ───────────────────────── Utilities ─────────────────────────
  const U = (K.U = {
    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    attr(s) { return encodeURIComponent(String(s == null ? '' : s)); },
    unattr(s) { try { return decodeURIComponent(s); } catch (e) { return s; } },
    today(d) {
      d = d || new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    },
    dayOffset(n) { const d = new Date(); d.setDate(d.getDate() + n); return U.today(d); },
    clamp(x, a, b) { return Math.max(a, Math.min(b, x)); },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    },
    sample(arr, n) { return U.shuffle(arr).slice(0, n); },
    fmtInterval(ms) {
      const m = ms / 60000;
      if (m < 60) return Math.max(1, Math.round(m)) + 'm';
      const h = m / 60;
      if (h < 24) return Math.round(h) + 'h';
      const d = h / 24;
      if (d < 30) return Math.round(d) + 'd';
      if (d < 365) return (d / 30).toFixed(d < 60 ? 1 : 0).replace('.0', '') + 'mo';
      return (d / 365).toFixed(1).replace('.0', '') + 'y';
    },
    stripPunct(s) { return String(s).replace(/[.,!?"'“”‘’…~()\[\]:;]/g, '').trim(); },
    normalizeAnswer(s) { return U.stripPunct(s).replace(/\s+/g, ' ').trim(); },
    uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  });

  // ───────────────────────── Storage ─────────────────────────
  const DEFAULTS = () => ({
    version: 1,
    cards: {},
    xp: 0,
    streak: { count: 0, last: null, best: 0 },
    history: {},
    settings: {
      newPerDay: 10, dailyGoal: 60, romanization: false, autoplay: true, listening: false,
      typeProduction: true, rate: 0.9, voice: '', apiKey: '', model: 'claude-sonnet-5-5', level: 'beginner', theme: 'light'
    },
    done: { grammar: {}, stories: {}, dialogues: {}, hangul: {} },
    custom: { words: [], stories: [] },
    unitFocus: null
  });

  function merge(base, over) {
    if (!over || typeof over !== 'object') return base;
    Object.keys(over).forEach((k) => {
      if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && over[k] && typeof over[k] === 'object' && !Array.isArray(over[k])) merge(base[k], over[k]);
      else base[k] = over[k];
    });
    return base;
  }

  const Store = (K.Store = {
    KEY: 'hanbit.korean.v1',
    data: null,
    load() {
      let raw = null;
      try { raw = localStorage.getItem(this.KEY); } catch (e) { /* storage blocked */ }
      try { this.data = merge(DEFAULTS(), raw ? JSON.parse(raw) : {}); } catch (e) { this.data = DEFAULTS(); }
      return this.data;
    },
    save() {
      try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); return true; }
      catch (e) { console.warn('Save failed', e); return false; }
    },
    get s() { return this.data.settings; },
    day(d) {
      d = d || U.today();
      const h = this.data.history;
      if (!h[d]) h[d] = { xp: 0, reviews: 0, newCards: 0, minutes: 0 };
      return h[d];
    },
    addXP(n) {
      const t = U.today();
      const st = this.data.streak;
      if (st.last !== t) {
        st.count = st.last === U.dayOffset(-1) ? st.count + 1 : 1;
        st.last = t;
        st.best = Math.max(st.best || 0, st.count);
      }
      this.day().xp += n;
      this.data.xp += n;
      this.save();
      if (K.onXP) K.onXP(n);
    },
    export() { return JSON.stringify(this.data, null, 1); },
    import(json) { this.data = merge(DEFAULTS(), JSON.parse(json)); this.save(); },
    reset() { this.data = DEFAULTS(); this.save(); }
  });

  // ───────────────────────── Words ─────────────────────────
  K.Words = {
    _map: null,
    map() {
      if (!this._map) {
        this._map = {};
        (window.KDATA.vocab || []).forEach((w) => (this._map[w.id] = w));
      }
      return this._map;
    },
    get(id) { return this.map()[id] || (Store.data.custom.words || []).find((w) => w.id === id); },
    all() { return (window.KDATA.vocab || []).concat(Store.data.custom.words || []); },
    findByKo(ko) {
      const k = U.stripPunct(ko);
      return this.all().find((w) => U.stripPunct(w.ko) === k);
    },
    addCustom(ko, en, exKo, exEn, source) {
      ko = (ko || '').trim(); en = (en || '').trim();
      if (!ko || !en) return null;
      const existing = this.findByKo(ko);
      if (existing) return existing;
      const w = { id: 'c-' + U.uid(), unit: 'custom', ko, en, exKo: exKo || '', exEn: exEn || '', source: source || 'manual', added: Date.now() };
      Store.data.custom.words.push(w);
      Store.save();
      return w;
    }
  };

  // ───────────────────────── Hangul engine ─────────────────────────
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
  const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const VCOMB = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
  const JCOMB = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
  const VSPLIT = {}; Object.keys(VCOMB).forEach((k) => (VSPLIT[VCOMB[k]] = k.split('')));
  const JSPLIT = {}; Object.keys(JCOMB).forEach((k) => (JSPLIT[JCOMB[k]] = k.split('')));
  const isVowel = (c) => JUNG.includes(c);
  const isCons = (c) => CHO.includes(c) || JSPLIT[c] !== undefined;

  // 2-beolsik (standard Korean keyboard) layout
  const KEYMAP = {
    q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ',
    a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ',
    z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ',
    Q: 'ㅃ', W: 'ㅉ', E: 'ㄸ', R: 'ㄲ', T: 'ㅆ', O: 'ㅒ', P: 'ㅖ'
  };

  const Hangul = (K.Hangul = {
    CHO, JUNG, JONG, KEYMAP,
    isSyllable(ch) { const c = ch.charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3; },
    hasHangul(s) { return /[가-힣ㄱ-ㆎ]/.test(s); },
    syllable(cho, jung, jong) {
      return String.fromCharCode(0xac00 + (CHO.indexOf(cho) * 21 + JUNG.indexOf(jung)) * 28 + JONG.indexOf(jong || ''));
    },
    parts(ch) {
      const c = ch.charCodeAt(0) - 0xac00;
      return { cho: CHO[Math.floor(c / 588)], jung: JUNG[Math.floor((c % 588) / 28)], jong: JONG[c % 28] };
    },
    hasBatchim(word) {
      const ch = String(word).trim().slice(-1);
      return Hangul.isSyllable(ch) && Hangul.parts(ch).jong !== '';
    },
    // Break text into the key-sequence of jamo (compound vowels/finals split).
    decompose(str) {
      const out = [];
      for (const ch of String(str)) {
        if (Hangul.isSyllable(ch)) {
          const p = Hangul.parts(ch);
          out.push(p.cho);
          (VSPLIT[p.jung] || [p.jung]).forEach((x) => out.push(x));
          if (p.jong) (JSPLIT[p.jong] || [p.jong]).forEach((x) => out.push(x));
        } else if (VSPLIT[ch]) VSPLIT[ch].forEach((x) => out.push(x));
        else if (JSPLIT[ch]) JSPLIT[ch].forEach((x) => out.push(x));
        else out.push(ch);
      }
      return out;
    },
    // Compose a jamo key-sequence into syllables (behaves like a Korean IME).
    compose(seq) {
      let out = '', i = 0;
      while (i < seq.length) {
        const c = seq[i];
        if (CHO.includes(c) && i + 1 < seq.length && isVowel(seq[i + 1])) {
          const cho = c; i++;
          let v = seq[i]; i++;
          if (i < seq.length && VCOMB[v + seq[i]]) { v = VCOMB[v + seq[i]]; i++; }
          let jong = '';
          if (i < seq.length && JONG.includes(seq[i]) && seq[i] !== '' && !(i + 1 < seq.length && isVowel(seq[i + 1]))) {
            jong = seq[i]; i++;
            if (i < seq.length && JCOMB[jong + seq[i]] && !(i + 1 < seq.length && isVowel(seq[i + 1]))) { jong = JCOMB[jong + seq[i]]; i++; }
          }
          out += Hangul.syllable(cho, v, jong);
        } else if (isVowel(c) && i + 1 < seq.length && VCOMB[c + seq[i + 1]]) {
          out += VCOMB[c + seq[i + 1]]; i += 2;
        } else { out += c; i++; }
      }
      return out;
    },
    // Similarity 0..1 based on jamo edit distance (ignores spaces & punctuation)
    similarity(a, b) {
      const A = Hangul.decompose(U.stripPunct(a).replace(/\s+/g, ''));
      const B = Hangul.decompose(U.stripPunct(b).replace(/\s+/g, ''));
      if (!A.length && !B.length) return 1;
      const dp = Array(B.length + 1).fill(0).map((_, j) => j);
      for (let i = 1; i <= A.length; i++) {
        let prev = dp[0]; dp[0] = i;
        for (let j = 1; j <= B.length; j++) {
          const tmp = dp[j];
          dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (A[i - 1] === B[j - 1] ? 0 : 1));
          prev = tmp;
        }
      }
      return 1 - dp[B.length] / Math.max(A.length, B.length);
    },
    // Approximate Revised Romanization (with consonant linking)
    romanize(str) {
      const I = { 'ㄱ': 'g', 'ㄲ': 'kk', 'ㄴ': 'n', 'ㄷ': 'd', 'ㄸ': 'tt', 'ㄹ': 'r', 'ㅁ': 'm', 'ㅂ': 'b', 'ㅃ': 'pp', 'ㅅ': 's', 'ㅆ': 'ss', 'ㅇ': '', 'ㅈ': 'j', 'ㅉ': 'jj', 'ㅊ': 'ch', 'ㅋ': 'k', 'ㅌ': 't', 'ㅍ': 'p', 'ㅎ': 'h' };
      const V = { 'ㅏ': 'a', 'ㅐ': 'ae', 'ㅑ': 'ya', 'ㅒ': 'yae', 'ㅓ': 'eo', 'ㅔ': 'e', 'ㅕ': 'yeo', 'ㅖ': 'ye', 'ㅗ': 'o', 'ㅘ': 'wa', 'ㅙ': 'wae', 'ㅚ': 'oe', 'ㅛ': 'yo', 'ㅜ': 'u', 'ㅝ': 'wo', 'ㅞ': 'we', 'ㅟ': 'wi', 'ㅠ': 'yu', 'ㅡ': 'eu', 'ㅢ': 'ui', 'ㅣ': 'i' };
      const F = { 'ㄱ': 'k', 'ㄲ': 'k', 'ㅋ': 'k', 'ㄳ': 'k', 'ㄺ': 'k', 'ㄴ': 'n', 'ㄵ': 'n', 'ㄶ': 'n', 'ㄷ': 't', 'ㅅ': 't', 'ㅆ': 't', 'ㅈ': 't', 'ㅊ': 't', 'ㅌ': 't', 'ㅎ': 't', 'ㄹ': 'l', 'ㄼ': 'l', 'ㄽ': 'l', 'ㄾ': 'l', 'ㅀ': 'l', 'ㄻ': 'm', 'ㅁ': 'm', 'ㅂ': 'p', 'ㅍ': 'p', 'ㅄ': 'p', 'ㄿ': 'p', 'ㅇ': 'ng' };
      const chars = Array.from(String(str));
      let out = '';
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        if (!Hangul.isSyllable(ch)) { out += ch; continue; }
        const p = Hangul.parts(ch);
        const next = chars[i + 1] && Hangul.isSyllable(chars[i + 1]) ? Hangul.parts(chars[i + 1]) : null;
        const prev = i > 0 && Hangul.isSyllable(chars[i - 1]) ? Hangul.parts(chars[i - 1]) : null;
        let ini = I[p.cho];
        if (p.cho === 'ㄹ' && prev && (prev.jong === 'ㄹ' || prev.jong === 'ㄴ')) ini = 'l';
        if (p.cho === 'ㄴ' && prev && prev.jong === 'ㄹ') ini = 'l';
        if (p.cho === 'ㅇ' && prev && prev.jong && prev.jong !== 'ㅇ' && prev.jong !== 'ㅎ') {
          // linking: the final moves to this syllable
          const single = JSPLIT[prev.jong] ? JSPLIT[prev.jong][1] : prev.jong;
          ini = single === 'ㄹ' ? 'r' : single === 'ㅎ' ? '' : I[single];
        }
        out += ini + V[p.jung];
        if (p.jong) {
          const links = next && next.cho === 'ㅇ' && p.jong !== 'ㅇ';
          if (links) { if (JSPLIT[p.jong]) out += F[JSPLIT[p.jong][0]] || ''; }
          else if (next && ((next.cho === 'ㄹ' && (p.jong === 'ㄹ' || p.jong === 'ㄴ')) || (next.cho === 'ㄴ' && p.jong === 'ㄹ'))) out += 'l';
          else if (next && (next.cho === 'ㄴ' || next.cho === 'ㅁ')) { const f = F[p.jong] || ''; out += f === 'k' ? 'ng' : f === 't' ? 'n' : f === 'p' ? 'm' : f; }
          else out += F[p.jong] || '';
        }
      }
      return out;
    }
  });

  // ───────────────────────── Speech ─────────────────────────
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const Speech = (K.Speech = {
    voices: [],
    canSpeak: 'speechSynthesis' in window,
    canListen: !!SR,
    init() {
      if (!this.canSpeak) return;
      const load = () => {
        this.voices = speechSynthesis.getVoices().filter((v) => /^ko/i.test(v.lang));
        if (K.onVoices) K.onVoices();
      };
      load();
      speechSynthesis.onvoiceschanged = load;
    },
    voice() {
      const pref = Store.s.voice;
      if (pref) { const v = this.voices.find((x) => x.name === pref); if (v) return v; }
      const rank = (v) => (/natural|neural|online/i.test(v.name) ? 0 : /google/i.test(v.name) ? 1 : 2);
      return this.voices.slice().sort((a, b) => rank(a) - rank(b))[0] || null;
    },
    clean(text) { return String(text).replace(/\([^)]*\)/g, '').replace(/[A-Za-z]+/g, (m) => m).trim(); },
    speak(text, opts) {
      opts = opts || {};
      return new Promise((resolve) => {
        if (!this.canSpeak || !text) return resolve();
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(this.clean(text));
        u.lang = 'ko-KR';
        const v = this.voice();
        if (v) u.voice = v;
        u.rate = opts.rate || Store.s.rate || 0.9;
        u.onend = u.onerror = () => resolve();
        speechSynthesis.speak(u);
        // Safety: resolve even if onend never fires
        setTimeout(resolve, 1500 + text.length * 260);
      });
    },
    stop() { if (this.canSpeak) speechSynthesis.cancel(); },
    listen() {
      return new Promise((resolve, reject) => {
        if (!SR) return reject(new Error('Speech recognition is not supported in this browser. Use Chrome or Edge.'));
        const r = new SR();
        r.lang = 'ko-KR';
        r.interimResults = false;
        r.maxAlternatives = 5;
        let done = false;
        r.onresult = (e) => {
          done = true;
          const alts = [];
          for (let i = 0; i < e.results[0].length; i++) alts.push(e.results[0][i].transcript);
          resolve(alts);
        };
        r.onerror = (e) => { done = true; reject(new Error(e.error === 'not-allowed' ? 'Microphone permission denied.' : e.error === 'no-speech' ? 'No speech heard — try again.' : 'Speech error: ' + e.error)); };
        r.onend = () => { if (!done) reject(new Error('No speech heard — try again.')); };
        r.start();
      });
    }
  });

  // ───────────────────────── Spaced repetition (FSRS-4.5) ─────────────────────────
  const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
  const DECAY = -0.5, FACTOR = 19 / 81, RETENTION = 0.9;
  const MIN = 60000, DAY = 86400000;
  const initS = (g) => W[g - 1];
  const initD = (g) => U.clamp(W[4] - (g - 3) * W[5], 1, 10);
  const nextD = (d, g) => U.clamp(W[7] * initD(3) + (1 - W[7]) * (d - W[6] * (g - 3)), 1, 10);
  const R = (t, s) => Math.pow(1 + (FACTOR * t) / s, DECAY);
  const recallS = (d, s, r, g) => s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1));
  const forgetS = (d, s, r) => Math.min(s, W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r)));
  const ivlDays = (s) => Math.max(1, Math.round((s / FACTOR) * (Math.pow(RETENTION, 1 / DECAY) - 1)));

  const SRS = (K.SRS = {
    newCard(wordId, dir) {
      return { id: wordId + ':' + dir, wordId, dir, state: 'new', step: 0, s: 0, d: 0, due: 0, reps: 0, lapses: 0, last: 0, created: Date.now() };
    },
    // Returns a NEW card object scheduled for grade g (1 again, 2 hard, 3 good, 4 easy)
    schedule(card, g, now) {
      now = now || Date.now();
      const c = Object.assign({}, card);
      c.reps++;
      if (c.state === 'new') {
        c.s = initS(g); c.d = initD(g);
        if (g === 1) { c.state = 'learning'; c.step = 0; c.due = now + MIN; }
        else if (g === 2) { c.state = 'learning'; c.step = 0; c.due = now + 6 * MIN; }
        else if (g === 3) { c.state = 'learning'; c.step = 1; c.due = now + 10 * MIN; }
        else { c.state = 'review'; c.ivl = Math.min(ivlDays(c.s), 5); c.due = now + c.ivl * DAY; }
      } else if (c.state === 'learning' || c.state === 'relearning') {
        c.d = nextD(c.d, g);
        if (g === 1) { c.step = 0; c.due = now + (c.state === 'learning' ? MIN : 5 * MIN); }
        else if (g === 2) { c.due = now + 6 * MIN; }
        else if (g === 3 && c.state === 'learning' && c.step < 1) { c.step = 1; c.due = now + 10 * MIN; }
        else {
          if (g === 4) c.s = Math.max(c.s * 1.5, initS(3));
          c.state = 'review'; c.step = 0;
          c.ivl = g === 4 ? Math.max(ivlDays(c.s), 2) : Math.max(1, Math.min(ivlDays(c.s), c.lapses ? 1 : 3));
          c.due = now + c.ivl * DAY;
        }
      } else {
        const t = Math.max(0, (now - c.last) / DAY);
        const r = R(t, c.s);
        if (g === 1) {
          c.lapses++; c.s = Math.max(0.1, forgetS(c.d, c.s, r)); c.d = nextD(c.d, g);
          c.state = 'relearning'; c.step = 0; c.due = now + 10 * MIN;
        } else {
          c.s = recallS(c.d, c.s, r, g); c.d = nextD(c.d, g);
          let ivl = ivlDays(c.s);
          const prev = c.ivl || 1;
          if (g === 2) ivl = Math.max(1, Math.min(ivl, Math.round(prev * 1.2) || 1));
          if (g === 3) ivl = Math.max(ivl, prev + 1);
          if (g === 4) ivl = Math.max(ivl, Math.round(prev * 1.3) + 2);
          if (ivl > 4) ivl = Math.round(ivl * (0.95 + Math.random() * 0.1));
          c.ivl = Math.min(ivl, 3650);
          c.due = now + c.ivl * DAY;
        }
      }
      c.last = now;
      return c;
    },
    preview(card) {
      const now = Date.now();
      const out = {};
      [1, 2, 3, 4].forEach((g) => {
        const saved = Math.random; Math.random = () => 0.5; // stable preview
        out[g] = U.fmtInterval(SRS.schedule(card, g, now).due - now);
        Math.random = saved;
      });
      return out;
    },
    status(card) {
      if (!card || card.state === 'new') return 'new';
      if (card.state !== 'review') return 'learning';
      return (card.ivl || 0) >= 21 ? 'mature' : 'young';
    },
    wordStatus(wordId) {
      const c = Store.data.cards[wordId + ':rec'];
      return SRS.status(c);
    },
    answer(card, g) {
      const wasNew = card.state === 'new';
      const next = SRS.schedule(card, g);
      Store.data.cards[next.id] = next;
      const day = Store.day();
      day.reviews++;
      if (wasNew) day.newCards++;
      // Unlock the production (English → Korean) card once recognition graduates
      if (next.dir === 'rec' && next.state === 'review' && !Store.data.cards[next.wordId + ':prod']) {
        Store.data.cards[next.wordId + ':prod'] = SRS.newCard(next.wordId, 'prod');
      }
      Store.addXP(wasNew ? 3 : g === 1 ? 1 : 2);
      return next;
    },
    // ── queue ──
    dueCards(now) {
      now = now || Date.now();
      return Object.values(Store.data.cards).filter((c) => c.state !== 'new' && c.due <= now && K.Words.get(c.wordId));
    },
    newRemaining() { return Math.max(0, (Store.s.newPerDay | 0) - Store.day().newCards); },
    nextNewCards(n, unitFilter) {
      const out = [];
      const cards = Store.data.cards;
      // 1) pending production cards (unlocked siblings)
      Object.values(cards).forEach((c) => { if (c.state === 'new' && K.Words.get(c.wordId)) out.push(c); });
      out.sort((a, b) => a.created - b.created);
      // 2) words not yet introduced: custom words first, then the unit order
      const pool = (Store.data.custom.words || []).concat(window.KDATA.vocab || []);
      for (const w of pool) {
        if (out.length >= n * 3) break;
        if (unitFilter && w.unit !== unitFilter) continue;
        if (!cards[w.id + ':rec']) out.push(SRS.newCard(w.id, 'rec'));
      }
      if (unitFilter) out.sort((a, b) => (K.Words.get(a.wordId).unit === unitFilter ? 0 : 1) - (K.Words.get(b.wordId).unit === unitFilter ? 0 : 1));
      return out.slice(0, n);
    },
    counts() {
      const now = Date.now();
      const due = SRS.dueCards(now);
      return {
        learning: due.filter((c) => c.state !== 'review').length,
        review: due.filter((c) => c.state === 'review').length,
        newCount: Math.min(SRS.newRemaining(), SRS.nextNewCards(SRS.newRemaining() || 0).length)
      };
    },
    stats() {
      const cards = Object.values(Store.data.cards).filter((c) => c.dir === 'rec');
      const by = { new: 0, learning: 0, young: 0, mature: 0 };
      cards.forEach((c) => by[SRS.status(c)]++);
      const total = (window.KDATA.vocab || []).length + (Store.data.custom.words || []).length;
      by.unseen = total - cards.length;
      return by;
    },
    forecast(days) {
      const out = Array(days).fill(0);
      const start = new Date(); start.setHours(0, 0, 0, 0);
      Object.values(Store.data.cards).forEach((c) => {
        if (c.state === 'new') return;
        const idx = Math.floor((c.due - start.getTime()) / DAY);
        if (idx < days) out[Math.max(0, idx)]++;
      });
      return out;
    }
  });
})(window.K);
