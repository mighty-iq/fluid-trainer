"""Visitors from the first page to the last solution, in the real item screen, with a stand-in for flow.js: right and wrong, closing the app at every step, four misses in a row, Finish here, the keyboard, five screen sizes.
  node tools/build.mjs; python3 tests/e2e/visitor_test.py [--only vgames,vpuppet] [--size phone,small,big,side,desk] [--shots]"""
import argparse, pathlib, sys
from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--only', default=''); a.add_argument('--size', default='phone,small,big,side,desk'); a.add_argument('--shots', action='store_true'); o = a.parse_args(); ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = ROOT / 'tests/out'; bad = good = 0
SIZES = {'phone': (390, 844, 100), 'small': (360, 560, 100), 'big': (360, 640, 130), 'side': (640, 300, 100), 'desk': (1366, 768, 100)}
def ok(c, what):
    global bad, good
    if c: good += 1
    else: bad += 1; print('FAIL', what)
    return c
# what flow.js does for a visitor: it shows the puzzles, stores what it is given, takes the puzzle away when the player leaves
# H.later() lets half a second pass at once: right after a verdict, and on a new page, a tap counts as a slip
FLOW = """()=>{const root=document.getElementById('app'),H=window.H={S:TR.store.fresh(),saved:null,done:null,left:0,calls:[]},M=TR.measure;TR.flow.bind(H.S,root);
  const real=performance.now.bind(performance);let shift=0;performance.now=()=>real()+shift;H.later=()=>{shift+=500};
  for(const f of ['visitorItem','visited']){const g=M[f];M[f]=(S,...x)=>{H.calls.push([f,...JSON.parse(JSON.stringify(x))]);return g(S,...x)}}
  const show=()=>{if(TR.flow.screen)TR.flow.screen.destroy();TR.flow.screen=null};
  H.open=(id,state,S)=>{if(S)H.S=S;H.done=null;show();TR.visitorScreen(root,H.S,id,{state:state||null,save:x=>{H.saved=x},pause:()=>{show();H.left++;root.innerHTML='<p id="play">Play</p>'},play:(recipe,options)=>new Promise(yes=>{show();document.body.dataset.at='item';TR.flow.screen=TR.itemScreen(root,TR.remake(recipe),Object.assign({},options,{onDone:r=>{TR.flow.screen=null;yes(r)}}))})},r=>{H.done=r;root.innerHTML='<p id="over">over</p>'});};
  H.at=()=>TR.flow.screen?{on:'puzzle',n:+/_v(\\d)/.exec(TR.flow.screen.item.recipe)[1],phase:TR.flow.screen.state.phase,busy:TR.flow.screen.busy}:document.querySelector('#over')?{on:'over'}:document.querySelector('#play')?{on:'play'}:document.querySelector('.visitor-show')?{on:'solution',n:+document.querySelector('.visitor-head b').textContent.split(' ')[0]}:{on:'page',h:(document.querySelector('.visitor h1')||{}).textContent};
  H.right=()=>{const s=TR.flow.screen,i=s.item,P=TR.places[i.place];s.state.work=P.fill(i,i.answer);s.refresh()}}"""
