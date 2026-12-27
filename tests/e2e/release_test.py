"""A release build in the browser: nothing of the playtest shows until the player switches it on, a save from a test build is switched off once, nothing is stored by itself; and the page that ends the opening leads to Chimera.
  python3 tests/e2e/release_test.py"""
import functools, http.server, pathlib, shutil, subprocess, sys, threading
from playwright.sync_api import sync_playwright
import fast  # noqa: F401
ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = ROOT / 'tests/out'; OUT.mkdir(parents=True, exist_ok=True); REL = ROOT / 'dist/release-test'; good = bad = 0
def ok(c, what):
    global good, bad
    good += bool(c); bad += not c
    if not c: print('FAIL ' + what)
subprocess.run(['node', 'tools/build.mjs', '--release', '--out', str(REL)], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); BASE = f'http://127.0.0.1:{srv.server_port}/'
FILL = "()=>{const f=TR.flow.screen,i=f.item,P=TR.places[i.place];f.state.guide=null;f.state.work=P.fill(i,i.answer);f.refresh()}"
TRACE = "()=>[...document.querySelectorAll('.noteb,[data-go=kit],[data-you=kit],[data-you=report],[data-you=copyreport],.taps')].map(n=>n.className||n.dataset.go||n.dataset.you)"
DB = "window.claude={use:async()=>({doc:p=>({set:async x=>{(window.stored=window.stored||[]).push(p)}})})}"
def clean(p, where): t = p.evaluate(TRACE); ok(not t, f'{where}: something of the playtest shows: {t}')
def step(p):
    """One tap further, whatever is on the screen. Returns what it was."""
    p.wait_for_timeout(40)
    if p.locator('.sheet').count(): h = p.inner_text('.sheet h2'); p.locator('.sheet .go:visible, .sheet .btn:visible').first.click(); return 'sheet ' + h
    if p.evaluate("()=>!!TR.flow.screen"):
        if p.evaluate("()=>TR.flow.screen.busy"): return 'busy'
        if p.evaluate("()=>TR.flow.screen.state.phase") in ('answer', 'second'): p.evaluate(FILL)
        p.click('[data-ui=main]'); return 'puzzle'
    return 'page'
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, w, h, text in (('phone', 390, 844, 100), ('small', 360, 560, 100), ('big', 360, 640, 130), ('side', 640, 300, 100), ('desk', 1366, 768, 100)):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 700, reduced_motion='reduce'); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.add_init_script(DB)
        p.goto(f'file://{REL}/dist/release/isoline.html'); p.wait_for_selector('[data-ok]'); clean(p, name + ', welcome'); ok(p.evaluate('()=>TR.app.state.settings.playtest') is False, name + ': a new player has it off')
        ok('Most people get better at the puzzles they practise.' in p.inner_text('.hero') and p.locator('.hero a[href="https://discord.gg/chmr"]').count() == 1, name + ': the welcome'); p.screenshot(path=str(OUT / f'release_welcome_{name}.png'))
        p.evaluate(f"()=>{{TR.app.state.settings.text={text};TR.app.apply()}}"); p.click('[data-ok]')
        for _ in range(200):
            if p.locator('.full h1').count() and 'This is your map.' in p.inner_text('.full h1'): break
            step(p); clean(p, name + ', the opening')
        a = p.locator('.full a[href="https://discord.gg/chmr"][target=_blank][rel=noopener]'); ok(a.count() == 1 and 'five to eight minutes' in p.inner_text('.full'), name + ': the page of the map leads to Chimera'); p.wait_for_timeout(200)
        box = p.locator('.full [data-ok], .full .foot .go').first.bounding_box(); ok(box and box['y'] + box['height'] <= h + 1, f'{name}: its button is on the screen: {box}'); a.first.scroll_into_view_if_needed(); q = a.first.bounding_box(); ok(q and 0 <= q['y'] and q['y'] + q['height'] <= box['y'] + (box['height'] if w > 600 and h < 400 else 0) + 1, f'{name}: the link can be reached: {q}')
        p.evaluate("()=>{const n=document.querySelector('.full .in');if(n)n.scrollTop=0}"); p.screenshot(path=str(OUT / f'release_map_{name}.png'))
        if name in ('phone', 'side'):      # a whole round, the card, then Play and You
            p.locator('.full .go').first.click()
            for _ in range(300):
                if p.evaluate("()=>document.body.dataset.at==='card'"): break
                k = step(p); clean(p, name + ', round 1'); ok(not k.startswith('sheet How was'), name + ': a rating sheet')
                if k == 'page' and p.locator('.full .go, .foot .go').count(): p.locator('.full .go, .foot .go').first.click()
            ok(p.evaluate("()=>document.body.dataset.at") == 'card', name + ': round 1 has a card'); clean(p, name + ', card'); p.locator('[data-go=stop]').first.click(); p.wait_for_timeout(120); ok(p.locator('.sheet').count() == 0, name + ': nobody is asked how the round was'); clean(p, name + ', Play'); p.click('[data-tab=you]'); clean(p, name + ', You')
            ok(p.evaluate("()=>window.stored||null") is None, name + ': nothing was stored by itself'); p.locator('[data-set=playtest][data-v=true]').click(); ok(p.evaluate(TRACE), name + ': on when it is switched on'); p.evaluate("()=>TR.playtest.send(TR.app.state,true)"); ok(p.evaluate("()=>window.stored||null") is None, name + ': still nothing by itself')
            p.evaluate('()=>TR.store.idle()'); p.reload(); p.wait_for_selector('.page,.full,.item'); p.wait_for_timeout(80); ok(p.evaluate("()=>TR.app.state.settings.playtest") is True and p.locator('.noteb').count() == 1, name + ': the choice holds')
        ok(not errs, f'{name}: {errs[:2]}'); c.close()
    # a save from a test build, opened in a release at the same address
    c = b.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce', service_workers='block'); p = c.new_page(); p.goto(BASE + 'index.html'); p.wait_for_selector('[data-ok]')
    if p.evaluate('()=>TR.brand.test'): ok(p.locator('.noteb').count() == 1, 'a test build shows the pen')
    p.evaluate("()=>{const S=TR.app.state;S.settings.playtest=true;delete S.settings.playtestChosen;S.seen.welcome=1;S.rounds=5;TR.app.save();return TR.store.idle()}"); p.goto(BASE + 'dist/release-test/index.html'); p.wait_for_selector('.page'); p.wait_for_timeout(80)
    ok(p.evaluate('()=>TR.app.state.rounds') == 5 and p.evaluate('()=>TR.app.state.settings.playtest') is False, 'the save of a tester: the progress stays, the playtest goes off'); clean(p, 'the save of a tester'); c.close(); b.close()
srv.shutdown(); shutil.rmtree(REL); print(f'release: {good} ok, {bad} failed'); sys.exit(1 if bad else 0)
