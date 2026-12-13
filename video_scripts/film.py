import asyncio, json, os, time, math, sys
from playwright.async_api import async_playwright

URL = 'file:///mnt/user-data/uploads/Korean_learning/index.html'
OUT = '/home/claude/demo/frames'
os.makedirs(OUT, exist_ok=True)
ONLY = sys.argv[1:]  # optional: film only these scene names

NOW = int(time.time() * 1000)
DAY = 86400000

def seed():
    cards = {}
    def rc(wid, ivl, due_in_days, d=5.0, dir='rec'):
        cards[f'{wid}:{dir}'] = dict(id=f'{wid}:{dir}', wordId=wid, dir=dir, state='review', step=0, s=ivl * 1.0, d=d,
                                     due=NOW + int(due_in_days * DAY), reps=4, lapses=0, last=NOW - ivl * DAY, ivl=ivl, created=NOW - 30 * DAY)
    for i in range(1, 31):
        rc(f'u1-{i:02d}', 25 if i < 12 else 8, 6 + i % 9)
    for i in range(1, 21):
        rc(f'u2-{i:02d}', 4 + i % 5, 2 + i % 6)
    hist = {}
    import datetime, random
    random.seed(4)
    for k in range(1, 50):
        d = (datetime.date.today() - datetime.timedelta(days=k)).isoformat()
        if k < 13 or random.random() < .7:
            hist[d] = dict(xp=random.choice([25, 40, 60, 75, 90, 120]), reviews=30, newCards=8, minutes=15)
    yday = (datetime.date.today() - datetime.timedelta(days=1)).isoformat()
    return dict(version=1, cards=cards, xp=2480, streak=dict(count=12, last=yday, best=12), history=hist,
                settings=dict(newPerDay=10, dailyGoal=60, apiKey='sk-ant-demo', hangulMode=True, theme='light'),
                done=dict(grammar={'g01': True, 'g02': True, 'g03': True, 'g04': True}, stories={'s01': True},
                          dialogues={'d01': True, 'd02': True}, hangul={'vowels': True, 'consonants': True, 'batchim': True}),
                custom=dict(words=[], stories=[]), welcomed=False)

MOCK_AI = r"""
window.__aiN = 0;
window.fetch = async (url, opts) => {
  window.__aiN++;
  const body = JSON.parse(opts.body);
  const n = body.messages.length;
  let o;
  if (n <= 1) o = {reply:'어서 오세요! 주문하시겠어요?', reply_en:'Welcome! Are you ready to order?', correction:null,
     suggestions:[{ko:'아이스 아메리카노 한 잔 주세요.',en:'One iced americano, please.'},{ko:'메뉴 좀 보여 주세요.',en:'Please show me the menu.'},{ko:'추천해 주세요.',en:'What do you recommend?'}], new_words:[{ko:'주문하다',en:'to order'}]};
  else o = {reply:'네, 아이스 아메리카노 한 잔이요. 사이즈는 어떻게 해 드릴까요?', reply_en:'Sure, one iced americano. What size would you like?',
     correction:{corrected:'아이스 아메리카노 한 잔 주세요.', explanation:'Drinks are counted with 잔 (cup), not 개 (general things).'},
     suggestions:[{ko:'톨 사이즈로 주세요.',en:'Tall size, please.'},{ko:'제일 큰 걸로 주세요.',en:'The biggest one, please.'}], new_words:[{ko:'사이즈',en:'size'}]};
  await new Promise(r => setTimeout(r, 300));
  return { ok:true, status:200, json: async()=>({content:[{type:'text',text:JSON.stringify(o)}]}) };
};
"""

