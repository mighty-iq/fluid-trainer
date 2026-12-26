#!/usr/bin/env python3
"""The pictures of the guide, made by the app's own code (dist/, so run `node tools/build.mjs` first) from a made-up player (guide/player.mjs).
     TZ=UTC python3 guide/pictures.py        writes guide/pics/: phone screens and puzzles as PNG, pieces of the map as SVG
guide/build.py calls it, unless it is told --keep-pictures. Puzzles are the guided first ones that the app solves together with a player; no picture shows a solution."""
import base64, json, os, pathlib, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / 'guide' / 'pics'

# the guided first puzzles for the page of small pictures: type → box of the plate
PLATES = {'teach.figures': (300, 236), 'probe.machines': (330, 190), 'crates': (300, 236), 'rival': (330, 250), 'switch': (330, 236), 'lineup': (320, 250), 'missing.grids': (300, 236), 'fault': (320, 236), 'works': (330, 236),
          'order.grids': (330, 200), 'routes': (300, 250), 'truth': (320, 200)}
# pieces of the map: which moment of the made-up player, crop, options
MAPS = {'cover': ('map', [0, 60, 360, 512], {'bare': True}), 'dotted': ('first', [0, 40, 360, 352], {'line': 'JOINED'}), 'named': ('sample', [0, 18, 360, 262], {'line': 'NAMED', 'label': True}), 'hills': ('map', [0, 128, 360, 232], {})}

# one svg path per height, cut down to what the crop shows; decorations that move are gone
SLIM = """(svg, crop) => { const n = document.createElement('div'); n.innerHTML = svg; const [x, y, w, h] = crop;
  for (const p of n.querySelectorAll('.near path, .far path')) { const keep = p.getAttribute('d').split(/(?=M)/).filter(s => { const v = (s.match(/-?[0-9.]+/g) || []).map(Number); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i + 1 < v.length; i += 2) { a = Math.min(a, v[i]); b = Math.max(b, v[i]); c = Math.min(c, v[i + 1]); d = Math.max(d, v[i + 1]); } return b > x && a < x + w && d > y && c < y + h; }).join(''); if (keep) { p.setAttribute('d', keep); p.removeAttribute('pathLength'); p.removeAttribute('style'); } else p.remove(); }
  const s = n.querySelector('svg'); s.removeAttribute('role'); s.removeAttribute('aria-label'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  for (const g of n.querySelectorAll('.reg')) g.remove();
  for (const g of n.querySelectorAll('.hill, .mile, .road, .ask, .tag, .quest, .stop')) { const b = g.classList.contains('hill') ? g.querySelector('rect') : null; const at = b ? [+b.getAttribute('y'), 66] : g.hasAttribute('y') ? [+g.getAttribute('y') - 10, 12] : null; if (at && (at[0] + at[1] < y || at[0] > y + h)) g.remove(); else if (b) b.remove(); }
  return s.outerHTML; }"""


