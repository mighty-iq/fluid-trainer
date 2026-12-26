"""Hide a machine, the screens (CONTRACTS-M4 §1): python3 tests/e2e/hide_test.py [--file index.html] [--only guide,maker,refuse,name,friend,own,shelf,reload,keys,fit]
The guided first go, laying cards, the run a friend sees first, refusals, the name, copy, the friend's side in a browser of its own, the shelf, a reload in every state, the keyboard, and whether everything fits.
--break '[["js/ui/hide.js", "old text", "new text"]]' changes a file in a copy of the app, so that every check can be seen to fail."""
import argparse, atexit, json, pathlib, shutil, sys, tempfile
import fast
from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--file', default='index.html'); a.add_argument('--only', default=''); a.add_argument('--break', dest='brk', default='[]'); o = a.parse_args(); ROOT = pathlib.Path(__file__).resolve().parents[2]; BREAK = json.loads(o.brk); bad = n = 0; HOME = ROOT
if BREAK:      # a copy of what the page loads, changed there
    HOME = pathlib.Path(tempfile.mkdtemp(prefix='hide-break-')); atexit.register(shutil.rmtree, HOME, True); shutil.copy(ROOT / o.file, HOME / o.file)
    for d in ('js', 'data', 'styles'): shutil.copytree(ROOT / d, HOME / d)
    for f, old, neu in BREAK:
        s = (HOME / f).read_text(encoding='utf8')
        if s.count(old) != 1: sys.exit(f'not once in {f}: {old}')
        (HOME / f).write_text(s.replace(old, neu), encoding='utf8')
URL = f'file://{HOME}/{o.file}'
def ok(c, what):
    global bad, n
    n += 1
    if not c: bad += 1; print('FAIL', what)
COUNTS = "()=>{const S=TR.app.state;return JSON.stringify([S.intro,S.round,S.rounds,S.puzzles,S.level,S.places,S.lines,S.moves,S.week,S.rematch])}"      # nothing of this may move
SIZES = {'phone': (390, 844, 100), 'small': (360, 640, 100), 'big': (360, 640, 130), 'side': (640, 360, 100), 'sidebig': (640, 360, 130), 'desk': (1366, 768, 100)}
FIT = """scroll=>{const o=[],W=innerWidth,H=innerHeight;for(const n of document.querySelectorAll('#app button,#app input,#app p,#app h1,#app .hm-say,#app .hm-cap,#app .hm-meter,#app .hm-slots')){const r=n.getBoundingClientRect(),t=(n.dataset.do||n.className||n.tagName)+' '+n.textContent.trim().slice(0,20);if(!r.width||n.closest('[hidden]')||n.classList.contains('vh'))continue;
  if(!scroll&&(r.left<-1||r.right>W+1||r.top<-1||r.bottom>H+1))o.push('outside: '+t);if(n.tagName!=='INPUT'&&!n.classList.contains('hm-col')&&(n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+4))o.push('cut: '+t);if(n.tagName==='BUTTON'&&(r.width<43.5||r.height<43.5))o.push('small: '+t+' '+Math.round(r.width)+' x '+Math.round(r.height))}
  if(!scroll)for(const n of document.querySelectorAll('.hm-in,.full>.in'))if(n.scrollHeight>n.clientHeight+6)o.push('scrolls '+n.scrollHeight+' of '+n.clientHeight);return o}"""
