"""Climb from the tile to the card, the goal, the fog, what opens later, You, the test tools and the report, on the real page with real puzzles.
  python3 tests/e2e/tabs_test.py [--size phone,small,big,side,desk] [--look light|dark] [--week]     --week: pictures of the fifteen puzzles of this week's ladder in tests/out/"""
import argparse, pathlib, sys, json
from playwright.sync_api import sync_playwright
import fast  # noqa: F401
ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = ROOT / 'tests/out'; OUT.mkdir(parents=True, exist_ok=True)
a = argparse.ArgumentParser(); a.add_argument('--size', default='phone,small,big,side,desk'); a.add_argument('--look', default='light'); a.add_argument('--week', action='store_true'); o = a.parse_args()
SIZES = {'phone': (390, 844, 100), 'small': (360, 560, 100), 'big': (360, 640, 130), 'side': (640, 300, 100), 'desk': (1366, 768, 100)}; bad = 0; good = 0; now = ''
def ok(c, what):
    global bad, good
    if c: good += 1
    else: bad += 1; print(f'FAIL {now}: {what}')
    return c
# a made-up player: rounds played by the engine, no screen
SEED = """n=>{const S=TR.app.state,C=TR.composer,R=TR.record,r=TR.rng('tabs'),day=TR.flow.day();S.player='tabs';S.draws.seed=7;let t=Date.now()-n*4e5;
 for(let s;(s=R.intro(S));){const it=TR.remake(s.recipe);R.first(S,s,it,true,day);R.left(S,s,it,{solved:true,first:true,tries:1,ms:2e4},day);S.intro++}
 for(const p of['teach','order']){const x=C.place(S,p);x.lit=x.lit||day;x.gauge=Math.max(1,x.gauge)} C.start(S,day);
 while(S.rounds<n){const s=S.plan.step;if(!s){C.finish(S,day);C.start(S,day);continue}
  if(s.what==='line'){TR.lines.name(S,s.law,'One thing decides',S.round,day);C.left(S,s,null,null,day)}else if(s.what==='lesson'){TR.moves.taught(S,s.move,day);C.left(S,s,null,null,day)}else if(s.what!=='puzzle')C.left(S,s,null,null,day);
  else{const it=TR.remake(s.recipe),k=r()<.72,x={solved:k||r()<.5,first:k,tries:k?1:2,ms:Math.round(3e4+r()*5e4),trap:null};S.seen['c:'+s.type]=1;t+=x.ms+12000;if(s.role==='practice')x.count=R.first(S,s,it,k,day);
   TR.store.addRow({round:S.round,type:s.type,recipe:it.recipe,level:it.level,role:s.role,first:k,solved:x.solved,ms:x.ms,t:new Date(t).toISOString()});R.left(S,s,it,x,day);C.left(S,s,it,x,day)}
  if(S.plan.i<S.plan.slots.length)C.fill(S,day);else S.plan.step=null}
 S.seen.welcome=1;S.side=null;TR.app.save();return TR.store.idle().then(()=>TR.climb.kinds(S))}"""
