"""Plays the app from the first tap: welcome, opening, rounds with lessons, a sealed pair, a visitor, the card, tabs. With --reload the page is loaded anew after every step of a lesson, a sealed pair and a visitor, and three times in every other kind of state; nothing may be lost or come twice.
  python3 tests/e2e/flow_test.py [--fake] [--rounds 20] [--size phone|small|side|desk] [--look dark] [--reload] [--shots] [--miss 0.2] [--calm] [--file dist/isoline.html]
The draw is on. Sealed puzzles and visitors that aren't built yet come from tests/fake_places.js, everything else is the real app. Every third card is left for an hour, so that a new visit begins."""
import argparse, atexit, collections, json, pathlib, random, sys, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = ROOT / 'tests/out'; OUT.mkdir(parents=True, exist_ok=True)
a = argparse.ArgumentParser(); a.add_argument('--fake', action='store_true'); a.add_argument('--rounds', type=int, default=20); a.add_argument('--size', default='phone'); a.add_argument('--shots', action='store_true'); a.add_argument('--miss', type=float, default=.2); a.add_argument('--file', default='index.html'); a.add_argument('--look', default='light'); a.add_argument('--seed', type=int, default=1); a.add_argument('--reload', action='store_true'); a.add_argument('--full', action='store_true', help='full movement'); o = a.parse_args()
W, H = {'phone': (390, 844), 'small': (360, 560), 'desk': (1366, 768), 'side': (640, 300)}[o.size]; rnd = random.Random(o.seed); bad = 0; pics = 0
def ok(c, what):
    global bad
    if not c: bad += 1; print('FAIL', what, flush=True)
def page_file():
    """The page with the stand-ins, and its address."""
    if o.file != 'index.html': return f'file://{ROOT}/{o.file}', None
    tag = '<script src="js/engine/composer.js">'; more = '<script>TR.brand.draw=true;TR.fake.sealed();TR.fake.visitors()</script>'
    f = ROOT / f'flow.{o.size}{"r" if o.reload else ""}.tmp.html'; atexit.register(f.unlink, missing_ok=True); f.write_text((ROOT / 'index.html').read_text().replace(tag, ('<script>globalThis.TR_FAKE_ALL=true</script>' if o.fake else '') + '<script src="tests/fake_places.js"></script>' + more + tag)); return f'file://{f}', f
TRUE = """()=>{const L=TR.lessons,{pieces:a,four,cards:b,buses:c,WORLDS}=L.data,bad=[],say=(x,w)=>{if(!x)bad.push(w)},M=TR.places.missing,T=TR.places.teach.S,Y=TR.worlds.figures.yes,E=TR.enough;
M.plate(a,{p:four},{w:336,h:300});const r=M.run(a,four,{p:four});say(r.end==='breaks'&&r.steps.find(s=>!s.ok).at==='r1c2','the answer four breaks in the second row');say(M.run(a,a.answer,{p:a.answer}).end==='right','two is right');say(a.data.t[0].map(x=>x[3]).join()==='1,2,3'&&![1,2].some(i=>{const n=a.data.t[i].map(x=>x?x[3]:4);return i===1&&n[1]-n[0]===1&&n[2]-n[1]===1}),'one more each time holds in the first row only');
const d=b.data,at=m=>Y.tell(T.belief(d,m)),fits=i=>Y.fits(d.rule,d.cards[i]),thinks=i=>Y.fits(T.belief(d,7),d.cards[i]);say(at(1)===at(3)&&at(3)===at(7)&&at(7)!==Y.tell(d.rule),'two cards of the Voice change nothing');for(const i of[3,4]){say(fits(i)!==thinks(i),'card '+i+' surprises it');say(at(7|1<<i)===Y.tell(d.rule),'card '+i+' teaches it')}for(const i of[5,6])say(!fits(i)&&!thinks(i),'card '+i+' stays out and it knows');say(L.scenes.settle.tap('c3').ok&&L.scenes.settle.tap('c4').ok&&!L.scenes.settle.tap('c5').ok,'taps');say(thinks(4)&&!thinks(3),'what it was sure of');
say(E.settled(c)===null,'the first bus is open');say(E.settled(c,{row:0,t:c.rows[0].t})===1,'with the leaf gone it is Hill');say([0,1].every(i=>WORLDS[i].indexOf(Math.min(...WORLDS[i]))===i)&&WORLDS.every(w=>w.every((m,i)=>E.digits(c.rows[i]).includes(m))),'both pictures fit');say(E.settled(c,{row:2,t:c.rows[2].t})===null,'the other leaf settles nothing');return bad}"""
LOOK = """()=>{const S=TR.app.state,f=TR.flow.screen,n=S.now;return{sheet:!!document.querySelector('.sheet'),at:document.body.dataset.at,round:S.round,rounds:S.rounds,i:S.plan?S.plan.i:null,left:S.plan?S.plan.slots.length:null,mode:n?n.mode:null,nat:n?(n.at??null):null,recipe:n&&n.step?n.step.recipe||null:null,what:S.plan&&S.plan.step?S.plan.step.what:null,
 item:f?{type:f.item.type,idea:f.item.idea,recipe:f.item.recipe,level:f.item.level,phase:f.state.phase,guide:f.state.guide,trap:!!f.item.trap,busy:f.busy,asked:!!(f.state.asked&&f.state.asked.tap===null)}:null,sealed:Object.values(S.sealed.done).flat().length,visitors:Object.keys(S.visitors.done).length,vmarks:S.visitors.now?S.visitors.now.marks.length:null,lessons:S.lessons.map(l=>l.move),puzzles:S.puzzles,card:!!S.card,vcard:!!(S.card&&S.card.visitor),notice:S.card&&S.card.notice?S.card.notice.what:null,named:Object.values(S.lines).filter(l=>l.named).length}}"""