MIN4 = [['least', 4], ['*', 2]]; LID = [['*', 2], ['cap', 12]]; DBL = [['+', 2], ['*', 3]]
with sync_playwright() as pw:
    b = pw.chromium.launch(); errs = []
    def new(size='phone', seen=True, **k):
        w, h, t = SIZES[size]; c = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, **k); p = c.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
        p.add_init_script("window.COPIED=[];Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{COPIED.push(t)}},configurable:true})"); p.goto(URL); ready(p)
        p.evaluate("([t,seen])=>{const S=TR.app.state;S.seen.welcome=1;S.intro=9;S.round=9;S.rounds=8;S.settings.text=t;if(seen){S.seen.hide=1;S.seen[TR.composer.seenKey('probe.machines','controls')]=1}TR.app.apply();TR.flow.touch();TR.app.save();TR.app.go('play')}", [t, seen]); return p
    def ready(p): p.wait_for_function('()=>globalThis.TR&&TR.flow&&TR.registry&&TR.app&&TR.app.state&&document.querySelector("#app button")')
    def tap(p, *ids):
        for i in ids: p.click(f'[data-do="{i}"]', force=i == 'main')      # a pale button can still be tapped
    def said(p): p.wait_for_function("()=>{const l=document.querySelector('.hm-line');return l&&!l.classList.contains('wait')}", timeout=30000); return p.inner_text('.hm-say').replace('\n', ' ')
    def lay(p, steps, shown=None, name=''): p.evaluate("([s,x,n])=>{const S=TR.app.state;S.made.draft=null;TR.hide.open();const d=S.made.draft;d.steps=s;d.shown=x;d.name=n;d.xs=null;d.cur=2;TR.hide.open()}", [steps, shown, name]); return said(p)
    def tape(p): return p.evaluate("()=>[...document.querySelectorAll('.hm-col')].map(n=>[n.querySelector('.in').textContent,n.querySelector('.out').textContent].join('>')).join(' ')")
    def slots(p): return p.evaluate("()=>[...document.querySelectorAll('.hm-slot')].map(n=>n.textContent).join('|')")
    def solve(p, right=True):
        p.wait_for_function("()=>TR.flow.screen&&TR.flow.screen.item&&TR.flow.screen.item.idea==='_hid'"); p.evaluate("r=>{const s=TR.flow.screen,it=s.item;s.state.work=TR.places.probe.fill(it,r?it.answer:[it.answer[0]+1]);s.refresh();document.querySelector('[data-ui=main]').click()}", right)
        for _ in range(80):
            p.wait_for_timeout(200)
            if p.query_selector('.full'): return p.inner_text('#app')
            p.evaluate("()=>{const s=TR.flow.screen,b=document.querySelector('[data-ui=main]');if(s&&!s.busy&&s.state.phase==='second'){s.state.work=TR.places.probe.fill(s.item,[s.item.answer[0]+2]);s.refresh()}if(s&&!s.busy&&b)b.click()}")
        return 'stuck'
    def part(name): return not o.only or name in o.only.split(',')

    if part('guide'):
        p = new(seen=False); before = p.evaluate(COUNTS); ok(p.query_selector('[data-go=hide]'), 'Hide a machine stands on Play'); p.evaluate("()=>{TR.app.state.round=3;TR.app.go('play')}"); ok(not p.query_selector('[data-go=hide]'), 'not before its round'); p.evaluate("()=>{TR.app.state.round=9;TR.app.go('play')}"); p.click('[data-go=hide]')
        ok('Tap “adds”' in said(p), 'the first go is guided: ' + said(p)); p.click('[data-do=k2]'); ok('Tap “adds”' in said(p) and '?' not in slots(p), 'another key does nothing meanwhile'); tap(p, 'k0'); ok(said(p) == 'Now tap 3.', 'then the number: ' + said(p)); tap(p, 'n3')
        ok('5>8' in tape(p) and slots(p) == '+3' and 'Hide it' in said(p) and p.evaluate("()=>document.querySelector('.hm-box .pop text').textContent") == '8', '5 becomes 8, on the tape and in the box: ' + tape(p)); tap(p, 'main'); ok('Hidden.' in p.inner_text('#app') and not p.query_selector('[data-do=copy]'), 'then it is hidden'); ok(p.evaluate("()=>TR.hide.kept(TR.app.state).length") == 0, 'the first go is no machine of the shelf')
        tap(p, 'own'); ok(slots(p) == '+2|×3|empty' and p.query_selector('.hm-name'), 'then a box with two cards: ' + slots(p)); ok(p.evaluate(COUNTS) == before, 'something that counts has moved'); tap(p, 'back'); p.click('[data-go=hide]'); ok(slots(p) == '+2|×3|empty', 'the box is as it was'); p.evaluate("()=>{TR.app.state.made.draft=null;TR.hide.open()}"); ok(p.query_selector('.hm-name') and slots(p).count('|') == 2, 'the guide comes once: ' + slots(p))
    if part('maker'):
        p = new(); r = p.evaluate("()=>TR.hide.starts.filter(s=>!TR.hide.check(s).ok).length"); ok(r == 0, f'{r} of the boxes one begins with cannot be hidden'); lay(p, DBL)
        now = p.evaluate("()=>{const t=()=>document.querySelector('.hm-tape').textContent,a=t();document.querySelector('[data-do=n4]').click();return [a,t(),document.querySelector('.hm-line').classList.contains('wait')]}"); ok(now[0] != now[1] and now[2], 'the runs are there with the tap, the sentence comes later'); ok(tape(p) == '1>15 3>21 5>27 8>36 12>48', 'the runs: ' + tape(p)); ok(p.evaluate("()=>document.querySelector('.hm-box .pop text').textContent") == '27', 'the box shows one of them')
        said(p); live = p.inner_text('[data-live]'); ok('5 gives 27' in live and p.inner_text('.hm-meter small') in live, 'said for those who listen: ' + live); tap(p, 's2', 'k1'); ok(p.query_selector('.hm-slot.on').inner_text().replace(' ', '') == '−?', 'a kind waits for its number'); tap(p, 'n2'); ok(slots(p) == '+4|×3|−2' and '5>25' in tape(p), 'a third card: ' + slots(p)); ok(p.evaluate("()=>document.querySelectorAll('.hm-slot').length") == 3, 'no fourth'); tap(p, 'undo'); ok(slots(p) == '+4|×3|empty', 'undo'); tap(p, 's0', 'out'); ok(slots(p) == '×3|empty', 'a card is taken out: ' + slots(p))
        s = lay(p, LID); ok('doubles' in s and p.inner_text('.hm-meter small') == 'A bit tricky', 'what it looks like at first, and how tricky: ' + s); tap(p, 'r2'); s = said(p); ok(s == 'After 5 → 10 it will look like “doubles”.' and 'Your friend sees 5 → 10 first.' in p.inner_text('.hm-cap') and p.get_attribute('[data-do=r2]', 'aria-pressed') == 'true', 'a run for the friend: ' + s); tap(p, 'r2'); said(p); ok('Tap a run' in p.inner_text('.hm-cap'), 'and back')
        lay(p, [['+', 3]]); tap(p, 'r2'); p.wait_for_timeout(100); said(p); p.wait_for_timeout(1500); ok('gives it away' in said(p) and p.evaluate("()=>TR.app.state.made.draft.shown") is None, 'a run that misleads nobody stays hidden, and the line says why'); x = tape(p); tap(p, 'more'); y = tape(p); tap(p, 'more', 'more'); ok(x.split(' ')[0] != y.split(' ')[0] and len(set((x + ' ' + y + ' ' + tape(p)).split(' '))) > 8, 'other numbers: ' + y)
        lay(p, DBL); tap(p, 'box'); seen = set()
        for _ in range(50): seen.add(p.evaluate("()=>[...document.querySelectorAll('.hm-col')].findIndex(n=>n.classList.contains('lit'))")); p.wait_for_timeout(100)
        ok(seen == {0, 1, 2, 3, 4}, 'the box runs all five: ' + str(seen)); tap(p, 'box'); p.wait_for_timeout(200); tap(p, 'n5'); ok('+5' in slots(p), 'a tap while it runs counts')
        lay(p, DBL); p.evaluate("()=>{document.querySelector('[data-do=n6]').click();document.querySelector('[data-do=main]').click()}"); p.wait_for_selector('.hm-bubble', timeout=20000); ok('a6x3' in p.inner_text('.hm-bubble'), 'Hide it, tapped before the sentence is there')
        p = new(reduced_motion='reduce'); lay(p, DBL); tap(p, 'n4'); ok(p.evaluate("()=>document.getAnimations().filter(a=>a.playState==='running').length") == 0, 'calm movement')
    if part('refuse'):
        p = new()
        for steps, word in (([['*', 5], ['*', 5]], 'Take smaller numbers.'), ([['+', 3], ['-', 3]], 'This does nothing: 7 stays 7. Change a card.'), ([['*', 5], ['cap', 2], ['least', 4]], 'It always gives'), ([['cap', 11]], 'Change a card.'), ([['left', 2], ['to', 24], ['*', 3]], 'I know no simple box')):
            s = lay(p, steps); tap(p, 'main'); ok(word in s and p.get_attribute('[data-do=main]', 'aria-disabled') == 'true' and p.query_selector('.hm'), f'{steps}: {s}')
        ok(p.inner_text('[data-do=take]') == 'Take out ×3', 'which card has to go'); tap(p, 'take'); s = said(p); ok(slots(p) == 'rest 2|to 24|empty' and p.get_attribute('[data-do=main]', 'aria-disabled') == 'false', 'and then it works: ' + s); tap(p, 's0', 'out', 'out'); ok('first' in said(p) and slots(p) == 'empty', 'an empty box'); ok('From outside this is “triples”.' == lay(p, DBL + [['-', 6]]), 'what it is from outside')
    if part('name'):
        p = new(); lay(p, DBL); p.fill('[data-name]', 'Käse  <b>!'); p.press('[data-name]', 'Enter'); ok(p.input_value('[data-name]') == 'Kase b', 'the name as it travels: ' + p.input_value('[data-name]')); ok(int(p.get_attribute('[data-name]', 'maxlength')) == p.evaluate("()=>TR.params.hide.name_most"), 'how long'); word = p.evaluate("()=>TR.unshown.whole.split(' ')[0].replace(/[a-z]/g,c=>String.fromCharCode((c.charCodeAt(0)-84)%26+97))"); p.fill('[data-name]', word); p.press('[data-name]', 'Enter'); ok(p.input_value('[data-name]') == '' and 'Try another one' in p.inner_text('.toast'), 'a word of the list is no name')
        p.fill('[data-name]', 'Bibo'); tap(p, 'main'); ok('I hid a machine: “Bibo”.' in p.inner_text('.hm-bubble'), 'the message has it'); p.fill('[data-name]', 'Bobo'); p.press('[data-name]', 'Enter'); l = p.evaluate("()=>TR.hide.kept(TR.app.state)"); ok('“Bobo”' in p.inner_text('.hm-bubble') and len(l) == 1 and l[0]['code'].endswith('~Bobo'), 'a new name afterwards: one machine, its code follows: ' + str(l)); tap(p, 'copy'); ok('Bobo' in p.evaluate("()=>COPIED[0]"), 'and so does the copy')
    if part('friend'):
        p = new(); lay(p, LID, None, 'Lid'); tap(p, 'r2'); said(p); tap(p, 'main', 'copy'); p.wait_for_timeout(200); t = p.evaluate("()=>COPIED[0]"); l = t.split('\n'); ok(len(l) == 3 and l[0] == 'I hid a machine: “Lid”. Can you crack it?' and 'm1.x2c12.' in l[1] and l[1].endswith('~Lid') and 'https://discord.gg/chmr' in l[2] and 'Copied' in p.inner_text('.toast'), 'three lines: ' + t); ok('max 12' in p.inner_text('.hm-key'), 'the maker sees what is inside')
        q = new(); before = q.evaluate(COUNTS); q.click('[data-go=code]'); q.fill('#cd', t); q.click('.sheet [data-act=ok]'); q.wait_for_selector('.item'); ok('“Lid”' in q.inner_text('.ihead') and q.evaluate("()=>JSON.stringify(TR.flow.screen.item.data.shown)") == '[[5]]', 'the friend gets it, with the run'); e = solve(q); ok('Cracked.' in e and 'Inside: doubles, then never more than 12.' in e and q.evaluate("()=>document.querySelectorAll('.hm-over .plate-card').length") == 2, 'the open box at the end: ' + e[:120])
        says = q.inner_text('.hm-bubble'); q.click('[data-back]'); q.wait_for_timeout(200); r = q.evaluate("()=>COPIED[0]"); ok(r.split('\n')[0] == says.replace('\n', ' ') and says.startswith('Cracked “Lid” with') and len(r.split('\n')) == 3, 'the way back: ' + r); q.click('[data-hide]'); ok(q.query_selector('.hm') and q.evaluate(COUNTS) == before, 'Hide one yourself, and nothing has moved')
        q.evaluate("t=>TR.flow.hidden(TR.hide.find(t))", t); e = solve(q, False); ok('Not cracked this time.' in e and 'beat me' in q.inner_text('.hm-bubble'), 'not cracked: ' + e[:100]); q.evaluate("t=>TR.flow.hidden(TR.hide.find(t))", t); q.click('[data-ui=skip]'); q.wait_for_selector('.full'); e = q.inner_text('#app'); ok('keeps its secret' in e and not q.query_selector('.hm-over .plate-card') and 'doubles' not in e, 'left: the box stays closed: ' + e[:100])
        q.evaluate("()=>{const S=TR.app.state,d=TR.daily.state(S,TR.daily.number(TR.flow.time()));d.done=true;d.stage=2;d.signs=[['tall'],['tall'],['tall']];TR.flow.daily()}"); q.click('[data-hide]'); ok(q.query_selector('.hm'), 'from the Daily Machine')
    if part('own'):
        p = new(); lay(p, DBL, None, 'Mine'); tap(p, 'main', 'try'); e = solve(p); ok('It works.' in e and not p.query_selector('[data-back]'), 'my own machine: ' + e[:100]); p.click('[data-hide]'); ok('Hidden.' in p.inner_text('#app') and p.query_selector('[data-do=copy]'), 'back to it'); tap(p, 'edit'); ok(slots(p) == '+2|×3|empty', 'change it')
    if part('shelf'):
        p = new()
        for i, s in enumerate((DBL, LID, MIN4, [['left', 5], ['*', 2]], [['only', 4], ['+', 1]], [['*', 3], ['-', 5]])): lay(p, s, None, f'M{i}'); tap(p, 'main')
        tap(p, 'shelf'); kept = p.evaluate("()=>TR.params.world.kept"); names = lambda: p.evaluate("()=>[...document.querySelectorAll('.hm-shelf li>b')].map(n=>n.textContent).join()"); all5 = ','.join(f'“M{i}”' for i in range(5, 5 - kept, -1)); ok(names() == all5, 'the last ones, the newest first: ' + names()); p.click('li:nth-child(2) [data-do=again]'); p.wait_for_timeout(200); ok('“M4”' in p.evaluate("()=>COPIED[0]"), 'copy again'); p.click('li:nth-child(2) [data-do=drop]'); ok('M4' not in names() and p.evaluate("()=>TR.hide.kept(TR.app.state).length") == kept - 1, 'thrown away'); tap(p, 'undrop'); ok(names() == all5, 'and brought back: ' + names()); p.click('li:nth-child(3) [data-do=open]'); p.wait_for_selector('.item'); ok('“M3”' in p.inner_text('.ihead'), 'open'); p.evaluate("()=>TR.hide.open()"); ok(names() == all5, 'the shelf again'); tap(p, 'back'); ok('Hidden.' in p.inner_text('#app'), 'back to where it was opened')
    if part('reload'):
        p = new(seen=False); see = "()=>document.querySelector('.hm')?[document.querySelector('.hm-slots').textContent,document.querySelector('.hm-tape').textContent,document.querySelector('.hm-tray').textContent,document.querySelector('.hm-cap').textContent,(document.querySelector('.hm-name')||{}).value,document.querySelector('.hm-say').textContent].join('/'):document.querySelector('.hm-page')?document.querySelector('.hm-page').innerText:document.querySelector('#app').innerText.slice(0,60)"
        def again(what):
            if p.query_selector('.hm'): said(p)
            x = p.evaluate(see); p.wait_for_timeout(500); p.reload(); ready(p); p.wait_for_timeout(200)
            if p.query_selector('.hm'): said(p)
            y = p.evaluate(see); ok(x == y and ('hm' in p.evaluate("()=>document.querySelector('#app').firstElementChild.className")), f'reload, {what}: {x[:90]!r} became {y[:90]!r}')
        p.click('[data-go=hide]'); again('guide 1'); tap(p, 'k0'); again('guide 2'); tap(p, 'n3'); again('guide 3'); tap(p, 'main'); again('guide, hidden'); tap(p, 'own'); again('two cards'); p.fill('[data-name]', 'Again'); again('with a name'); tap(p, 's2'); again('an empty slot'); tap(p, 'k7'); again('a kind without its number'); tap(p, 'n4'); again('three cards'); lay(p, LID, 5, 'Lid'); again('a run for the friend'); tap(p, 'main'); again('hidden'); tap(p, 'shelf'); again('the shelf'); tap(p, 'back', 'back'); p.wait_for_timeout(300); p.reload(); ready(p); p.wait_for_timeout(200); ok(p.query_selector('.page'), 'who left it stays outside')
        p.click('[data-go=hide]'); ok('Hidden.' in p.inner_text('#app'), 'and finds it as it was'); p.evaluate("()=>{TR.app.state.made.draft.steps=[['?',99]];TR.app.state.made.draft.page='make';TR.hide.open()}"); ok(p.query_selector('.hm') and '?' not in slots(p), 'a draft this version can’t read begins anew')
    if part('keys'):
        p = new(); lay(p, DBL); p.focus('[data-do=s2]'); p.keyboard.press('Enter'); ok(p.evaluate("()=>document.activeElement.dataset.do") == 's2', 'the focus stays on the card'); p.focus('[data-do=k3]'); p.keyboard.press('Enter'); f = p.evaluate("()=>[document.activeElement.dataset.do,!!document.activeElement.closest('.hm-tray')]"); ok(f[1] and f[0] == 'n2', 'after the kind it stands on a number: ' + str(f)); p.keyboard.press('Tab'); p.keyboard.press('Enter'); ok(slots(p) == '+2|×3|÷3', 'a card by keyboard: ' + slots(p)); p.keyboard.press('Backspace'); ok(slots(p) == '+2|×3|empty', 'Backspace takes it out: ' + slots(p)); p.keyboard.press('Control+z'); ok(slots(p) == '+2|×3|÷3', 'Ctrl Z'); order = []
        p.focus('[data-do=back]')
        for _ in range(9): p.keyboard.press('Tab'); order.append(p.evaluate("()=>document.activeElement.dataset.do||document.activeElement.tagName"))
        ok(order[:4] == ['INPUT', 'help', 'box', 's0'] and order[6:9] == ['more', 'r0', 'r1'], 'the order: ' + str(order)); nameless = p.evaluate("()=>[...document.querySelectorAll('#app button')].filter(n=>!(n.getAttribute('aria-label')||n.textContent).trim()).length"); ok(nameless == 0, f'{nameless} buttons without a word'); p.keyboard.press('Escape'); ok(p.query_selector('.page'), 'Escape leaves')
    if part('fit'):
        for size in SIZES:
            p = new(size); look = lambda what, scroll=False: [ok(False, f'{size}, {what}: {x}') for x in p.evaluate(FIT, scroll)] or ok(True, '')
            p.evaluate("()=>{const S=TR.app.state;S.seen.hide=0;S.made.draft=null;TR.hide.open()}"); said(p); look('guide'); tap(p, 'k0', 'n3'); look('guide 3'); tap(p, 'main'); look('guide, hidden'); tap(p, 'own')
            for steps, slot in ((LID, 's2'), ([['*', 2], ['to', 24], ['left', 7]], 's1'), ([['only', 5], ['cap', 16], ['least', 12]], 's0'), (DBL + [['left', 4]], 's2'), ([['*', 5], ['*', 5]], 's0')): lay(p, steps); tap(p, slot); look(str(steps)); tap(p, slot); look(str(steps) + ', kinds')
            lay(p, LID, 5, 'The one with a long name'); look('a run for the friend'); tap(p, 'main'); look('hidden', size == 'sidebig'); tap(p, 'shelf'); look('shelf', True); code = p.evaluate("()=>{const c=TR.hide.kept(TR.app.state)[0].code;TR.hide.drop(TR.app.state,c);return c}")
            for right in (True, False): p.evaluate("c=>TR.flow.hidden(c)", code); solve(p, right); look('the friend’s end', size == 'sidebig')
    ok(not errs, 'errors: ' + ' | '.join(errs[:3])); b.close()
print(f'hide screens: {n} checks,', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
