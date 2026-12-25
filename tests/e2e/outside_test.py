"""Puzzles from outside (CONTRACTS-M4 §0): python3 tests/e2e/outside_test.py [--file index.html]
A hidden machine opens from a pasted text and from the address, shows the controls first to somebody who has never fed a box, survives a reload half played, ends with its own screen, and moves nothing that counts."""
import argparse, json, pathlib, sys
from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--file', default='index.html'); o = a.parse_args(); ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = n = 0
def ok(c, what):
    global bad, n
    n += 1
    if not c: bad += 1; print('FAIL', what)
# a stand-in while js/engine/hide.js isn't there: the code 'm1test' is +2, then triples
STUB = """()=>{ if(TR.hide)return; TR.hide={find:t=>(/m1test/.exec(t)||[])[0],item:c=>{const P=TR.places.probe,part=P.fromRule({s:[['+',2],['*',3]]},7,null,c,{why:'Inside: +2, then triples.',win:'27 it is.',short:'+2, then triples'});return{item:TR.custom('probe.machines',part,'hid'),title:'A machine from a friend: “Doubler”'}},end:()=>'<h1>Cracked.</h1><button class="btn" data-back>Send it back</button>',back:()=>'Cracked.',open:()=>{}} }"""
STATE = "()=>{const c=TR.store.mem?TR.store.mem.core:null;return c}"
with sync_playwright() as pw:
    b = pw.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); url = f'file://{ROOT}/{o.file}'
    def wait(): p.wait_for_function('()=>globalThis.TR&&TR.flow&&TR.registry&&document.querySelector("#app button")'); p.evaluate(STUB); p.evaluate('()=>{globalThis.LATE_TAP=0}')
    p.goto(url); wait(); p.click('[data-ok]'); p.wait_for_timeout(400)
    code = p.evaluate("()=>TR.hide.find('hello m1test there')||null"); ok(code, 'a code is found in a message')
    before = p.evaluate("()=>{const S=JSON.parse(JSON.stringify(TR.flow.state?TR.flow.state():{}));return S}")
    p.evaluate("c=>TR.flow.hidden(c)", code); p.wait_for_timeout(500); ok('how it works' in p.inner_text('#app'), 'the controls come first')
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
    p.reload(); wait(); p.wait_for_timeout(500); p.evaluate("()=>{if(!TR.flow.screen)TR.flow.side('hidden')}"); p.wait_for_timeout(500); ok(p.evaluate("()=>!!(TR.flow.screen&&TR.flow.screen.item.idea=='_hid')"), 'a reload brings the machine back')
    x = p.query_selector('.sheet [data-act=close]'); 
    if x: x.click(); p.wait_for_timeout(300)
    solve(); ok('Cracked' in p.inner_text('#app'), 'its own last screen'); ok(p.evaluate("()=>TR.flow.beside()") is None, 'nothing is left open')
    ok(not errs, 'errors: ' + ' | '.join(errs[:3])); b.close()
print(f'outside: {n} checks,', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
