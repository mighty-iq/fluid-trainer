/* Second check of Two hands. Shares no code with the app. It reads the cards as a screen reader says them, and what stands on the board about the machines, and has a clock of its own that goes from minute to minute:
   in every minute it looks whether the hands are free, whether everything is done that the next job waits for, and whether its machine is empty, open and rested. It goes through every order that can be put down.
   For each of them the judge has to say what this clock says. The place's best minute, its answer, its quick order and every sentence about an order are held against it.

   node checkers/hands.mjs [--n 60] [--ideas a,b] [--sealed] [--spoil]     --spoil makes one machine run longer behind the place's back */
import { run, started } from './cli.mjs';
const range = n => Array.from({ length: n }, (_, i) => i), sum = l => l.reduce((a, b) => a + b, 0), text = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/* ---------- the screen ---------- */
/** The jobs from their cards: { name, hand, alone, machine, after: [names], stays: minutes it stays warm or hot, quick: [minutes, after which job] }, and the machines: { name: { opens, rests } } */
export function screen(P, it) {
  const html = P.tools(it, P.start(it)), jobs = [...html.matchAll(/<button class="hands-card[^"]*" data-do="c(\d)"[^>]*aria-label="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g)].map(m => {
    const s = text(m[2]), a = /^([a-z]+(?: \d)?): (\d+) minutes? by hand/.exec(s), b = /then (\d+) minutes? alone in the (\w+)/.exec(s), c = /, after ([a-z\d ]+?)(?:, stays|$)/.exec(s), w = /, stays (hot|warm) for (\d+) minutes?/.exec(s), q = /, (\d+) once ([a-z]+(?: \d)?) is done/.exec(s), seen = m[3].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const j = { name: a[1], hand: +a[2], alone: b ? +b[1] : 0, machine: b ? b[2] : null, after: c ? c[1].split(' and ') : [], stays: w ? +w[2] : null, quick: q ? [+q[1], q[2]] : null };
    /* the card says the same to the eye */
    const eye = `${j.name} ${j.hand}${j.quick ? ` or ${j.quick[0]}` : ''}${j.alone ? ` ${j.alone}` : ''}${j.after.length ? ` after ${j.after.join(' + ')}` : ''}${j.stays !== null ? ` ${w[1]} ${j.stays} min` : j.quick && !j.after.length ? ` ${j.quick[0]} after ${j.quick[1]}` : ''}`; if (seen !== eye) throw new Error(`the card shows “${seen}” and says “${eye}”`); return j;
  });
  const w = P.words(it, P.start(it)), machines = {}; for (const j of jobs) if (j.machine) machines[j.machine] = machines[j.machine] || {}; for (const m of w.matchAll(/The (\w+) opens at minute (\d+)\./g)) machines[m[1]].opens = +m[2]; for (const m of w.matchAll(/The (\w+) rests (\d+) minutes? after every load\./g)) machines[m[1]].rests = +m[2]; return { jobs, machines };
}

/* ---------- a clock that goes from minute to minute ---------- */
/** opt: other readings, see tests/hands.test.mjs. Hands back { log: [{ name, from: the hands were free, start, off: the hands are done, done }], end, bad: something isn't warm any more }, or null if the order can't be done. */
export function clock(S, order, opt = {}) {
  const { jobs, machines } = S, by = n => jobs.find(j => j.name === n), log = [], done = {}, off = {}, busy = {}, rested = {}, wait = order.slice(), pairs = opt.hands || 1, at = range(pairs).map(() => 0); let t = 0;
  for (; wait.length && t < 400; t++) for (let again = true; again && wait.length;) {      // everything that can start in this minute starts
    again = false; const h = at.findIndex(x => x <= t); if (h < 0) break;
    for (const [k, n] of (opt.skip ? wait : wait.slice(0, 1)).entries()) {
      const j = by(n), m = j.machine && machines[j.machine], ready = j.after.every(a => (opt.afterHands ? off[a] : done[a]) !== undefined && (opt.afterHands ? off[a] : done[a]) <= t), empty = !m || (!(busy[j.machine] > t) && !(rested[j.machine] > t) && !(m.opens > t)); if (!ready || !empty) continue;
      const hand = j.quick && done[j.quick[1]] <= t ? j.quick[0] : j.hand, own = opt.noHands && j.machine ? 0 : hand, end = t + own + j.alone + (opt.unload && j.machine ? 1 : 0); log.push({ name: n, from: at[h], start: t, off: t + own, done: end }); off[n] = t + own; done[n] = end; if (m) { busy[j.machine] = opt.keep ? Math.max(end, t + own) : end; rested[j.machine] = end + (m.rests || 0); } at[h] = t + own; wait.splice(k, 1); again = true; break;
    }
  }
  if (wait.length) return null; const end = opt.handsOnly ? Math.max(...log.map(x => x.off)) : opt.adding ? sum(log.map(x => x.off - x.start)) + sum(jobs.map(j => j.alone)) : Math.max(...log.map(x => x.done)); return { log, end, bad: jobs.some(j => j.stays !== null && end - (opt.fromStart ? log.find(x => x.name === j.name).start : done[j.name]) > j.stays) };
}
/** Every order in which no job comes before one it waits for. */
export function orders(S) { const out = [], go = (o, left) => { if (!left.length) { out.push(o); return; } for (const j of left) if (j.after.every(a => o.includes(a))) go(o.concat(j.name), left.filter(x => x !== j)); }; go([], S.jobs); return out; }
export function solve(S, opt) { const all = orders(S).map(o => ({ o, c: clock(S, o, opt) })), fine = all.filter(x => x.c && !x.c.bad), best = Math.min(...fine.map(x => x.c.end)); return { all, best, ways: fine.filter(x => x.c.end === best).map(x => x.o) }; }