QUIET = '.bar [data-ui=pass]:not([hidden]), .bar [data-ui=skip]:not([hidden])'
class Player:
    def __init__(s, b, size, id_, look='light'):
        w, h, t = SIZES[size]; s.b, s.size, s.id, s.look, s.errs = b, size, id_, look, []; s.c = b.new_context(viewport={'width': w, 'height': h}, has_touch=size != 'desk', reduced_motion='reduce'); s.t = t; s.fresh()
    def fresh(s, state=None, save=None):
        """A new page, as after closing the app: only what was saved is left."""
        s.p = s.c.new_page(); s.p.on('pageerror', lambda e: s.errs.append(str(e))); s.p.goto(f'file://{ROOT}/dist/bench.html?look={s.look}&text={s.t}&calm=1'); s.p.evaluate(FLOW); s.p.evaluate('()=>{TR.ui.wait=()=>Promise.resolve()}')
        if state is not None or save is not None: s.p.evaluate('([id,st,S])=>H.open(id,st,S)', [s.id, state, save])
    def open(s): s.p.evaluate('id=>H.open(id)', s.id); s.p.wait_for_selector('.visitor h1')
    def at(s): return s.p.evaluate('()=>H.at()')
    def until(s, what, n=None):
        s.p.wait_for_function("([w,n])=>{const a=H.at();return a.on===w&&!a.busy&&a.phase!=='run'&&(n===null||a.n===n)}", arg=[what, n], timeout=15000); return s.at()
    def tap(s, v): s.p.evaluate('()=>H.later()'); s.p.click(f'[data-v="{v}"]')
    def main(s): s.p.evaluate('()=>H.later()'); s.p.click('[data-ui=main]')
    def saved(s): return s.p.evaluate('()=>JSON.parse(JSON.stringify([H.saved,H.S]))')
    def solve(s, right):
        """One puzzle: right, or left by the quiet way out."""
        a = s.until('puzzle'); n = a['n']
        if not right:
            q = s.p.locator(QUIET)
            if q.count(): q.first.click()
            else: s.main(); s.main(); s.p.wait_for_function("()=>!H.at().busy&&H.at().phase!=='run'"); s.main()      # "Give up" asks once more
        else:
            s.p.evaluate('()=>H.right()'); s.main(); s.p.wait_for_function("()=>!H.at().busy&&!['run','answer'].includes(H.at().phase)", timeout=15000)
            if s.p.evaluate('()=>H.at().phase') == 'closed': s.p.click('[data-ui=main]'); ok(s.at()['n'] == n, f'{s.id}: a double tap on the button skips the verdict')
            s.main()
        s.p.wait_for_function('n=>{const a=H.at();return a.on!=="puzzle"||a.n!==n}', arg=n, timeout=15000)
    def fits(s, what):
        r = s.p.evaluate("""()=>{const bad=[],W=innerWidth,H2=innerHeight;for(const b of document.querySelectorAll('.full button')){const r=b.getBoundingClientRect(),inn=b.closest('.in');if(!r.width)continue;if(r.left<-1||r.right>W+1||(!inn&&(r.top<-1||r.bottom>H2+1)))bad.push('button outside: '+b.textContent.trim());if(r.height<43.5||r.width<43.5)bad.push('small button: '+b.textContent.trim()+' '+Math.round(r.width)+'x'+Math.round(r.height));if(b.scrollWidth>b.clientWidth+1)bad.push('cut: '+b.textContent.trim())}
          const i=document.querySelector('.full .in');if(i&&i.scrollWidth>i.clientWidth+1)bad.push('scrolls sideways');const st=document.querySelector('.visitor-stage');if(st){const b=st.getBoundingClientRect();for(const c of st.querySelectorAll('.stage>*')){const r=c.getBoundingClientRect();if(r.top<b.top-1||r.bottom>b.bottom+1||r.left<b.left-1||r.right>b.right+1)bad.push('the picture is cut: '+Math.round(r.width)+'x'+Math.round(r.height)+' in '+Math.round(b.width)+'x'+Math.round(b.height))}const w=document.querySelector('.visitor-why');if(w.scrollHeight>w.clientHeight+1)bad.push('the sentence is cut')}return bad}""")
        ok(not r, f'{s.id} {s.size} {what}: {r[:3]}')
        if o.shots: OUT.mkdir(parents=True, exist_ok=True); s.p.screenshot(path=str(OUT / f'visitor_{s.id}_{what}_{s.size}{"_dark" if s.look == "dark" else ""}.png'))
    def end(s): ok(not s.errs, f'{s.id} {s.size}: errors {s.errs[:2]}'); s.c.close()