OVERLAY = r"""
(() => {
  if (document.getElementById('demo-cursor')) return;
  const st = document.createElement('style');
  st.textContent = `
  #demo-cursor{position:fixed;left:0;top:0;width:26px;height:26px;z-index:100000;pointer-events:none;transform:translate(-3px,-2px);filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
  #demo-ring{position:fixed;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid #c4302b;background:rgba(196,48,43,.18);z-index:99999;pointer-events:none;display:none}
  #demo-cap{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:100001;pointer-events:none;max-width:980px;width:max-content;
    background:rgba(24,22,28,.92);color:#fff;border-radius:16px;padding:14px 22px 15px;font:500 19px/1.45 "Noto Sans CJK KR","Noto Sans KR",system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25);display:none}
  #demo-cap .t{display:flex;align-items:center;gap:10px;font-weight:800;font-size:15px;letter-spacing:.04em;text-transform:uppercase;color:#f3c7c3;margin-bottom:3px}
  #demo-cap .n{background:#c4302b;color:#fff;border-radius:99px;padding:1px 10px;font-size:13px}
  #demo-cap b{color:#ffd88a}
  #demo-cap kbd{font:700 14px monospace;background:#3a3842;border-radius:5px;padding:1px 6px;color:#fff}`;
  document.documentElement.appendChild(st);
  const c = document.createElement('div'); c.id = 'demo-cursor';
  c.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M3 2l7.5 19 2.6-7.6L21 11z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  const r = document.createElement('div'); r.id = 'demo-ring';
  const cap = document.createElement('div'); cap.id = 'demo-cap';
  document.documentElement.append(r, c, cap);
  window.__demo = {
    pos(x, y) { c.style.left = x + 'px'; c.style.top = y + 'px'; },
    ring(x, y, on) { r.style.display = on ? 'block' : 'none'; r.style.left = x + 'px'; r.style.top = y + 'px'; },
    cap(n, title, html) { if (!title) { cap.style.display = 'none'; return; } cap.style.display = 'block'; cap.innerHTML = `<div class="t">${n ? `<span class="n">${n}</span>` : ''}${title}</div><div>${html}</div>`; },
    hide(h) { c.style.display = h ? 'none' : 'block'; }
  };
})();
"""

class Film:
    def __init__(self, page):
        self.pg = page
        self.x, self.y = 900, 500
        self.scene = None
        self.frames = {}
        self.cap_args = None
        self.n = 0
        self.marks = []

    def start(self, name):
        self.scene = name
        self.frames[name] = []

    async def ov(self):
        await self.pg.evaluate(OVERLAY)
        await self.pg.evaluate(f'window.__demo.pos({self.x},{self.y})')
        if self.cap_args:
            await self.pg.evaluate('([n,t,h]) => window.__demo.cap(n,t,h)', self.cap_args)

    async def shot(self, dur):
        self.n += 1
        p = f'{OUT}/{self.scene}_{self.n:05d}.jpg'
        await self.pg.screenshot(path=p, type='jpeg', quality=92)
        self.frames[self.scene].append((p, dur))

    async def hold(self, sec):
        await self.ov()
        await self.shot(sec)

    async def cap(self, n, title, html, hold=0):
        self.marks.append([self.scene, len(self.frames[self.scene]), title])
        self.cap_args = [n, title, html]
        await self.ov()
        if hold: await self.shot(hold)

    async def nocap(self):
        self.cap_args = None
        await self.pg.evaluate('window.__demo && window.__demo.cap()')

    async def go(self, hash, wait=350):
        await self.pg.evaluate(f'location.hash = {json.dumps(hash)}')
        await self.pg.wait_for_timeout(wait)
        await self.pg.evaluate('K.Speech.speak = (t) => new Promise(r => setTimeout(r, 650))')
        await self.ov()

    async def target(self, sel):
        loc = self.pg.locator(sel).first
        await loc.evaluate('e => { const r = e.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 150) e.scrollIntoView({block:"center"}) }')
        await self.pg.wait_for_timeout(60)
        b = await loc.bounding_box()
        return loc, b['x'] + b['width'] / 2, b['y'] + b['height'] / 2

    async def move(self, x, y, steps=12):
        x0, y0 = self.x, self.y
        dist = math.hypot(x - x0, y - y0)
        steps = max(4, min(steps, int(dist / 45) + 4))
        for i in range(1, steps + 1):
            t = i / steps
            e = t * t * (3 - 2 * t)
            self.x, self.y = x0 + (x - x0) * e, y0 + (y - y0) * e
            await self.pg.evaluate(f'window.__demo.pos({self.x},{self.y})')
            await self.shot(1 / 30)

    async def click(self, sel, hold=0.6, wait=300):
        await self.ov()
        loc, x, y = await self.target(sel)
        await self.move(x, y)
        await self.pg.evaluate(f'window.__demo.ring({x},{y},true)')
        await self.shot(0.18)
        await self.pg.evaluate(f'window.__demo.ring({x},{y},false)')
        await loc.click()
        await self.pg.wait_for_timeout(wait)
        await self.ov()
        await self.shot(hold)

    async def type(self, keys, per=0.11):
        for ch in keys:
            await self.pg.keyboard.type(ch)
            await self.shot(per if ch != ' ' else per * 1.6)

    async def press(self, key, hold=0.6, wait=300):
        await self.pg.keyboard.press(key)
        await self.pg.wait_for_timeout(wait)
        await self.ov()
        await self.shot(hold)

    async def scroll(self, px, steps=16):
        for i in range(steps):
            await self.pg.evaluate(f'window.scrollBy(0,{px / steps})')
            await self.shot(1 / 30)

    async def card(self, html, sec, key='CARD'):
        self.marks.append([self.scene, len(self.frames[self.scene]), key])
        await self.pg.evaluate('([h]) => { let d=document.getElementById("demo-card"); if(!d){d=document.createElement("div");d.id="demo-card";document.documentElement.appendChild(d);} d.innerHTML=h; d.style.display="block"; window.__demo && window.__demo.hide(true); }', [html])
        await self.shot(sec)
        await self.pg.evaluate('document.getElementById("demo-card").style.display="none"; window.__demo && window.__demo.hide(false)')

