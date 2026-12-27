"""The item screen on its own. First with the test type: every state, skip, undo, second try, being told, keyboard, guide, resume.
   Then its options: Show me in every order, "What decided it?", sealed, one try with a run, marks, note, the bar on the left, keys that only move the focus, coming back after a reload in every phase.
   A sealed puzzle must show no solution in any state, after a reload in any phase and in the small preview: python3 tests/e2e/item_test.py [--quick]"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright
import fast  # noqa: F401
ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = 0; n = 0; QUICK = '--quick' in sys.argv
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

# ---------- the options ----------
def ok(c, what):      # from here on only what is wrong is printed
    global bad, n
    n += 1
    if not c: bad += 1; print('FAIL ' + what)
START = """([q,o,state])=>{const i=q.recipe?TR.remake(q.recipe):q.script?TR.scripted(q.type,q.script):TR.make(q.type,q.idea,q.level,q.seed||1);i.guide=q.guided?i.guide:null;if(window.S1)window.S1.destroy();window.log=[];window.res=null;window.saved=null;window.item=i;
  window.S1=TR.itemScreen(document.getElementById('app'),i,Object.assign({dots:[4,1],role:'practice',helpKnown:true,state,onState:s=>{window.saved=JSON.stringify(s)},onFirst:(ok,a)=>{log.push(['first',ok,a]);return{expected:0.8}},onHelpKnown:()=>log.push(['known']),onPause:()=>log.push(['pause']),onDone:r=>{res=r}},o));return true}"""
FILL = "w=>{const p=TR.places[item.place],a=w==='right'?item.answer:item.trap?item.trap.answer:item.law.without;S1.state.work=p.fill(item,a);S1.refresh()}"
with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, reduced_motion='reduce').new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.goto(f'file://{ROOT}/dist/bench.html?calm=1'); p.wait_for_function('()=>window.TR&&TR.itemScreen&&TR.helps')
    fast = lambda: p.evaluate("()=>{TR.ui.wait=()=>Promise.resolve()}"); fast()
    idle = lambda: p.wait_for_function("()=>!S1.busy&&S1.state.phase!=='run'", timeout=20000); say = lambda: p.inner_text('.say'); vis = lambda s: p.is_visible(s); st = lambda k: p.evaluate('k=>S1.state[k]', k); res = lambda: p.evaluate('()=>res'); logs = lambda: p.evaluate('()=>log')
    go = lambda q, o=None, state=None: p.evaluate(START, [q, o or {}, state]); fill = lambda w: p.evaluate(FILL, w); main = lambda: p.click('[data-ui=main]'); show = lambda: p.click('[data-ui=show]')
    Q = {'type': 'missing.figures', 'idea': 'shared', 'level': 6}
    # --- Show me
    go(Q); ok(not vis('[data-ui=show]'), 'Show me is hidden without its option')
    go(Q, {'help': True, 'helpKnown': False}); show(); ok(vis('.sheet') and st('help') in (None, 0), 'the first time a sheet explains the steps'); p.keyboard.press('Escape'); ok(not st('help'), 'closing the sheet costs nothing'); show(); p.click('[data-act=go]'); ok(st('help') == 1 and logs() == [['known']], 'its button takes the first step')
    ok('Does it fit everything?' in say() and p.inner_text('[data-ui=show]').strip() == 'Where?', 'step 1 names the question'); ok(p.is_hidden('.look'), 'no ring yet')
    show(); at = p.evaluate('()=>S1.state.look.at'); ok(st('help') == 2 and p.evaluate('()=>S1.state.look.say') == say() and vis('.look'), 'step 2 points')
    box = p.evaluate("a=>{const r=document.querySelector('.stage [data-at=\"'+a+'\"]').getBoundingClientRect(),q=document.querySelector('.look').getBoundingClientRect();return[Math.abs(r.left-q.left),Math.abs(r.top-q.top)]}", at); ok(max(box) < 8, f'the ring lies on the thing {box}')
    s = p.evaluate('()=>saved'); go(Q, {'help': True}, json.loads(s)); ok(vis('.look') and st('help') == 2, 'the ring is there again after a reload')
    p.click('[data-do]'); ok(p.is_hidden('.look') and st('help') == 2, 'a tap in the puzzle takes the finger away'); show(); ok(vis('.look') and st('help') == 2 and not vis('.sheet'), 'the next tap on Show me only shows it again')
    fill('right'); main(); idle(); ok(st('phase') == 'right' and logs() == [], 'solved with help: the first try is not reported'); main(); r = res(); ok(r['solved'] and r['first'] is None and r['helped'] and r['help'] == 2 and r['helpBefore'], f'result with help {r}')
    go(Q, {'help': True}); show(); fill('trap'); main(); idle(); ok(logs()[0][:2] == ['first', False], 'a miss with help is a miss'); main(); fill('right'); main(); idle(); main(); r = res(); ok(r['first'] is False and r['solved'] and r['helped'] and r['second'], 'first stays false')
    go(Q, {'help': True}); fill('trap'); main(); idle(); ok(p.is_hidden('[data-ui=show]'), 'hidden after a miss'); main(); show(); show(); fill('right'); main(); idle(); main(); r = res(); ok(r['first'] is False and r['helped'] and not r['helpBefore'], 'help after the first try is marked as such')
    go(Q, {'help': True}); show(); show(); show(); ok(vis('.sheet') and 'Counts as a miss' in p.inner_text('.sheet'), 'step 3 asks and says what it costs'); p.keyboard.press('Escape'); ok(st('help') == 2 and st('phase') == 'answer', 'and can be left'); show(); p.click('[data-act=tell]'); idle(); ok(st('phase') == 'told' and logs() == [['first', False, None]], 'step 3 plays the rule and is a miss'); main(); r = res(); ok(r['first'] is False and not r['solved'] and r['help'] == 3 and not r['helped'] and r['end'] == 'shown', f'result of step 3 {r}')
    go({**Q, 'guided': True, 'script': 'controls'} if p.evaluate("()=>!!TR.scripted('missing.figures','controls')") else {'type': 'last', 'script': 'controls', 'guided': True}, {'help': True}); ok(not vis('[data-ui=show]'), 'hidden in a guided puzzle')
    for o in ({'sealed': True}, {'single': True}, {'unlimited': True}): go(Q, {'help': True, **o}); ok(not vis('[data-ui=show]'), f'hidden with {o}')
    # --- what decided it
    go(Q, {'after': True}); fill('right'); main(); idle(); p.wait_for_function("()=>document.querySelector('.item').classList.contains('asking')"); ok('What decided it?' in say() and f"Some would say “{st('asked')['idea']}”." in say(), 'the question comes after the run and names the quick idea'); s = p.evaluate('()=>saved'); go(Q, {'after': True}, json.loads(s)); ok('What decided it?' in say(), 'and is there after a reload')
    p.click('.stage [data-at=r0c0]'); a = st('asked'); ok(a['tap'] == 'r0c0' and say().startswith(('That idea ' + a['rest'] + ' ', 'There it breaks. ')) and p.evaluate("()=>{const i=S1.item;return TR.places[i.place].why(i)}").strip() in say() and vis('.look') and p.is_hidden('.asking'), 'one tap, then the right thing and the sentence'); main(); ok(res()['asked'] == {'at': a['at'], 'tap': 'r0c0'}, 'the tap is in the result')
    go(Q, {'after': True}); fill('right'); main(); idle(); p.wait_for_function("()=>document.querySelector('.item').classList.contains('asking')"); main(); ok(res()['asked']['tap'] is None, 'it can be passed over')
    go(Q, {'after': True}); fill('right'); main(); idle(); p.wait_for_function("()=>document.querySelector('.item').classList.contains('asking')"); p.focus('.stage [data-at=r1c1]'); p.keyboard.press('Enter'); ok(st('asked')['tap'] == 'r1c1', 'with the keyboard')
    go({'type': 'last', 'idea': 'bridge', 'level': 3}, {'after': True}); fill('right'); main(); idle(); ok('What decided' not in say() and not st('asked'), 'not asked where nothing on the plate decides alone'); go(Q, {'after': True, 'help': True}); show(); fill('right'); main(); idle(); ok(not st('asked'), 'not asked after help')
    # --- one try with the run
    go(Q, {'single': True}); fill('trap'); main(); idle(); ok(st('phase') == 'closed' and p.inner_text('[data-ui=main]') == 'Next' and 'says no' in say(), 'a rung: the run stops, then on'); s = p.evaluate('()=>saved'); go(Q, {'single': True}, json.loads(s)); ok(st('phase') == 'closed' and 'says no' in say(), 'after a reload, too'); main(); ok(res()['first'] is False and not res()['solved'], 'and it is a miss')
    go(Q, {'single': True}); fill('right'); main(); idle(); main(); ok(res()['first'] and res()['solved'], 'a rung solved'); go(Q, {'single': True}); p.click('[data-ui=skip]'); ok(res()['first'] is False and res()['skipped'], 'Skip is a miss there')
    # --- after a miss: what the run showed is there again after a reload; a key does what Try again does
    SEEN = "()=>JSON.stringify([document.querySelector('.stage').innerText,[...document.querySelectorAll('.stage .bad')].map(n=>n.dataset.at)])"
    B = {'type': 'probe.machines', 'idea': p.evaluate("()=>{const P=TR.places.probe;for(const i of TR.trained('probe'))for(let l=i.lv[0];l<=i.lv[1];l++){const x=TR.make('probe.machines',i.id,l,1);if(x&&x.trap&&x.data.kind==='num'&&/both machines|It fits all runs so far/.test(P.run(x,x.trap.answer,Object.assign(P.fill(x,x.trap.answer),{fed:[]})).say)){window.lv=l;return i.id}}}"), 'level': p.evaluate('()=>window.lv'), 'seed': 1}
    go(B); p.evaluate("()=>{const P=TR.places.probe;S1.state.work=Object.assign(P.fill(item,item.trap.answer),{fed:[]});S1.refresh()}"); main(); idle(); a = p.evaluate(SEEN); s = p.evaluate('()=>saved'); ok('This new one says no' in say() and ('Your machine' in p.inner_text('.stage') or 'That gives' in p.inner_text('.stage')), 'the box: a counter-test after the miss'); go(B, {}, json.loads(s)); ok(p.evaluate(SEEN) == a and ('Your machine' in p.inner_text('.stage') or 'That gives' in p.inner_text('.stage')) and p.locator('.stage .bad').count() > 0, 'the counter-test is there again after a reload')
    p.wait_for_timeout(420); p.click('[data-do=back]'); ok(st('phase') == 'second' and st('work')['mode'] == 'test', 'Test more does what Try again does')
    go(Q); fill('trap'); main(); idle(); k = p.evaluate("()=>{const a=S1.state.lastAnswer;return[...document.querySelectorAll('.tools [data-do]')].map(n=>n.dataset.do).find(d=>TR.places.missing.tap(item,S1.state.work,d)!==S1.state.work)}"); p.evaluate("k=>document.querySelector('.tools [data-do=\"'+k+'\"]').click()", k); ok(st('phase') == 'broke', 'a tap right behind the verdict is a slip'); p.wait_for_timeout(420); p.click(f'.tools [data-do="{k}"]'); ok(st('phase') == 'second' and not p.evaluate("()=>TR.same(TR.places.missing.value(item,S1.state.work),S1.state.lastAnswer)"), 'a key after the verdict counts at once')
    go(Q); fill('trap'); main(); idle(); main(); p.evaluate("()=>document.querySelector('[data-ui=main]').click()"); ok('answer from before' in say(), 'the pale button says what is missing')
    for q in (Q, {'type': 'last', 'idea': 'bridge', 'level': 3}):
        go(q); fill('trap'); main(); idle(); main(); p.evaluate("()=>{S1.state.lastAnswer=null}"); fill('trap'); main(); p.wait_for_function("()=>S1.state.phase==='told'&&!S1.busy", timeout=20000); ok(__import__('re').sub(r'^Solution[\s.]*', '', say()) == p.evaluate("()=>TR.places[item.place].tell(item,S1.state.work).say"), q['type'] + ': after the second miss the reason stands there without a reload')
    # --- the quick answer (only where its run doesn't speak of the player)
    R = Q; Q = {'type': 'teach.figures', 'idea': 'twins', 'level': 3}
    go(Q, {'quick': True}); fill('right'); main(); idle(); ok(vis('[data-ui=quick]'), 'the quick answer can be watched'); w = p.evaluate('()=>JSON.stringify(S1.state.work)'); p.click('[data-ui=quick]'); idle(); ok('The quick answer.' in say() and p.locator('.stage .bad').count() > 0 and p.evaluate('()=>JSON.stringify(S1.state.work)') == w and st('phase') == 'right' and p.is_hidden('[data-ui=quick]'), 'it plays, stops where it breaks, once: ' + say()); s = p.evaluate('()=>saved'); main(); ok(res()['first'] and res()['solved'], 'and changes nothing'); go(Q, {'quick': True}, json.loads(s)); ok(p.is_hidden('[data-ui=quick]'), 'not offered again after a reload')
    go(Q, {'quick': True}); fill('trap'); main(); idle(); ok(p.is_hidden('[data-ui=quick]'), 'not after a miss'); go(Q, {'quick': True, 'sealed': True}); fill('right'); main(); idle(); ok(p.is_hidden('[data-ui=quick]'), 'not in a sealed puzzle')
    Q = R
    # --- time doesn't run under a sheet, and the bar on a narrow screen with large text
    go(Q); p.wait_for_timeout(60); p.evaluate('()=>S1.pause()'); a = p.evaluate('()=>S1.state.ms'); p.wait_for_timeout(300); p.evaluate("()=>{S1.wake();S1.pause()}"); ok(p.evaluate('()=>S1.state.ms') - a < 60, 'paused: the clock stands')
    p.set_viewport_size({'width': 360, 'height': 640}); p.evaluate('()=>TR.ui.size(130)'); go(Q, {'help': True}); ok('Show me' in p.inner_text('[data-ui=show]') and p.locator('[data-ui=show] span').is_visible() and p.get_attribute('[data-ui=skip]', 'aria-label') == 'Skip', 'large text: Show me keeps its words, Skip is a sign'); ok(p.evaluate("()=>{const b=document.querySelector('.bar');return b.scrollWidth<=b.clientWidth+1&&[...b.querySelectorAll('button')].every(n=>!n.offsetWidth||n.offsetWidth>=44)}"), 'and everything fits'); p.evaluate('()=>TR.ui.size(100)'); p.set_viewport_size({'width': 390, 'height': 844})
    # --- header and bar
    go(Q, {'marks': [1, 0, 1], 'of': 8, 'role': 'visitor', 'sealed': True}); ok(p.locator('.marks i').count() == 8 and p.locator('.marks i.yes').count() == 2 and p.locator('.marks i.not').count() == 1 and p.locator('.marks i.now').count() == 1, 'the row of eight'); go(Q, {'note': '1 of 2'}); ok(p.inner_text('.inote') == '1 of 2', 'the note')
    x = lambda s: p.evaluate("s=>document.querySelector(s).getBoundingClientRect().left", s); go(Q, {'help': True}); ok(x('[data-ui=main]') > x('[data-ui=undo]'), 'main button on the right'); go(Q, {'help': True, 'left': True}); ok(x('[data-ui=main]') < x('[data-ui=skip]') < x('[data-ui=show]') < x('[data-ui=undo]'), 'the whole bar mirrored')
    # --- a place where every tap is a move, and arrows that move the focus only
    p.add_script_tag(path=str(ROOT / 'tests/dummy.js')); p.evaluate("()=>{const d=TR.places.dummy,t=d.tap;d.tap=(i,w,id)=>{const r=t(i,w,id);return r===w||!window.how?r:Object.assign({fixed:window.how},r)};d.keys=(i,w,at)=>({ArrowRight:'>n'+(at?+at.slice(1)+1:1)})}")
    D = {'type': 'dummy', 'idea': 'double', 'level': 1}
    p.evaluate("()=>{window.how='move'}"); go(D); p.evaluate("()=>{S1.act('n1');S1.act('n2')}"); ok(st('work') == {'n': 2} and p.is_disabled('[data-ui=undo]'), 'a move: no pause behind it, no way back'); p.evaluate("()=>{window.how=true}"); go(D); p.evaluate("()=>{S1.act('n1');S1.act('n2')}"); ok(st('work') == {'n': 1}, 'a test: a second tap right behind it is a slip')
    p.evaluate("()=>{window.how=undefined}"); go(D); p.focus('.item [data-ui=pause]'); p.keyboard.press('ArrowRight'); p.keyboard.press('ArrowRight'); ok(p.evaluate("()=>document.activeElement.dataset.do") == 'n2' and st('work') == {'n': None}, 'an arrow moves the focus and taps nothing'); p.keyboard.press('Enter'); ok(st('work') == {'n': 2}, 'Enter taps')
    p.evaluate("()=>{const d=TR.places.dummy;window.m0=d.main;d.main=(i,w)=>Object.assign(m0.call(d,i,w),{now:w.n!==null})}"); go(D, {'sealed': True}); p.focus('[data-do=n1]'); p.keyboard.press('Enter'); idle(); ok(st('phase') == 'closed' and res() is None, 'a last tap ends a sealed puzzle'); p.wait_for_timeout(450); p.keyboard.press('Enter'); ok(res() is not None and not res()['solved'], 'and Enter goes on, wherever the focus is')
    go(D, {'sealed': True}); p.evaluate("()=>S1.act('n1')"); idle(); p.focus('.item [data-ui=pause]'); p.keyboard.press('Enter'); ok(res() is None and logs()[-1] == ['pause'], 'Pause keeps its Enter'); p.evaluate("()=>{TR.places.dummy.main=(i,w)=>Object.assign(m0.call(TR.places.dummy,i,w),{quit:true})}"); go(D, {'sealed': True}); ok(not vis('[data-ui=skip]'), 'where the main button is the way out there is no second one'); p.evaluate("()=>{TR.places.dummy.main=m0}")
    go(Q, {'sealed': True}); fill('right'); p.evaluate("()=>{const b=document.querySelector('[data-ui=main]');b.click();b.click()}"); ok(st('phase') == 'closed' and res() is None and say().strip() == 'That’s right.', 'a double tap on Check does not go past the verdict'); p.wait_for_timeout(450); main(); ok(res() is not None and res()['solved'], 'a tap after it goes on')
    # --- sealed: a verdict and nothing else, everywhere
    kinds = p.evaluate('()=>TR.params.draw.list.map(k=>TR.measure.typeOf(k))'); todo = p.evaluate("""([ks,q])=>TR.registry.filter(t=>ks.includes(t.id)).flatMap(t=>TR.places[t.place].ideas.filter(i=>i.held).flatMap(i=>(q?[i.lv[0]]:[i.lv[0],Math.min(9,i.lv[1])]).map(l=>({type:t.id,idea:i.id,level:l,seed:3})))).filter(q=>TR.make(q.type,q.idea,q.level,q.seed))""", [kinds, QUICK]); ok(len(todo) >= 12, f'{len(todo)} held ideas to look at')
    SHOWN = "()=>{return[...document.querySelectorAll('.stage,.tools')].map(e=>e.innerHTML).join('').replace(/ (aria-pressed|tabindex|role|disabled|style)=\"[^\"]*\"| (disabled)|<!--.*?-->/g,'')}"
    for q in todo:
        for w in ('trap', 'right'):
            name = f"sealed {q['type']} {q['idea']} {q['level']} {w}"; go(q, {'sealed': True}); why, answer = p.evaluate("()=>[TR.places[item.place].why(item),JSON.stringify(item.answer)]"); ok(p.inner_text('[data-ui=skip]') == 'Pass', name + ': the way out')
            if w == 'trap' and not p.evaluate("()=>!!(item.trap||item.law)"): continue
            fill(w); before = p.evaluate(SHOWN); work = p.evaluate('()=>JSON.stringify(S1.state.work)'); main(); idle(); ok(st('phase') == 'closed' and say().strip() == ('That’s right.' if w == 'right' else 'Not this one.'), f'{name}: {st("phase")} {say()}')
            ok(p.evaluate(SHOWN) == before, f'{name}: the picture changed'); ok(not vis('[data-ui=fits]') and not vis('[data-ui=show]') and not vis('.look'), f'{name}: something else is offered'); s = p.evaluate('()=>saved')
            for phase in ('closed', 'run', 'told', 'right', 'broke'):
                d = json.loads(s); d['phase'] = phase
                if phase != 'closed' and w == 'right': continue
                go(q, {'sealed': True}, d); text = p.inner_text('#app'); ok(p.evaluate('()=>JSON.stringify(S1.state.work)') == work and why not in text and p.evaluate(SHOWN) == before, f'{name}: comes back in {phase} with something new')
            ok(all(json.dumps(v, separators=(',', ':'), ensure_ascii=False) != answer or w == 'right' for k, v in json.loads(s).items() if k not in ('tries', 'ms', 'tapMs', 'count', 'hint')) and why not in s, f'{name}: the answer is in the save')
            small = p.evaluate("w=>{const P=TR.places[item.place];return P.plate(item,JSON.parse(w),{w:300,h:168})}", work); ok(why not in small and small == p.evaluate("w=>TR.places[item.place].plate(item,JSON.parse(w),{w:300,h:168})", json.dumps(json.loads(s)['work'], ensure_ascii=False)), f'{name}: the small preview'); go(q, {'sealed': True}, json.loads(s)); main(); ok(res()['solved'] == (w == 'right') and res()['first'] == (w == 'right') and not res()['passed'], f'{name}: result')
        go(q, {'sealed': True}); p.click('[data-ui=skip]'); r = res(); ok(r['passed'] and not r['solved'] and r['first'] is False and not r['skipped'], f'{q["type"]}: Pass')
    ok(not errs, 'errors: ' + ' | '.join(errs[:4])); b.close()
print('item screen:', f'{n} checks of the options,', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
