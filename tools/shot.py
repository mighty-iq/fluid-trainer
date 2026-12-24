"""Pictures and fit test of puzzles in the real item screen. Run `node tools/build.mjs` first.
  python3 tools/shot.py show order.grids --script lamp --state start,trap,right --size phone,small,side,desk --look light   -> pictures in tests/out/
  python3 tools/shot.py fit order.grids [--ideas a,b] [--levels 1,5,9] [--seeds 3]   -> every idea and level on five screens; exit 1 if something does not fit
States: start, answer (filled in, not set), trap / without (filled in), right (after Set), broke (after setting the trap), told (after two misses)."""
import sys, json, argparse, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / 'tests' / 'out'; OUT.mkdir(parents=True, exist_ok=True)
SIZES = {'phone': (390, 844, 100), 'small': (360, 560, 100), 'big': (360, 640, 130), 'side': (640, 300, 100), 'desk': (1366, 768, 100), 'full': (1920, 950, 100)}
a = argparse.ArgumentParser(); a.add_argument('what', choices=['show', 'fit']); a.add_argument('type'); a.add_argument('--idea'); a.add_argument('--ideas'); a.add_argument('--level', type=int, default=0); a.add_argument('--levels'); a.add_argument('--seed', type=int, default=1); a.add_argument('--seeds', type=int, default=2)
a.add_argument('--script'); a.add_argument('--state', default='start'); a.add_argument('--size', default='phone'); a.add_argument('--look', default='light'); a.add_argument('--tag', default=''); a.add_argument('--tap', default=''); o = a.parse_args()
place = o.type.split('.')[0]
with sync_playwright() as pw:
    b = pw.chromium.launch(); bad = 0
    def page(size, look):
        w, h, t = SIZES[size]; c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True); p = c.new_page(); p.on('pageerror', lambda e: print('PAGE ERROR', e))
        p.goto(f'file://{ROOT}/dist/bench.html?look={look}&text={t}&calm=1'); return p
    if o.what == 'show':
        for size in o.size.split(','):
            for look in o.look.split(','):
                p = page(size, look); q = {'type': o.type, 'script': o.script} if o.script else {'type': o.type, 'idea': o.idea or p.evaluate(f"TR.placeOf('{o.type}').ideas[0].id"), 'level': o.level or p.evaluate(f"TR.placeOf('{o.type}').ideas.find(i=>!'{o.idea or ''}'||i.id==='{o.idea or ''}').lv[0]"), 'seed': o.seed}
                for st in o.state.split(','):
                    if not p.evaluate("q=>{const i=BENCH.make(q);if(!i)return false;BENCH.show(i);return true}", q): print('no item for', q); continue
                    for x in filter(None, o.tap.split(',')): p.evaluate('x=>BENCH.screen.act(x)', x)      # --tap sA,sB,try : taps before the picture
                    if st != 'start':
                        what = {'answer': 'answer', 'right': 'answer', 'trap': 'trap', 'without': 'without', 'broke': 'trap', 'told': 'trap'}[st]
                        if not p.evaluate("w=>BENCH.fill(w)||(w==='trap'&&BENCH.fill('without'))", what): print('no', what, 'for', q); continue
                    if st in ('right', 'broke', 'told'):
                        p.click('[data-ui=main]'); p.wait_for_function("()=>!BENCH.screen.busy", timeout=15000)
                    if st == 'told':
                        p.evaluate("()=>{const s=BENCH.screen,i=BENCH.item;if(s.state.phase==='told')return;const P=TR.places[i.place],a=i.trap?i.trap.answer:i.law.without;s.act('main');s.state.work=P.fill(i,a);s.state.lastAnswer=null;for(let k=0;k<4&&s.state.phase==='second';k++)s.act('main')}"); p.wait_for_function("()=>BENCH.screen.state.phase==='told'&&!BENCH.screen.busy", timeout=25000)
                    p.wait_for_timeout(350); f = OUT / f"{o.type}{('_' + o.tag) if o.tag else ''}_{o.script or q.get('idea')}_{st}_{size}{'_dark' if look == 'dark' else ''}.png"; p.screenshot(path=str(f)); fit = p.evaluate('BENCH.fit()'); print(f.relative_to(ROOT), '| does not fit: ' + '; '.join(fit) if fit else ''); bad += len(fit)
    else:
        n = 0; seen = set()
        for size in SIZES:
            p = page(size, 'light'); p.evaluate('()=>{TR.ui.wait=()=>Promise.resolve()}'); ideas = p.evaluate(f"TR.placeOf('{o.type}').ideas.map(i=>[i.id,i.lv])"); scripts = p.evaluate(f"Object.keys(TR.placeOf('{o.type}').script)") + (['controls'] if p.evaluate(f"!!(TR.placeOf('{o.type}').controls&&TR.placeOf('{o.type}').controls())") else [])
            if o.ideas: ideas = [i for i in ideas if i[0] in o.ideas.split(',')]; scripts = []
            jobs = [{'type': o.type, 'script': s} for s in scripts] + [{'type': o.type, 'idea': i, 'level': l, 'seed': s} for i, lv in ideas for l in range(lv[0], lv[1] + 1) if not o.levels or str(l) in o.levels.split(',') for s in range(1, o.seeds + 1)]
            for q in jobs:
                for st in ('start', 'answer', 'trap', 'broke', 'told', 'right', 0, 1, 2, 3):
                    r = p.evaluate("([q,st])=>{const i=BENCH.make(q);if(!i)return['no item'];BENCH.show(i);if(typeof st==='number'?!BENCH.look(st):st!=='start'&&!BENCH.fill(st==='broke'||st==='told'?'trap':st==='right'?'answer':st))return null;if(st==='broke'||st==='told'||st==='right'){BENCH.screen.act('main');return 'wait'}return BENCH.fit()}", [q, st])
                    if r is None: continue
                    if r == 'wait': p.wait_for_function('()=>!BENCH.screen.busy', timeout=15000)
                    if r == 'wait' and st == 'told':      # the second miss: the explanation has to fit as well
                        p.evaluate("()=>{const s=BENCH.screen,i=BENCH.item,P=TR.places[i.place];for(let k=0;k<4&&s.state.phase!=='told'&&!s.busy;k++){s.act('main');if(s.state.phase==='second'){s.state.work=P.fill(i,i.trap.answer);s.state.lastAnswer=null}}}"); p.wait_for_function('()=>!BENCH.screen.busy', timeout=15000)
                    if r == 'wait': r = p.evaluate('BENCH.fit()')      # what is said after a wrong answer has to fit as well
                    n += 1
                    for x in r:
                        bad += 1; key = (size, q.get('idea') or q.get('script'), x[:26])
                        if key not in seen: seen.add(key); print(f"{size:6} {q.get('idea') or q.get('script')} level {q.get('level', '-')} seed {q.get('seed', '-')} {st}: {x}")
            err = p.evaluate('BENCH.errors'); bad += len(err); [print('error', e) for e in err]
        print(f'{o.type}: {n} screens looked at, {bad} complaints')
    b.close(); sys.exit(1 if bad else 0)
