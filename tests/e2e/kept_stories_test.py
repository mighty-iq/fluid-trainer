"""The twenty-four stories in settings that are kept back, on the screen of the app: each is a story like any other, right and wrong, and nothing but the log hears of it: no stone on the road, no place on a line, not met, not on the shelf.
Usage: python3 tests/e2e/kept_stories_test.py [ids]"""
import functools, http.server, json, pathlib, sys, threading
from playwright.sync_api import sync_playwright
import fast  # noqa: F401
ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = 0; only = sys.argv[1].split(',') if len(sys.argv) > 1 else None
def ok(c, what):
    global bad
    bad += not c; print(('ok   ' if c else 'FAIL ') + what)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); BASE = f'http://127.0.0.1:{srv.server_port}/'
# somebody in round 200 whose second place is a story; its pair is open and the kept-back half is due
READY = """([form,id])=>{const S=TR.app.state,C=TR.composer,day=TR.flow.day();TR.ui.closeSheet();for(const k of Object.keys(S))delete S[k];Object.assign(S,TR.store.fresh(),{stamp:TR.stamp,intro:4,round:200,rounds:199,puzzles:700});S.seen.welcome=1;S.seen.help=1;S.settings.playtest=true;S.seenSettings={home:3};
for(const id of ['teach.figures','order.grids','last']){S.open.push(id);C.place(S,TR.type(id).place);}C.active(S);S.count=id.length*13;S.partner=Object.assign(TR.store.fresh().partner,{at:190,story:{key:form+'/'+id,type:form,idea:id,level:1,next:'new',from:199}});
S.plan={round:200,day,slots:[{what:'first'},{what:'case'},{what:'last'}],i:1,kinds:[],types:['last'],sealed:null,pair:false,secs:60,lawDone:0,asked:0,items:[],step:null};const s=C.fill(S,day);TR.app.save();return TR.store.idle().then(()=>s||S.plan.step)}"""
KEEP = "()=>{const c=TR.clone(TR.app.state);for(const k of['plan','now','visit','here','tally','rev','app','pieces','partner','recent','count','debug','seen','hardSaid','caseDay'])delete c[k];return JSON.stringify(c)}"
FILL = "a=>{const f=TR.flow.screen,i=f.item,P=TR.places[i.place];f.state.guide=null;const w=i.place==='bet'?1-i.answer:i.place==='objection'?i.data.replies.findIndex(Boolean):i.trap.answer;f.state.work=P.fill(i,a==='wrong'?w:i.answer);f.refresh()}"
def moved(a, b): a, b = json.loads(a), json.loads(b); return [f'{k}: {json.dumps(a.get(k))[:200]} -> {json.dumps(b.get(k))[:200]}' for k in sorted({*a, *b}) if a.get(k) != b.get(k)]
def answer(p, how): p.evaluate(FILL, how); p.click('[data-ui=main]'); p.wait_for_function("()=>TR.flow.screen&&!['answer','second'].includes(TR.flow.screen.state.phase)&&!TR.flow.screen.busy", timeout=20000)
def go(p):
    p.reload(); p.wait_for_selector('.page'); p.wait_for_timeout(80)
    if p.locator('.sheet').count(): p.keyboard.press('Escape'); p.wait_for_timeout(80)
    p.click('[data-go=on]'); p.wait_for_function('()=>TR.flow.screen')
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
        p.goto(BASE + 'index.html'); p.wait_for_selector('.page,.item,.full'); all_ = p.evaluate("()=>['bet','objection','settle'].flatMap(f=>TR.places[f].ideas.filter(TR.measure.kept).map(i=>[f,i.id,i.setting]))"); ok(len(all_) == p.evaluate('()=>TR.params.case.held_settings_cases'), f'{len(all_)} stories')
        for k, (form, id_, setting) in enumerate(x for x in all_ if not only or x[1] in only):
            how = 'wrong' if k % 2 else 'right'; s = p.evaluate(READY, [form, id_]); due = bool(s) and s['role'] == 'keptcase' and s['pair'] == f'{form}/{id_}'
            if not due: ok(False, f'{id_}: it is due: {s}'); continue
            go(p); same = p.evaluate('()=>TR.flow.screen.item.caseId') == id_; body = p.inner_text('body').lower(); quiet = not any(w in body for w in ('kept back', 'test for', 'only once', 'measur')); before = p.evaluate(KEEP); answer(p, how)
            if how == 'wrong' and form != 'bet': p.click('[data-ui=main]'); answer(p, 'right')
            p.click('[data-ui=main]'); p.wait_for_function('()=>TR.app.state.plan.i===2', timeout=20000); p.evaluate('()=>TR.store.idle()'); after = p.evaluate(KEEP); r = p.evaluate("()=>TR.store.rows().then(r=>r.filter(x=>x.pair).sort((a,b)=>a.t<b.t?-1:1).slice(-1)[0])")
            ok(same and quiet and after == before and r['role'] == 'keptcase' and r['first'] is (how == 'right') and p.evaluate('()=>TR.app.state.pieces')[f'{form}/{id_}'] == 200, f'{id_} ({setting}), {how}: a story like any other, only the log has it {moved(before, after) or ""}')
        ok(p.evaluate("()=>JSON.stringify(TR.app.state.seenSettings)") == '{"home":3}', 'no stone on the road'); ok(not errs, f'no error on the page {errs[:2]}'); b.close()
finally: srv.shutdown()
print(f'kept stories: {bad} failed'); sys.exit(1 if bad else 0)
