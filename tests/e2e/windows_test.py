"""Nothing that was played gets lost: writing that fails, a newer version, two windows, a damaged save, a bad code, the day.
  python3 tests/e2e/windows_test.py [--app FOLDER: another copy of the app] [--only write,newer,windows,damage,codes,day] [--full: every damage, also the ones inside, about 12 minutes]"""
import argparse, functools, http.server, json, pathlib, sys, threading
from playwright.sync_api import sync_playwright
import fast  # noqa: F401
a = argparse.ArgumentParser(); a.add_argument('--app', default=str(pathlib.Path(__file__).resolve().parents[2])); a.add_argument('--only', default='write,newer,windows,damage,codes,day'); a.add_argument('--full', action='store_true'); o = a.parse_args(); ONLY = o.only.split(',')
bad = good = 0
def ok(c, what):
    global bad, good
    if c: good += 1
    else: bad += 1; print('FAIL ' + what, flush=True)
    return c
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=o.app)); threading.Thread(target=srv.serve_forever, daemon=True).start(); BASE = f'http://127.0.0.1:{srv.server_port}/'; URL = BASE + 'index.html'
# a made-up player: n rounds by the engine, no screen
SEED = """([n,name])=>{const S=TR.app.state,C=TR.composer,R=TR.record,r=TR.rng(name),day=TR.flow.day();S.player=name;S.draws.seed=7;
 for(let s;(s=R.intro(S));){const it=TR.remake(s.recipe);R.first(S,s,it,true,day);R.left(S,s,it,{solved:true,first:true,tries:1,ms:2e4},day);S.intro++}
 for(const p of['teach','order']){const x=C.place(S,p);x.lit=x.lit||day;x.gauge=Math.max(1,x.gauge)} C.start(S,day);
 while(S.rounds<n){const s=S.plan.step;if(!s){C.finish(S,day);C.start(S,day);continue}
  if(s.what==='line'){TR.lines.name(S,s.law,'One thing decides',S.round,day);C.left(S,s,null,null,day)}else if(s.what==='lesson'){TR.moves.taught(S,s.move,day);C.left(S,s,null,null,day)}else if(s.what!=='puzzle')C.left(S,s,null,null,day);
  else{const it=TR.remake(s.recipe),k=r()<.72,x={solved:k||r()<.5,first:k,tries:k?1:2,ms:Math.round(3e4+r()*5e4),trap:null};S.seen['c:'+s.type]=1;if(s.role==='practice')x.count=R.first(S,s,it,k,day);TR.store.addRow({round:S.round,type:s.type,recipe:it.recipe,role:s.role,first:k,solved:x.solved});R.left(S,s,it,x,day);C.left(S,s,it,x,day)}
  if(S.plan.i<S.plan.slots.length)C.fill(S,day);else S.plan.step=null}
 S.seen.welcome=1;S.side=null;S.visit.at=Date.now();S.settings.playtest=false;TR.app.apply();TR.app.save();TR.app.go('play');return TR.store.idle().then(()=>S.rounds)}"""
OPEN = "const q=indexedDB.open('tr-save',1);q.onupgradeneeded=()=>{const d=q.result;d.createObjectStore('kv');d.createObjectStore('rows',{keyPath:'id'});d.createObjectStore('events',{keyPath:'id'})};q.onerror=()=>no(String(q.error));q.onsuccess="
DISK = "()=>new Promise((ok,no)=>{" + OPEN + "()=>{const d=q.result,t=d.transaction(['kv','rows']),out={};t.objectStore('kv').get('core').onsuccess=e=>out.core=e.target.result;t.objectStore('rows').getAllKeys().onsuccess=e=>out.rows=e.target.result;t.oncomplete=()=>{d.close();ok(out)}}})"
PUT = "c=>new Promise((ok,no)=>{" + OPEN + "()=>{const d=q.result,t=d.transaction('kv','readwrite');t.objectStore('kv').put(c,'core');t.oncomplete=()=>{d.close();ok(true)};t.onerror=()=>no(String(t.error))}})"
INIT = """window.LATE_TAP=0;window.FAIL=null;window.toasts=[];window.conns=[];
addEventListener('DOMContentLoaded',()=>new MutationObserver(l=>{for(const m of l)for(const n of m.addedNodes)if(n.classList&&n.classList.contains('toast'))window.toasts.push(n.textContent)}).observe(document.body,{childList:true,subtree:true}));
{const open=IDBFactory.prototype.open;IDBFactory.prototype.open=function(...a){const q=open.apply(this,a);q.addEventListener('success',()=>window.conns.push(q.result));return q};
 const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...a){if(window.FAIL==='put-throws')throw new DOMException('The quota has been exceeded.','QuotaExceededError');const r=put.apply(this,a);if(window.FAIL==='commit-abort'){const t=this.transaction;r.addEventListener('success',()=>{try{t.abort()}catch(e){}})}return r}}"""
