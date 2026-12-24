/* Makes data/climb.js: sixty weeks of Climb, fifteen puzzles each, the same for everybody.
     node tools/climb.mjs            writes the file and checks it
     node tools/climb.mjs --check    only checks the file that is there; exit 1 if a rule is broken
     node tools/climb.mjs --show 3   the ladder of week 3 in words
   Rules (docs/dev/CONTRACTS-LOOP.md §9): levels rise from 3 to 12 · at least seven kinds · no kind of the draw, no law, no held-back idea, no idea that needs a guided puzzle of its own · no kind twice in a row.
   Rules of my own: the first nine rungs are nine types, the last six bring six of those back, so nobody meets a type for the first time on level 9 or higher · an idea rests at least six weeks,
   and no picture comes twice · testing and planning in every ladder · about a quarter of an hour, if somebody gets all the way up · the last rung is another type than in the three weeks before. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { load, root } from '../tests/load.mjs';
const TR = load(), P = TR.params, X = P.climb, file = path.join(root, 'data/climb.js');
export const LEVELS = [3, 3, 4, 5, 5, 6, 7, 7, 8, 9, 9, 10, 11, 11, 12], RULE = { first: 9, rest: 6, last: 3, secs: 1150, light: 65, tests: 2, plans: 1 };
const TESTS = ['tester', 'teacher', 'programmer'], PLANS = ['planner', 'rival'], look = it => TR.hash(it.place + JSON.stringify(it.data));
const barred = t => t.case || t.status !== 'live' || P.draw.list.includes(t.kind);
/** The ideas of a type that may stand in a ladder. */
const ideas = t => { const p = TR.places[t.place]; return TR.trained(t.place).filter(i => !i.law && !p.script['first_' + i.id]); };

