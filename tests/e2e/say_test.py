"""What the app asks and says around a puzzle, on the real page: "Show it" before a first try, Skip and its three reasons, "Fewer of these?" and the way back under You, every notice of a card, a hill without new ideas, a round whose dots stay, the rating after a lesson closed.
  python3 tests/e2e/say_test.py [--size phone,low,big,side,desk] [--look light,dark] [--shots]     --shots: pictures of every screen in tests/out/say_*.png"""
import argparse, json, pathlib, sys
from playwright.sync_api import sync_playwright
import fast  # noqa: F401
ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = ROOT / 'tests/out'; OUT.mkdir(parents=True, exist_ok=True)
a = argparse.ArgumentParser(); a.add_argument('--size', default='phone,low,side,desk'); a.add_argument('--look', default='light'); a.add_argument('--shots', action='store_true'); o = a.parse_args()
SIZES = {'phone': (390, 844, 100), 'low': (360, 640, 100), 'big': (360, 640, 130), 'side': (640, 360, 100), 'desk': (1366, 768, 100)}; bad = good = 0; now = ''
def ok(c, what):
    global bad, good
    if c: good += 1
    else: bad += 1; print(f'FAIL {now}: {what}', flush=True)
    return c
# a player in the middle of it: no round is played, everything is set
MADE = """()=>{const S=TR.app.state,C=TR.composer,L=TR.level,day=TR.flow.day();Object.assign(S,{player:'say',intro:4,round:60,rounds:60,puzzles:240,goal:null,created:new Date(Date.now()-60*864e5).toISOString()});S.draws.seed=5;S.sealed.on=false;S.seen.welcome=1;S.seen.help=1;S.settings.playtest=false;L.renew(S);S.level.tries=null;S.level.G=-0.6;if(S.level.guess)Object.assign(S.level,{v:0.2,tries:0,wait:0,run:12,guess:TR.params.level.slips.map(x=>[x[0],-0.6,0.2])});delete S.level.low;delete S.level.care;
 for(const m of TR.params.moves.order){TR.moves.taught(S,m,day-40);S.moves[m].step=3}S.lessons=S.lessons.map(l=>Object.assign(l,{round:5}));S.visit=Object.assign(S.visit,{at:Date.now(),rounds:1,n:20,lesson:false});S.caseDay={day,n:2};
 for(const t of['teach.figures','order.grids','probe.machines','missing.figures','last','truth','impossible','crates','unspoken','code','kinds','who']){C.open(S,t);const p=C.place(S,TR.type(t).place);p.n=12;p.gauge=5;p.lit=day-30;S.seen['c:'+t]=1}S.born={};for(const v of S.draws.visitors)S.visitors.done[v]={round:20,marks:[1,1,1,1,0,0,0,0],played:8,of:8,knew:false,stopped:false};
 S.wall=null;S.plan=null;S.now=null;S.card=null;C.start(S,day);TR.app.apply();TR.app.save();TR.app.go('play');return TR.store.idle().then(()=>true)}"""
