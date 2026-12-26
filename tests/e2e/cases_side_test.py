"""Everyday cases on a phone on its side, once they are over: python3 tests/e2e/cases_side_test.py [--file dist/bench.html] [--sizes 640x360,640x300]   (run node tools/build.mjs first)
The solution speaks of the story and of the claim. Upright they stand on the picture; sideways they stand among the keys, and there they were hidden together with the keys, or pushed the button off the screen.
For every case, after the wrong answers: story and claim can be read as a whole, nothing lies over them, the solution isn't cut and the button is on the screen."""
import argparse, pathlib, sys
from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--file', default='dist/bench.html'); a.add_argument('--sizes', default='640x360,640x300'); o = a.parse_args(); ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = n = 0; said = set()
def ok(c, what, key=None):
    global bad, n
    n += 1
    if not c:
        bad += 1
        if (key or what) not in said: said.add(key or what); print('FAIL', what)
WRONG = "([form,id])=>{const i=BENCH.make({type:form,idea:id,level:5,seed:1});if(!i)return false;BENCH.show(i);return BENCH.fill(form==='bet'?1-i.answer:'trap')}"
AGAIN = "()=>{const s=BENCH.screen,i=BENCH.item,P=TR.places[i.place];for(let k=0;k<5&&s.state.phase!=='told'&&!s.busy;k++){s.act('main');if(s.state.phase==='second'){s.state.work=P.fill(i,i.trap.answer);s.state.lastAnswer=null}}}"
LOOK = """()=>{const D=BENCH.item.data,H=innerHeight,see=t=>{const l=[...document.querySelectorAll('.item *')].filter(n=>[...n.childNodes].some(z=>z.nodeType===3&&z.textContent.trim())&&n.textContent===t);if(!l.length)return 'isn’t there';const n=l[l.length-1];if(getComputedStyle(n).visibility==='hidden')return 'is hidden';const x=document.createRange();x.selectNodeContents(n);const r=[...x.getClientRects()].filter(q=>q.width>1);if(!r.length)return 'has no size';
  const top=Math.min(...r.map(q=>q.top)),end=Math.max(...r.map(q=>q.bottom));let cut=Math.max(end-H,-top);for(let e=n.parentElement;e;e=e.parentElement)if(getComputedStyle(e).overflowY!=='visible'){const b=e.getBoundingClientRect();cut=Math.max(cut,end-b.bottom,b.top-top)}if(cut>2)return 'is cut by '+Math.round(cut)+' px';
  for(const q of r){const at=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);if(at&&!n.contains(at)&&!at.contains(n))return 'lies under '+(at.className||at.tagName)}return parseFloat(getComputedStyle(n).fontSize)<12.5?'is too small':''};
  const line=document.querySelector('.line');return {phase:BENCH.screen.state.phase,story:see(D.text),claim:D.claim?see(D.claim):'',button:Math.round(document.querySelector('.bar .go').getBoundingClientRect().bottom-H),line:line.scrollHeight-line.clientHeight,fit:BENCH.fit()}}"""
with sync_playwright() as pw:
    b = pw.chromium.launch(); errs = []
    for w, h in [tuple(map(int, s.split('x'))) for s in o.sizes.split(',')]:
        p = b.new_context(viewport={'width': w, 'height': h}, has_touch=True).new_page(); p.on('pageerror', lambda e: errs.append(str(e))); p.goto(f'file://{ROOT}/{o.file}?look=light&text=100&calm=1'); p.evaluate('()=>{TR.ui.wait=()=>Promise.resolve()}')
        for form in ('objection', 'bet', 'settle'):
            for case in p.evaluate(f"TR.places.{form}.ideas.map(i=>i.id)"):
                if not p.evaluate(WRONG, [form, case]): ok(False, f'{form} {case}: no puzzle'); continue
                p.evaluate("()=>BENCH.screen.act('main')"); p.wait_for_function('()=>!BENCH.screen.busy', timeout=20000); p.evaluate(AGAIN); p.wait_for_function('()=>!BENCH.screen.busy', timeout=20000); r = p.evaluate(LOOK); at = f'{w} x {h}, {form}'
                ok(r['phase'] == 'told', f'{at} {case}: no solution is told'); ok(not r['story'], f'{at} {case}: the story {r["story"]}', at + ' story'); ok(not r['claim'], f'{at} {case}: the claim {r["claim"]}', at + ' claim')
                ok(r['button'] <= 0, f'{at} {case}: the button is cut by {r["button"]} px', at + ' button'); ok(r['line'] <= 2, f'{at} {case}: the solution has to be scrolled', at + ' solution'); ok(not r['fit'], f'{at} {case}: {"; ".join(r["fit"][:2])}', at + ' fit')
        p.close()
    ok(not errs, 'errors: ' + ' | '.join(errs[:3])); b.close()
print(f'cases on their side: {n} checks,', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