STILL = "()=>{const S=TR.app.state;return JSON.stringify([S.level,S.places,S.rematch,S.lines,S.puzzles,S.rounds,S.round,S.moves,S.week])}"
KEEP = "()=>{const S=TR.app.state;return JSON.stringify([S.level,S.places,S.rematch,S.lines,S.puzzles,S.rounds,S.round,S.moves,S.week,S.lessons,S.sealed,S.visitors.now,S.climbs,S.climb,S.plan,S.now])}"
WIDE = "()=>document.documentElement.scrollWidth>innerWidth+1||[...document.querySelectorAll('.scroll>*,.full .in>*,.climb-txt>*')].some(n=>n.getBoundingClientRect().right>innerWidth+1)"
OVER = "()=>{const k=[...document.querySelectorAll('.scroll>*')].map(n=>n.getBoundingClientRect());return k.some((r,i)=>i&&r.top<k[i-1].bottom-1)}"
SMALL = "()=>[...document.querySelectorAll('.scroll button,.full button,.sheet button')].filter(n=>{if(n.closest('.peek'))return false;const r=n.getBoundingClientRect();return r.width&&(r.height<43.5||r.width<36)}).map(n=>n.textContent.trim().slice(0,24)+' '+Math.round(n.getBoundingClientRect().width)+'x'+Math.round(n.getBoundingClientRect().height))"
CUT = "()=>[...document.querySelectorAll('.btn,.tile,.card-btn,.seg button,.guest')].filter(n=>n.scrollWidth>n.clientWidth+2||n.scrollHeight>n.clientHeight+3).map(n=>n.textContent.trim().slice(0,30))"
def look(p, what, fits=True):
    ok(not p.evaluate(WIDE), what + ': wider than the screen'); ok(not p.evaluate(OVER), what + ': something overlaps'); x = p.evaluate(SMALL); ok(not x, f'{what}: too small to tap {x[:4]}'); x = p.evaluate(CUT); ok(not x, f'{what}: text is cut {x[:4]}')
    if fits: s = p.evaluate("()=>{const i=document.querySelector('.full .in');return i?i.scrollHeight-i.clientHeight:0}"); ok(s <= 1, f'{what}: scrolls by {s}')
def reload(p):
    p.evaluate('()=>TR.store.idle()'); p.reload(); p.wait_for_selector('.page,.item,.full'); p.wait_for_timeout(80); ok(not p.locator('.sheet').count() or 'Paused' in p.inner_text('.sheet h2'), 'back at once: no welcome'); p.locator('.sheet [data-act=home]').click() if p.locator('.sheet [data-act=home]').count() else p.evaluate("()=>{TR.ui.closeSheet();TR.app.go('play')}"); p.wait_for_timeout(60)
def rung(p, right, skip=False, keys=False):
    """One rung on the screen: the guided puzzle first if there is one. Returns its recipe."""
    p.wait_for_function('()=>TR.flow.screen'); 
    if p.evaluate("()=>TR.flow.screen.item.recipe.includes('_controls')"):
        p.evaluate("()=>{const f=TR.flow.screen,i=f.item;f.state.guide=null;f.state.work=TR.places[i.place].fill(i,i.answer);f.refresh()}"); p.click('[data-ui=main]'); p.wait_for_function("()=>TR.flow.screen.state.phase==='right'&&!TR.flow.screen.busy", timeout=20000); p.click('[data-ui=main]'); p.wait_for_function("()=>TR.flow.screen&&!TR.flow.screen.item.recipe.includes('_controls')")
    r = p.evaluate('()=>TR.flow.screen.item.recipe'); ok(p.locator('[data-ui=show]').is_hidden(), 'no Show me in a Climb')
    if skip: p.click('[data-ui=skip]'); return r
    if right is None: return r
    p.evaluate("m=>{const f=TR.flow.screen,i=f.item,P=TR.places[i.place];f.state.work=P.fill(i,m?i.answer:i.trap?i.trap.answer:i.answer);f.refresh()}", right)
    p.keyboard.press('Enter') if keys else p.click('[data-ui=main]'); p.wait_for_function("()=>TR.flow.screen&&!TR.flow.screen.busy&&['right','closed'].includes(TR.flow.screen.state.phase)", timeout=25000)
    ok(p.evaluate("()=>TR.flow.screen.state.phase") == ('right' if right else 'closed'), f'the verdict of {r}'); return r
