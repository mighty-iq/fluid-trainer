"""Large text on very small screens: whatever can be tapped in a puzzle can be brought to the finger, in every kind and at both ends of its heights.   python3 tests/e2e/reach_test.py [--app FOLDER]"""
import argparse, pathlib, sys
from playwright.sync_api import sync_playwright
import fast  # noqa: F401
a = argparse.ArgumentParser(); a.add_argument('--app', default=str(pathlib.Path(__file__).resolve().parents[2])); o = a.parse_args(); bad = n = moved = 0
ITEMS = "()=>TR.registry.filter(t=>TR.places[t.place]).flatMap(t=>{const l=TR.places[t.place].ideas;return [0,1,2,3].map(k=>{const i=l[Math.floor(k*(l.length-1)/3)],it=i&&TR.make(t.id,i.id,i.lv[k%2],9+k);return it&&it.recipe}).filter(Boolean)}).concat(['last~2~wait~9~a','lineup~1~empty~9~1fagiml','who~1~half~10~b','impossible~2~leap~1~9'])"
OUT = """r=>{const it=TR.remake(r);if(window.cur)cur.destroy();window.cur=TR.itemScreen(document.getElementById('app'),it,{title:'x',help:true,helpKnown:true,onDone(){},onState(){}});document.body.dataset.at='item';const bad=[];let moved=0;
 for(const n of document.querySelectorAll('.item [data-do]')){const c=n.closest('.tools')||n.closest('.plate'),seen=()=>{const r=n.getBoundingClientRect(),b=c.getBoundingClientRect();return !r.width?1:Math.max(0,Math.min(r.bottom,b.bottom,innerHeight)-Math.max(r.top,b.top,0))*Math.max(0,Math.min(r.right,b.right,innerWidth)-Math.max(r.left,b.left,0))/(r.width*r.height)};
  if(n.disabled||seen()>.6)continue;moved++;if(!/auto|scroll/.test(getComputedStyle(c).overflowY)){bad.push(n.dataset.do);continue}c.scrollTop+=n.getBoundingClientRect().bottom-c.getBoundingClientRect().bottom+6;if(seen()<.9)bad.push(n.dataset.do);c.scrollTop=0}
 const m=document.querySelector('[data-ui=main]').getBoundingClientRect();if(m.bottom>innerHeight+1||m.right>innerWidth+1)bad.push('main');return[bad,moved]}"""
with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_page(viewport={'width': 320, 'height': 568}); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.goto(f'file://{o.app}/index.html'); p.wait_for_selector('[data-ok]'); p.evaluate("()=>{const S=TR.app.state;S.seen.welcome=1;S.settings.playtest=false;TR.app.apply()}"); items = p.evaluate(ITEMS)
    for w, h, t in ((320, 568, 130), (360, 560, 130)):
        p.set_viewport_size({'width': w, 'height': h}); p.evaluate("t=>{TR.app.state.settings.text=t;TR.app.apply()}", t)
        for r in items:
            x = p.evaluate(OUT, r); n += 1; moved += bool(x[1])
            if x[0]: bad += 1; print(f'FAIL {w}x{h}, {t} %: {r}: out of reach {x[0][:4]}')
    if errs: bad += 1; print('FAIL errors', errs[:2])
    b.close()
print(f'reach: {n} puzzles, {moved} of them scroll, {bad} failed'); sys.exit(1 if bad else 0)
