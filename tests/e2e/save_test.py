"""Saving: reload, two windows, backup and restore, deleting, a sandboxed preview, blocked storage. Uses the stand-in places with --fake."""
import pathlib, sys, json, http.server, threading, functools
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = 0; FAKE = '--fake' in sys.argv
def ok(c, what):
    global bad
    bad += not c; print(('ok   ' if c else 'FAIL ') + what)
html = (ROOT / 'index.html').read_text()
if FAKE: html = html.replace('<script src="js/engine/composer.js">', '<script>globalThis.TR_FAKE_ALL=true</script><script src="tests/fake_places.js"></script><script src="js/engine/composer.js">')
(ROOT / 'save.tmp.html').write_text(html); (ROOT / 'dist').mkdir(exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); BASE = f'http://127.0.0.1:{srv.server_port}/'
FILL = "()=>{const f=TR.flow.screen,i=f.item,P=TR.places[i.place];f.state.guide=null;f.state.work=P.fill(i,i.answer);f.refresh()}"
def one(p):
    p.wait_for_function('()=>TR.flow.screen'); p.evaluate(FILL); p.click('[data-ui=main]'); p.wait_for_function("()=>TR.flow.screen&&TR.flow.screen.state.phase==='right'&&!TR.flow.screen.busy", timeout=15000); p.click('[data-ui=main]'); p.wait_for_timeout(80)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, permissions=['clipboard-read', 'clipboard-write']); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
        p.goto(BASE + 'save.tmp.html'); p.click('[data-ok]'); [one(p) for _ in range(4)]; p.click('[data-ok]'); one(p); st = lambda q: q.evaluate("()=>TR.store.idle().then(()=>({n:TR.app.state.intro,r:TR.app.state.round,i:TR.app.state.plan&&TR.app.state.plan.i,rec:TR.app.state.now&&TR.app.state.now.step.recipe}))")
        a = st(p); p.reload(); p.wait_for_selector('.sheet'); ok(st(p) == a, 'the same state after a reload'); p.keyboard.press('Escape')
        p2 = c.new_page(); p2.goto(BASE + 'save.tmp.html'); p2.wait_for_selector('.sheet'); p2.keyboard.press('Escape'); p2.click('[data-go=on]'); one(p2); s2 = st(p2); p.bring_to_front(); p.click('[data-go=on]'); p.wait_for_timeout(500)
        ok(p.locator('text=Opened in another window').count() == 1, 'the older window notices'); p.click('.sheet .go'); ok(st(p)['rec'] == s2['rec'] or st(p)['i'] == s2['i'], 'and shows the newest state'); rows = p.evaluate('()=>TR.store.rows().then(r=>r.length)'); p2.close()
        p.click('[data-tab=you]'); p.click('[data-you=copy]'); p.wait_for_timeout(300); text = p.evaluate('()=>navigator.clipboard.readText()'); k = json.loads(text); ok(k['format'] == 'tr-backup' and len(k['rows']) == rows, f'backup holds all {rows} rows'); ok('Mozilla' not in text and 'Europe' not in text, 'a backup holds no browser string and no time zone')
        p.click('[data-you=wipe]'); p.click('.sheet [data-act=yes]'); p.wait_for_selector('.hero'); ok(p.evaluate('()=>TR.store.rows().then(r=>r.length)') == 0, 'everything deleted'); p.click('[data-old]'); p.fill('#bk', text[:200]); ok(p.is_disabled('.sheet [data-act=yes]') and 'cut off' in p.inner_text('#bw'), 'a cut-off backup is refused'); p.fill('#bk', text); p.click('.sheet [data-act=yes]'); p.wait_for_selector('.page'); ok(p.evaluate('()=>TR.store.rows().then(r=>r.length)') == rows and st(p)['n'] == 4, 'the backup is back'); p.reload(); p.wait_for_selector('.sheet'); ok(st(p)['n'] == 4, 'and stays after a reload'); ok(not errs, f'no errors {errs}')
        # a preview: the page inside a sandboxed frame without an origin; storage is blocked there
        one_file = next((ROOT / 'dist').glob('isoline.html')).read_text(); q = c.new_page(); e2 = []; q.on('pageerror', lambda e: e2.append(str(e))); q.goto(BASE + 'LICENSE' if False else 'about:blank'); q.evaluate("h=>{const f=document.createElement('iframe');f.sandbox='allow-scripts';f.style.cssText='width:380px;height:800px';f.srcdoc=h;document.body.append(f)}", one_file); fr = q.frame_locator('iframe'); fr.locator('[data-ok]').click(timeout=15000); q.wait_for_timeout(500); f = q.frames[-1]
        ok(f.evaluate('()=>TR.store.persistent') is False and f.evaluate('()=>!!TR.flow.screen'), 'plays in a sandboxed preview without storage'); f.evaluate("()=>{TR.flow.screen.destroy();TR.app.go('play')}"); ok(fr.locator('text=can’t save here').count() == 1, 'and says that nothing is kept'); ok(not e2, f'no errors in the preview {e2[:2]}'); b.close()
finally: (ROOT / 'save.tmp.html').unlink(); srv.shutdown()
print('save:', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