/* ---------- sentences ---------- */
/** Is what the run says about this order true? null: I don't know this sentence. */
export function says(S, o, say, best) {
  const c = clock(S, o); let m; const lanes = q => c.log.filter(x => S.jobs.find(j => j.name === x.name).machine === q).sort((a, b) => a.start - b.start), other = /The best is minute (\d+)\.$/.exec(say); if (other && (+other[1] !== best || c.end === best && !c.bad)) return false;
  if ((m = /^Done at minute (\d+)\. No other order is quicker\.$/.exec(say))) return c.end === +m[1] && c.end === best && !c.bad; if ((m = /^Done at minute (\d+)\. The best/.exec(say))) return c.end === +m[1];
  if ((m = /^Here you wait (\d+) minutes?\./.exec(say))) return c.log.some(x => x.start - x.from === +m[1]); if ((m = /^The (\w+) stands empty for (\d+) minutes?\./.exec(say))) { const l = lanes(m[1]); return l.some((x, i) => x.start - (i ? l[i - 1].done + (S.machines[m[1]].rests || 0) : S.machines[m[1]].opens || 0) === +m[2]); }
  if ((m = /^The (\w+) runs alone for (\d+) minutes?\./.exec(say))) { const hands = Math.max(...c.log.map(x => x.off)); return c.end - hands === +m[2] && lanes(m[1]).some(x => x.done === c.end); }
  if ((m = /^The (tea|bread) was done (\d+) minutes? before the end\. It stays (hot|warm) for (\d+)\.$/.exec(say))) { const j = S.jobs.find(x => x.stays !== null), d = c.log.find(x => x.name === j.name).done; return c.end - d === +m[2] && j.stays === +m[4] && +m[2] > +m[4]; } if ((m = /^([A-Z][a-z]+(?: \d)?) takes (\d+) minutes? here\. After ([a-z]+(?: \d)?) it takes (\d+)\.$/.exec(say))) { const j = S.jobs.find(x => x.name === m[1].toLowerCase()), x = c.log.find(y => y.name === j.name); return x.off - x.start === +m[2] && j.quick && j.quick[1] === m[3] && j.quick[0] === +m[4]; }
  return null;
}

export function check(TR, it) {
  const P = TR.places.hands, out = [], S = screen(P, it), { all, best, ways } = solve(S), name = j => it.data.j[j][0], idx = n => it.data.j.findIndex(x => x[0] === n), own = it.answer.map(name), good = new Set(ways.map(w => w.join()));
  if (best !== it.data.best) out.push(`the best is ${best}, the place says ${it.data.best}`); if (!good.has(own.join())) out.push('its answer isn’t the best: ' + own.join(', ')); if (it.trap && good.has(it.trap.answer.map(name).join())) out.push('the quick order is the best'); if (it.idea[0] !== '_' && ways.length > all.length / 4) out.push(`${ways.length} of ${all.length} orders are the best`); if (S.jobs.some(j => j.stays !== null) !== /still (hot|warm)/.test(it.ask)) out.push('the question and the cards don’t say the same: ' + it.ask); { const two = Object.keys(S.machines).find(q => S.jobs.filter(j => j.machine === q).length > 1); if (it.idea[0] !== '_' && two && !it.ask.endsWith(` Nobody loads the ${two} while it runs.`)) out.push('two loads of one machine, and the question doesn’t say that the next one waits: ' + it.ask); }
  for (const { o } of all) { const a = o.map(idx), g = P.judge(it, a).right; if (g !== good.has(o.join())) { out.push(`the judge says ${g ? 'yes' : 'no'} to ${o.join(', ')}`); break; } } if (P.judge(it, it.answer.slice(0, -1)).right || P.judge(it, []).right) out.push('an order that isn’t complete is right');
  const some = all.length > 40 ? TR.rng(it.recipe).sample(all, 40) : all; for (const { o } of some) { const r = P.run(it, o.map(idx)), t = says(S, o, r.say, best); if (t !== true) { out.push(`${t === null ? 'I don’t know' : 'not true'}: “${r.say}” for ${o.join(', ')}`); break; } if ((r.end === 'right') !== good.has(o.join())) { out.push('the run ends as ' + r.end); break; } } return out;
}
if (started(import.meta.url)) run('hands', 'hands', check, { spoil: it => { const j = it.data.j.find(x => x[2]) || it.data.j[0]; j[2] += 7; } });