def nxt(p, keys=False): p.keyboard.press('Enter') if keys else p.click('[data-ui=main]'); p.wait_for_timeout(60)
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for size in o.size.split(','):
        now = size; w, h, t = SIZES[size]; c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 700 else 1, color_scheme=o.look, has_touch=w < 700, reduced_motion='reduce', permissions=['clipboard-read', 'clipboard-write']); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        p.goto(f'file://{ROOT}/index.html'); p.wait_for_selector('[data-ok]'); kinds = p.evaluate(f'({SEED})(14)'); ok(kinds >= 7, f'{kinds} kinds after 14 rounds'); p.evaluate(f"()=>{{TR.app.state.settings.text={t};TR.app.apply();TR.app.go('play')}}"); keys = size == 'desk'
        shot = lambda n: p.screenshot(path=str(OUT / f'tabs_{n}_{size}_{o.look}.png'))

        # ---------- Climb ----------
        p.evaluate('()=>TR.flow.touch()'); still = p.evaluate(STILL); look(p, 'Play'); ok('New this week' in p.inner_text('[data-go=climb]'), 'the tile'); p.focus('[data-go=climb]') if keys else None; p.keyboard.press('Enter') if keys else p.click('[data-go=climb]'); p.wait_for_selector('.climb'); look(p, 'the first page'); shot('climb_start')
        p.click('[data-climb=home]'); ok(p.locator('.tabs').count() == 1, 'Not now goes back'); p.click('[data-go=climb]'); p.wait_for_selector('.climb'); p.keyboard.press('Enter') if keys else p.click('[data-ok]'); seen = []
        for k in range(20):
            if p.locator('.climb-card').count(): break
            if p.locator('.climb').count():
                look(p, f'the page before rung {k}'); 
                if len(seen) == 4: reload(p); ok(f'Go on: {len(seen) + 1} of 15' in p.inner_text('[data-go=climb]'), 'the tile says where'); p.click('[data-go=climb]'); p.wait_for_selector('.climb'); shot('climb_slip')
                p.keyboard.press('Enter') if keys else p.click('[data-ok]'); continue
            i = len(seen); r = rung(p, None if i in (1, 3) else i != 12, keys=keys)
            if o.week: p.wait_for_timeout(150); 
            if i == 1:      # closed and opened in the middle of a rung, before and after the answer
                reload(p); p.click('[data-go=climb]'); ok(rung(p, None) == r, 'the same rung after a reload'); rung(p, True); reload(p); p.click('[data-go=climb]'); p.wait_for_function('()=>TR.flow.screen'); ok(p.evaluate("()=>TR.flow.screen.state.phase") == 'right' and p.evaluate('()=>TR.app.state.climb.marks.length') == 2, 'the verdict stands after a reload, and it counted once'); nxt(p)
            elif i == 3: p.click('[data-ui=skip]'); p.wait_for_timeout(60)
            else: ok('of 15' in p.inner_text('.ihead'), 'the header counts the rungs'); nxt(p, keys)
            seen.append(r)
        ok(p.locator('.climb-card').count() == 1 and len(seen) == 13, f'the second miss ends it after {len(seen)} rungs'); ok(seen == p.evaluate('()=>TR.climb.list(TR.app.state.climb.week).slice(0,13)'), 'the rungs are those of the week'); ok(p.locator('.climb-one').count() == 3 and 'solved' in p.inner_text('.climb-key'), 'the signs are explained'); look(p, 'the card'); shot('climb_card'); ok(p.evaluate(STILL) == still, 'a Climb moves nothing')
        p.click('[data-go=share-climb]'); p.wait_for_timeout(150); x = p.evaluate('()=>navigator.clipboard.readText()'); ok('11 of 15 · stopped by' in x and 'discord.gg/chmr' in x, 'the text is copied: ' + x[:60]); d = p.evaluate("()=>{const c=TR.climb.picture(TR.app.state);return [c.width,c.height,c.toDataURL().length]}"); ok(d[0] == 1200 and d[2] > 40000, f'the picture is drawn {d}')
        if not w < 700: p.click('[data-climb=picture]'); p.wait_for_timeout(500); ok(p.locator('.toast').count() == 1, 'the picture is given out')
        reload(p); ok('11 of 15' in p.inner_text('[data-go=climb]'), 'the tile keeps the result'); p.click('[data-go=climb]'); p.wait_for_selector('.climb-card'); p.click('[data-ok]'); p.wait_for_selector('.sheet .taps'); look(p, 'the rating'); p.locator('.sheet [data-q=fun][data-n="5"]').click(); p.click('.sheet [data-act=ok]'); p.wait_for_selector('.tabs'); p.click('[data-go=climb]'); p.wait_for_selector('.climb-card'); p.click('[data-ok]'); p.wait_for_timeout(80); ok(p.locator('.sheet').count() == 0, 'it asks once')
        p.evaluate("()=>{const S=TR.app.state;S.dayShift=(S.dayShift||0)+7;TR.app.go('play')}"); ok('New this week' in p.inner_text('[data-go=climb]'), 'next Monday there is a new one'); p.evaluate("()=>{const S=TR.app.state;S.dayShift=0;TR.app.save();TR.app.go('play')}")

        # ---------- the goal, You ----------
        p.click('[data-tab=you]'); look(p, 'You'); p.click('[data-goal="12"]'); p.wait_for_timeout(150); ok(p.locator('.ticks i').count() == 12, 'twelve ticks'); ok(p.locator('.ticks i.on').count() == min(12, p.evaluate('()=>TR.measure.rounds(TR.app.state,TR.flow.day())')), 'the ticks are this week’s rounds'); ok(p.inner_text('[data-len]').startswith('about'), 'the hours'); shot('you'); reload(p); p.click('[data-tab=you]'); ok(p.get_attribute('[data-goal="12"]', 'aria-pressed') == 'true', 'the goal is kept')
        p.click('[data-set=left][data-v=true]'); p.click('[data-tab=play]'); p.click('[data-go=on]'); p.wait_for_timeout(200)
        if p.evaluate('()=>!!TR.flow.screen'): ok(p.locator('.item.left').count() == 1, 'the main button is on the left'); p.click('[data-ui=pause]'); p.click('.sheet [data-act=home]')
        else: p.evaluate("()=>TR.app.go('play')")
        p.click('[data-tab=you]'); p.click('[data-set=left][data-v=false]'); p.click('[data-set=unseen][data-v=true]'); ok(p.evaluate('()=>TR.app.state.settings.unseen') is True, 'without sight'); p.click('[data-set=unseen][data-v=false]')
        p.evaluate("()=>{const S=TR.app.state;S.visitors.done.vpuppet={round:9,marks:[1,0,1,1],played:4,of:8,knew:false,stopped:true};TR.app.save();TR.app.go('you')}"); ok('3 of 8' in p.inner_text('.guest'), 'the guest and the count'); look(p, 'You with a guest'); p.click('.guest'); p.wait_for_selector('.visitor-count'); p.locator('[data-v=out]').wait_for(); p.wait_for_timeout(400); p.click('[data-v=out]'); p.wait_for_selector('.guest'); ok(True, 'and back')
        p.click('[data-you=pool]'); p.wait_for_selector('.sheet'); ok(p.is_disabled('.sheet [data-act=file]'), 'first the question'); p.click('.sheet [data-act=ai][data-v="0"]'); p.wait_for_timeout(150); f = p.evaluate("()=>[document.querySelector('#pt').value,document.querySelector('.sheet [data-act=file]').disabled]"); ok(bool(f[0]) != f[1], 'the file only with its text in sight'); p.evaluate("()=>{TR.pool.make0=TR.pool.make;TR.pool.make=(S,r,e,o)=>'a test file\\nhelp: '+o.ai}"); p.click('.sheet [data-act=ai][data-v="1"]'); p.wait_for_timeout(150); ok(p.input_value('#pt') == 'a test file\nhelp: true' and p.is_enabled('.sheet [data-act=file]') and p.locator('.sheet a').count() == 1, 'the whole text stands there first, with the link'); p.evaluate('()=>{TR.pool.make=TR.pool.make0}'); look(p, 'the pool page'); p.keyboard.press('Escape')

        # ---------- the map ----------
        p.click('[data-tab=map]'); look(p, 'Map'); shot('map'); y = p.evaluate("()=>{const r=document.querySelector('.fog rect').getBoundingClientRect(),s=document.querySelector('.scroll');for(let q=0;q<900;q+=9){const x=r.left+20+q%Math.max(1,r.width-40),y=Math.max(r.top,0)+20+(q*7)%Math.max(1,innerHeight-160);const n=document.elementFromPoint(x,y);if(n&&n.closest('.fog'))return[x,y]}return null}")
        if ok(y, 'there is fog to tap'): p.mouse.click(*y); p.wait_for_selector('.sheet'); look(p, 'the fog asks', False); p.click('.sheet [data-act=close]'); ok(p.evaluate('()=>!TR.flow.screen'), 'Not now stays on the map')
        n0 = p.evaluate('()=>TR.app.state.open.length'); p.focus('button[data-fog]'); p.keyboard.press('Enter'); p.wait_for_selector('.sheet'); p.keyboard.press('Enter'); p.wait_for_function('()=>TR.flow.screen'); ok(p.evaluate('()=>TR.app.state.open.length') == n0 + 1, 'a new kind opens, by keyboard'); p.click('[data-ui=pause]'); p.click('.sheet [data-act=home]')
        p.evaluate("()=>{for(const t of TR.registry)if(!t.case)TR.app.state.open.includes(t.id)||TR.app.state.open.push(t.id);TR.app.go('map')}"); ok(p.locator('[data-fog]').count() == 0, 'no fog when everything was met'); reload(p)
        # what opens later: the draw is off in test builds, so it is switched on by hand, with stand-ins as long as data/sealed.js isn't there
        p.add_script_tag(path=str(ROOT / 'tests/fake_places.js')); n = p.evaluate("()=>{TR.fake.sealed();const S=TR.app.state;S.sealed.on=true;S.open=S.open.filter(t=>!TR.params.draw.list.includes(TR.type(t).kind));for(const k of['truth','last','lineup','who'])0;S.places.enough=S.places.enough||{n:3,hist:[],held:0,gauge:2,met:{},lit:1,skips:0};S.places.enough.lit=1;TR.app.go('map');return TR.params.draw.list.filter(k=>TR.measure.closed(S,k)).length}"); ok(n >= 3 and p.locator('g[data-later]').count() >= 3, f'{n} closed kinds, {p.locator("g[data-later]").count()} on the paper'); shot('map_later')
        p.focus('g[data-later]'); p.keyboard.press('Enter'); p.wait_for_selector('.sheet [data-act=open]'); look(p, 'what opens later', False); k = int(p.locator('.sheet [data-act=open]').first.get_attribute('data-k')); p.locator('.sheet [data-act=open]').first.click(); p.wait_for_function('()=>TR.flow.screen'); ok(not p.evaluate('k=>TR.measure.closed(TR.app.state,k)', k), 'opened by hand'); p.click('[data-ui=pause]'); p.click('.sheet [data-act=home]')
        ok(p.evaluate("()=>TR.climb.list(1).concat(TR.climb.list(2)).every(r=>!TR.params.draw.list.includes(TR.type(r.split('~')[0]).kind))"), 'no closed kind in a Climb'); p.evaluate("()=>{const S=TR.app.state;S.sealed.on=false;TR.app.go('play')}")

        # ---------- the test tools: two taps from Play, and nothing moves ----------
        p.click('[data-go=kit]'); look(p, 'the tools', False); shot('tools'); acts = p.evaluate("()=>[...document.querySelectorAll('.kit [data-act]')].map(b=>b.dataset.act)"); p.keyboard.press('Escape'); keep = p.evaluate(KEEP); ok(sum(x.startswith('v-') for x in acts) == p.evaluate('()=>TR.visitors().length') and sum(x.startswith('l-') for x in acts) == 3, 'every visitor and lesson')
        for x in [x for x in acts if x not in ('d1', 'd7', 'r1', 'r10', 'r120')]:
            p.evaluate("()=>{TR.ui.closeSheet();TR.app.go('play')}"); p.click('[data-go=kit]'); p.click(f'.kit [data-act="{x}"]'); p.wait_for_timeout(120); ok(p.evaluate("()=>!!TR.flow.screen||!!document.querySelector('.full,.sheet,.item,.hm,.wm')") or x == 'piece' and 'You haven’t met one yet' in p.inner_text('body'), f'{x} opens something'); p.evaluate("()=>{TR.ui.closeSheet();TR.app.state.card=null;TR.app.go('play')}"); k2 = p.evaluate(KEEP); ok(k2 == keep, f'{x} moves something')
        for x, f in (('d1', 'S.dayShift'), ('r1', 'S.round'), ('r10', 'S.round')):
            v = p.evaluate(f'()=>{{const S=TR.app.state;return {f}||0}}'); p.click('[data-go=kit]'); p.click(f'.kit [data-act="{x}"]'); p.wait_for_timeout(80); ok(p.evaluate(f'()=>{{const S=TR.app.state;return {f}}}') == v + (10 if x == 'r10' else 1), f'{x}: {f}'); ok(p.evaluate('()=>!TR.app.state.plan||TR.app.state.plan.round===TR.app.state.round'), f'{x}: the plan goes along'); ok(p.locator('.peek>div').inner_html() != '', f'{x}: a next puzzle')

        # ---------- beside the round: closed inside, it is the open puzzle; a guided one of the Climb goes on where it was ----------
        ok(p.evaluate('()=>TR.playtest.loop(TR.app.state).climb.marks') == '1110111111110', 'the report has the ladder'); p.evaluate("()=>{const S=TR.app.state;S.settings.playtest=false;TR.app.apply();S.now=null;S.side=null;S.rematch=[{type:'missing.figures',idea:TR.trained('missing')[0].id,level:2}];TR.app.go('play')}"); p.click('[data-go=rematch]'); p.click('.sheet [data-act=r]'); p.wait_for_function('()=>TR.flow.screen'); r = p.evaluate('()=>TR.flow.screen.item.recipe'); p.evaluate('()=>TR.store.idle()'); p.reload(); p.wait_for_selector('.item'); ok(p.evaluate('()=>TR.flow.screen.item.recipe') == r and 'Paused' in p.inner_text('.sheet h2'), 'closed inside a rematch: the same rematch, paused')
        p.click('.sheet [data-act=home]'); ok('rematch' in p.inner_text('.home .next>span') and p.locator('[data-go=round]').count() == 1, 'the open rematch stands on Play'); look(p, 'Play with a rematch'); p.click('[data-go=on]'); p.wait_for_function('()=>TR.flow.screen'); ok(p.evaluate('()=>TR.flow.screen.item.recipe') == r, 'Continue opens it'); p.evaluate("()=>{const f=TR.flow.screen,i=f.item;f.state.work=TR.places[i.place].fill(i,i.answer);f.refresh()}"); p.click('[data-ui=main]'); p.wait_for_function("()=>TR.flow.screen.state.phase==='right'&&!TR.flow.screen.busy", timeout=20000); p.click('[data-ui=main]'); p.wait_for_selector('.hill-view'); look(p, 'after the rematch'); shot('rematch_won'); ok('Got it this time' in p.inner_text('.full h1') and p.locator('.glow').count() == 1, 'the hill is shown'); p.click('[data-ok]'); ok(p.locator('[data-go=round]').count() == 0, 'and the round is next again')
        g = p.evaluate("()=>{const S=TR.app.state,week=TR.climb.week(TR.flow.time()),l=TR.climb.list(week);S.climb={week,i:0,misses:0,marks:[],over:false,page:0,stop:null};if(S.side)delete S.side.climb;const t=l[0].split('~')[0];delete S.seen['c:'+t];if(S.places[TR.type(t).place])S.places[TR.type(t).place].n=0;TR.app.go('play');TR.flow.climb();const f=TR.flow.screen;return f&&f.item.idea==='_controls'&&f.item.guide?[f.item.guide[0].at,f.item.guide.length,(document.querySelector('.toast')||{}).textContent,document.querySelector('.inote').textContent]:null}")
        if ok(g, 'a kind nobody has shown starts with its guide'):
            ok('doesn’t count' in (g[2] or '') and g[3] == 'not counted', f'and says so {g}')
            if g[1] > 1 and g[0] != 'main': p.click(f'[data-do="{g[0]}"]'); a = p.evaluate('()=>[TR.flow.screen.item.recipe,TR.flow.screen.state.guide]'); p.evaluate('()=>TR.store.idle()'); p.reload(); p.wait_for_selector('.item'); ok(p.evaluate('()=>[TR.flow.screen.item.recipe,TR.flow.screen.state.guide]') == a, f'closed inside the guide it goes on at the same step {a}'); p.click('.sheet [data-act=home]')
        p.evaluate("()=>{const S=TR.app.state;S.climb=null;S.side=null;S.climbs=S.climbs.slice(0,1);TR.climb.test(S,1);TR.climb.back(S)}"); p.evaluate("()=>TR.app.go('play',true,TR.flow.bye())"); ok('See you' in p.inner_text('.bye'), 'one line after Enough for now'); look(p, 'Play with its line')
        w = p.evaluate("()=>{const b=document.querySelector('[data-go=on]').getBoundingClientRect(),t=document.querySelector('.tabs').getBoundingClientRect();TR.app.go('play');const c=document.querySelector('[data-go=on]').getBoundingClientRect();return[c.bottom<=t.top,c.bottom,t.top]}"); ok(w[0], f'Continue is on the first screen {w}')
        p.evaluate("()=>TR.app.go('map')"); ok(p.locator('.bank').count() >= 2 or p.locator('[data-fog]').count() == 0, 'fog lies on the empty land'); p.evaluate("()=>{const S=TR.app.state;const p=S.places.missing;p.lit=p.lit||1;p.n=p.n||1;for(const i of TR.trained('missing'))p.met[i.id]={n:3,won:3,at:0};TR.app.go('map')}"); p.evaluate("()=>document.querySelector('[data-place=missing]').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); ok('every idea near your height' in p.inner_text('.sheet'), 'a hill without new ideas says so'); p.keyboard.press('Escape'); p.evaluate("()=>{const S=TR.app.state;S.settings.playtest=true;TR.app.apply();TR.app.go('play')}")

        # ---------- the report, an old save ----------
        r = p.evaluate('()=>TR.playtest.report(TR.app.state)'); L = r['loop']; ok(all(k in L for k in ('lessons', 'questions', 'helpInARow', 'sealed', 'visitors', 'climb', 'climbs', 'goal', 'stuck')), 'the report has every part'); ok(L['climbs'][0]['right'] == 11 and L['goal'] == 12 and L['ahead']['rounds'] == 11 and L['visitors']['met']['vpuppet']['marks'] == '1011', 'and says what happened ' + json.dumps(L['climb'])); ok(any(x.get('what') == 'climb' and x['r'].get('fun') == 5 for x in r['ratings']), 'with the taps after the Climb'); ok(not r['errors'], f'no errors noted {r["errors"][:2]}')
        ok(p.evaluate("""async()=>{const b=JSON.parse(await TR.store.backup(TR.app.state));for(const k of['goal','week','sealed','visitors','climb','climbs','stuck','poolCode','helped'])delete b.core[k];delete b.core.settings.left;delete b.core.settings.unseen;b.core.moves={fits:{step:4,n:0,last:[]}};b.core.stamp='old';b.core.now=null;const x=TR.store.readBackup(JSON.stringify(b));if(!x.ok)return x.why;TR.app.take(await TR.store.restore(x,TR.app.state));for(const t of['play','map','you'])TR.app.go(t);return document.querySelectorAll('.goal-box').length}""") == 1, 'an old save opens on every tab')
        ok(not errs, 'no errors on the page: ' + ' | '.join(errs[:3])); c.close()
    if o.week:
        now = 'week'; p = b.new_page(viewport={'width': 390, 'height': 844}, color_scheme=o.look, reduced_motion='reduce'); p.goto(f'file://{ROOT}/index.html'); p.wait_for_selector('[data-ok]')
        for k in range(15): p.evaluate("k=>{const F=TR.flow;if(F.screen)F.screen.destroy();const it=TR.remake(TR.climb.list(1)[k]);it.guide=null;F.screen=TR.itemScreen(document.getElementById('app'),it,{single:true,title:'Climb',note:(k+1)+' of 15',onDone(){}})}", k); p.wait_for_timeout(200); p.screenshot(path=str(OUT / f'week_{k + 1:02d}.png'))
    b.close()
print(f'tabs: {good} ok, {bad} failed'); sys.exit(1 if bad else 0)
