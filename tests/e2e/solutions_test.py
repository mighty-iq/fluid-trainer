"""The page with the solutions of a finished set: whoever goes through it with Next has to see every puzzle as it looks when it is drawn on its own: python3 tests/e2e/solutions_test.py [--file index.html]
Goes through twelve puzzles of every kind and band of the draw, on a phone and on a small one; at each one what stands there is compared with the same page drawn again (some places draw the solution in the size of the last plate)."""
import argparse, pathlib, sys
from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--file', default='index.html'); o = a.parse_args(); ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = n = 0
def ok(c, what):
    global bad, n
    n += 1
    if not c: bad += 1; print('FAIL', what)
with sync_playwright() as pw:
    b = pw.chromium.launch(); errs = []
    for w, h in ((390, 844), (360, 560)):
        p = b.new_page(viewport={'width': w, 'height': h}, reduced_motion='reduce'); p.on('pageerror', lambda e: errs.append(str(e))); p.goto(f'file://{ROOT}/{o.file}'); p.wait_for_function('()=>globalThis.TR&&TR.solutions&&TR.registry&&TR.sealed')
        for kind, band in [(k, i) for k in p.evaluate('()=>TR.params.draw.list') for i in range(3)]:
            r = p.evaluate("""async([kind,band])=>{const root=document.getElementById('app'),list=TR.sealed.kinds[kind].bands[band].slice(0,12).map(x=>({item:TR.clone(x.part),ok:1})),out=[],now=()=>root.querySelector('.stage').innerHTML,wait=()=>new Promise(ok=>setTimeout(ok,60)),tap=async v=>{root.querySelector('[data-v='+v+']').click();await wait()};
                TR.solutions(root,list,{at:0},()=>{});await new Promise(ok=>setTimeout(ok,400));for(let k=0;k<list.length;k++){const a=now();await tap('again');const b=now();out.push([list[k].item.recipe,a===b]);if(k<list.length-1)await tap('next')}return out}""", [kind, band])
            wrong = [x for x, same in r if not same]; ok(len(r) == 12 and not wrong, f'{w} x {h}, kind {kind}, band {band + 1}: {len(wrong)} of {len(r)} solutions are drawn in the size of the puzzle before: ' + ', '.join(wrong[:3]))
        p.close()
    ok(not errs, 'errors: ' + ' | '.join(errs[:3])); b.close()
print(f'solutions: {n} checks,', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
