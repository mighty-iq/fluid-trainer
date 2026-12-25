"""The same recipe builds the same puzzle in Node and in the browser, on a fresh page and again when the code is warm: python3 tests/e2e/same_test.py [type,type]
A sort that contradicts itself, or a sum that engines round differently, shows up here (BREAK=1 makes it fail on purpose). dist/ has to be fresh."""
import json, os, pathlib, subprocess, sys
from playwright.sync_api import sync_playwright
import fast  # noqa: F401
ROOT = pathlib.Path(__file__).resolve().parents[2]; ONLY = sys.argv[1].split(',') if len(sys.argv) > 1 else []
JS = """(TR, only) => { const out = {}; for (const t of TR.registry) { const p = TR.places[t.place]; if (!p || (only.length && !only.includes(t.id))) continue;
  for (const i of p.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (const s of [5, 66, 777, 8888]) { const it = TR.make(t.id, i.id, l, s); out[[t.id, i.id, l, s].join('~')] = TR.hash(JSON.stringify(it)); } } return out; }"""
node = subprocess.run(['node', '--input-type=module', '-e', f"import {{ load }} from '{ROOT}/tests/load.mjs'; const TR = load(['next']); process.stdout.write(JSON.stringify(({JS})(TR, {json.dumps(ONLY)})))"], capture_output=True, text=True)
if node.returncode: print(node.stderr[-600:]); sys.exit(1)
want = json.loads(node.stdout); bad = 0
with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_page(); p.set_default_timeout(600000); p.goto(f'file://{ROOT}/dist/bench.html?calm=1')
    for when in ('fresh', 'warm'):
        got = p.evaluate(("only => { if (%s) { const s = Array.prototype.sort; Array.prototype.sort = function (f) { return s.call(this.reverse(), f); }; } return (" % ('true' if os.environ.get('BREAK') else 'false')) + JS + ')(TR, only); }', ONLY); off = [k for k in want if got.get(k) != want[k]] + [k for k in got if k not in want]; bad += len(off)
        print(f'{when}: {len(got)} puzzles, {len(off)} differ' + (': ' + ', '.join(off[:8]) if off else ''))
    b.close()
sys.exit(1 if bad or not want else 0)