CARD_CSS = """
<style>#demo-card{position:fixed;inset:0;z-index:200000;background:#f6f1e7;font-family:"Noto Sans CJK KR",system-ui,sans-serif;color:#22201c}
#demo-card .wrap{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;position:relative;overflow:hidden}
#demo-card .bg{position:absolute;right:-60px;bottom:-140px;font:900 560px/1 "Noto Sans CJK KR";color:#c4302b;opacity:.06}
#demo-card .logo{width:110px;height:110px;border-radius:26px;background:#c4302b;color:#fff;display:grid;place-items:center;font:700 62px "Noto Sans CJK KR";box-shadow:inset 0 -5px 0 rgba(0,0,0,.15);margin-bottom:24px}
#demo-card h1{font-size:64px;margin:0;letter-spacing:-.02em} #demo-card h1 span{color:#c4302b}
#demo-card p{font-size:26px;color:#7a7266;margin:12px 0 0}
#demo-card .tag{margin-top:34px;display:inline-flex;gap:12px} #demo-card .tag i{font-style:normal;background:#fffdf8;border:1px solid #e6dccb;border-radius:99px;padding:8px 18px;font-size:18px}
#demo-card ol{text-align:left;font-size:26px;line-height:1.9;margin:26px 0 0;padding-left:34px} #demo-card ol b{color:#c4302b}
#demo-card .sec{font-size:15px;font-weight:800;letter-spacing:.2em;color:#1f6f6b;margin-bottom:10px}
</style>"""

def title_card():
    return CARD_CSS + """<div class="wrap"><div class="bg">한</div><div class="logo">한</div>
      <h1>Hanbit <span>한빛</span></h1><p>Your complete Korean learning system — demo &amp; tutorial</p>
      <div class="tag"><i>🔤 Hangul</i><i>🃏 Smart flashcards</i><i>📖 Stories</i><i>💬 Conversations</i><i>✨ AI partner</i></div></div>"""

def section_card(sec, title, sub):
    return CARD_CSS + f"""<div class="wrap"><div class="bg">한</div><div class="sec">{sec}</div><h1>{title}</h1><p>{sub}</p></div>"""

