"""Saving: reload, two windows, backup and restore, deleting, saves of every earlier shape, an update while something is open, a sandboxed preview, blocked storage. Uses the stand-in places with --fake."""
import pathlib, sys, json, http.server, threading, functools
from playwright.sync_api import sync_playwright
import fast  # noqa: F401
ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = 0; FAKE = '--fake' in sys.argv
def ok(c, what):
    global bad
    bad += not c; print(('ok   ' if c else 'FAIL ') + what)
html = (ROOT / 'index.html').read_text()
if FAKE: html = html.replace('<script src="js/engine/composer.js">', '<script>globalThis.TR_FAKE_ALL=true</script><script src="tests/fake_places.js"></script><script src="js/engine/composer.js">')
(ROOT / 'save.tmp.html').write_text(html); (ROOT / 'dist').mkdir(exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); BASE = f'http://127.0.0.1:{srv.server_port}/'
FILL = "()=>{const f=TR.flow.screen,i=f.item,P=TR.places[i.place];f.state.guide=null;f.state.work=P.fill(i,i.answer);f.refresh()}"
def one(p):
    p.wait_for_function('()=>TR.flow.screen'); p.evaluate(FILL); p.click('[data-ui=main]'); p.wait_for_function("()=>TR.flow.screen&&TR.flow.screen.state.phase==='right'&&!TR.flow.screen.busy", timeout=15000); p.click('[data-ui=main]'); p.wait_for_timeout(80)
def home(p):
    """From wherever the app has opened to the tab Play: past the pause sheet or the welcome."""
    p.wait_for_selector('.page,.item,.full'); p.wait_for_timeout(60)
    if p.locator('.item').count() and not p.locator('.sheet').count(): p.keyboard.press('Escape')
    p.locator('.sheet [data-act=home]').click() if p.locator('.sheet [data-act=home]').count() else p.keyboard.press('Escape'); p.wait_for_selector('.page')