def whole(b, id_, size, look):
    """The first page, eight puzzles, the question, the result, eight solutions."""
    s = Player(b, size, id_, look); s.open(); s.fits('door'); p = s.p
    ok(p.evaluate("""id=>{const svg=h=>{const t=document.createElement('template');t.innerHTML=h;const n=t.content.querySelector('svg');return n&&n.innerHTML},c=(document.querySelector('.visitor-art svg')||{}).innerHTML,P=TR.places[id];if(!c||document.querySelector('.visitor-art [data-do]'))return false;
      for(let k=1;k<=8;k++){const i=TR.scripted(id,'v'+k);for(const h of [P.thumb(i,{w:160,h:72}),P.plate(i,P.start(i),{w:336,h:300}),P.plate(i,P.fill(i,i.answer),{w:336,h:300})])if(svg(h)===c)return false}return true}""", id_), f'{id_}: the picture on the first page is one of the eight, or none')
    s.tap('start'); plan = [1, 0, 1, 1, 0, 1, 1, 0]
    for k, r in enumerate(plan):
        s.until('puzzle', k + 1); fit = p.evaluate("""()=>{const bad=[],app=document.getElementById('app'),pl=app.querySelector('.plate').getBoundingClientRect();for(const c of app.querySelector('.stage').children){const r=c.getBoundingClientRect();if(r.left<pl.left-1||r.right>pl.right+1||r.top<pl.top-1||r.bottom>pl.bottom+1)bad.push('plate '+Math.round(r.width)+'x'+Math.round(r.height)+' in '+Math.round(pl.width)+'x'+Math.round(pl.height))}for(const n of app.querySelectorAll('[data-do]')){const r=n.getBoundingClientRect(),least=n.closest('.tools')?43.5:35.5;if(r.width<least||r.height<least)bad.push('small '+n.dataset.do)}const y=app.querySelector('.say');if(y.scrollHeight>y.parentElement.clientHeight+1)bad.push('line');return bad}"""); ok(not fit, f'{id_} {size} puzzle {k + 1}: {fit[:2]}')
        s.solve(r)
    s.p.wait_for_function("()=>/Did you know/.test(H.at().h||'')"); ok('of 8' not in p.inner_text('.visitor .in'), f'{id_}: the result shows before the question'); s.fits('question')
    c = p.evaluate('()=>H.calls'); ok([x[2:4] for x in c if x[0] == 'visitorItem'] == [[k, bool(r)] for k, r in enumerate(plan)], f'{id_}: reported {c}'); ok(not [x for x in c if x[0] == 'visited'], 'visited before the answer')
    s.tap('no'); p.wait_for_selector('.visitor-thumbs'); t = p.inner_text('.visitor .in'); ok('5 of 8' in t and 'never seen' in t and 'many players' in t and 'keep to yourself' in t, f'{id_}: result {t[:80]}'); s.fits('result')
    v = [x for x in p.evaluate('()=>H.calls') if x[0] == 'visited']; ok(len(v) == 1 and v[0][1] == id_ and v[0][2] == {'knew': False, 'stopped': False, 'test': False} and isinstance(v[0][3], int), f'{id_}: visited {v}')
    s.tap('0')
    for k in range(8):
        s.until('solution', k + 1); p.wait_for_timeout(60); s.fits(f'solution{k + 1}'); ok(len(p.inner_text('.visitor-why')) > 20, f'{id_}: solution {k + 1} says something'); s.tap('next')
    p.wait_for_selector('.visitor-thumbs'); s.tap('5'); s.until('solution', 6); s.tap('again'); p.wait_for_timeout(30); s.tap('all'); p.wait_for_selector('.visitor-thumbs'); s.tap('out'); s.until('over')
    d = p.evaluate('()=>[H.done,H.saved]'); ok(d == [{'knew': False, 'stopped': False, 'marks': plan}, None], f'{id_}: the end {d}'); s.end()

