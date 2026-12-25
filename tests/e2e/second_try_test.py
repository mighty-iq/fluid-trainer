"""Every type of puzzle after a miss, on the second try and with its solution: what stands on the screen is written for people, not code.
python3 tests/e2e/second_try_test.py [types …]. Exit 1 if a line shows program text, is empty or is too long. Found on 25 December: a helper of Missing piece was called like the line of the second try, and players read its source."""
import sys, pathlib, re, json
from playwright.sync_api import sync_playwright
import fast  # noqa: F401
ROOT = pathlib.Path(__file__).resolve().parents[2]; only = sys.argv[1:]; bad = n = 0; odd = re.compile(r'=>|\bfunction\b|\bundefined\b|\bNaN\b|\[object|\bnull\b|\$\{')
with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_page(viewport={'width': 390, 'height': 844}, reduced_motion='reduce'); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.goto(f'file://{ROOT}/dist/bench.html')
    types = [t for t in p.evaluate("()=>TR.registry.filter(t=>TR.places[t.place]&&TR.places[t.place].ideas.length).map(t=>t.id)") if not only or t in only]
    for t in types:
        said = []; had = False
        for k in range(6):
            got = p.evaluate("""([t,k])=>{const P=TR.places[TR.type(t).place],l=TR.trained(P.id);const i=l[(k*7)%l.length];let it=null;for(let s=0;s<12&&!(it&&it.trap);s++)it=TR.make(t,i.id,i.lv[k%2],'second'+k+s);if(!it||!it.trap)return null;BENCH.show(it);
              const S=BENCH.screen;S.state.work=P.fill(it,it.trap.answer);S.refresh();return it.recipe}""", [t, k])
            if not got: continue
            look = lambda: said.append((p.evaluate("()=>BENCH.screen.state.phase"), p.inner_text('.item'), p.inner_text('.say')))
            look(); rest = lambda: p.wait_for_function("()=>!BENCH.screen.busy", timeout=30000)
            if p.is_disabled('[data-ui=main]'): continue
            p.click('[data-ui=main]'); rest(); look()
            if p.evaluate("()=>BENCH.screen.state.phase") != 'broke': continue
            had = True; p.click('[data-ui=main]'); rest(); look(); p.evaluate("()=>{const S=BENCH.screen,it=BENCH.item,P=TR.places[it.place];S.state.lastAnswer=null;S.state.work=P.fill(it,it.trap.answer);S.refresh()}")
            if not p.is_disabled('[data-ui=main]'): p.click('[data-ui=main]'); p.wait_for_function("()=>BENCH.screen.state.phase!=='second'&&!BENCH.screen.busy", timeout=30000); look()
        for ph, txt, say in said:
            n += 1; m = odd.search(txt)
            if m or not say.strip() or len(say) > 260: bad += 1; print('FAIL', t, ph, repr(txt[max(0, m.start() - 40):m.end() + 60] if m else say[:120]))
        print(t, len(said), 'screens', '' if had else '(no second try)')
    if errs: bad += 1; print('FAIL errors', errs[:3])
    b.close()
print(f'second try: {n} screens, ' + (f'{bad} failed' if bad else 'all ok')); sys.exit(bool(bad))