def outro_card():
    return CARD_CSS + """<div class="wrap"><div class="bg">한</div><div class="sec">YOUR DAILY ROUTINE · ~25 MIN</div><h1>매일 조금씩 — <span>a little every day</span></h1>
      <ol><li><b>Study cards</b> — clear your reviews + 10 new words</li><li><b>Read</b> a story or do a grammar lesson</li><li><b>Talk</b> — a role-play (Type or Speak mode) or the AI partner</li></ol>
      <p style="margin-top:34px">Open <b style="color:#22201c">Korean_learning\\index.html</b> in Chrome or Edge · 화이팅! 💪</p></div>"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720}, device_scale_factor=1.5)
        seed_json = json.dumps(seed())
        await ctx.add_init_script(f"if(!localStorage.getItem('hanbit.korean.v1')) localStorage.setItem('hanbit.korean.v1', {json.dumps(seed_json)});")
        await ctx.add_init_script(MOCK_AI)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        F = Film(pg)
        await pg.goto(URL + '#/home')
        await pg.wait_for_timeout(600)
        await pg.evaluate('K.Speech.speak = (t) => new Promise(r => setTimeout(r, 650))')
        await F.ov()

        def want(n): return not ONLY or n in ONLY

        # ── 1 Intro ──
        F.start('s01_intro')
        await F.card(title_card(), 4.0, 'TITLE')
        await F.cap('', 'Getting started', 'Double-click <b>index.html</b> in your Korean_learning folder — it opens in your browser. No install, works offline, progress saves automatically.', 3.6)
        await F.cap('', 'First launch', 'A welcome screen explains the routine. If you can already read Hangul, skip straight to studying.', 2.6)
        await F.click('[data-skip]', hold=0.4)
        await F.go('#/home', 500)

        # ── 2 Home ──
        F.start('s02_home')
        await F.cap(1, 'Home dashboard', 'Your daily <b>XP goal</b>, <b>streak</b> and words learned. Every activity earns XP.', 3.4)
        await F.move(400, 330)
        await F.cap(1, 'Up next', 'The green bar always tells you the <b>best next step</b> — just click it if you don\'t want to think.', 3.2)
        await F.move(520, 540)
        await F.cap(1, 'Study cards & progress', '<b>Learning</b> / <b>review</b> / <b>new</b> cards due today, a 14-day review forecast, and your activity heatmap.', 3.6)
        await F.nocap()
        await F.scroll(560, 22)
        await F.cap(1, 'Learning path', '9 themed units. Each has words, grammar lessons, a role-play and a story — chips turn green as you finish them.', 4.0)
        await F.scroll(-560, 14)

        # ── 3 Hangul ──
        F.start('s03_hangul')
        await F.nocap()
        await F.click('.nav-hangul', hold=0.5)
        await F.cap(2, 'Hangul — the alphabet', 'Start here if you\'re new. Tap any letter to hear it; each card shows its sound and an example syllable.', 3.2)
        await F.click('.letter >> nth=0', hold=0.8)
        await F.click('[data-tab="build"]', hold=0.6)
        await F.cap(2, 'Syllable builder', 'Korean is written in blocks: <b>consonant + vowel (+ final)</b>. Pick the parts and watch the block form.', 0)
        await F.click('[data-part="cho"] [data-v="ㅎ"]', hold=0.5)
        await F.click('[data-part="jung"] [data-v="ㅏ"]', hold=0.5)
        await F.click('[data-part="jong"] [data-v="ㄴ"]', hold=1.6)
        await F.click('[data-tab="quiz"]', hold=0.4)
        await F.cap(2, 'Quizzes', 'Test yourself by sight and by sound. Score 80%+ to complete a section. Also try <b>Final consonants</b> and <b>Reading practice</b>.', 0)
        await F.click('[data-quiz="consonants"]', hold=0.6)
        await F.click('[data-o="0"]', hold=2.2)

        # ── 4 Study ──
        F.start('s04_study')
        await F.nocap()
        await pg.evaluate("""() => { const cs = K.Store.data.cards; const now = Date.now();
          Object.values(cs).forEach(c => c.due = now + 5*86400000);
          const p = K.SRS.newCard('u1-25','prod'); Object.assign(p,{state:'review',ivl:6,s:6,d:5,due:now+9e8,last:now-6*86400000,reps:3}); cs[p.id]=p;
          K.Store.data.unitFocus = 'u3'; K.Store.save(); }""")
        await F.click('.nav-review', hold=0.5, wait=500)
        await F.cap(3, 'Study cards — learning a new word', 'New words are <b>taught first</b>: hear it 🔊, see an example, say it into the 🎤 for a pronunciation score.', 4.2)
        await pg.evaluate("() => { const cs=K.Store.data.cards, now=Date.now(); cs['u2-03:rec'].due=now-1000; cs['u1-25:prod'].due=now-500; }")
        await F.click('[data-teach]', hold=0.6)
        await F.cap(3, 'Reviews', 'Next time it\'s a test. Recall the meaning, then press <kbd>Space</kbd> to reveal.', 2.6)
        await F.press('Space', hold=0.5)
        await F.cap(3, 'Grade yourself honestly', '<b>Again · Hard · Good · Easy</b> (keys <kbd>1</kbd>–<kbd>4</kbd>). The FSRS scheduler shows each word right before you\'d forget it.', 3.8)
        await F.click('[data-g="3"]', hold=0.6)
        await F.cap(3, 'English → Korean: type it', 'Once you know a word, a reverse card unlocks. No Korean keyboard? Keep <b>한</b> on and type with your normal keys.', 3.0)
        await F.click('.kkbd-btn', hold=0.5)
        await F.cap(3, 'Typing Korean', 'The on-screen keyboard shows which key makes which letter — <kbd>d</kbd>=ㅇ <kbd>k</kbd>=ㅏ <kbd>l</kbd>=ㅣ … letters snap into syllables as you type.', 0)
        await pg.locator('.kfield').click()
        await F.type('dlrj', 0.22)
        await F.hold(0.8)
        await F.click('.kkbd-btn', hold=0.3)
        await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('.grades').scrollIntoView({block:'end'}); window.scrollBy(0, 140)")
        await F.hold(0.4)
        await F.cap(3, 'Instant feedback', 'Correct answers suggest a grade for you (highlighted). Press <kbd>Space</kbd> or click to continue.', 3.0)
        await F.click('[data-g="3"]', hold=0.5)
        await pg.evaluate("() => { K.Store.data.unitFocus = null; K.Store.save(); }")

        # ── 5 Stories ──
        F.start('s05_stories')
        await F.nocap()
        await F.click('.nav-stories', hold=0.4)
        await F.cap(4, 'Stories', '8 graded stories, beginner to pre-intermediate — plus <b>✨ AI stories</b> written around the words you\'ve learned.', 3.0)
        await F.click('a[href="#/stories/s02"]', hold=0.6, wait=500)
        await F.cap(4, 'Tap any word', 'Every word has a meaning. Tap it to see it, hear it, and <b>add it to your study cards</b>.', 0)
        await F.click('.sent[data-i="9"] .tok >> nth=4', hold=2.6)
        await pg.evaluate('K.UI.closeGloss()')
        await F.cap(4, 'Listen & shadow', 'Click a sentence to peek at its translation. 🔊 plays it, 🎤 lets you repeat it and get a score.', 0)
        await F.click('.sent[data-i="1"] .sent-ko', hold=1.6)
        await F.cap(4, 'Read aloud', 'Press <b>▶ Read aloud</b> to hear the whole story with each sentence highlighted. Adjust the speed with the slider.', 0)
        await F.click('[data-play]', hold=0.3, wait=100)
        for _ in range(9):
            await pg.wait_for_timeout(320)
            await F.ov(); await F.shot(0.32)
        await pg.evaluate("document.querySelector('[data-play]').click()")
        await F.nocap()
        await pg.evaluate('window.scrollTo(0, document.body.scrollHeight)')
        await pg.wait_for_timeout(200)
        await F.cap(4, 'Check your understanding', 'Each story ends with comprehension questions. Mark it as read for +20 XP.', 0)
        await F.click('.sq[data-q="0"] [data-a="1"]', hold=2.0)

        # ── 6 Role-play ──
        F.start('s06_talk')
        await F.nocap()
        await F.click('.nav-talk', hold=0.4)
        await F.cap(5, 'Conversations', 'Branching role-plays of real situations — café, convenience store, taxi, directions, pharmacy, hotel…', 2.8)
        await F.click('a[href="#/talk/d03"]', hold=0.8, wait=500)
        await F.cap(5, 'Choose your reply', 'Pick what you\'d say. Wrong or unnatural answers aren\'t punished — you get an explanation and try again.', 0)
        await F.click('[data-c="2"]', hold=2.8)
        await F.click('[data-c="0"]', hold=0.6, wait=1000)
        await F.click('[data-c="0"]', hold=0.6, wait=1000)
        await F.cap(5, 'Level up: Type mode', 'Switch to <b>⌨️ Type</b> — now you must produce the Korean yourself from the English prompt.', 0)
        await F.click('[data-m="type"]', hold=1.2)
        await pg.locator('.kfield').click()
        await F.type('vhwkdgo wntpdy', 0.13)
        await F.hold(0.6)
        await F.press('Enter', hold=1.0, wait=1100)
        await F.cap(5, 'Then: Speak mode', 'Finally try <b>🎤 Speak</b> — say your reply out loud and the app recognises it. That\'s real conversation practice.', 3.4)

        # ── 7 AI ──
        F.start('s07_ai')
        await F.nocap()
        await F.go('#/talk', 400)
        await F.click('.ai-banner', hold=0.6)
        await F.cap(6, '✨ AI conversation partner (optional)', 'Free conversation in any scenario, at your level. Needs your own Anthropic API key (Settings).', 2.8)
        await F.click('[data-s="cafe"]', hold=1.0, wait=900)
        await F.cap(6, 'Talk naturally', 'Type (or speak) a reply. Here we make a classic mistake on purpose: counting a drink with 개…', 0)
        await pg.locator('.kfield').click()
        await F.type('dkdltm dkapflzksh gks ro wntpdy', 0.09)
        await F.hold(0.5)
        await F.press('Enter', hold=0.3, wait=1000)
        await F.cap(6, 'Gentle corrections', 'Your partner replies in character, shows a <b>better version</b> of what you said, suggests next replies, and offers new words to add.', 5.0)

        # ── 8 Grammar / words / settings ──
        F.start('s08_more')
        await F.nocap()
        await F.click('.nav-grammar', hold=0.5)
        await F.cap(7, 'Grammar', '17 short lessons in learning order — particles, tenses, requests, honorifics, plans and more.', 2.6)
        await F.go('#/grammar/g06', 400)
        await F.cap(7, 'Learn → practise', 'A clear rule, examples with audio, then a quick quiz to lock it in.', 2.4)
        await pg.evaluate("document.querySelector('.quiz-card').scrollIntoView({block:'center'})")
        await pg.wait_for_timeout(150)
        ans = await pg.evaluate("""() => { const q = document.querySelector('.q-sentence').textContent; const opts=[...document.querySelectorAll('[data-o]')].map(b=>b.textContent);
            const g = KDATA.grammar.find(x=>x.id==='g06'); const it = g.quiz.find(x => q.startsWith(x.q.split('___')[0])); return it ? it.a : 0; }""")
        await F.click(f'[data-o="{ans}"]', hold=2.2)
        await F.click('.nav-words', hold=0.5)
        await F.cap(7, 'Words', 'Browse every word by unit and status, see when it\'s due next, and add your own with <b>+ Add word</b>.', 3.0)
        await F.click('.nav-settings', hold=0.4)
        await F.cap(7, 'Settings', 'New words per day, typing & listening modes, voice and speed, your optional API key, and <b>backup export</b> of your progress.', 3.6)
        await F.nocap()
        await F.scroll(380, 14)
        await F.hold(1.2)

        # ── 9 Outro ──
        F.start('s09_outro')
        await F.card(outro_card(), 5.5, 'OUTRO')

        with open('/home/claude/demo/frames.json', 'w') as f:
            json.dump(F.frames, f)
        with open('/home/claude/demo/marks.json', 'w') as f:
            json.dump(F.marks, f, ensure_ascii=False)
        print('frames', sum(len(v) for v in F.frames.values()), 'errors', errs)
        await b.close()

asyncio.run(main())
