"""An idea that is kept back, on the screen: a puzzle like any other for the player (Skip, Show me, a second try, the way to object), and nothing but the log hears of it. Its partner is ordinary practice. An update while one is open; the button of the test tools.
Usage: python3 tests/e2e/kept_test.py"""
import functools, http.server, json, pathlib, sys, threading
from playwright.sync_api import sync_playwright
import fast  # noqa: F401
ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = 0
def ok(c, what):
    global bad
    bad += not c; print(('ok   ' if c else 'FAIL ') + what)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); BASE = f'http://127.0.0.1:{srv.server_port}/'
# somebody in round 140 who knows all seven types; the second place of the round is due. half: 'piece' or 'practice', type: the one it should be of
READY = """([half,type])=>{const S=TR.app.state,C=TR.composer,P=TR.params,day=TR.flow.day();TR.ui.closeSheet();for(const k of Object.keys(S))delete S[k];Object.assign(S,TR.store.fresh(),{stamp:TR.stamp,intro:4,round:140,rounds:139,puzzles:500});S.seen.welcome=1;S.seen.help=1;S.settings.playtest=true;S.level.tries=null;S.level.low=undefined;S.level.G=0.3;if(S.level.guess)Object.assign(S.level,{v:0.2,tries:0,wait:0,run:12,guess:TR.params.level.slips.map(x=>[x[0],0.3,0.2])});S.lessons=P.moves.order.map((move,i)=>({move,round:4+i,day}));for(const m of P.moves.order)Object.assign(S.moves[m],{step:3,cue:day});
for(const t of TR.registry.filter(t=>!t.case&&!P.draw.list.includes(t.kind)&&TR.places[t.place])){S.open.push(t.id);const p=C.place(S,t.place);p.n=type&&t.id!==type?3:12;p.gauge=3;p.lit=day;p.met=Object.fromEntries(TR.trained(t.place).filter(i=>!i.law||i.law.open).map(i=>[i.id,{n:2,won:1,at:300}]));S.seen['c:'+t.id]=1}S.active=S.open.slice(0,12);
for(let n=0;n<400;n++){S.count=n*7;S.pieces={};S.partner=TR.store.fresh().partner;S.plan={round:140,day,slots:[{what:'first'},{what:'second'},{what:'last'}],i:1,kinds:[],types:['last'],sealed:null,pair:false,secs:60,lawDone:0,asked:0,items:[],step:null};const s=C.fill(S,day);if(s&&s.pair&&s.role===half&&(!type||s.type===type))break}S.now=null;S.card=null;TR.app.save();return TR.store.idle().then(()=>TR.clone(S.plan.step))}"""
KEEP = "()=>{const c=TR.clone(TR.app.state);for(const k of['plan','now','visit','here','tally','rev','app','pieces','partner','recent','count','debug','seen','hardSaid'])delete c[k];return JSON.stringify(c)}"
FILL = "a=>{const f=TR.flow.screen,i=f.item,P=TR.places[i.place];f.state.guide=null;f.state.work=P.fill(i,a==='wrong'?i.trap.answer:i.answer);f.refresh()}"
def moved(a, b):
    """What differs between two saves: the names of the fields."""
    a, b = json.loads(a), json.loads(b); return [k for k in sorted({*a, *b}) if a.get(k) != b.get(k)]
def answer(p, how):
    p.evaluate(FILL, how); p.click('[data-ui=main]'); p.wait_for_function("()=>TR.flow.screen&&!['answer','second'].includes(TR.flow.screen.state.phase)&&!TR.flow.screen.busy", timeout=20000)
def page(p):
    """Opened again: past the one-tap welcome to the tab Play."""
    p.reload(); p.wait_for_selector('.page'); p.wait_for_timeout(80)
    if p.locator('.sheet').count(): p.keyboard.press('Escape'); p.wait_for_timeout(80)
def go(p): page(p); p.click('[data-go=on]'); guided(p)
def on(p):
    """The puzzle is left: the round has gone on to its third place."""
    p.click('[data-ui=main]'); p.wait_for_function('()=>TR.app.state.plan.i===2', timeout=20000); p.evaluate('()=>TR.store.idle()')