# plays n rounds without the screens, everything right; then the save is brought into the shape of an earlier build
FAST = """n=>{const S=TR.app.state,C=TR.composer,day=TR.flow.day();S.intro=4;for(const p of['teach','order']){const x=C.place(S,p);x.lit=x.lit||day;x.gauge=x.gauge||1;if(!S.open.includes(p==='teach'?'teach.figures':'order.grids'))C.open(S,p==='teach'?'teach.figures':'order.grids')}S.plan=null;S.now=null;
for(let k=0;k<n;k++){C.start(S,day);while(S.plan.step){const s=S.plan.step;if(s.what==='line'){TR.lines.name(S,s.law,'x',S.round,day);C.left(S,s,null,null,day)}else if(!s.recipe){if(s.what==='lesson')TR.moves.taught(S,s.move,day);C.left(S,s,null,null,day)}else{const it=TR.remake(s.recipe),r={solved:true,first:true,tries:1,skipped:false,ms:30000,help:0};if(s.role==='practice')TR.record.first(S,s,it,true,day);TR.record.left(S,s,it,r,day);C.left(S,s,it,r,day)}C.fill(S,day)}C.finish(S,day)}C.start(S,day);TR.flow.touch();return S.round}"""
SHAPE = {
 'the first test build': "S=>{for(const k of['goal','week','sealed','visitors','climb','climbs','stuck','poolCode','helped','told','active','woke'])delete S[k];delete S.settings.left;delete S.settings.unseen;delete S.draws.visitors;S.draws.coins={};delete S.visit.past;delete S.visit.lesson;S.moves={fits:{step:S.round>3?4:0,n:0,last:[],cue:1}};S.lessons=S.lessons.slice(0,1).map(l=>({move:'fits',round:4,day:l.day,known:false}));const L=S.level;delete L.tries;delete L.off;Object.assign(L,{steps:9,climbing:true,settle:0});S.stamp='old'}",
 'the test page of the second build': "S=>{for(const k of['goal','week','sealed','visitors','climb','climbs','stuck','poolCode','helped','told'])delete S[k];delete S.draws.visitors;delete S.visit.past;S.moves={fits:{step:S.round>3?1:0,n:2,last:[]}};S.now=S.plan&&S.plan.step&&S.plan.step.recipe?{step:S.plan.step,state:null,before:null,mode:'lesson'}:null;S.card={sentence:{kind:'plain',text:'x'},round:S.round,types:[],marks:[1],wrong:0,n:1,hard:false,items:[]};S.tally={lit:[],marks:[],rose:[],second:0,rematch:false,named:null,joined:[],wrong:0,n:0};S.walls=[{recipe:'order.grids~1~idle~4~1',since:1,solved:2}];delete S.level.tries;S.stamp='old'}",
 'the groundwork of the loop': "S=>{delete S.told;for(const k in S.moves)delete S.moves[k].gap;delete S.visit.visitor}"
}
PUT = "c=>new Promise((ok,no)=>{const q=indexedDB.open('tr-save',1);q.onsuccess=()=>{const d=q.result,t=d.transaction('kv','readwrite');t.objectStore('kv').put(c,'core');t.oncomplete=()=>{d.close();ok()};t.onerror=no}})"
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, permissions=['clipboard-read', 'clipboard-write']); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
        p.goto(BASE + 'save.tmp.html'); p.click('[data-ok]'); [one(p) for _ in range(4)]; p.click('[data-ok]'); one(p); st = lambda q: q.evaluate("()=>TR.store.idle().then(()=>({n:TR.app.state.intro,r:TR.app.state.round,i:TR.app.state.plan&&TR.app.state.plan.i,rec:TR.app.state.now&&TR.app.state.now.step.recipe}))")
        a = st(p); p.click('[data-ui=pause]'); p.click('.sheet [data-act=home]'); p.click('[data-go=on]'); one(p); a = st(p); p.wait_for_function('()=>TR.flow.screen'); p.reload(); p.wait_for_selector('.item'); ok(st(p) == a, 'the same state after a reload'); ok(p.locator('.sheet').count() == 1 and 'Paused' in p.inner_text('.sheet h2'), 'closed in the middle of a puzzle: the same puzzle, paused'); home(p); p.evaluate('()=>TR.store.idle()'); p.reload(); p.wait_for_selector('.page'); p.wait_for_timeout(60); ok(p.locator('.sheet').count() == 0, 'closed on Play a moment ago: no welcome'); p.evaluate('()=>{TR.app.state.visit.at-=4e6;TR.app.save();return TR.store.idle()}'); p.reload(); p.wait_for_selector('.sheet'); ok('Join Chimera' in p.inner_text('.sheet'), 'after more than half an hour the welcome is there'); p.click('.sheet .go'); p.wait_for_selector('.item'); ok(st(p)['rec'] == a['rec'], 'and its Play opens the open puzzle'); home(p)
        p2 = c.new_page(); p2.goto(BASE + 'save.tmp.html'); home(p2); p2.click('[data-go=on]'); one(p2); s2 = st(p2); p.bring_to_front(); p.click('[data-go=on]'); p.wait_for_timeout(500)
        ok(p.locator('text=Opened in another window').count() == 1, 'the older window notices'); p.click('.sheet .go'); ok(st(p)['rec'] == s2['rec'] or st(p)['i'] == s2['i'], 'and shows the newest state'); rows = p.evaluate('()=>TR.store.rows().then(r=>r.length)'); p2.close()
        p.click('[data-tab=you]'); p.click('[data-you=copy]'); p.wait_for_timeout(300); text = p.evaluate('()=>navigator.clipboard.readText()'); k = json.loads(text); ok(k['format'] == 'tr-backup' and len(k['rows']) == rows, f'backup holds all {rows} rows'); ok('Mozilla' not in text and 'Europe' not in text, 'a backup holds no browser string and no time zone')
        p.click('[data-you=wipe]'); p.click('.sheet [data-act=yes]'); p.wait_for_selector('.hero'); ok(p.evaluate('()=>TR.store.rows().then(r=>r.length)') == 0, 'everything deleted'); p.click('[data-old]'); p.fill('#bk', text[:200]); ok(p.is_disabled('.sheet [data-act=yes]') and 'cut off' in p.inner_text('#bw'), 'a cut-off backup is refused'); p.fill('#bk', text); p.click('.sheet [data-act=yes]'); p.wait_for_selector('.page'); ok(p.evaluate('()=>TR.store.rows().then(r=>r.length)') == rows and st(p)['n'] == 4, 'the backup is back'); p.reload(); p.wait_for_selector('.page,.item'); ok(st(p)['n'] == 4, 'and stays after a reload'); ok(not errs, f'no errors {errs}')
        for name, f in SHAPE.items():
            for n in (0, 2, 12):
                q = c.new_page(); e3 = []; q.on('pageerror', lambda e: e3.append(str(e))); q.goto(BASE + 'save.tmp.html'); q.wait_for_selector('.page,.item'); core = q.evaluate("([f,n,g])=>{const F=(0,eval)('('+f+')'),G=(0,eval)('('+g+')');const S=TR.app.state;TR.ui.closeSheet();for(const k of Object.keys(S))delete S[k];Object.assign(S,TR.store.fresh(),{stamp:TR.stamp});S.seen.welcome=1;F(n);const c=TR.clone(S);G(c);return c}", [FAST, n, f])
                q.evaluate('()=>TR.store.idle()'); q.evaluate(PUT, core); q.reload(); home(q); q.click('[data-go=on]'); q.wait_for_timeout(300)
                for _ in range(40):
                    if q.evaluate("()=>!!TR.flow.screen&&TR.flow.screen.item.guide===null"): break
                    if q.evaluate('()=>!!TR.flow.screen'): one(q)
                    elif q.locator('.les').count(): break
                    elif q.locator('[data-k2="0"]').count(): q.click('[data-k2="0"]'); q.wait_for_timeout(2000)
                    elif q.locator('[data-name]').count(): q.locator('[data-name]').first.click(); q.click('[data-ok]')
                    elif q.locator('[data-ok]').count(): q.click('[data-ok]')
                    q.wait_for_timeout(80)
                g = q.evaluate("()=>({round:TR.app.state.round,screen:!!TR.flow.screen||!!document.querySelector('.les-ask'),on:TR.app.state.sealed.on,steps:Object.values(TR.app.state.moves).map(m=>m.step),err:TR.playtest.errors})"); ok(g['screen'] and g['round'] == core['round'] and not e3 and not g['err'] and max(g['steps']) < 4, f'{name}, after {n} rounds: opens and goes on {e3[:1]} {g if not g["screen"] else ""}'); q.close()
        # an update while something is open: what is met only once stays, everything else is dealt anew
        q = c.new_page(); q.goto(BASE + 'save.tmp.html'); home(q); q.add_script_tag(path=str(ROOT / 'tests/fake_places.js')); r = q.evaluate("""F=>{TR.fake.sealed();(0,eval)('('+F+')')(12);const S=TR.app.state,M=TR.measure,bad=[],say=(x,w)=>{if(!x)bad.push(w)},renew=f=>{const c=TR.clone(S);f(c);const back=TR.clone(c);TR.flow.renew(c);return[c,back]};S.sealed.on=true;S.sealed.band=1;
          const kind=TR.params.draw.list[0],b=TR.sealed.kinds[kind].bands[1],o=S.sealed.order[kind]=M.order(b,TR.rng(5)),pair={what:'sealed',kind,part:'before',list:[0,1].map(i=>({type:TR.sealed.kinds[kind].type,recipe:b[o[i]].recipe,n:o[i]}))},plain=S.plan.step;
          let[c]=renew(c=>{c.plan.step=pair;c.now={mode:'sealed',step:pair,at:1,state:{x:1}};c.sealed.done[kind]=[{n:o[0],ok:1,part:'before',round:12}]});say(c.now&&c.now.at===1&&c.now.state&&c.plan.step.what==='sealed','an open sealed puzzle stays');
          [c]=renew(c=>{const p=TR.clone(pair);p.list[1].recipe='gone~1~x~1~1';c.plan.step=p;c.now={mode:'sealed',step:p,at:1,state:{}}});say(!c.now&&!c.plan.step&&c.sealed.order[kind][1]!==o[1],'one that is gone: another number takes its place');
          const v=TR.scripted(TR.visitors()[0],'v3');[c]=renew(c=>{c.now={mode:'visitor',id:v.place,at:2,got:[1,0],state:{y:1},step:{what:'visitor',type:v.type,recipe:v.recipe}}});say(c.now&&c.now.got.length===2&&c.now.state&&!c.plan.step,'an open visitor stays, the round behind it is dealt anew');
          [c]=renew(c=>{c.now={mode:'visitor',id:v.place,at:2,got:[1,0],state:{y:1},step:{what:'visitor',type:v.type,recipe:v.place+'~9~zz~1~1'}}});say(c.now&&c.now.got.length===2&&!c.now.state,'a visitor whose puzzle changed goes on at the same number');
          [c]=renew(c=>{c.now={mode:'lesson',move:'fits',at:1,got:[1],step:{type:'order.grids',recipe:'gone~1~x~1~1'},state:{}}});say(c.now&&c.now.move==='fits'&&!c.now.step&&!c.now.state,'a lesson goes on where it was');{const seen=[],f=TR.moves.puzzle,h=document.createElement('div');document.body.append(h);TR.moves.puzzle=()=>null;TR.lessonScreen(h,S,'fits',{save:x=>seen.push(x.at),play:()=>0,state:{at:1,got:[1],step:null,state:null}},()=>0);say(h.querySelector('.les')&&seen[0]==='voice','a lesson of an older build begins with the Voice '+seen);TR.moves.puzzle=f;h.remove()}
          [c]=renew(c=>{c.now={mode:'where',where:{law:'key'},told:true}});say(c.now&&c.now.told,'the end of a round stays');[c]=renew(c=>{c.now={mode:'round',step:plain,state:{}};c.side={stay:{step:plain},climb:{step:plain,i:3}}});say(!c.now&&!c.plan.step&&!c.side.stay&&c.side.climb.i===3,'a puzzle of the round is dealt anew, a rung stays');return bad}""", FAST); ok(not r, f'an update keeps what is met only once {r}'); q.close()
        # a preview: the page inside a sandboxed frame without an origin; storage is blocked there
        one_file = next((ROOT / 'dist').glob('isoline.html')).read_text(); q = c.new_page(); e2 = []; q.on('pageerror', lambda e: e2.append(str(e))); q.goto(BASE + 'LICENSE' if False else 'about:blank'); q.evaluate("h=>{const f=document.createElement('iframe');f.sandbox='allow-scripts';f.style.cssText='width:380px;height:800px';f.srcdoc=h;document.body.append(f)}", one_file); fr = q.frame_locator('iframe'); fr.locator('[data-ok]').click(timeout=15000); q.wait_for_timeout(500); f = q.frames[-1]
        ok(f.evaluate('()=>TR.store.persistent') is False and f.evaluate('()=>!!TR.flow.screen'), 'plays in a sandboxed preview without storage'); f.evaluate("()=>{TR.flow.screen.destroy();TR.app.go('play')}"); ok(fr.locator('text=can’t save here').count() == 1, 'and says that nothing is kept'); ok(not e2, f'no errors in the preview {e2[:2]}'); b.close()
finally: (ROOT / 'save.tmp.html').unlink(); srv.shutdown()
print('save:', 'all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