KEEP = ('round', 'rounds', 'i', 'left', 'mode', 'nat', 'recipe', 'what', 'sealed', 'visitors', 'vmarks', 'lessons', 'puzzles', 'named')
t0 = time.time(); url, tmp = page_file()
with sync_playwright() as pw:
    b = pw.chromium.launch(); c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2 if o.shots else 1, has_touch=True, color_scheme=o.look); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    p.goto(url); p.wait_for_selector('[data-ok]'); seen = collections.Counter(); cards = 0; reloads = 0; steps = 0; shown = collections.Counter(); notices = []; at_step = None; states = collections.Counter()
    if not o.full: p.evaluate("()=>{TR.app.state.settings.calm=true;TR.app.apply();TR.app.save()}")
    def shot(name):
        global pics
        if o.shots: pics += 1; p.wait_for_timeout(260); p.screenshot(path=str(OUT / f'flow_{o.size}_{pics:03d}_{name}.png'))
    def first(kind):
        """Counts it, and takes a picture the first time."""
        seen[kind] += 1
        if seen[kind] == 1: shot(kind)
    def fits(name):
        r = p.evaluate("()=>{const f=document.querySelector('.full');if(!f)return null;const b=f.getBoundingClientRect(),i=f.querySelector('.in'),bad=[...f.querySelectorAll('.foot button,.foot a')].filter(n=>{const r=n.getBoundingClientRect();return r.width&&(r.bottom>innerHeight+1||r.right>innerWidth+1||r.left<-1||r.height<43)}).map(n=>n.textContent);return{over:i&&getComputedStyle(i).display!=='contents'?i.scrollHeight-i.clientHeight:0,wide:document.documentElement.scrollWidth-innerWidth,bad}}")
        if r: ok(r['wide'] <= 1 and not r['bad'], f'{name}: buttons fit {r}')
        return r['over'] if r else 0
    def again(s):
        """Loads the page anew and goes on: the same state, the same screen."""
        global reloads
        p.evaluate('()=>TR.store.idle()'); p.reload(); p.wait_for_selector('.sheet'); p.click('.sheet .go'); t = p.evaluate(LOOK); lost = {k: (s[k], t[k]) for k in KEEP if s[k] != t[k]}
        ok(not lost, f'after a reload in round {s["round"]} ({s["mode"] or s["what"]}): {lost}'); first('play_open') if s['item'] else None; p.click('[data-go=on]'); p.wait_for_timeout(60)
    if not o.fake: w = p.evaluate(TRUE); ok(not w, f'what the lessons say is true: {w}')
    p.click('[data-ok]')
    while cards < o.rounds and steps < 2600:
        steps += 1; p.wait_for_timeout(25); s = p.evaluate(LOOK)
        if s['sheet']: first('sheet'); go = p.locator('.sheet .go:visible'); (go if go.count() else p.locator('.sheet .btn:visible')).first.click(); continue
        key = json.dumps([s[k] for k in KEEP] + [s['item'] and s['item']['phase'], p.evaluate("()=>(document.querySelector('.full h1,.full h2,.les-ask')||{}).textContent||''")])
        kind = json.dumps([s['mode'], s['what'] if not s['mode'] else 0, s['item'] and s['item']['phase'], json.loads(key)[-1]]); often = s['mode'] in ('lesson', 'sealed', 'visitor', 'line', 'where') or states[kind] < 3
        if o.reload and often and key != at_step and s['at'] != 'card' and s['round'] and (s['item'] is None or not s['item']['busy']) and p.locator('.les-ask').count() == 0:
            at_step = key; states[kind] += 1; again(s); s2 = p.evaluate(LOOK); reloads += 1
            if s['item'] and s2['item']: ok(s['item']['recipe'] == s2['item']['recipe'] and s['item']['phase'] == s2['item']['phase'], f"the same puzzle in the same phase: {s['item']} → {s2['item']}")
            elif s['item']: ok(False, f"the puzzle is still there after a reload: {s['item']['recipe']} ({s['mode']})")
            continue
        if s['item']:
            i = s['item']; kind = (s['mode'] or 'side') + ' ' + i['type'].split('.')[0]; first((s['mode'] or 'side') + '_' + i['type'].split('.')[0])
            if i['busy']: p.wait_for_timeout(30); continue
            if i['phase'] in ('right', 'told', 'broke', 'closed'):
                if i['phase'] == 'closed': first(f"{s['mode']}_closed"); p.wait_for_timeout(420); ok(p.locator('.item.told').count() == 0, 'a sealed puzzle never shows its solution')
                if i['asked']: first('asked'); p.wait_for_timeout(60)
                p.click('[data-ui=main]'); continue
            if i['guide'] is not None:
                g = p.evaluate("()=>{const f=TR.flow.screen;return f.item.guide[f.state.guide].at}"); sel = '[data-ui=main]' if g == 'main' else f'[data-do="{g}"]'; ok(p.locator(sel).count() > 0, f'guide target {g} is there in {kind}'); p.click(sel, timeout=5000); continue
            if i['phase'] == 'answer': shown[(s['mode'], i['recipe'])] += 1
            if s['mode'] in ('sealed', 'visitor') and shown[(s['mode'], i['recipe'])] > 2: ok(False, 'the same measured puzzle again and again: ' + i['recipe']); break
            miss = i['phase'] == 'answer' and rnd.random() < o.miss * (2 if s['mode'] == 'visitor' else 1)
            if miss and s['mode'] == 'sealed' and rnd.random() < .5: p.click('[data-ui=skip]'); first('cant_tell'); continue
            ready = p.evaluate("m=>{const f=TR.flow.screen,i=f.item,P=TR.places[i.place],a=m&&i.trap?i.trap.answer:i.answer,w=P.fill(i,a);f.state.work=w;f.refresh();return P.main(i,w).ready}", miss); ok(ready, 'the filled answer can be set: ' + i['recipe']); p.click('[data-ui=main]')
            if o.reload and rnd.random() < .5: p.wait_for_timeout(120)
            p.wait_for_function("()=>!TR.flow.screen||(!TR.flow.screen.busy&&TR.flow.screen.state.phase!=='run')", timeout=25000); continue
        if s['at'] == 'card':
            cards += 1; print(f'card {cards} round {s["rounds"]} reloads {reloads} {time.time() - t0:.0f} s', flush=True) if o.reload else None; notices += [s['notice']] if s['notice'] else []; first('card_' + (s['notice'] or 'plain')); over = fits(f'card {cards}'); ok(over <= 1, f'card {cards} ({s["notice"]}) fits without scrolling: {over} px too much')
            ok(p.locator('.peek>div').first.inner_html() != '', f'the card shows the next puzzle (round {s["round"]})')
            if s['notice'] == 'solutions' and p.locator('[data-go=set]').count(): p.click('[data-go=set]'); cards -= 1; continue
            if cards % 3 == 0: p.evaluate('()=>{TR.app.state.visit.at=1}')
            if s['vcard'] and cards == o.rounds: cards -= 1
            if cards < o.rounds: p.click('[data-go=on]')
            continue
        if p.locator('[data-k2]').count():
            first('line'); k = p.locator('[data-k2="1"]:not(.gone):not(.hit)'); (k if k.count() and rnd.random() < .5 else p.locator('[data-k2="0"]')).first.click(); p.wait_for_timeout(700 if not o.full else 2300); continue
        if p.locator('[data-name]').count(): first('naming'); p.locator('[data-name]').first.click(); p.click('[data-ok]'); continue
        if p.locator('[data-n]').count(): first('where'); p.locator('[data-n]').first.click(); first('where_after'); continue
        if p.locator('.les-ask').count():
            p.wait_for_function("()=>!document.querySelector('.les-ask')||document.querySelector('.les-ask').textContent!==''", timeout=12000); m = p.evaluate("()=>TR.app.state.now.move"); first('lesson_' + m); fits('lesson ' + m); x = {'fits': '.fcell', 'settle': '.tray .fcard', 'else': '.les-bus>.enough-sheet>.enough-line'}[m]
            while not p.evaluate("()=>getComputedStyle(document.querySelector('.les [data-ok]')).visibility==='visible'"): t = p.locator(x); t.nth(rnd.randrange(t.count())).click(); p.wait_for_timeout(500)
            first('lesson_' + m + '_end'); p.click('[data-ok]'); continue
        if p.locator('[data-v]').count():
            q = p.locator('[data-v=start],[data-v=no],[data-v=on],[data-v=out]').first; first('visitor_' + (q.get_attribute('data-v') or '')); fits('visitor page'); p.wait_for_timeout(380); q.click(); continue
        if p.locator('[data-ok]:visible').count(): first('page_' + (p.locator('.full h1').first.inner_text() if p.locator('.full h1').count() else '')[:18].replace(' ', '_')); fits('page'); p.click('[data-ok]'); continue
        p.wait_for_timeout(60)
    ok(cards >= o.rounds, f'got through {o.rounds} cards (at {cards}, step {steps})'); s = p.evaluate("()=>TR.store.idle().then(()=>TR.store.rows()).then(rows=>{const S=TR.app.state;return{rounds:S.rounds,puzzles:S.puzzles,lessons:S.lessons,sealed:S.sealed.done,band:S.sealed.band,visitors:S.visitors,moves:Object.fromEntries(Object.entries(S.moves).map(([k,m])=>[k,[m.step,m.n,m.silent,m.miss.length]])),lines:Object.values(S.lines).filter(l=>l.named).length,err:TR.playtest.errors,g:S.level.G,rows:rows.map(r=>[r.role,r.recipe,r.stage,r.help,r.passed,r.round])}})")
    ok(not s['err'], 'no errors noted ' + str(s['err'][:3])); ok(not errs, 'no errors on the page: ' + ' | '.join(errs[:4])); ok(s['lines'] > 0 or o.rounds < 3, 'a line has a name'); again_ = [k for k, n in shown.items() if n > 1 and k[0] in ('sealed', 'visitor', 'lesson')]; ok(not again_, f'measured puzzles and lessons come once: {again_[:3]}')
    roles = collections.Counter(r[0] for r in s['rows']); ones = collections.Counter((r[0], r[1]) for r in s['rows'] if r[0] in ('sealed', 'visitor')); ok(all(v == 1 for v in ones.values()), 'one row for each measured puzzle')
    done = sum(len(v) for v in s['sealed'].values()); ok(roles['sealed'] == done, f'a row for every sealed puzzle: {roles["sealed"]} rows, {done} counted'); ok(roles['practice'] >= s['puzzles'] - 2, f'rows of practice {roles["practice"]}, first tries {s["puzzles"]}')
    if o.rounds >= 18 and not o.fake: ok(len(s['lessons']) >= 2, f'lessons came: {s["lessons"]}'); ok(done >= 2, f'a sealed pair came (band {s["band"]})'); ok(len(s['visitors']['done']) >= 1, 'a visitor came'); ok(any(r[2] for r in s['rows']), 'rows carry the stage')
    p.click('[data-go=stop]'); shot('rate'); ok(p.locator('.sheet .taps').count() > 0, 'the rating comes by itself after a round'); p.locator('.sheet .go:visible').first.click(); shot('play')
    for t in ('map', 'you', 'play'): p.click(f'[data-tab={t}]'); shot(t); w = p.evaluate("()=>document.documentElement.scrollWidth>innerWidth+1||[...document.querySelectorAll('.scroll>*')].some(n=>n.getBoundingClientRect().right>innerWidth+1)"); ok(not w, f'{t} is not wider than the screen'); w = p.evaluate("()=>[...document.querySelectorAll('.scroll button:not([disabled]),.scroll a')].filter(n=>{n.scrollIntoView({block:'center'});const r=n.getBoundingClientRect(),q=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);const bad=r.width&&!(q&&(n.contains(q)||q.contains(n)));if(bad)n.dataset.under=(q?q.tagName+'.'+(q.className.baseVal??q.className):'nothing')+' at '+[r.left,r.top,r.width,r.height].map(Math.round);return bad}).map(n=>n.textContent.trim().slice(0,30)+' under '+n.dataset.under)"); ok(not w, f'{t}: nothing lies on a button ' + str(w[:4])); w = p.evaluate("()=>{const k=[...document.querySelectorAll('.scroll>*')].map(n=>n.getBoundingClientRect());return k.some((r,i)=>i&&r.top<k[i-1].bottom-1)}"); ok(not w, f'{t}: nothing overlaps')
    # by keyboard alone: a lesson from the first word to its last page, then the choices of the pace on the card
    if not o.fake:
        p.evaluate("()=>{TR.app.state.settings.playtest=false;const Q=TR.moves,f=Q.puzzle;Q.puzzle=()=>null;TR.flow.lesson('fits',true);Q.back=f}"); p.wait_for_function("()=>document.querySelector('.les-ask')&&document.querySelector('.les-ask').textContent!==''", timeout=12000)
        for _ in range(30):
            p.keyboard.press('Tab')
            if p.evaluate("()=>(document.activeElement.dataset||{}).at==='r1c0'"): break
        p.keyboard.press('Enter'); p.wait_for_timeout(900); p.keyboard.press('Enter'); p.wait_for_timeout(200); ok(p.locator('.les-last').count() == 1, 'the lesson works by keyboard'); p.keyboard.press('Enter'); p.wait_for_timeout(200); ok(p.locator('.page').count() == 1, 'and ends on Play'); p.evaluate("()=>{TR.moves.puzzle=TR.moves.back;delete TR.moves.back}")
        w = p.evaluate("()=>{const S=TR.app.state,F=TR.flow,bad=[],on=()=>[...document.querySelectorAll('.pace [data-go]')].map(b=>b.dataset.go+(b.getAttribute('aria-pressed')==='true'?'!':'')).join();S.settings.pace='normal';S.now=null;S.card={sentence:{kind:'plain',text:'x'},round:S.round,types:[],marks:[1],wrong:0,n:1,hard:false,items:[],notice:null};F.card();if(on()!=='easier,harder')bad.push(on());document.querySelector('.pace [data-go=harder]').click();if(on()!=='easier,normal,harder!')bad.push(on());document.querySelector('.pace [data-go=harder]').click();if(S.settings.pace!=='harder')bad.push('a second tap switched it off');document.querySelector('.pace [data-go=normal]').click();if(on()!=='easier,harder')bad.push(on());return bad}"); ok(not w, f'Easier, Usual, Harder: {w}')
    s.pop('rows'); print(json.dumps(s)); print('cards', cards, 'reloads', reloads, 'rows', dict(roles), 'notices', notices, 'screens', dict(seen), f'{time.time() - t0:.0f} s'); b.close()
print('flow:', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
