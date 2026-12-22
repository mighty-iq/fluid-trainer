"""The item screen on its own, with the test type: every state, skip, undo, second try, being told, keyboard, guide, resume."""
import pathlib, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = 0
def ok(c, what):
    global bad
    if not c: bad += 1
    print(('ok   ' if c else 'FAIL ') + what)
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w, h in ((390, 844), (640, 300), (1366, 768)):
        p = b.new_page(viewport={'width': w, 'height': h}); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.goto(f'file://{ROOT}/dist/bench.html'); p.add_script_tag(path=str(ROOT / 'tests/dummy.js'))
        idle = lambda: p.wait_for_function('()=>!BENCH.screen.busy', timeout=9000); say = lambda: p.inner_text('.say'); main = lambda: p.inner_text('[data-ui=main]')
        p.evaluate("BENCH.show(BENCH.make({type:'dummy'}))"); x = p.evaluate('BENCH.item.data.x')
        ok(p.is_disabled('[data-ui=main]') and main() == 'Check', f'{w}: Check is off at the start'); ok(p.evaluate('BENCH.fit()') == [], f'{w}: fits {p.evaluate("BENCH.fit()")}')
        p.click(f'[data-do=n{x + 2}]'); p.click('[data-ui=undo]'); ok(p.is_disabled('[data-ui=main]'), f'{w}: undo'); p.click(f'[data-do=n{x + 2}]'); p.click('[data-ui=main]'); idle()
        ok(main() == 'Try again' and 'adds two' in say(), f'{w}: the wrong rule plays and stops'); p.click('[data-ui=main]'); ok(p.is_disabled('[data-ui=main]'), f'{w}: the same answer can not be set again')
        p.click(f'[data-do=n{x * 2}]'); p.click('[data-ui=main]'); idle(); ok(main() == 'Next', f'{w}: right on the second try'); p.click('[data-ui=main]'); r = p.evaluate('BENCH.result'); ok(r['first'] is False and r['second'] is True and r['trap']['fell'] and r['refuted'], f'{w}: result {r["end"]}')
        p.evaluate("BENCH.show(BENCH.make({type:'dummy'}))"); [(p.click(f'[data-do=n{n}]'), p.click('[data-ui=main]'), p.wait_for_function("()=>['broke','told'].includes(BENCH.screen.state.phase)&&!BENCH.screen.busy", timeout=9000), p.click('[data-ui=main]') if k == 0 else None) for k, n in enumerate((1, 2))]
        ok('two dots' in say() and p.evaluate('BENCH.screen.state.work.n') == x * 2, f'{w}: told after two misses'); p.keyboard.press('Enter'); ok(p.evaluate('BENCH.result.solved') is False, f'{w}: Enter goes on')
        p.evaluate("BENCH.show(TR.scripted('dummy','controls'))"); p.click('[data-do=n5]'); ok(p.evaluate('BENCH.screen.state.work.n') is None, f'{w}: a guided puzzle takes only the tap it shows'); p.click('[data-do=n2]'); p.click('[data-ui=main]'); idle(); ok(main() == 'Next', f'{w}: guide ends right')
        p.evaluate("BENCH.show(BENCH.make({type:'dummy'}))"); p.click('[data-ui=skip]'); ok(p.evaluate('BENCH.result.skipped'), f'{w}: skip'); ok(not errs, f'{w}: no errors {errs}')
        p.evaluate("()=>{const i=BENCH.make({type:'dummy'});BENCH.show(i);BENCH.screen.act('n5');const s=JSON.parse(JSON.stringify(BENCH.screen.state));BENCH.show(TR.remake(i.recipe),s)}"); ok(p.evaluate('BENCH.screen.state.work.n') == 5, f'{w}: comes back from its recipe and work'); p.close()
    b.close()
print('item screen:', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
