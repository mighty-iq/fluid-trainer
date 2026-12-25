"""Every guided puzzle of every place: at each step tap what the guide points at, take it back with Undo, tap again. The guide must go back with it and the puzzle must come to its end: python3 tests/e2e/guide_test.py [--only a,b] [--file index.html]"""
import argparse, pathlib, sys
from playwright.sync_api import sync_playwright
import fast  # noqa: F401
a = argparse.ArgumentParser(); a.add_argument('--file', default='index.html'); a.add_argument('--only', default=''); o = a.parse_args(); ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = 0
def ok(c, what):
    global bad
    if not c: bad += 1; print('FAIL', what)
with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, reduced_motion='reduce').new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.goto(f'file://{ROOT}/{o.file}'); p.wait_for_selector('[data-ok]')
    p.evaluate("()=>{TR.ui.wait=()=>Promise.resolve()}")
    todo = p.evaluate("""()=>TR.registry.filter(t=>t.status==='live').flatMap(t=>['controls',...Object.keys(TR.places[t.place].script)].map(n=>[t.id,n])).filter(([t,n])=>{try{const i=TR.scripted(t,n);return i&&i.guide}catch(e){return false}})""")
    todo = [x for x in todo if not o.only or {x[0], x[0].split('.')[0], x[0].replace('.', '-')} & set(o.only.split(','))]; backs = 0
    look = "()=>{const s=window.__s,g=s.state.guide;return{busy:s.busy||s.state.phase==='run',ph:s.state.phase,step:g,at:g===null?null:s.item.guide[g].at,undo:!document.querySelector('[data-ui=undo]').disabled,work:JSON.stringify(s.state.work)}}"
    for t, n in todo:
        p.evaluate("([t,n])=>{if(window.__s)window.__s.destroy();window.__done=null;window.__s=TR.itemScreen(document.getElementById('app'),TR.scripted(t,n),{title:'t',onDone:r=>{window.__done=r}})}", [t, n]); tried = set()
        for _ in range(120):
            p.wait_for_timeout(12); s = p.evaluate(look)
            if s['busy']: continue
            if s['ph'] in ('right', 'told', 'broke') or s['step'] is None: break
            sel = '[data-ui=main]' if s['at'] == 'main' else f'[data-do="{s["at"]}"]'
            if not p.locator(sel).count(): ok(False, f'{t} {n}: step {s["step"]} points at {s["at"]}, which is not there'); break
            p.click(sel, timeout=4000); q = p.evaluate(look)
            if q['busy'] or q['ph'] != 'answer' or s['step'] in tried or not q['undo'] or q['step'] == s['step']: continue
            tried.add(s['step']); p.click('[data-ui=undo]'); r = p.evaluate(look); backs += 1
            ok(r['step'] == s['step'] and r['work'] == s['work'], f'{t} {n}: Undo after step {s["step"]} leaves the guide at {r["step"]}')
        s = p.evaluate(look); ok(s['ph'] == 'right' or s['step'] is None, f'{t} {n}: ends at {s["ph"]}, step {s["step"]}')
    ok(not errs, 'errors: ' + ' | '.join(errs[:3])); b.close()
print(f'guides: {len(todo)} guided puzzles, {backs} steps taken back,', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
