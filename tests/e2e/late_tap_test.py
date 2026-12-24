"""A tap that was meant for the run and comes just after it must not go past the result: python3 tests/e2e/late_tap_test.py [--file index.html]
Solves an everyday case and one puzzle of three kinds; taps the main button once 60 ms after the result appears (it must stay) and once a second later (it goes on)."""
import argparse, pathlib, sys
from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--file', default='index.html'); o = a.parse_args(); ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = n = 0
def ok(c, what):
    global bad, n
    n += 1
    if not c: bad += 1; print('FAIL', what)
with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.goto(f'file://{ROOT}/{o.file}'); p.wait_for_function('()=>globalThis.TR&&TR.itemScreen&&TR.registry')
    for t in ['bet', 'missing.figures', 'enough', 'order.grids']:
        for right in (True,):
            made = p.evaluate("""([t,right])=>{let it=null;for(let k=1;k<60&&!it;k++){const i=TR.trained(TR.type(t).place)[k%TR.trained(TR.type(t).place).length];it=TR.make(t,i.id,i.lv[0],k)}if(!it)return false;const P=TR.placeOf(t);
                if(window.__s)window.__s.destroy();window.__done=null;window.__at=0;const w=P.fill(it,it.answer);window.__s=TR.itemScreen(document.getElementById('app'),it,{title:'t',single:!right,resume:null,onDone:r=>{window.__done=performance.now()}});
                if(right){window.__s.state.work=w}window.__loop=setInterval(()=>{const s=window.__s.state;if(!window.__at&&['right','told','closed'].includes(s.phase)&&!window.__s.busy){window.__at=performance.now();clearInterval(window.__loop);setTimeout(()=>document.querySelector('[data-ui=main]').click(),60)}},10);return true}""", [t, right])
            if not made: ok(False, f'{t}: no puzzle'); continue
            p.evaluate("()=>document.querySelector('[data-ui=main]').click()")
            p.wait_for_function('()=>window.__at', timeout=20000); p.wait_for_timeout(300); ok(p.evaluate('()=>window.__done') is None, f'{t}: a tap 60 ms after the result goes past it')
            p.wait_for_timeout(700); p.evaluate("()=>document.querySelector('[data-ui=main]').click()"); p.wait_for_timeout(2500)
            if p.evaluate('()=>window.__done') is None: p.evaluate("()=>document.querySelector('[data-ui=main]').click()"); p.wait_for_timeout(500)
            ok(p.evaluate('()=>window.__done') is not None, f'{t}: the button goes on a second later')
    ok(not errs, 'errors: ' + ' | '.join(errs[:3])); b.close()
print(f'late tap: {n} checks,', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