def guided(p):
    """A guided puzzle that comes before it is played through."""
    for _ in range(3):
        p.wait_for_function('()=>TR.flow.screen')
        if p.evaluate('()=>TR.flow.screen.item.guide===null'): return
        answer(p, 'right'); p.click('[data-ui=main]'); p.wait_for_timeout(150)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
        p.goto(BASE + 'index.html'); p.wait_for_selector('.page,.item,.full')
        for type_ in ('rival', 'hands', 'order.drawing'):
            s = p.evaluate(READY, ['piece', type_]); ok(s['role'] == 'piece' and s['type'] == type_, f'{type_}: an idea that is kept back is due ({s["pair"]})'); go(p)
            now = p.evaluate("()=>({recipe:TR.flow.screen.item.recipe,skip:!document.querySelector('[data-ui=skip]').hidden,show:!document.querySelector('[data-ui=show]').hidden,dots:document.querySelectorAll('.dots i').length,head:document.querySelector('.dots').textContent})"); ok(now['recipe'] == s['recipe'] and now['skip'] and now['show'] and now['dots'] == 3 and not now['head'].strip(), f'{type_}: it looks like any other: Skip, Show me, dots, not a word in the header {now if not now["show"] else ""}')
            before = p.evaluate(KEEP); rows = p.evaluate('()=>TR.store.rows().then(r=>r.length)'); answer(p, 'wrong'); ph = p.evaluate("()=>[TR.flow.screen.state.phase,!document.querySelector('[data-ui=fits]').hidden]"); ok(ph == ['broke', True], f'{type_}: a miss brings the second try and the way to object {ph}')
            p.click('[data-ui=main]'); answer(p, 'right'); ok(p.evaluate("()=>TR.flow.screen.state.phase") == 'right', f'{type_}: solved the second time'); on(p); after = p.evaluate(KEEP); ok(after == before, f'{type_}: nothing in the save has moved {moved(before, after)}'); r = p.evaluate("()=>TR.store.rows().then(r=>r.filter(x=>x.pair).sort((a,b)=>a.t<b.t?-1:1).slice(-1)[0])"); n = p.evaluate('()=>TR.store.rows().then(r=>r.length)')
            ok(r['role'] == 'piece' and r['pair'] == s['pair'] and r['first'] is False and r['solved'] and abs(r['expected'] - s['exp']) < .002 and n == rows + 1 and bool(r.get('guided')) == bool(s.get('guided')), f'{type_}: the log has it as a piece, with what was expected ({r["expected"]})'); ok(p.evaluate("()=>TR.app.state.plan.i") == 2 and p.evaluate("()=>!!TR.app.state.partner.idea&&TR.app.state.partner.idea.next") == 'known', f'{type_}: the round goes on, and its partner is still to come'); ok(not p.evaluate("()=>TR.app.state.rematch.length"), f'{type_}: nothing on the shelf')
        # help before the first try
        s = p.evaluate(READY, ['piece', 'rival']); go(p); p.click('[data-ui=show]'); p.wait_for_timeout(100); answer(p, 'right'); before = p.evaluate(KEEP); on(p); r = p.evaluate("()=>TR.store.rows().then(r=>r.filter(x=>x.pair).sort((a,b)=>a.t<b.t?-1:1).slice(-1)[0])"); after = p.evaluate(KEEP); ok(r['first'] is None and r['help'] == 1 and r['expected'] is not None and after == before, f'with help before the first try: no first try in the log, but what was expected; nothing moves {moved(before, after)}')
        # an update while it is open, and closing the app
        s = p.evaluate(READY, ['piece', 'rival']); go(p); p.evaluate(FILL, 'right'); p.evaluate('()=>TR.app.save()'); u = p.evaluate("""()=>{const S=TR.app.state,a=TR.clone(S),b=TR.clone(S);a.now=a.now||{mode:'round',step:a.plan.step,state:{work:1}};b.now=TR.clone(a.now);TR.flow.renew(a);b.plan.step.look=1;b.now.step.look=1;TR.flow.renew(b);return[!!a.now&&!!a.now.state,a.plan.step&&a.plan.step.pair,b.now,b.plan.step,b.partner.idea,Object.keys(b.pieces).length]}""")
        ok(u[0] and u[1] == s['pair'], 'an update leaves it open as long as its recipe builds the same puzzle'); ok(u[2] is None and u[3] is None and u[4] is None and u[5] == 1, f'if not, it counts as shown, and its pair is over {u[2:]}')
        # its partner is practice
        s = p.evaluate(READY, ['practice', 'rival']); ok(s['role'] == 'practice' and s.get('look') is None and s["met"] == 2, 'the partner: an idea this player has met'); go(p); answer(p, 'right'); on(p); r = p.evaluate("()=>TR.store.rows().then(r=>r.filter(x=>x.pair).sort((a,b)=>a.t<b.t?-1:1).slice(-1)[0])"); ok(r['role'] == 'practice' and r['pair'] == s['pair'] and r["met"] == 2 and p.evaluate('()=>TR.app.state.puzzles') == 501, 'the log names its pair, and it counts like every puzzle')
        # the button of the test tools: only what this player has met
        p.evaluate(READY, ['piece', 'rival']); p.evaluate("()=>{const S=TR.app.state;S.plan.step=null;S.pieces={};TR.app.save();return TR.store.idle()}"); page(p); p.evaluate('()=>TR.playtest.tools(TR.app.state,TR.app)'); p.click('.sheet [data-act=piece]'); p.wait_for_timeout(200); ok(p.evaluate('()=>!TR.flow.screen') and 'haven’t met one yet' in p.inner_text('body'), 'test tools: nobody sees one here that is still to come')
        p.evaluate("()=>{TR.app.state.pieces={'rival/delay':130};TR.flow.touch()}"); before = p.evaluate(KEEP); n = p.evaluate('()=>TR.store.rows().then(r=>r.length)'); p.evaluate('()=>TR.playtest.tools(TR.app.state,TR.app)'); p.click('.sheet [data-act=piece]'); p.wait_for_function('()=>TR.flow.screen'); ok(p.evaluate('()=>TR.flow.screen.item.idea') == 'delay', 'one that was met can be looked at again'); answer(p, 'right'); p.click('[data-ui=main]'); p.wait_for_selector('.page'); after = p.evaluate(KEEP); ok(after == before and p.evaluate('()=>TR.store.rows().then(r=>r.length)') == n, f'and it counts nowhere {moved(before, after)}')
        ok(not errs, f'no error on the page {errs[:2]}'); b.close()
finally: srv.shutdown()
print(f'kept: {bad} failed'); sys.exit(1 if bad else 0)
