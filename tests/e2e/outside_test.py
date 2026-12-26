"""Puzzles from outside (CONTRACTS-M4 §0): python3 tests/e2e/outside_test.py [--file index.html]
A hidden machine opens from a pasted text and from the address, shows the controls first to somebody who has never fed a box, survives a reload half played, ends with its own screen, and moves nothing that counts. A broken code says so."""
import argparse, json, pathlib, sys
from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--file', default='index.html'); o = a.parse_args(); ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = n = 0
def ok(c, what):
    global bad, n
    n += 1
    if not c: bad += 1; print('FAIL', what)
MESSAGE = "()=>'Hey, look:\\n'+TR.hide.share(TR.hide.code([['+',2],['*',3]],7,null,'Doubler'),'Doubler')+'\\nGood luck'"
COUNTS = "()=>{const S=TR.app.state;return JSON.stringify([S.intro,S.round,S.rounds,S.puzzles,S.level,S.places,S.lines,S.moves,S.week,S.rematch])}"      # nothing of this may move
with sync_playwright() as pw:
    b = pw.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); url = f'file://{ROOT}/{o.file}'
    def wait(): p.wait_for_function('()=>globalThis.TR&&TR.flow&&TR.registry&&document.querySelector("#app button")'); p.evaluate('()=>{globalThis.LATE_TAP=0}')
    def come(): p.wait_for_timeout(500); p.wait_for_function("()=>!document.querySelector('.hm-wait')", timeout=60000); p.wait_for_timeout(100)      # a first machine waits for the finder's list
    p.goto(url); wait(); p.click('[data-ok]'); p.wait_for_timeout(400)
    text = p.evaluate(MESSAGE); code = p.evaluate("t=>TR.hide.find(t)", text); ok(code and code.endswith('~Doubler') and code in text, 'a code is found in a message: ' + str(code))
    before = p.evaluate(COUNTS)
    p.evaluate("c=>TR.flow.hidden(c)", code); come(); ok('how it works' in p.inner_text('#app'), 'the controls come first')
    def solve():
        for _ in range(40):                                                # a guided puzzle first gets the taps it asks for
            g = p.evaluate("()=>{const f=TR.flow.screen;if(f.busy)return 'busy';const l=f.item.guide,i=f.state.guide;return l&&i!==null&&i!==undefined&&l[i]&&f.state.phase==='answer'?l[i].at:null}")
            if g is None: break
            if g == 'busy': p.wait_for_timeout(150); continue
            p.click('[data-ui=main]' if g == 'main' else f'[data-do="{g}"]'); p.wait_for_timeout(120)
        p.evaluate("()=>{window.__was=TR.flow.screen}")
        if p.evaluate("()=>TR.flow.screen.state.phase==='answer'"): p.evaluate("()=>{const s=TR.flow.screen,it=s.item;s.state.work=TR.places[it.place].fill(it,it.answer);s.refresh()}"); p.wait_for_timeout(100); p.evaluate("()=>document.querySelector('[data-ui=main]').click()")
        for _ in range(60):
            p.wait_for_timeout(300)
            if p.evaluate("()=>TR.flow.screen!==window.__was"): return
            p.evaluate("()=>{const s=TR.flow.screen,b=document.querySelector('[data-ui=main]');if(s&&!s.busy&&['right','told','closed'].includes(s.state.phase)&&b)b.click()}")
        print('   stuck in', p.evaluate("()=>JSON.stringify([TR.flow.screen.state.phase,TR.flow.screen.item.recipe])"))
    solve(); ok('Doubler' in p.inner_text('#app'), 'then the machine, with its name'); ok(p.evaluate("()=>TR.flow.screen&&TR.flow.screen.item.idea")=='_hid', 'the machine is on the screen')
    p.evaluate("()=>{const s=TR.flow.screen,b=document.querySelector('#app [data-n],#app .key');if(b)b.click()}"); p.wait_for_timeout(400)
    p.reload(); wait(); come(); p.evaluate("()=>{if(!TR.flow.screen)TR.flow.side('hidden')}"); come(); ok(p.evaluate("()=>!!(TR.flow.screen&&TR.flow.screen.item.idea=='_hid')"), 'a reload brings the machine back')
    x = p.query_selector('.sheet [data-act=close]'); 
    if x: x.click(); p.wait_for_timeout(300)
    solve(); last = p.inner_text('#app'); ok('Cracked' in last and '“Doubler”' in last and 'Inside: +2, then triples.' in last, 'its own last screen: ' + last[:200]); ok(p.evaluate("()=>TR.flow.beside()") is None, 'nothing is left open'); ok(p.evaluate(COUNTS) == before, 'something that counts has moved')
    ok(p.query_selector('[data-back]') and bool(p.query_selector('[data-hide]')) == p.evaluate("()=>typeof TR.hide.open==='function'"), 'the ways on from there')
    def paste(t): p.evaluate("()=>TR.app.go('play')"); p.wait_for_timeout(200); p.click('[data-go=code]'); p.fill('#cd', t); p.click('.sheet [data-act=ok]'); come()
    paste(text); ok(p.evaluate("()=>TR.flow.screen&&TR.flow.screen.item.idea") == '_hid' and '“Doubler”' in p.inner_text('.ihead'), 'the whole message in the field opens it, now without the controls: ' + p.inner_text('#app')[:80])
    paste('m1.a2x3.7'); ok('This code isn’t complete.' in p.inner_text('body') and p.query_selector('.page'), 'a code that was cut off says so'); ok(p.evaluate("()=>TR.app.state.side.hidden&&TR.app.state.side.hidden.code") == code, 'and the machine that is open stays'); p.goto('about:blank'); p.goto(url + '#m=' + code); wait(); come(); ok(p.evaluate("()=>TR.flow.screen&&TR.flow.screen.item.idea") == '_hid' and '#' not in p.url, 'the address opens it and is clean again: ' + p.url[-40:])
    # somebody who has never been here comes by the link of a friend
    p = b.new_context(viewport={'width': 360, 'height': 560}).new_page(); p.on('pageerror', lambda e: errs.append(str(e))); p.goto(url + '#m=' + code); wait(); ok(p.query_selector('.hero') and '#' not in p.url, 'a newcomer is welcomed first'); p.click('[data-ok]'); come(); ok('how it works' in p.inner_text('#app'), 'then sees how a box works')
    solve(); ok('“Doubler”' in p.inner_text('.ihead'), 'then gets the machine'); solve(); ok('Cracked' in p.inner_text('#app') and p.inner_text('[data-ok]') == 'Start' and p.evaluate("()=>TR.app.state.intro") == 0, 'and starts from the beginning afterwards: ' + p.inner_text('#app')[:160])
    # the same newcomer closes the app on the welcome page and again while the box is being explained; then a link is tapped while the app is open
    p = b.new_context(viewport={'width': 360, 'height': 560}).new_page(); p.on('pageerror', lambda e: errs.append(str(e))); p.goto(url + '#m=' + code); wait(); p.reload(); wait(); p.click('[data-ok]'); come(); ok('how it works' in p.inner_text('#app'), 'a reload on the welcome page keeps the machine')
    p.reload(); wait(); come(); x = p.evaluate("()=>{const s=TR.app.state.side;return s&&s.hidden&&s.hidden.code}"); ok(x == code, 'closing the app during the controls keeps the machine')
    if not p.evaluate('()=>!!TR.flow.screen'):
        y = p.query_selector('.sheet [data-act=play]')
        if y: y.click()
        else: p.click('[data-go=on]')
        come()
    solve(); ok('“Doubler”' in p.inner_text('.ihead'), 'and Continue leads to it: ' + p.inner_text('#app')[:80])
    p.evaluate("()=>{TR.app.go('play')}"); p.wait_for_timeout(200); ok(p.evaluate("()=>document.querySelector('.peek').innerText.length+document.querySelectorAll('.peek svg').length") > 0, 'Play shows the open machine')
    p.evaluate("c=>{delete TR.app.state.side;location.hash='m='+c}", code); come(); ok(p.evaluate("()=>TR.flow.screen&&TR.flow.screen.item.idea") == '_hid' and '#' not in p.url, 'a link tapped while the app is open opens it')
    ok(not errs, 'errors: ' + ' | '.join(errs[:3])); b.close()
print(f'outside: {n} checks,', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