const built = new Map(), item = q => { if (!built.has(q)) { const it = TR.remake(q); built.set(q, it && { it, lint: TR.lint(it) }); } return built.get(q); };
/** Every rule, looked up in the finished puzzles. Returns the complaints. */
export function judge(weeks, say = () => {}) {
  const bad = [], used = new Set(), looks = new Set(), last = {}, ends = [], count = {}; let secs = [];
  if (weeks.length !== X.weeks) bad.push(`${weeks.length} weeks, not ${X.weeks}`);
  weeks.forEach((w, n) => {
    const at = 'week ' + (n + 1), its = w.map(q => (item(q) || {}).it); if (w.length !== X.puzzles) return bad.push(`${at}: ${w.length} puzzles`); if (!its.every(Boolean)) return bad.push(`${at}: can't be rebuilt: ${w.filter((q, k) => !its[k])}`);
    const types = its.map(i => TR.type(i.type)), kinds = types.map(t => t.kind);
    if (its[0].level !== X.from_level || its[14].level !== P.level.levels || its.some((x, k) => k && x.level < its[k - 1].level)) bad.push(`${at}: the levels don't rise from ${X.from_level} to 12`);
    if (new Set(kinds).size < X.kinds_min) bad.push(`${at}: ${new Set(kinds).size} kinds`);
    its.forEach((it, k) => {
      const t = types[k], p = TR.places[it.place], i = p.ideas.find(x => x.id === it.idea), who = `${at}, rung ${k + 1}: ${it.recipe}`;
      if (barred(t)) bad.push(who + ': a kind that may not come'); if (!i || i.held || !TR.measure.free(it)) bad.push(who + ': held back'); if (!i || i.law || it.law) bad.push(who + ': hides a law');
      if (p.script['first_' + it.idea] || it.guide) bad.push(who + ': needs a guided puzzle of its own'); if (k && kinds[k - 1] === t.kind) bad.push(who + ': the kind of the rung before');
      if (used.has(it.recipe) || looks.has(look(it))) bad.push(who + ': was there before'); used.add(it.recipe); looks.add(look(it));
      const key = it.type + ' ' + it.idea; if (last[key] !== undefined && n - last[key] <= RULE.rest) bad.push(`${who}: the idea is back after ${n - last[key]} weeks`); last[key] = n; count[it.type] = (count[it.type] || 0) + 1;
      if (k >= RULE.first && !types.slice(0, RULE.first).includes(t)) bad.push(who + ': a type that is new so far up'); const l = item(it.recipe).lint; if (l.length) bad.push(who + ': ' + l[0]);
    });
    if (new Set(its.slice(0, RULE.first).map(i => i.type)).size < RULE.first) bad.push(at + ': a type twice on the way up'); if (new Set(its.slice(RULE.first).map(i => i.type)).size < X.puzzles - RULE.first) bad.push(at + ': a type twice near the top');
    if (types.slice(0, 2).some(t => t.secs[1] > RULE.light)) bad.push(at + ': begins with a long one');
    const has = list => types.filter(t => list.includes(t.role)).length; if (has(TESTS) < RULE.tests || has(PLANS) < RULE.plans) bad.push(at + ': too little testing or planning');
    if (ends.slice(-RULE.last).includes(its[14].type)) bad.push(at + ': ends like one of the weeks before'); ends.push(its[14].type); const s = TR.sum(types.map(t => t.secs[1])); secs.push(s); if (s > RULE.secs) bad.push(`${at}: ${s} seconds`);
  });
  secs = secs.sort((a, b) => a - b); say(`${weeks.length} weeks, ${used.size} puzzles, ${Object.keys(last).length} ideas; the middle ladder takes ${Math.round(secs[secs.length >> 1] / 60)} minutes to the top, the longest ${Math.round(secs[secs.length - 1] / 60)}`);
  say(Object.entries(count).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ')); return bad;
}

function make() {
  const types = TR.registry.filter(t => !barred(t) && ideas(t).length > 1), weeks = [], last = {}, looks = new Set(), n = {}, ends = [];
  const can = (t, lv, w) => ideas(t).filter(i => lv >= i.lv[0] && lv <= i.lv[1] && !(last[t.id + ' ' + i.id] !== undefined && w - last[t.id + ' ' + i.id] <= RULE.rest));
  for (let w = 0; w < X.weeks; w++) {
    let done = null;
    for (let t = 0; t < 3000 && !done; t++) {
      const r = TR.rng(`climb:${w}:${t}`), row = [], taken = new Set(); let ok = true;
      for (let k = 0; k < X.puzzles && ok; k++) {
        const up = k >= RULE.first, from = up ? row.slice(0, RULE.first).map(x => x.t) : types, later = up ? row.slice(RULE.first).map(x => x.t) : row.map(x => x.t);
        const c = from.filter(x => !later.includes(x) && !(k && row[k - 1].t.kind === x.kind) && !(k < 2 && x.secs[1] > RULE.light) && !(!up && row.filter(y => y.t.kind === x.kind).length > 1) && !(k === X.puzzles - 1 && ends.slice(-RULE.last).includes(x.id)) && can(x, LEVELS[k], w).some(i => !taken.has(x.id + i.id)));
        if (!c.length) { ok = false; break; }
        const x = c.map(x => [(n[x.id] || 0) + r() * 6, x]).sort((a, b) => a[0] - b[0])[0][1], i = can(x, LEVELS[k], w).filter(i => !taken.has(x.id + i.id)).map(i => [last[x.id + ' ' + i.id] === undefined ? r() - 100 : last[x.id + ' ' + i.id] + r(), i]).sort((a, b) => a[0] - b[0])[0][1]; taken.add(x.id + i.id); row.push({ t: x, i, lv: LEVELS[k] });
      }
      const has = list => row.filter(x => list.includes(x.t.role)).length; if (!ok || new Set(row.map(x => x.t.kind)).size < X.kinds_min || has(TESTS) < RULE.tests || has(PLANS) < RULE.plans || TR.sum(row.map(x => x.t.secs[1])) > RULE.secs) continue;
      const its = row.map((x, k) => { for (let s = 0; s < 12; s++) { const it = TR.make(x.t.id, x.i.id, x.lv, TR.hash(`climb:${w}:${k}:${t}:${s}`)); if (it && !it.law && !looks.has(look(it)) && !TR.lint(it).length) return it; } return null; });
      if (its.every(Boolean)) done = { row, its };
    }
    if (!done) throw new Error(`week ${w + 1}: no ladder found`);
    for (const x of done.row) { last[x.t.id + ' ' + x.i.id] = w; n[x.t.id] = (n[x.t.id] || 0) + 1; } done.its.forEach(it => looks.add(look(it))); ends.push(done.its[14].type); weeks.push(done.its.map(i => i.recipe));
  }
  return weeks;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const show = process.argv.indexOf('--show');
  if (show > 0) for (const [k, q] of (TR.climbWeeks[+process.argv[show + 1] - 1] || []).entries()) { const it = TR.remake(q), i = TR.places[it.place].ideas.find(x => x.id === it.idea); console.log(`${String(k + 1).padStart(2)}  level ${String(it.level).padStart(2)}  ${TR.places[it.place].name}: ${it.idea}. ${i.say}`); }
  else {
    if (!process.argv.includes('--check')) { const weeks = make(); fs.writeFileSync(file, '/* Made by tools/climb.mjs. Do not edit. Sixty weeks of Climb, fifteen puzzles each, level 3 to 12. */\nglobalThis.TR.climbWeeks = ' + JSON.stringify(weeks).replace(/\],\[/g, '],\n [') + ';\n'); TR.climbWeeks = weeks; }
    const bad = judge(TR.climbWeeks || [], console.log); for (const b of bad.slice(0, 20)) console.log('  FAIL ' + b); console.log(bad.length ? bad.length + ' rules broken' : 'every rule holds'); process.exit(bad.length ? 1 : 0);
  }
}
