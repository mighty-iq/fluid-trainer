/* Second check of How sure? (evidence). Shares no code with the app. It reads the question and the words on the screen (the text for screen readers) and works out all chances as exact fractions.

   THE CHANCES. Things in a legend of ten: each piece is drawn anew, or, where a box is partly eaten, taken out and not put back. As many of each source, unless the screen says otherwise. What the seller picked himself says nothing.
   One thing in one of four places: as often as it was there before, less one part in two (or three) for every look in vain. Rumours: one in two is true, only those who saw it count. Taxis: every ride is one of all taxis of the town.
   Beads: every step to the next bead. Coaches: you are one of the people, so a full coach counts for as many as sit in it.
   Roads: open all the way means that every bridge is open; each is open on so many days in ten, whatever the others do.
   Right is the one card that is most likely what is asked for.

   node checkers/evidence.mjs [--n 60] [--ideas a,b] [--sealed] [--spoil]     --spoil exchanges the best card and the next one in the picture */
import { run, started } from './cli.mjs';
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
const F = (n, d = 1) => { n = BigInt(n); d = BigInt(d); const g = gcd(n, d) || 1n; return { n: n / g, d: d / g }; };
const mul = (a, b) => F(a.n * b.n, a.d * b.d), add = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d), div = (a, b) => F(a.n * b.d, a.d * b.n), pow = (a, k) => { let r = F(1); for (let i = 0; i < k; i++) r = mul(r, a); return r; }, less = p => F(p.d - p.n, p.d);
const cmp = (a, b) => { const x = a.n * b.d - b.n * a.d; return x > 0n ? 1 : x < 0n ? -1 : 0; }, num = a => Number(a.n * 10n ** 12n / a.d) / 1e12;
const choose = (n, k) => { if (k < 0 || k > n) return 0n; let r = 1n; for (let i = 0; i < k; i++) r = r * BigInt(n - i) / BigInt(i + 1); return r; };