def closing(b, id_):
    """The app is closed after every step. Nothing is lost, nothing comes twice. A real new page at puzzles 1, 5 and 8, at the question and at the result; in between the screen is opened again from what was saved."""
    s = Player(b, 'phone', id_); s.open(); s.tap('start'); calls = 0
    def close(new):
        st, S = s.saved()
        if new: s.p.close(); s.fresh(st, S)
        else: s.p.evaluate('([id,st,S])=>{H.calls.length=0;H.open(id,st,S)}', [id_, st, S])
        ok(s.p.evaluate('()=>H.calls.length') == 0, f'{id_}: opening again reports something')
    for k in range(8):
        new = k in (0, 4, 7); s.until('puzzle', k + 1); close(new); s.until('puzzle', k + 1)
        did = s.p.evaluate("()=>{const x=[...document.querySelectorAll('.stage [data-do],.tools [data-do]')].find(n=>!n.disabled);if(!x)return null;x.click();const f=TR.flow.screen;return f&&f.state.phase==='answer'?JSON.stringify(f.state.work):null}")      # in the middle of a puzzle: the work is still there
        if did: close(new); s.until('puzzle', k + 1); ok(s.p.evaluate('()=>JSON.stringify(TR.flow.screen.state.work)') == did, f'{id_}: the work in puzzle {k + 1} is lost')
        s.p.evaluate('()=>H.right()'); s.main(); s.p.wait_for_function("()=>!H.at().busy&&!['run','answer'].includes(H.at().phase)"); close(new); a = s.until('puzzle', k + 1); ok(a['phase'] in ('closed', 'right'), f'{id_}: the verdict of puzzle {k + 1} is lost')      # after the verdict, before Next
        s.main(); s.p.wait_for_function('n=>{const a=H.at();return a.on!=="puzzle"||a.n!==n}', arg=k + 1); calls += s.p.evaluate("()=>H.calls.filter(c=>c[0]==='visitorItem').length")
    ok(calls == 8, f'{id_}: {calls} puzzles reported'); close(True); s.p.wait_for_selector('.visitor h1'); ok('Did you know' in s.p.inner_text('h1'), f'{id_}: the question is there again'); s.tap('yes'); s.p.wait_for_selector('.visitor-thumbs'); t = s.p.inner_text('.visitor .in'); ok('never seen' not in t and '8 of 8' in t, f'{id_}: who knew it reads only the count')
    close(True); s.p.wait_for_selector('.visitor-thumbs'); s.tap('out'); s.until('over'); s.end()

def ways(b, id_):
    """Not today, Leave, Finish here, four misses in a row."""
    s = Player(b, 'phone', id_); p = s.p; s.open(); s.tap('later'); s.until('over'); ok(p.evaluate('()=>[H.done,H.saved,H.calls.length]') == [{'later': True}, None, 0], f'{id_}: Not today leaves no trace')
    s.open(); s.tap('start'); s.solve(1); s.until('puzzle', 2); p.click('[data-ui=pause]'); p.click('.sheet [data-act=close]'); ok(s.at()['n'] == 2, 'Go on'); p.click('[data-ui=pause]'); p.click('.sheet [data-act=home]'); ok(s.at()['on'] == 'play' and s.saved()[0]['at'] == 1, f'{id_}: Leave for now'); st, S = s.saved(); p.evaluate('([id,st,S])=>H.open(id,st,S)', [id_, st, S]); s.until('puzzle', 2)
    for k in range(4): s.solve(0)
    p.wait_for_selector('[data-v=on]'); ok(p.locator('.visitor-marks .nope').count() == 4 and 'left' in p.inner_text('.in'), f'{id_}: four misses, the offer'); s.fits('offer'); st, S = s.saved(); p.evaluate('([id,st,S])=>H.open(id,st,S)', [id_, st, S]); p.wait_for_selector('[data-v=on]'); s.tap('on'); s.until('puzzle', 6); s.solve(0); a = s.until('puzzle', 7); ok(a['n'] == 7, f'{id_}: the offer comes once')
    p.click('[data-ui=pause]'); s.p.click('.sheet [data-act=finish]'); p.wait_for_function("()=>/Did you know/.test(H.at().h||'')"); s.tap('no'); p.wait_for_selector('.visitor-thumbs'); t = p.inner_text('.visitor .in'); ok('strange one' in t and 'under You' in t and ' of 8' not in t, f'{id_}: a low count stays quiet: {t[:60]}'); s.tap('out'); s.until('over')
    ok(p.evaluate('()=>H.done') == {'knew': False, 'stopped': True, 'marks': [1, 0, 0, 0, 0, 0]}, f"{id_}: finished here {p.evaluate('()=>H.done')}"); v = [x for x in p.evaluate('()=>H.calls') if x[0] == 'visited']; ok(len(v) == 1 and v[0][2]['stopped'], f'{id_}: visited with stopped')
    s.open(); s.tap('start')
    for k in range(4): s.solve(0)
    p.wait_for_selector('[data-v=finish]'); s.tap('finish'); p.wait_for_function("()=>/Did you know/.test(H.at().h||'')"); ok(True, 'finish from the offer'); s.end()