SAVED = 'Your progress isn’t being saved right now.'
def idle(p): p.evaluate('()=>TR.store.idle()'); p.wait_for_timeout(30)
def body(p): return p.inner_text('body')
def shown(p, sel): return p.evaluate("s=>{const n=document.querySelector(s);return !!n&&getComputedStyle(n).visibility==='visible'&&n.getClientRects().length>0}", sel)
SCREEN = '.page,.item,.full,.hero,.sheet,.les'
def section(name, f):
    if name not in ONLY: return
    try: f()
    except Exception as e: ok(False, f'{name}: stopped: ' + str(e).splitlines()[0][:200])
with sync_playwright() as pw:
    b = pw.chromium.launch()
    def ctx(init='', size=(390, 844), **k): c = b.new_context(viewport={'width': size[0], 'height': size[1]}, reduced_motion='reduce', permissions=['clipboard-read', 'clipboard-write'], **k); c.add_init_script(INIT + init); return c
    def player(c, n=6, name='windows'):
        p = c.new_page(); p.errs = []; p.on('pageerror', lambda e: p.errs.append(str(e)[:200])); p.goto(URL); p.wait_for_selector('[data-ok]'); p.evaluate(SEED, [n, name]); return p

    # ---------- writing fails ----------
    def write():
        for way in ('put-throws', 'commit-abort'):
            for size in ((390, 844), (360, 560), (640, 300)):
                c = ctx(size=size); p = player(c); at = f'{way} {size[0]}: '; before = p.evaluate(DISK); p.evaluate('w=>{window.FAIL=w;window.toasts.length=0}', way)
                p.evaluate("()=>{const S=TR.app.state;S.rounds+=2;TR.store.addRow({id:'mine',round:9,type:'x'});for(let i=0;i<30;i++)TR.app.save()}"); idle(p); p.click('[data-tab=map]'); ok(not shown(p, '.savebar'), at + 'no bar on the map'); p.click('[data-tab=play]')
                ok(shown(p, '.savebar') and SAVED in body(p) and p.locator('.savebar').count() == 1, at + 'one bar on Play'); ok(p.evaluate('()=>TR.store.persistent') is False, at + 'persistent tells the truth'); ok(not p.evaluate('()=>toasts.length'), at + 'no toasts'); ok('This page can’t save here' not in body(p), at + 'and not the other sentence as well')
                ok(p.evaluate("()=>{const a=document.querySelector('.savebar').getBoundingClientRect(),b=document.querySelector('.scroll').getBoundingClientRect(),t=document.querySelector('.savebar button').getBoundingClientRect();return a.bottom<=b.top+1&&a.top>=0&&t.height>=43.5}"), at + 'the bar covers nothing')
                p.click('.savebar button'); p.wait_for_timeout(200); k = json.loads(p.evaluate('()=>navigator.clipboard.readText()')); ok(k['core']['rounds'] == before['core']['rounds'] + 2 and 'mine' in [r['id'] for r in k['rows']] and len(k['rows']) == len(before['rows']) + 1, at + 'the backup holds all of it')
                p.evaluate("()=>{const S=TR.app.state;S.card={round:S.round,types:[],marks:[2,1,0],wrong:1,n:3,hard:false,items:[],notice:null,many:0,sentence:{kind:'plain',text:'One round more. Everything is where you left it.'}};TR.flow.card()}"); p.wait_for_timeout(80)
                ok(shown(p, '.savebar') and p.evaluate("()=>{const a=document.querySelector('.savebar').getBoundingClientRect(),f=document.querySelector('.full').getBoundingClientRect(),g=document.querySelector('.foot').getBoundingClientRect(),i=document.querySelector('.full .in');return a.bottom<=f.top+1&&g.bottom<=innerHeight+1&&(innerHeight<500||i.scrollHeight<=i.clientHeight+1)}"), at + 'on the card, above it, and the card still fits')
                p.screenshot(path=str(pathlib.Path(__file__).resolve().parents[1] / f'out/savebar_{size[0]}.png')) if way == 'put-throws' else None
                p.click('[data-go=on]'); p.wait_for_function("()=>TR.flow.screen||document.querySelector('.les')"); ok(not shown(p, '.savebar'), at + 'never inside a puzzle')
                p.evaluate("()=>{window.FAIL=null;TR.app.go('play')}"); p.wait_for_function("()=>!document.querySelector('.savebar')", timeout=12000); d = p.evaluate(DISK); s = p.evaluate('()=>[TR.app.state.rounds,TR.store.persistent]')
                ok(s[1] is True and d['core']['rounds'] == s[0] and 'mine' in d['rows'], at + 'writing works again: the bar is gone and all is on the disk, without another tap'); p.reload(); p.wait_for_selector(SCREEN); ok(p.evaluate('()=>TR.app.state.rounds') == s[0] and not p.errs, at + f'nothing lost {p.errs[:2]}'); c.close()
        # the connection goes, or the whole database, and the next write opens it anew
        for way in ('closed', 'cleared'):
            c = ctx(); p = player(c)
            if way == 'closed': p.evaluate("()=>{for(const d of conns)try{d.close()}catch(e){}}")
            else: c.new_cdp_session(p).send('Storage.clearDataForOrigin', {'origin': BASE.rstrip('/'), 'storageTypes': 'indexeddb'}); p.wait_for_timeout(200)
            p.evaluate("()=>{TR.app.state.rounds=77;TR.app.save()}"); idle(p); p.wait_for_timeout(100); ok((p.evaluate(DISK)['core'] or {}).get('rounds') == 77 and not p.locator('.savebar').count(), way + ': written over a new connection'); c.close()
        # a write that arrived although it was reported as failed is this window's own, no conflict
        c = ctx(); p = player(c); p.evaluate("()=>{const c=IDBDatabase.prototype.transaction;let k=0;IDBDatabase.prototype.transaction=function(...a){const t=c.apply(this,a);if(a[1]==='readwrite'&&!k++){const f=t.addEventListener;Object.defineProperty(t,'oncomplete',{set(g){f.call(t,'complete',()=>t.onabort&&t.onabort())}})}return t};TR.app.state.rounds=55;TR.app.save()}"); idle(p); p.wait_for_timeout(150)
        ok(p.evaluate(DISK)['core']['rounds'] == 55 and 'another window' not in body(p) and not p.locator('.savebar').count(), 'a write that arrived after all is no other window'); c.close()
    section('write', write)

    # ---------- a newer version ----------
    def newer():
        for where in ('you', 'puzzle', 'start', 'database'):
            c = ctx(); p = player(c); idle(p); core = p.evaluate(DISK)['core']; new = dict(core, v=3, rev=core['rev'] + 5, rounds=99, future={'x': 1})
            if where == 'puzzle': p.click('[data-go=on]'); p.wait_for_function("()=>TR.flow.screen||document.querySelector('.les')")
            if where == 'you': p.click('[data-tab=you]')
            if where == 'database': p.evaluate("()=>new Promise((ok,no)=>{const q=indexedDB.open('tr-save',2);q.onsuccess=()=>{q.result.close();ok()};q.onerror=()=>no(q.error)})")
            else: p.evaluate(PUT, new)
            if where == 'start': p.reload()
            elif where == 'you': p.click('[data-set=sound][data-v="false"]')
            else: p.evaluate('()=>{TR.app.save();TR.store.addRow({id:"late"})}')
            p.wait_for_timeout(400); ok('A newer version has your progress' in body(p) and p.locator('button:visible').count() == 1 and p.inner_text('[data-ok]') == 'Reload', f'newer, {where}: one page, one button')
            p.evaluate("()=>{TR.app.save();TR.app.state.goal=12;TR.app.save();TR.app.go('play')}"); p.wait_for_timeout(200); ok('A newer version has your progress' in body(p), f'newer, {where}: the page stays')
            if where != 'database': d = p.evaluate(DISK); ok(d['core'] == new and 'late' not in d['rows'], f'newer, {where}: its save is untouched')
            if where == 'you': p.evaluate(PUT, core); p.click('[data-ok]'); p.wait_for_timeout(300); p.wait_for_selector('.page,.item'); ok(p.evaluate('()=>TR.app.state.rounds') == core['rounds'], 'the button loads the page anew')
            ok(not p.errs, f'newer, {where}: no errors {p.errs[:2]}'); c.close()
    section('newer', newer)

    # ---------- two windows ----------
    def windows():
        c2 = ctx(); q = player(c2, 3, 'other'); other = q.evaluate('()=>TR.store.backup(TR.app.state)'); c2.close()
        for case in ('deleted', 'another player', 'the same player'):
            c = ctx(); p = player(c); mine = p.evaluate('()=>TR.store.backup(TR.app.state)'); p.evaluate('()=>{for(let i=0;i<40;i++)TR.app.save()}'); idle(p); q = c.new_page(); q.goto(URL); q.wait_for_selector(SCREEN); p.evaluate('()=>{for(let i=0;i<40;i++)TR.app.save()}'); idle(p)
            q.evaluate("()=>{TR.ui.closeSheet();TR.app.go('you')}")
            if case == 'deleted': q.click('[data-you=wipe]'); q.click('.sheet [data-act=yes]'); q.wait_for_selector('.hero')
            else: q.click('[data-you=restore]'); q.fill('#bk', other if case == 'another player' else mine); q.click('.sheet [data-act=yes]'); q.wait_for_selector('.page'); q.wait_for_timeout(100)
            idle(q); d = q.evaluate(DISK); p.bring_to_front(); p.evaluate("()=>{TR.app.state.rounds=500;TR.store.addRow({id:'late'});TR.app.save()}"); p.wait_for_timeout(300); x = p.evaluate(DISK)
            ok(x['core'] == d['core'], case + ': the other window can’t undo it'); ok(('Opened in another window' if case == 'the same player' else 'This window is out of date') in body(p), case + ': and says so')
            if case != 'the same player': ok('late' not in x['rows'] and p.locator('button:visible').count() == 1, case + ': one button, nothing written'); p.click('[data-ok]'); p.wait_for_timeout(300); p.wait_for_selector(SCREEN); ok(p.evaluate('()=>TR.app.state.player') == d['core']['player'], case + ': after Reload it shows what is there')
            q.evaluate("()=>{TR.app.state.rounds=8;TR.app.save()}"); idle(q); q.wait_for_timeout(50); ok(q.evaluate(DISK)['core']['rounds'] == 8 and 'out of date' not in body(q), case + ': the window it was done in goes on'); ok(not p.errs, f'{case}: no errors {p.errs[:2]}'); c.close()
        c = ctx(); p, q = c.new_page(), c.new_page(); [x.goto(URL) for x in (p, q)]; [x.wait_for_selector('[data-ok]') for x in (p, q)]; p.click('[data-ok]'); idle(p); who = p.evaluate(DISK)['core']['player']; q.click('[data-ok]'); q.wait_for_timeout(300); ok(q.evaluate(DISK)['core']['player'] == who and 'out of date' in body(q), 'two new windows: the first one’s player stays'); c.close()
    section('windows', windows)

    # ---------- a damaged save ----------
    def damage():
        c = ctx(); p = player(c, 9); p.click('[data-go=on]'); p.wait_for_function('()=>TR.flow.screen'); p.evaluate("()=>{TR.app.state.visit.at=Date.now()+3e6;TR.app.save()}"); idle(p); core = p.evaluate(DISK)['core']
        def broken(path, v):
            x = whole = json.loads(json.dumps(core))
            for k in path[:-1]: x = x[k]
            x[path[-1]] = v; return whole
        cases = [((k,), v) for k in core for v in (None, 7, 'x', [], {}) if json.dumps(core[k]) != json.dumps(v)]; top = len(cases)
        cases += [((k, n), None) for k, v in core.items() if isinstance(v, dict) for n in v if v[n] is not None]
        def numbers(x, path=()):
            if isinstance(x, bool): return
            if isinstance(x, (int, float)): yield path
            elif isinstance(x, dict):
                for k, v in x.items(): yield from numbers(v, path + (k,))
            elif isinstance(x, list):
                for i, v in enumerate(x[:1]): yield from numbers(v, path + (i,))
        if o.full: cases += [(q, None) for q in numbers(core) if len(q) > 2]
        else: cases = cases[:top:3] + [x for x in cases[:top] if x[0][0] in ('draws', 'places', 'skips', 'moves', 'sealed', 'visitors', 'partner', 'stuck', 'plan', 'seen', 'player', 'v')] + cases[top::9]
        for path, v in cases:
            name = '.'.join(map(str, path)) + ' = ' + json.dumps(v); p.evaluate(PUT, broken(path, v)); p.errs.clear(); p.reload()
            try: p.wait_for_selector(SCREEN, timeout=4000)
            except Exception: ok(False, f'{name}: a blank page {p.errs[:1]}'); continue
            p.wait_for_timeout(30); newv = path == ('v',) and v == 7
            if newv: ok('newer version' in body(p), name + ': taken for a newer version'); continue
            r = p.evaluate('()=>TR.app.state.rounds'); ok(not p.locator('.hero').count() and (path[0] == 'rounds' or r == core['rounds']), f'{name}: the progress is there ({r})')
            try:
                p.evaluate("()=>{TR.ui.closeSheet()}")
                if p.locator('.page').count(): p.click('[data-go=on]', timeout=2000)
                p.wait_for_function("()=>TR.flow.screen||document.querySelector('.full,.les,.sheet')", timeout=3000); go = True
            except Exception: go = False
            if go and p.evaluate("()=>!!TR.flow.screen&&!TR.flow.screen.busy&&TR.flow.screen.state.guide===null"):      # one puzzle to its end: the level, the map and the plan are used
                p.evaluate("()=>{const f=TR.flow.screen,i=f.item;f.state.work=TR.places[i.place].fill(i,i.answer);f.refresh()}"); p.click('[data-ui=main]'); p.wait_for_function("()=>!TR.flow.screen||TR.flow.screen.state.phase==='right'&&!TR.flow.screen.busy", timeout=9000); p.click('[data-ui=main]') if p.locator('[data-ui=main]').count() else None; p.wait_for_timeout(40)
            p.evaluate("()=>{TR.ui.closeSheet();TR.app.go('map');TR.app.go('you');TR.app.go('play')}"); nan = p.evaluate("()=>{const l=[];const w=(x,p)=>{if(typeof x==='number'&&!Number.isFinite(x))l.push(p);else if(x&&typeof x==='object')for(const k in x)w(x[k],p+'.'+k)};w(TR.app.state,'');return l.slice(0,3)}")
            ok(go and not p.errs and not nan, f'{name}: goes on {p.errs[:1]} {nan}')
        print(f'  {len(cases)} damages', flush=True)
        for raw in ('x', [1], {'stamp': 1, 'rev': 9}, 0):
            p.errs.clear(); p.evaluate(PUT, raw); p.reload(); p.wait_for_timeout(500); ok('Your progress can’t be opened' in body(p) and p.locator('.full button:visible').count() == 3 and p.evaluate(DISK)['core'] == raw and not p.errs, f'{raw!r}: the page for a save that can’t be opened, and nothing is written {p.errs[:1]}')
        p.click('[data-ok]'); p.wait_for_timeout(200); ok(json.loads(p.evaluate('()=>navigator.clipboard.readText()'))['core'] == 0, 'Copy my save gives what is there')
        p.click('[data-new]'); p.click('.sheet [data-act=close]'); ok(p.evaluate(DISK)['core'] == 0, 'Start new asks first'); p.evaluate(PUT, {'stamp': 1}); p.reload(); p.wait_for_selector('[data-back]'); text = json.dumps({'format': 'tr-backup', 'v': core['v'], 'core': core, 'rows': [], 'events': []})
        p.click('[data-back]'); p.fill('#bk', text); p.click('.sheet [data-act=yes]'); p.wait_for_selector('.page'); idle(p); ok(p.evaluate(DISK)['core']['rounds'] == core['rounds'], 'a backup brings it back'); p.evaluate(PUT, 'x'); p.reload(); p.wait_for_selector('[data-new]'); p.click('[data-new]'); p.click('.sheet [data-act=yes]'); p.wait_for_selector('.hero'); idle(p); ok(p.evaluate(DISK)['core']['rounds'] == 0, 'Start new starts new')
        # the app can't show it, whatever is wrong: the page comes, and the save stays
        p.evaluate(PUT, core); p.reload(); p.wait_for_selector(SCREEN); idle(p); p.evaluate("()=>{TR.install.notice=()=>{throw new Error('made up')};TR.app.take(TR.clone(TR.app.state));TR.app.save()}"); p.wait_for_timeout(150); d = p.evaluate(DISK)['core']; ok('can’t be opened' in body(p) and d['rounds'] == core['rounds'] and d['player'] == core['player'], 'a save the app can’t show stays on the disk'); c.close()
    section('damage', damage)

    # ---------- codes ----------
    def codes():
        c = ctx(); p = player(c)
        for code in ('sort.strings~1~guarded~13~1', 'teach.figures~1~_constructor~1~0', 'teach.figures~1~_toString~1~0', 'teach.figures~1~___proto__~1~0', 'order.grids~1~_mirror~999~zzzz', 'missing.figures~1~nothing~3~1'):
            p.evaluate("()=>{TR.ui.closeSheet();TR.app.go('play')}"); p.click('[data-go=code]'); p.fill('#cd', code)
            try: p.click('.sheet [data-act=ok]', timeout=5000); p.wait_for_timeout(150); p.evaluate("()=>{if(TR.flow.screen)TR.app.go('play')}"); p.click('[data-tab=map]', timeout=5000); alive = p.locator('.land').count() == 1
            except Exception: alive = False
            if not ok(alive and not p.errs, f'{code}: the page goes on {p.errs[:1]}'): c.close(); c = ctx(); p = player(c)
        c.close(); c = ctx(); p = c.new_page(); p.goto(URL + '#p=sort.strings~1~guarded~13~1'); p.wait_for_selector('[data-ok]')
        try: p.click('[data-ok]', timeout=5000); p.wait_for_function('()=>TR.flow.screen', timeout=5000); idle(p); ok(p.evaluate(DISK)['core'].get('sent') is None, 'a new player with a bad link starts, and the code is out of the save')
        except Exception: ok(False, 'a new player with a bad link is stuck')
        c.close(); c = ctx(); p = player(c); p.errs.clear(); p.evaluate("()=>{TR.app.state.seen.help=1;TR.flow.sent('teach.figures~1~_alone~2~0')}"); p.click('[data-ui=show]'); p.click('[data-ui=show]'); p.wait_for_timeout(80); ok(not p.errs and p.inner_text('.say').strip() == p.evaluate('()=>TR.flow.screen.item.ask'), f'Where? on a fixed puzzle: its own question {p.errs[:1]}')
        p.evaluate("()=>{const x=TR.app.state.side.sent.state;delete x.look;TR.app.save()}"); idle(p); p.reload(); p.wait_for_timeout(300); ok(not p.errs and p.evaluate('()=>!!TR.flow.screen'), f'a save from the old build in that state opens {p.errs[:1]}'); c.close()
    section('codes', codes)

    # ---------- the day ----------
    def day():
        c = ctx(init="{const D=Date,off=()=>+(sessionStorage.off||0),real=D.now.bind(D);window.setNow=iso=>{sessionStorage.off=D.parse(iso)-real()};class F extends D{constructor(...a){if(a.length)super(...a);else super(real()+off())}static now(){return real()+off()}};window.Date=F}", timezone_id='America/Los_Angeles'); p = player(c)
        for t, say in (('2027-01-12T19:00:20Z', 'in 5 hours.'), ('2027-01-12T22:30:00Z', 'in 2 hours.'), ('2027-01-12T23:40:00Z', 'in under an hour.'), ('2027-01-12T00:00:30Z', 'in 24 hours.')):
            p.evaluate("t=>{setNow(t);const S=TR.app.state;S.daily={[TR.daily.number(TR.flow.time())]:{stage:2,signs:[[],[],[]],done:true}};TR.app.go('play')}", t); x = p.inner_text('[data-go=daily]').replace('\n', ' '); ok(x.endswith('Done. The next one comes ' + say), f'{t}: {x}')
        p.evaluate("()=>{setNow('2027-01-12T23:40:00Z');const S=TR.app.state;S.daily={[TR.daily.number(TR.flow.time())]:{stage:2,signs:[[],[],[]],done:true}};setNow('2027-01-13T00:01:00Z');TR.app.go('play')}"); ok('New today' in p.inner_text('[data-go=daily]'), 'the new one is there at 0:00 UTC, whatever the clock on the wall says')
        for size in ((320, 568), (360, 640), (390, 844), (640, 300)):
            p.set_viewport_size({'width': size[0], 'height': size[1]}); p.evaluate("()=>{setNow('2027-01-12T10:00:00Z');const S=TR.app.state;S.settings.text=130;TR.app.apply();S.daily={[TR.daily.number(TR.flow.time())]:{stage:2,signs:[[],[],[]],done:true}};TR.app.go('play')}"); ok(p.evaluate("()=>{const n=document.querySelector('[data-go=daily]');return n.scrollWidth<=n.clientWidth+1&&n.scrollHeight<=n.clientHeight+1&&document.documentElement.scrollWidth<=innerWidth}"), f'the tile holds its text at {size[0]}, 130 %')
        c.close()
    section('day', day); b.close()
srv.shutdown(); print(f'windows: {good} ok, {bad} failed'); sys.exit(1 if bad else 0)
