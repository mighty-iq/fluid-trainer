"""Opens every live place through "Try any place", with its guided puzzles, then plays one puzzle right and one wrong, on a phone: python3 tests/e2e/places_test.py [--file index.html] [--only a,b] [--size phone|small|side|desk]"""
import argparse, pathlib, sys
from playwright.sync_api import sync_playwright
import fast  # noqa: F401
a = argparse.ArgumentParser(); a.add_argument('--file', default='index.html'); a.add_argument('--only', default=''); a.add_argument('--size', default='phone'); a.add_argument('--root', default=str(pathlib.Path(__file__).resolve().parents[2])); a.add_argument('--shots', action='store_true'); o = a.parse_args()
W, H = {'phone': (390, 844), 'small': (360, 560), 'side': (640, 300), 'desk': (1366, 768)}[o.size]; ROOT = pathlib.Path(o.root); OUT = ROOT / 'tests/out'; OUT.mkdir(parents=True, exist_ok=True); bad = 0
def ok(c, what):
    global bad
    if not c: bad += 1; print('FAIL', what)
with sync_playwright() as pw:
    b = pw.chromium.launch(); c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch=True, reduced_motion='reduce'); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.goto(f'file://{ROOT}/{o.file}'); p.wait_for_selector('[data-ok]')
    p.evaluate("()=>{TR.ui.wait=()=>Promise.resolve();const S=TR.app.state;S.intro=99;S.round=12;S.rounds=11;['teach.figures','order.grids','missing.figures','probe.machines','last'].forEach(t=>TR.composer.open(S,t));TR.composer.start(S,1);TR.app.save()}")
    types = [t for t in p.evaluate("()=>TR.registry.filter(t=>!t.case&&t.status==='live').map(t=>t.id)") if not o.only or {t, t.split('.')[0], t.replace('.', '-')} & set(o.only.split(','))]
    idle = "()=>!TR.flow.screen||(!TR.flow.screen.busy&&TR.flow.screen.state.phase!=='run')"
    for t in types:
        for miss in (False, True):
            p.evaluate("t=>TR.flow.stay(t)", t); guided = 0; played = None
            for _ in range(60):
                p.wait_for_timeout(15); p.wait_for_function(idle, timeout=20000)
                if not p.evaluate('()=>!!TR.flow.screen'): break
                s = p.evaluate("()=>{const f=TR.flow.screen;return{r:f.item.recipe,ph:f.state.phase,g:f.state.guide===null?null:f.item.guide[f.state.guide].at,trap:!!f.item.trap}}")
                if s['ph'] in ('right', 'told', 'broke'): played = played if s['g'] is not None else (played or s['ph']); p.click('[data-ui=main]'); p.wait_for_timeout(30); continue
                if s['g'] is not None:
                    sel = '[data-ui=main]' if s['g'] == 'main' else f'[data-do="{s["g"]}"]'
                    if not p.locator(sel).count(): ok(False, f'{s["r"]}: the guide points at {s["g"]}, which is not there'); break
                    guided += 1; p.click(sel, timeout=5000); continue
                r = p.evaluate("""m=>{const f=TR.flow.screen,i=f.item,P=TR.places[i.place],w=P.fill(i,m&&i.trap?i.trap.answer:i.answer);f.state.work=w;f.refresh();let x=P.main(i,w);if(m&&x&&!x.ready){f.state.work=P.fill(i,i.answer);f.refresh();x=P.main(i,f.state.work)}return x?x.ready:'none'}""", miss and s['ph'] == 'answer')
                if r is not True: ok(False, f'{s["r"]}: a filled answer cannot be set ({r}, {s["ph"]})'); break
                p.click('[data-ui=main]')
            ok(p.locator('[data-back]').count() > 0, f'{t} ({"wrong" if miss else "right"} first): comes to the end'); ok(not p.evaluate("()=>TR.playtest.errors.length"), t + ': ' + str(p.evaluate("()=>TR.playtest.errors.splice(0)"))[:200]); print(f'{t:18} {"wrong" if miss else "right"} first: {guided} guided taps, first end {played}')
            if o.shots: p.screenshot(path=str(OUT / f'place_{t}_{o.size}.png'))
    n = p.evaluate("()=>Object.values(TR.app.state.places).filter(x=>x.lit).length"); ok(n >= len(types), f'{n} of {len(types)} places are lit'); p.evaluate("()=>TR.app.go('map')"); p.wait_for_timeout(200)
    if o.shots: p.screenshot(path=str(OUT / 'places_map.png'), full_page=True)
    hills = p.evaluate("ts=>new Set(ts.map(TR.hillOf)).size", types); ok(p.evaluate("()=>document.querySelectorAll('.map .hill').length") >= hills, f'every place has its hill ({hills})'); ok(not errs, 'errors on the page: ' + ' | '.join(errs[:4])); b.close()
print('places:', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