def keyboard(b, id_):
    """Everything by keyboard: the pages, a solved puzzle, the solutions."""
    s = Player(b, 'desk', id_); p = s.p; s.open(); p.keyboard.press('Enter'); s.until('puzzle', 1)
    KEYS = {'vcontrol': ['3', '2', '2', '1'], 'vpuppet': ['1', '2', 'Enter'], 'vgames': ['ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowUp', 'Enter', 'ArrowUp', 'Enter', 'ArrowRight', 'Enter', 'ArrowRight', 'Enter'], 'vcopy': ['a', 'Enter'], 'vcases': ['2', '4', 'Enter'], 'vkin': ['m', 'Enter'], 'vtongues': ['2', '4', 'Enter'], 'vgrain': ['ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'Enter', 'Enter'], 'vbang': ['ArrowRight', 'ArrowRight', 'ArrowRight', 'Enter', 'Enter']}      # the first arrow puts the focus on A1
    if id_ in KEYS:
        for k in KEYS[id_]: p.keyboard.press(k); p.wait_for_timeout(20)
    else: p.evaluate('()=>H.right()'); p.keyboard.press('Enter')
    p.wait_for_function("()=>!H.at().busy&&!['run','answer'].includes(H.at().phase)"); ok(p.evaluate('()=>TR.flow.screen.state.first') is True, f'{id_}: solved by keyboard'); p.evaluate('()=>H.later()'); p.keyboard.press('Enter'); s.until('puzzle', 2); p.keyboard.press('Escape'); p.wait_for_selector('.sheet'); p.keyboard.press('Escape'); ok(p.locator('.sheet').count() == 0, f'{id_}: Escape')
    st, S = s.saved(); p.evaluate('([id,S])=>H.open(id,{at:"result",got:[1,1,1,1,1,1,1,1],knew:true},S)', [id_, S]); p.wait_for_selector('.visitor-thumbs'); p.keyboard.press('Enter'); s.until('solution', 1); p.keyboard.press('ArrowRight'); s.until('solution', 2); p.keyboard.press('ArrowLeft'); s.until('solution', 1); p.keyboard.press('Enter'); s.until('solution', 2); p.keyboard.press('Escape'); p.wait_for_selector('.visitor-thumbs'); ok(p.evaluate("()=>document.activeElement.dataset.v") == '1', f'{id_}: the focus is back on the solution'); s.end()

with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_page(); p.goto(f'file://{ROOT}/dist/bench.html'); ids = [i for i in p.evaluate('()=>TR.visitors()') if not o.only or i in o.only.split(',')]; p.close()
    ok(ids, 'there are visitors')
    for i in ids:
        g = bad
        for size in o.size.split(','): whole(b, i, size, 'dark' if size in ('small', 'side') else 'light')
        closing(b, i); ways(b, i); keyboard(b, i); print(f'{i}: {"all ok" if bad == g else "see above"}')
    b.close()
print(f'visitors: {good} ok, {bad} failed'); sys.exit(1 if bad else 0)