def make():
    if not (ROOT / 'dist' / 'bench.html').exists(): raise SystemExit('guide/pictures.py: dist/ is missing, run node tools/build.mjs first')
    OUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        f = pathlib.Path(t) / 'sim.json'; r = subprocess.run(['node', str(ROOT / 'guide' / 'player.mjs'), str(f)], capture_output=True, text=True, cwd=ROOT)
        if r.returncode: raise SystemExit('guide/player.mjs failed: ' + r.stderr[-400:])
        print(r.stdout.strip()); sim = json.loads(f.read_text())
    errors = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 700}, device_scale_factor=2.5, timezone_id='UTC', locale='en-GB'); p = c.new_page(); p.on('pageerror', lambda e: errors.append(str(e)))
        shot = lambda name, **k: p.screenshot(path=str(OUT / f'{name}.png'), **k)
        upto = lambda name, last, less=0: shot(name, clip={'x': 0, 'y': 0, 'width': 390, 'height': p.evaluate('q => document.querySelector(q).getBoundingClientRect().bottom', last) - less})      # the screen from the top down to this part
        # ---- the app
        p.goto((ROOT / 'dist' / 'isoline.html').as_uri()); p.wait_for_function('globalThis.TR && TR.app && TR.app.state')
        take = lambda name: p.evaluate("x => { x.stamp = TR.stamp; x.created = new Date(Date.now() - 140 * 864e5).toISOString(); x.visit.at = Date.now(); Object.assign(x.settings, { calm: true, playtest: false, look: 'light' }); TR.app.take(x); }", sim[name])
        joined = p.evaluate('x => Object.keys(x.first.lines).find(k => x.first.lines[k].dotted)', sim)
        sim['sample'] = p.evaluate("() => { const s = TR.map.sample(); s.lines.key.named.name = 'Rainy Tuesday'; return s; }")      # the four hills of the first screen, with the line that everybody sees there
        for name, (when, crop, o) in MAPS.items():
            o = dict(o); law = o.get('line')
            if law: o['line'] = joined if law == 'JOINED' else 'key'
            svg = p.evaluate('([S, crop, o]) => TR.map.svg(S, Object.assign({ crop }, o))', [sim[when], crop, o]); (OUT / f'map-{name}.svg').write_text(p.evaluate(f'([s, c]) => ({SLIM})(s, c)', [svg, crop]), encoding='utf-8')
        high = p.evaluate('S => TR.map.fit(S).H', sim['map'])
        for i in range(8):      # strips of land for the heads of the parts
            crop = [0, 20 + i * (high - 160) / 8, 360, 66]; svg = p.evaluate('([S, crop]) => TR.map.svg(S, { crop, bare: true })', [sim['map'], crop]); (OUT / f'strip-{i}.svg').write_text(p.evaluate(f'([s, c]) => ({SLIM})(s, c)', [svg, crop]), encoding='utf-8')
        take('first'); p.evaluate('() => { TR.flow.card(); }'); p.wait_for_timeout(500); p.evaluate('() => document.activeElement.blur()'); shot('card')
        take('map'); p.evaluate("() => TR.app.go('map')"); p.wait_for_timeout(300); shot('map-tab')
        p.evaluate("() => TR.app.go('play')"); p.wait_for_timeout(300); shot('play-tab')
        p.evaluate("() => { const n = document.querySelector('[data-tab=map]'); n.click(); const g = [...document.querySelectorAll('[data-place]')][2]; g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }"); p.wait_for_timeout(400); p.evaluate('() => document.activeElement.blur()'); p.locator('.sheet').first.screenshot(path=str(OUT / 'hill-sheet.png'))
        p.evaluate("() => { for (const n of document.querySelectorAll('.sheet-back')) n.remove(); }")
        # the card of a Daily Machine as somebody could have played it
        for name, html in (('daily', "TR.daily.card(12, { stage: 2, done: true, signs: [['tall', 'mid'], ['tall', 'flat', 'tall'], ['mid', 'cross', 'tall', 'tall']] })"),):
            p.evaluate("h => { document.getElementById('app').innerHTML = '<div style=\"padding:14px;width:390px\" id=cut>' + h + '</div>'; for (const n of document.querySelectorAll('#cut .next')) n.remove(); }", p.evaluate(html)); p.wait_for_timeout(200); p.locator('#cut .card').screenshot(path=str(OUT / f'{name}.png'))
        # the first lesson at the moment when the player has to tap
        p.evaluate("() => { Object.assign(TR.app.state, { round: 9, rounds: 8 }); TR.lessonScreen(document.getElementById('app'), TR.app.state, 'fits', { play: async () => null, save() {}, state: null }, () => {}); }")
        p.wait_for_function("() => document.querySelector('.les-row')", timeout=20000); p.wait_for_timeout(500); shot('lesson', clip={'x': 0, 'y': 48, 'width': 390, 'height': 606})
        # what a player makes for a friend: a machine and a rule
        if not p.evaluate("() => TR.hide.check([['*', 2], ['cap', 12]], 5).ok && TR.world.check('08bf', []).ok"): raise SystemExit('guide/pictures.py: the machine or the rule of the pictures does not hold up any more')
        p.evaluate("() => { const S = TR.app.state; S.seen.hide = 1; S.made.draft = null; TR.hide.open(); Object.assign(S.made.draft, { steps: [['*', 2], ['cap', 12]], shown: 5, name: 'Tea machine', xs: null, cur: 2 }); TR.hide.open(); }")
        p.wait_for_function("() => { const l = document.querySelector('.hm-line'); return l && !l.classList.contains('wait') && !document.querySelector('.hm.asks') && document.querySelector('.hm-meter small'); }", timeout=40000); p.wait_for_timeout(300); p.evaluate('() => document.activeElement.blur()'); upto('hide', '.hm-line')
        p.evaluate("() => { const S = TR.app.state, no = ''; S.seen.world = 1; S.made.world = { page: 'make', title: no, rules: [], cur: { r: '08bf', deal: 5, name: 'Dress code' }, at: null, fix: null, gap: 0, guide: null, wish: no, answer: no, says: no, came: 0, refused: [], code: null, back: null, starts: 1 }; TR.world.open(); }"); p.wait_for_timeout(600); p.evaluate('() => document.activeElement.blur()'); upto('world', '.wm-line', 5)
        # the picture that a finished Climb sends
        p.evaluate("() => { TR.app.go('play'); TR.app.state.climb = { week: 3, i: 13, misses: 2, marks: [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0], over: true, page: null, stop: 'lineup' }; }"); data = p.evaluate("async () => { await document.fonts.load('800 36px Recursive'); return TR.climb.picture(TR.app.state).toDataURL('image/png'); }"); (OUT / 'climb.png').write_bytes(base64.b64decode(data.split(',')[1]))
        covers = p.evaluate("() => Object.keys(TR.places).filter(k => TR.places[k].visitor && TR.places[k].cover).slice(0, 9).map(k => [k, TR.places[k].cover()])")
        for k, svg in covers:
            p.evaluate("h => { document.getElementById('app').innerHTML = '<div id=cut style=\"width:190px;padding:4px\">' + h + '</div>'; }", svg); p.wait_for_timeout(60); p.locator('#cut').screenshot(path=str(OUT / f'visitor-{k}.png'))
        # ---- single puzzles
        p.goto((ROOT / 'dist' / 'bench.html').as_uri() + '?look=light&calm=1'); p.wait_for_function('globalThis.BENCH')
        for name, q, fill in (('sorter', {'type': 'teach.figures', 'script': 'shown'}, None), ('plotter', {'type': 'order.grids', 'script': 'shown'}, None), ('broke', {'type': 'missing.figures', 'idea': None, 'level': 3, 'seed': 11}, 'trap')):
            if 'idea' in q: q['idea'] = p.evaluate("t => TR.placeOf(t).ideas.filter(i => !i.law && !i.held && i.lv[0] <= 3 && i.lv[1] >= 3).map(i => i.id).find(id => { const x = TR.make(t, id, 3, 11); return x && x.trap; })", q['type'])
            p.evaluate('q => { const i = BENCH.make(q); BENCH.show(i); }', q)
            if fill: p.evaluate('w => BENCH.fill(w)', fill); p.click('[data-ui=main]'); p.wait_for_function('() => !BENCH.screen.busy', timeout=15000)
            p.wait_for_timeout(400); shot(name)
        p.set_viewport_size({'width': 420, 'height': 420})
        for t, (w, h) in PLATES.items():
            p.evaluate("([t, w, h]) => { const i = TR.scripted(t, 'controls'), P = TR.places[i.place]; document.getElementById('app').innerHTML = `<div id=cut style='display:inline-grid;place-items:center;padding:6px;background:#fff'>${P.plate(i, P.start(i), { w, h })}</div>`; }", [t, w, h]); p.wait_for_timeout(80); p.locator('#cut').screenshot(path=str(OUT / f'plate-{t}.png'))
        voice = p.evaluate("() => TR.cases.voice('sure')"); (OUT / 'voice.svg').write_text(voice, encoding='utf-8')
        b.close()
    if errors: raise SystemExit('guide/pictures.py: errors in the app: ' + '; '.join(errors[:3]))
    from PIL import Image
    for f in OUT.glob('*.png'):      # fewer colours, no metadata
        im = Image.open(f).convert('RGB').quantize(128, dither=Image.Dither.NONE); im.save(f, optimize=True)
    print(f'{len(list(OUT.iterdir()))} pictures, {sum(f.stat().st_size for f in OUT.iterdir()) // 1024} KB')


if __name__ == '__main__':
    os.environ['TZ'] = 'UTC'; make()