# puts one puzzle of a type into the open round and opens it. want: 'trap' one with a quick answer
OPEN = """([type,role,more])=>{const S=TR.app.state,F=TR.flow,p=TR.placeOf(type);let it=null;for(const i of TR.trained(p.id))for(const lv of i.lv)for(let s=1;s<6&&!it;s++){const x=TR.make(type,i.id,lv,s);if(x&&x.trap&&(p.id==='impossible'||!(x.law&&!x.law.open))&&TR.helps[p.id])it=x}if(!it)return null;for(const g of TR.composer.guides(S,type,it.idea,it))S.seen[g[1]]=1;S.now=null;S.side=null;S.plan.step=Object.assign({what:'puzzle',type,recipe:it.recipe,role:role||'practice',slot:'second',p:.75},more||{});TR.app.go('play');F.on();return it.recipe}"""
CARD = "([no,s])=>{const S=TR.app.state;S.now=null;S.card={sentence:s||{kind:'gauge',place:'last',text:'You got higher in Last move.'},round:S.round,types:[],marks:[2,1,'skip',2,0],wrong:1,n:4,hard:false,items:[],notice:no,asked:true};TR.flow.card()}"
FITS = "()=>{const f=document.querySelector('.full'),i=f&&f.querySelector('.in');return{over:i?i.scrollHeight-i.clientHeight:0,wide:document.documentElement.scrollWidth-innerWidth,low:[...document.querySelectorAll('.full button,.full a.link,.sheet button')].filter(n=>{const r=n.getBoundingClientRect();return r.width&&(r.height<43.5&&n.closest('.foot,.sheet')||r.right>innerWidth+1||r.bottom>innerHeight+1&&n.closest('.foot'))}).map(n=>n.textContent.trim().slice(0,30)+' '+Math.round(n.getBoundingClientRect().height)),cut:[...document.querySelectorAll('.btn,.word span')].filter(n=>n.scrollWidth>n.clientWidth+2&&getComputedStyle(n).display!=='inline').map(n=>n.textContent.trim().slice(0,30)),sheet:(n=>n?n.scrollHeight-n.clientHeight:0)(document.querySelector('.sheet'))}}"
def fits(p, what, scroll=0): r = p.evaluate(FITS); ok(r['over'] <= 1 and r['wide'] <= 1 and not r['low'] and not r['cut'] and r['sheet'] <= scroll + 1, f'{what} fits: {r}')
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for size in o.size.split(','):
        for look in o.look.split(','):
            now = f'{size} {look}'; w, h, text = SIZES[size]; c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 700 else 1, has_touch=w < 700, color_scheme=look, reduced_motion='reduce'); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            p.goto(f'file://{ROOT}/index.html'); p.wait_for_selector('[data-ok]'); p.evaluate(MADE); p.evaluate(f"()=>{{TR.app.state.settings.text={text};TR.app.apply()}}"); n = [0]
            def shot(name):
                n[0] += 1
                if o.shots: p.wait_for_timeout(320); p.screenshot(path=str(OUT / f'say_{size}_{look}_{n[0]:02d}_{name}.png'))
            S = lambda e: p.evaluate('()=>{const S=TR.app.state;return ' + e + '}'); skip = lambda: p.click('[data-ui=skip]'); sheet = lambda: p.locator('.sheet').count() > 0

            # ---------- "Show it" before the first try, in places where it did nothing ----------
            for t in ('teach.figures', 'impossible', 'order.grids', 'crates', 'unspoken') if size == 'phone' else ('teach.figures',):
                r = p.evaluate(OPEN, [t]); ok(r, f'{t}: a puzzle with a quick answer'); before = S('S.puzzles')
                for _ in range(3): p.click('[data-ui=show]')
                ok('The whole rule?' in p.inner_text('.sheet'), f'{t}: the third step asks'); p.click('.sheet [data-act=tell]'); p.wait_for_function("()=>TR.flow.screen&&TR.flow.screen.state.phase==='told'&&!TR.flow.screen.busy", timeout=20000); ok(S('S.puzzles') == before + 1, f'{t}: it counts as a miss'); p.click('[data-ui=main]'); p.wait_for_timeout(60)
            ok(not errs, f'“Show it”: no errors {errs[:2]}')

            # ---------- Skip: one tap, one reason ----------
            p.evaluate(OPEN, ['last']); here = p.evaluate('()=>TR.flow.screen.item.recipe'); skip(); ok(p.inner_text('.sheet h2') == 'Why skip it?' and p.locator('.sheet button').all_inner_texts() == ['Too easy', 'Too hard', 'Not now'], 'three reasons'); fits(p, 'the reasons'); shot('skip')
            p.keyboard.press('Escape'); ok(not sheet() and p.evaluate('()=>TR.flow.screen.item.recipe') == here, 'Escape goes back to the puzzle'); skip(); p.mouse.click(5, 5); ok(not sheet() and p.evaluate('()=>TR.flow.screen&&TR.flow.screen.item.recipe') == here, 'so does a tap beside it')
            for k, why in enumerate(('easy', 'hard', 'later')):
                p.evaluate(OPEN, ['last']); m = S('S.more'); skip(); p.click(f'.sheet [data-act={why}]'); p.wait_for_timeout(60); ok(not sheet() and S('S.more') == m + 1, f'{why}: gone at once'); row = p.evaluate("()=>TR.store.idle().then(()=>TR.store.rows()).then(l=>l.filter(r=>r.skipped).slice(-1)[0].why)"); ok(row in ('easy', 'hard', 'later'), f'the log knows why: {row}')
            ok(S('S.rematch.length') == p.evaluate("()=>TR.app.state.rematch.filter(x=>x.type!=='last').length"), 'nothing skipped waits on the shelf')
            p.evaluate(OPEN, ['last']); p.evaluate("()=>{const f=TR.flow.screen,i=f.item;f.state.work=TR.places[i.place].fill(i,i.trap.answer);f.refresh()}"); p.click('[data-ui=main]') if p.evaluate("()=>TR.flow.screen.state.phase==='answer'") else None; p.wait_for_function("()=>!TR.flow.screen.busy&&TR.flow.screen.state.phase==='broke'", timeout=20000); p.click('[data-ui=main]'); skip(); p.wait_for_timeout(60); ok(not sheet(), 'after a first try Skip goes on without a question')
            p.evaluate("()=>{const S=TR.app.state,i=TR.trained('objection')[0],it=TR.make('objection',i.id,1,3);S.now=null;S.plan.step={what:'puzzle',type:'objection',recipe:it.recipe,role:'case',slot:'case',p:null};TR.app.go('play');TR.flow.on()}"); skip(); p.wait_for_timeout(60); ok(not sheet(), 'an everyday case is skipped without a question')

            # ---------- "Fewer of these?" and the way back ----------
            p.evaluate("()=>{TR.app.state.skips={code:2}}"); p.evaluate(OPEN, ['code']); skip(); p.click('.sheet [data-act=later]'); p.wait_for_selector('.sheet'); ok('Three times you said “Not now” to Crack the lock.' in p.inner_text('.sheet').replace('\n', ' '), 'the third time to the same kind it asks: ' + p.inner_text('.sheet')); fits(p, 'Fewer of these?'); shot('fewer'); p.click('.sheet [data-act=yes]'); ok(S("TR.composer.fewer(S,'code')&&!TR.composer.fewer(S,'probe.machines')"), 'fewer of this one')
            p.evaluate("()=>{const S=TR.app.state;S.now=null;TR.app.go('you')}"); less = p.locator('.opt.less'); ok(less.count() == 1 and 'You asked for fewer of Crack the lock' in less.inner_text(), 'You says so'); less.scroll_into_view_if_needed(); q = p.evaluate("()=>{const b=document.querySelector('.opt.less .btn').getBoundingClientRect();return[b.height,b.right<=innerWidth]}"); ok(q[0] >= 44 and q[1], f'its button {q}'); shot('you'); p.evaluate("()=>{TR.app.state.fewer={4:true};TR.app.go('you')}"); ok('Probe the box and Crack the lock' in less.inner_text(), 'an older save: the kinds it stands for: ' + less.inner_text()); less.scroll_into_view_if_needed(); shot('you_old'); p.click('.opt.less .btn'); ok(less.count() == 0 and S('Object.keys(S.fewer).length') == 0 and 'as usual' in p.inner_text('.toast'), 'one tap takes it back')

            # ---------- a rematch that is skipped ----------
            p.evaluate("()=>{const S=TR.app.state;S.side=null;S.now=null;S.rematch=[{type:'last',idea:TR.trained('last').find(i=>!i.law).id,level:3,round:20,day:1}];TR.app.go('play');TR.flow.rematch(0)}"); skip(); p.click('.sheet [data-act=later]'); p.wait_for_selector('.hill-view'); ok('Off the shelf.' in p.inner_text('.full h1') and 'later round' not in p.inner_text('.full') and S('S.rematch.length') == 0, 'it leaves the shelf, and the page says so'); fits(p, 'off the shelf'); shot('shelf'); p.click('[data-ok]')

            # ---------- every notice, on a card that has something of its own to say ----------
            MOVE = 'fits'; N = {'still_quick': {'what': 'still', 'up': False, 'why': 'quick', 'move': MOVE}, 'still_easy': {'what': 'still', 'up': False, 'why': 'easy'}, 'still_same': {'what': 'still', 'up': False, 'why': 'same'}, 'still_none': {'what': 'still', 'up': False, 'why': 'none'}, 'still_up': {'what': 'still', 'up': True, 'by': 1, 'from': 28},
                                'stuck': {'what': 'stuck', 'end': False, 'kind': 4, 'place': 'code', 'change': 'lower', 'move': None, 'before': [4, 13]}, 'stuck_cue': {'what': 'stuck', 'end': False, 'kind': 4, 'place': 'code', 'change': 'cue', 'move': MOVE, 'before': [4, 13]}, 'stuck_stays': {'what': 'stuck', 'end': True, 'stays': True, 'kind': 4, 'place': 'code', 'change': 'lower', 'move': None, 'before': [4, 13], 'after': [5, 8]}, 'stuck_up': {'what': 'stuck', 'end': True, 'stays': False, 'kind': 4, 'place': 'code', 'change': 'lower', 'move': None, 'before': [4, 13], 'after': [8, 8]}, 'dry': {'what': 'dry', 'place': 'code'}, 'harder': {'what': 'harder'}}
            said = {}
            for k, x in N.items(): p.evaluate(CARD, [x, None]); said[k] = p.inner_text('.word>span'); fits(p, k); shot('card_' + k)
            ok(all(len(v.split()) <= 34 and len([q for q in v.replace('?”', '”').replace('? ', ' ').split('. ') if q]) <= 3 for v in said.values()), 'short: ' + json.dumps({k: len(v.split()) for k, v in said.items()}))
            if size == 'phone' and look == 'light': print(json.dumps(said, ensure_ascii=False, indent=1))

            # ---------- a hill that has nothing new at this height: asked at that moment, not remembered ----------
            p.evaluate("()=>{const S=TR.app.state,m=S.places.last.met={};for(const i of TR.trained('last'))m[i.id]={n:3,won:3,at:0};S.now=null;S.card=null;TR.app.go('map')}"); tap = "()=>document.querySelector('[data-place=last]').dispatchEvent(new MouseEvent('click',{bubbles:true}))"; p.evaluate(tap); ok('every idea near your height' in p.inner_text('.sheet'), 'a hill without a new idea says so'); shot('hill'); p.keyboard.press('Escape'); p.evaluate("()=>{const S=TR.app.state;S.places.last.met={}}"); p.evaluate(tap); ok('every idea' not in p.inner_text('.sheet'), 'with new ideas the word is gone'); p.keyboard.press('Escape')

            # ---------- the question about a line ----------
            p.evaluate("()=>{const S=TR.app.state,l=TR.lines.of(S,'key');l.found={order:{round:1,recipe:TR.scripted('order.grids','lamp').recipe},probe:{round:1,recipe:TR.scripted('probe.machines','lamp').recipe},missing:{round:2,recipe:TR.scripted('missing.figures','full').recipe}};l.dotted=1;l.named=null;S.now=null;S.plan.step={what:'line',law:'key'};TR.app.go('play');TR.flow.on()}"); p.wait_for_selector('[data-k2]'); ok(p.inner_text('.full h1') == 'One thought runs through all three. Which?', 'the question says what is true'); fits(p, 'the question about a line') if size not in ('side', 'big') else None      # there it scrolls, with the last sentence peeking in
            shot('line')

            # ---------- the app is closed on the rating after a lesson ----------
            p.evaluate("()=>{const S=TR.app.state;S.settings.playtest=true;S.now=null;S.card=null;S.plan=null;TR.composer.start(S,TR.flow.day());S.plan.i=1;S.plan.step={what:'lesson',move:'fits'};TR.lessonScreen=(r,S,m,o,done)=>done();TR.app.go('play');TR.flow.on()}"); p.wait_for_selector('.sheet .taps'); p.evaluate('()=>TR.store.idle()'); p.reload(); p.wait_for_selector('.page,.item,.full'); p.wait_for_timeout(100); p.evaluate("()=>{TR.ui.closeSheet();TR.app.go('play')}"); ok(p.locator('.peek>div').inner_html() != '', 'Play shows what comes next')
            ok(not errs, 'no errors on the page: ' + ' | '.join(errs[:3])); c.close()
    b.close()
print(f'say: {good} ok, {bad} failed'); sys.exit(1 if bad else 0)
