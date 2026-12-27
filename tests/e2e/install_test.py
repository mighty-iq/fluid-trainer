"""The app from a web address: worker, offline, update, the one offer, the iPhone steps. python3 tests/e2e/install_test.py"""
import sys, json, shutil, subprocess, tempfile, threading, pathlib, http.server, functools
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = 0
def ok(c, what):
    global bad; print(('ok   ' if c else 'FAIL ') + what); bad += not c
tmp = pathlib.Path(tempfile.mkdtemp()); web = tmp / 'site'
shutil.copytree(ROOT, web, ignore=shutil.ignore_patterns('.git', 'tests', 'scratch', 'dist', 'node_modules', '*.pyc', 'BRIEF.md', 'RULES.md')); build = lambda: subprocess.run(['node', 'tools/build.mjs'], cwd=web, check=True, capture_output=True); build()
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(web))); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{srv.server_port}/?sw=1'
PLAY = "()=>{const S=TR.app.state;S.seen.welcome=1;S.rounds=3;S.visits=2;TR.app.save();TR.app.go('play')}"
with sync_playwright() as pw:
    b = pw.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto(URL); p.wait_for_selector('.hero'); p.wait_for_function("()=>navigator.serviceWorker.controller", timeout=20000)
    n = p.evaluate("async()=>{const k=(await caches.keys()).filter(x=>x.startsWith('tr-'));return [k.length,(await (await caches.open(k[0])).keys()).length]}"); files = json.loads((web / 'sw.js').read_text().split('const FILES = ')[1].split(';\n')[0]); ok(n == [1, len(files['list'])], f'one cache, every file saved {n}')
    mf = p.evaluate("()=>fetch('manifest.webmanifest').then(r=>r.json())"); ok(all((web / i['src']).exists() for i in mf['icons']) and mf['display'] == 'standalone', 'manifest and icons are there')
    p.evaluate(PLAY); c.set_offline(True); p.goto(URL); p.wait_for_selector('.page, .sheet'); ok(p.evaluate('()=>TR.app.state.rounds') == 3, 'opens without internet, with the progress'); p.keyboard.press('Escape'); p.click('[data-go=on]'); p.wait_for_timeout(1500); ok(p.locator('.item, .full').count() > 0, 'and plays ' + str(errs[:2]) + p.evaluate("()=>document.body.dataset.at+' '+document.getElementById('app').innerHTML.slice(0,160)")); c.set_offline(False)
    # a new version: ready, not while a puzzle is open, then on tap
    f = web / 'styles/app.css'; f.write_text(f.read_text() + '\n/* new */\n'); build(); p.evaluate('()=>navigator.serviceWorker.getRegistration().then(r=>r.update())'); p.wait_for_function('()=>TR.install.ready', timeout=20000)
    ok(p.locator('.notice').count() == 0 and p.locator('.item, .full').count() > 0, 'a new version says nothing while someone plays'); old = p.evaluate('()=>caches.keys()'); ok(len([k for k in old if k.startswith('tr-')]) == 2, 'old and new stand side by side')
    if p.locator('[data-ui=pause]').count(): p.click('[data-ui=pause]'); p.locator('.sheet button', has_text='Leave').first.click() if p.locator('.sheet button', has_text='Leave').count() else p.evaluate("()=>TR.app.go('play')")
    else: p.evaluate("()=>TR.app.go('play')")
    p.wait_for_selector('.notice [data-in=update]'); p.evaluate('()=>{window.old=1}'); p.click('[data-in=update]'); p.wait_for_function("()=>!window.old&&!!window.TR&&caches.keys().then(k=>k.filter(x=>x.startsWith('tr-')).length===1)", timeout=20000); p.wait_for_selector('.page, .sheet'); ok(p.evaluate('()=>TR.app.state.rounds') == 3, 'Update now takes the new version and keeps the progress')
    # a mixed deploy: one file is newer than the list
    f.write_text(f.read_text() + '\n/* newer */\n'); build(); f.write_text(f.read_text() + '\n/* the server hands out another copy */\n'); p.evaluate('()=>navigator.serviceWorker.getRegistration().then(r=>r.update()).catch(()=>{})'); p.wait_for_timeout(2500)
    ok(not p.evaluate('()=>TR.install.ready') and p.evaluate("()=>navigator.serviceWorker.getRegistration().then(r=>!r.waiting)"), 'a mixed deploy is not installed')
    # the one offer
    p.keyboard.press('Escape'); p.evaluate("()=>{const e=new Event('beforeinstallprompt');e.prompt=()=>{};e.userChoice=Promise.resolve({outcome:'dismissed'});dispatchEvent(e)}"); p.evaluate("()=>TR.app.go('play')"); ok(p.locator('.notice [data-in=yes]').count() == 1, 'the offer comes after two visits'); p.click('[data-in=no]'); ok(p.locator('.notice').count() == 0, 'and goes away'); p.evaluate("()=>TR.store.idle&&TR.store.idle()"); p.reload(); p.wait_for_selector('.page'); p.wait_for_timeout(80); ok(p.locator('.sheet').count() == 0, 'back at once: no welcome'); p.evaluate("()=>{const e=new Event('beforeinstallprompt');e.prompt=()=>{};dispatchEvent(e)}"); ok(p.locator('.notice').count() == 0, 'for good')
    p.click('[data-tab=you]'); p.click('[data-in=page]'); ok(p.locator('.sheet [data-act=go]').count() == 1, 'the page under You has the button'); p.keyboard.press('Escape')
    ok(not errs, 'no errors ' + str(errs[:3]))
    i = b.new_context(viewport={'width': 390, 'height': 844}, user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 26_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.4 Mobile/15E148 Safari/604.1').new_page(); i.goto(URL); i.wait_for_selector('.hero'); i.evaluate(PLAY); ok('Show me how' in i.locator('.notice').inner_text(), 'on an iPhone the offer shows the steps'); i.click('[data-in=yes]'); ok(i.locator('.how li').count() == 3 and 'own progress' in i.locator('.sheet').inner_text(), 'and says that the app keeps its own progress'); i.screenshot(path=str(ROOT / 'tests/out/install_iphone.png'))
    s = b.new_context().new_page(); s.goto(f'file://{web}/dist/isoline.html'); s.wait_for_selector('.hero'); ok(not s.evaluate('()=>TR.install.possible()'), 'no worker in the single file')
    t = b.new_context().new_page(); t.goto(URL.replace('?sw=1', '')); t.wait_for_selector('.hero'); ok(not t.evaluate('()=>TR.install.possible()'), 'no worker in a test browser')
    b.close()
srv.shutdown(); shutil.rmtree(tmp); print('install:', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