/* ---------- reading ---------- */
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], n = w => { if (/^\d+$/.test(w)) return +w; const i = WORDS.indexOf(w); if (i < 0) throw new Error('not a number: ' + w); return i; };
const one = t => t.replace(/children$/, 'child').replace(/cherries$/, 'cherry').replace(/s$/, '').replace(/losse$/, 'loss').replace(/misse$/, 'miss');
/** "two trumpets, five guitars" → { trumpet: 2, guitar: 5 } */
const bag = t => { const o = {}; if (t.trim() === 'nothing') return o; for (const p of t.split(/,\s*/)) { const m = /^(\S+) (.+)$/.exec(p.trim()); if (!m) throw new Error('what is ' + p); const k = one(m[2]); o[k] = (o[k] || 0) + n(m[1]); } return o; };
/** The screen has to say that both (all three) are equally common. */
const even = top => { if (!/\bas many\b[^.]* (?:as |of the three|by each|from each|on each)/i.test(top)) throw new Error('nothing says how many there are of each'); };
/** The chance of each card, in the order of the screen. */
export function chances(ask, words) {
  const w = words.slice(words.indexOf(ask) + ask.length).trim(), cards = [...w.matchAll(/Number (\d): (.*?)(?=\. Number \d:|\.?$)/gs)].map(m => m[2]), top = w.slice(0, w.indexOf('Number 1:')).trim(); if (cards.length !== 4) throw new Error('not four cards');
  if (/in one of four places/.test(ask)) {
    const q = F(1, n(/misses it one time in (\w+)/.exec(top)[1])), raw = cards.map(c => { const a = /found there (?:(once)|(\w+) times) before, (\w+) looks? today/.exec(c); return mul(F(a[1] ? 1 : n(a[2])), pow(q, n(a[3]))); }), sum = raw.reduce(add); return raw.map(x => div(x, sum));
  }
  if (/is your coach full/.test(ask)) { const full = n(/A full coach has (\w+) people/.exec(top)[1]), sum = v => v.reduce((a, b) => a + b, 0); return cards.map(c => { const v = c.replace(/^people in the coaches: /, '').split(', ').map(Number); return F(sum(v.filter(x => x === full)), sum(v)); }); }
  if (/roads with bridges/.test(ask)) { if (!/every bridge on your road/.test(top)) throw new Error('do all have to be open?'); return cards.map(c => { const l = c.replace(/^(?:a bridge that is|(\w+) bridges,) open on /, '').replace(/ days in ten$/, '').split(/, | and /).map(n), m = /^(\w+) bridges/.exec(c); if ((m ? n(m[1]) : 1) !== l.length) throw new Error('how many bridges? ' + c); return l.reduce((p, x) => mul(p, F(x, 10)), F(1)); }); }
  if (/rumours/.test(ask)) {
    if (!/Half of all rumours are true/.test(top)) throw new Error('nothing says how many rumours are true');
    const near = /near is right (\w+) times in (\w+)/.exec(top), far = /(?:from far|happen is right|sees? it is right|saw it is right|saw it happen is right)\D*?(\w+) times in (\w+)/.exec(top) || /right (\w+) times in (\w+)/.exec(top), P = { near: near && F(n(near[1]), n(near[2])), far: F(n(far[1]), n(far[2])) };
    return cards.map(c => { let t = F(1, 2), f = F(1, 2); for (const s of c.split('; ')) { const yes = /says yes/.test(s); if (yes === /says no/.test(s)) throw new Error('yes or no? ' + s); const p = /from near/.test(s.split(' says ')[0]) ? P.near : P.far; t = mul(t, yes ? p : less(p)); f = mul(f, yes ? less(p) : p); } return div(t, add(t, f)); });
  }
  if (/taxi/.test(ask)) {
    even(top); const m = /The small town has (\w+) taxis, the big one (\w+)/.exec(top), like = (N, t) => { let p = F(1); const seen = new Set(); for (const x of t) { p = mul(p, seen.has(x) ? F(1, N) : F(Math.max(0, N - seen.size), N)); seen.add(x); } return p; };
    return cards.map(c => { const t = c.replace(/^taxis with these signs: /, '').split(', '), a = like(n(m[1]), t), b = like(n(m[2]), t); return div(a, add(a, b)); });
  }
  if (/strings of beads/.test(ask)) {
    even(top); const who = /likely by (\w+)\?/.exec(ask)[1], r = {}; for (const m of top.matchAll(/(\w+) takes (the same|the other) kind of bead(?: again)? (\w+) times in (\w+)/g)) r[m[1]] = m[2] === 'the same' ? F(n(m[3]), n(m[4])) : F(n(m[4]) - n(m[3]), n(m[4]));
    const names = Object.keys(r), other = names.find(x => x !== who); if (names.length !== 2 || !r[who]) throw new Error('who? ' + top);
    return cards.map(c => { const t = c.replace(/^beads: /, '').split(', '); let a = F(1), b = F(1); for (let i = 1; i < t.length; i++) { const f = p => t[i] === t[i - 1] ? p : less(p); a = mul(a, f(r[who])); b = mul(b, f(r[other])); } return div(a, add(a, b)); });
  }
  /* a legend: what ten of each source look like */
  const rows = [...top.matchAll(/(?:^|\. )((?:Ten|What ten)[^:]*): ([^.]*)/g)].map(m => ({ name: m[1], bag: bag(m[2]) })); if (rows.length < 2) throw new Error('no legend: ' + top);
  const key = /Radio (\w+)\?/.exec(ask) || /comes from (the \w+)\?/.exec(ask) || /nest of (an? \w+)\?/.exec(ask) || /likely by (\w+)\?/.exec(ask) || /likely (\w+)’s\?/.exec(ask) || /a (good) crate/.exec(ask) || /a (lucky) one/.exec(ask) || (/dry outside/.test(ask) ? ['', 'no rain'] : null), t = key ? rows.findIndex(r => r.name.endsWith(key[1]) || r.name.includes(key[1] + ' ')) : -1; if (t < 0) throw new Error('what is asked for? ' + ask);
  const starts = [...top.matchAll(/(In|By|At|On) (the \w+) (\w+) of ten (?:are|is|comes?)\b/g)].map(m => [m[1].toLowerCase() + ' ' + m[2], n(m[3])]); if (!starts.length) even(top);
  const gone = /partly eaten/.test(ask), count = b => Object.values(b).reduce((a, x) => a + x, 0), like = (row, b) => gone ? F(Object.entries(b).reduce((p, [x, c]) => p * choose(row.bag[x] || 0, c), 1n), choose(count(row.bag), count(b))) : Object.entries(b).reduce((p, [x, c]) => mul(p, pow(F(row.bag[x] || 0, 10), c)), F(1));
  return cards.map(c => {
    let prior = rows.map(() => F(1, rows.length)), b = {}; const put = x => { for (const [k, v] of Object.entries(bag(x))) b[k] = (b[k] || 0) + v; }, win = /^(\d+) wins? in (\d+) turns?$/.exec(c);
    if (win) b = { win: +win[1], miss: +win[2] - +win[1] };
    else if (/seller|without looking/.test(c)) for (const part of c.split('; ')) { const [who, x] = part.split(': '); if (who === 'picked by the seller') continue; if (!/without looking/.test(who)) throw new Error('who took them? ' + who); put(x); }
    else { let x = c; for (const [at, k] of starts) if (x.endsWith(', ' + at)) { x = x.slice(0, -at.length - 2); prior = rows.map((_, i) => F(i === t ? k : 10 - k, 10)); } if (starts.length && x === c) throw new Error('where does it come from? ' + c); put(x); }
    const l = rows.map((r, i) => mul(prior[i], like(r, b))), sum = l.reduce(add); if (sum.n === 0n) throw new Error('nothing explains ' + c); return div(l[t], sum);
  });
}

/** o.lead: how far the best card is ahead of the next one (set for the caller). */
export function check(TR, it, o) {
  const P = TR.places.evidence, c = chances(it.ask, P.words(it, P.start(it))), order = [0, 1, 2, 3].sort((a, b) => cmp(c[b], c[a])), best = order[0], out = [], show = c.map(x => num(x).toFixed(3)).join(' ');
  if (o) o.lead = num(c[best]) - num(c[order[1]]); if (!cmp(c[best], c[order[1]])) out.push('two cards are equally likely: ' + show); const right = [0, 1, 2, 3].filter(k => P.judge(it, k).right);
  if (right.join() !== String(best)) out.push(`the judge takes ${right.map(k => k + 1)}, I say ${best + 1}: ${show}`); if (it.answer !== best) out.push(`its answer is ${it.answer + 1}, I say ${best + 1}: ${show}`); if (it.trap && it.trap.answer === best) out.push('the quick answer is right');
  return out;
}
if (started(import.meta.url)) run('evidence', 'evidence', check, { spoil: it => { const f = it.data.four, i = it.answer, j = it.trap ? it.trap.answer : (i + 1) % 4; [f[i], f[j]] = [f[j], f[i]]; } });
