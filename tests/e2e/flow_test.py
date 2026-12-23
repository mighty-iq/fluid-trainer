"""Plays the app from the first tap: welcome, opening, rounds, questions, card, tabs, reload. Uses the stand-in places when called with --fake.
  python3 tests/e2e/flow_test.py [--fake] [--rounds 9] [--size phone|small|desk] [--shots] [--miss 0.25] [--file dist/isoline.html]"""
import argparse, pathlib, random, sys, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = ROOT / 'tests/out'; OUT.mkdir(parents=True, exist_ok=True)
a = argparse.ArgumentParser(); a.add_argument('--fake', action='store_true'); a.add_argument('--rounds', type=int, default=9); a.add_argument('--size', default='phone'); a.add_argument('--shots', action='store_true'); a.add_argument('--miss', type=float, default=.25); a.add_argument('--file', default='index.html'); a.add_argument('--look', default='light'); a.add_argument('--seed', type=int, default=1); o = a.parse_args()
W, H = {'phone': (390, 844), 'small': (360, 560), 'desk': (1366, 768), 'side': (640, 300)}[o.size]; rnd = random.Random(o.seed); bad = 0; n = 0
def ok(c, what):
    global bad
    if not c: bad += 1; print('FAIL', what)
with sync_playwright() as pw:
    b = pw.chromium.launch(); c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, has_touch=True, color_scheme=o.look); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    url = f'file://{ROOT}/{o.file}'
    if o.fake:
        t = (ROOT / 'index.html').read_text().replace('<script src="js/engine/composer.js">', '<script>globalThis.TR_FAKE_ALL=true</script><script src="tests/fake_places.js"></script><script src="js/engine/composer.js">'); (ROOT / 'dist').mkdir(exist_ok=True); f = ROOT / 'fake.tmp.html'; f.write_text(t); url = f'file://{f}'
    p.goto(url); p.wait_for_selector('[data-ok]')
    def shot(name):
        global n
        if o.shots: n += 1; p.wait_for_timeout(260); p.screenshot(path=str(OUT / f'flow_{o.size}_{n:02d}_{name}.png'))
    shot('welcome'); p.click('[data-ok]'); seen = set(); reloads = 0; steps = 0; cards = 0; log = []
    def answer():
        """Answers the open puzzle through its own functions, with the taps of the real screen."""
        s = p.evaluate("()=>{const f=TR.flow.screen;if(!f)return null;const i=f.item;return{type:i.type,idea:i.idea,phase:f.state.phase,guide:f.state.guide,g:i.guide,trap:!!i.trap,busy:f.busy,level:i.level}}")
        if not s: return False
        key = s['type'] + s['idea']; new = key not in seen; seen.add(key)
        if new: shot(s['type'] + '_' + s['idea'])
        if s['guide'] is not None:
            for _ in range(12):
                g = p.evaluate("()=>{const f=TR.flow.screen;return f&&f.state.guide!==null&&!f.busy?f.item.guide[f.state.guide].at:null}")
                if not g: break
                sel = '[data-ui=main]' if g == 'main' else f'[data-do="{g}"]'; ok(p.locator(sel).count() > 0, f'guide target {g} is there in {key}')
                if p.locator(sel).count() == 0: break
                p.click(sel, timeout=5000); p.wait_for_timeout(60)
        else:
            miss = rnd.random() < o.miss and s['phase'] == 'answer' and s['trap']
            done = p.evaluate("m=>{const f=TR.flow.screen,i=f.item,P=TR.places[i.place],w=P.fill(i,m?i.trap.answer:i.answer);f.state.work=w;f.refresh();const x=P.main(i,w);return x.ready}", miss); ok(done, 'filled answer can be set: ' + key); p.click('[data-ui=main]')
        p.wait_for_function("()=>!TR.flow.screen||(!TR.flow.screen.busy&&TR.flow.screen.state.phase!=='run')", timeout=20000)
        ph = p.evaluate("()=>TR.flow.screen&&TR.flow.screen.state.phase"); log.append((key, s['level'], ph))
        if new or ph != 'right': shot(s['type'] + '_' + (ph or 'left'))
        if ph in ('right', 'told', 'broke'): p.click('[data-ui=main]')
        return True
    while cards < o.rounds and steps < 400:
        steps += 1; p.wait_for_timeout(40)
        if p.locator('.sheet').count(): p.locator('.sheet .go, .sheet .btn').first.click(); continue
        if p.evaluate('()=>!!TR.flow.screen'):
            if reloads < 3 and steps % 11 == 7:
                reloads += 1; k = p.evaluate("()=>TR.store.idle().then(()=>TR.app.state.now&&TR.app.state.now.step.recipe)"); p.reload(); p.wait_for_selector('.sheet'); p.click('.sheet .go'); ok(p.evaluate("()=>TR.app.state.now&&TR.app.state.now.step.recipe") == k, 'the open puzzle is still there after a reload'); shot('play_open'); p.click('[data-go=on]'); continue
            answer(); continue
        if p.locator('[data-go=on]').count(): cards += 1; shot(f'card_{cards}'); ok(p.locator('.peek>div').first.inner_html() != '', f'the card shows the next puzzle (round {cards})'); p.click('[data-go=on]') if cards < o.rounds else None; continue
        if p.locator('[data-k2]').count():
            shot('line'); k = [x for x in p.locator('[data-k2]:not(.gone):not(.hit)').all()]
            wrong = [x for x in k if x.get_attribute('data-k2') == '1']; (wrong[0] if wrong else p.locator('[data-k2="0"]')).click(); p.wait_for_timeout(2300); shot('line_after'); continue
        if p.locator('[data-name]').count(): p.locator('[data-name]').first.click(); shot('naming'); p.click('[data-ok]'); continue
        if p.locator('.thumb[data-n]').count(): shot('where'); p.locator('[data-n]').nth(0).click(); shot('where_after'); p.click('[data-ok]'); continue
        if p.locator('.guided-look').count():
            shot('lesson'); at = p.locator('.guided-look [data-at]'); at.nth(min(rnd.randrange(3), at.count() - 1)).click(); p.wait_for_timeout(2500)
            if p.locator('[data-ok]:visible').count(): shot('lesson_after'); p.click('[data-ok]')
            continue
        if p.locator('[data-ok]:visible').count(): shot('full'); p.click('[data-ok]'); continue
    ok(cards >= o.rounds, f'got through {o.rounds} rounds (at {cards})'); s = p.evaluate("()=>{const S=TR.app.state;return{rounds:S.rounds,lines:Object.fromEntries(Object.entries(S.lines).map(([k,l])=>[k,[Object.keys(l.found),l.dotted,l.named&&l.named.name]])),err:TR.playtest.errors,g:S.level.G}}"); ok(not s['err'], 'no errors noted ' + str(s['err'][:3])); ok('key' in s['lines'] and s['lines']['key'][2], 'the first line has a name')
    p.click('[data-go=stop]'); shot('rate'); ok(p.locator('.sheet .taps').count() > 0, 'the rating comes by itself after a round'); p.click('.sheet .go'); shot('play');
    for t in ('map', 'you', 'play'): p.click(f'[data-tab={t}]'); shot(t); w = p.evaluate("()=>document.documentElement.scrollWidth>innerWidth+1||[...document.querySelectorAll('.scroll>*')].some(n=>n.getBoundingClientRect().right>innerWidth+1)"); ok(not w, f'{t} is not wider than the screen'); w = p.evaluate("()=>[...document.querySelectorAll('.scroll button:not([disabled]),.scroll a')].filter(n=>{n.scrollIntoView({block:'center'});const r=n.getBoundingClientRect(),q=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);const bad=r.width&&!(q&&(n.contains(q)||q.contains(n)));if(bad)n.dataset.under=(q?q.tagName+'.'+(q.className.baseVal??q.className):'nothing')+' at '+[r.left,r.top,r.width,r.height].map(Math.round);return bad}).map(n=>n.textContent.trim().slice(0,30)+' under '+n.dataset.under)"); ok(not w, f'{t}: nothing lies on a button ' + str(w[:4])); w = p.evaluate("()=>{const k=[...document.querySelectorAll('.scroll>*')].map(n=>n.getBoundingClientRect());return k.some((r,i)=>i&&r.top<k[i-1].bottom-1)}"); ok(not w, f'{t}: nothing overlaps')
    ok(not errs, 'no errors on the page: ' + ' | '.join(errs[:4])); rows = p.evaluate('()=>TR.store.rows().then(r=>r.length)'); print(json.dumps(s)); print('puzzles left:', len(log), 'rows:', rows, 'reloads:', reloads); b.close()
    if o.fake: (ROOT / 'fake.tmp.html').unlink()
print('flow:', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
