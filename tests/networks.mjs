/* For the tests of the network places: reads a network off the html that is on the screen, as an eye would, and measures how well it can be read. Nothing here is shared with js/worlds/networks.js. */
const num = (s, k) => { const m = new RegExp('(?:^|;)\\s*' + k + ':(-?[\\d.]+)px').exec(s); return m ? +m[1] : null; }, attr = (t, a) => { const m = new RegExp(a + '="([^"]*)"').exec(t); return m ? m[1] : ''; };
export const hyp = Math.hypot, deg = r => r * 180 / Math.PI, range = n => Array.from({ length: n }, (_, i) => i);
/** The screens of the brief and four more: what the item screen gives the plate if the tools want so much height. fs: size of the text. */
export const SCREENS = { phone: [390, 844, 1], small: [360, 560, 1], big: [360, 640, 1.3], side: [640, 300, 1], desk: [1366, 768, 1], short: [375, 667, 1], long: [430, 932, 1], tablet: [768, 1024, 1], lying: [915, 412, 1] };
export function box(name, want) { const [w0, h, fs] = SCREENS[name], wide = w0 > h && h < 480, line = Math.round(22 * fs * 2) + 8, w = wide ? 360 : w0, most = Math.floor(h * (wide ? 1 : 0.6)) - line - (wide ? 100 : 0), tools = Math.min(most, Math.max(44, Math.round(want({ w: Math.min(w, 560) - 24, h, wide })))); return wide ? { w: w0 - 384, h: h - 16, wide } : { w: Math.min(w0 - 24, w0 >= 900 && h >= 800 ? 760 : 560), h: h - 100 - line - tools - 14, wide }; }
/** All networks on a plate: [{ u, w, h, x: {id: x}, y: {id: y}, t: {id: size of the target}, e: [[id, id, kind]], tag: [text], seg: [[x, y, x, y]], gaps: per line the cuts }]. kind: 0 plain, 1 one way, 2 thick, 3 wavy. */
export function pictures(html) {
  const out = [], at = [...html.matchAll(/<div class="net[ "][^>]*>/g)].map(m => m.index); at.forEach((i, k) => {
    const part = html.slice(i, at[k + 1] || html.length), head = /^<div [^>]*>/.exec(part)[0], st = attr(head, 'style'), P = { u: +(/--u:([\d.]+)px/.exec(st) || /--u:([\d.]+)px/.exec(html))[1], w: num(st, 'width'), h: num(st, 'height'), left: num(st, 'left') || 0, top: num(st, 'top') || 0, x: {}, y: {}, t: {}, e: [], seg: [], gaps: [], hole: [], tag: [] };
    for (const m of part.matchAll(/<(?:button|span) class="net-p[^>]*>/g)) { const s = attr(m[0], 'style'), id = attr(m[0], 'data-at'), w = num(s, 'width'); P.x[id] = num(s, 'left') + w / 2; P.y[id] = num(s, 'top') + w / 2; P.t[id] = w; }
    const near = (x, y) => Object.keys(P.x).find(id => hyp(P.x[id] - x, P.y[id] - y) < 1.2), lines = /<div class="net-l"[^>]*>(.*?)<\/svg>/s.exec(part)[1];
    for (const m of lines.matchAll(/<g class="net-e([^"]*)"><path d="([^"]*)"\/>(?:<path class="net-h"[^>]*transform="translate\((-?[\d.]+) (-?[\d.]+)\) rotate\((-?[\d.]+)\)"\/>)?<\/g>/g)) {
      const n = m[2].match(/-?[\d.]+/g).map(Number), a = [n[0], n[1]], b = n.slice(-2), kind = / thick/.test(m[1]) ? 2 : /Q/.test(m[2]) ? 3 : m[3] !== undefined ? 1 : 0; let p = near(...a), q = near(...b); P.seg.push([...a, ...b]); P.gaps.push((m[2].match(/M/g) || []).length - 1); { const C = m[2].split('M').slice(1).map(c => c.match(/-?[\d.]+/g).map(Number)); for (let c = 1; c < C.length; c++) { const u = C[c - 1].slice(-2), v = C[c]; P.hole.push([(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, hyp(u[0] - v[0], u[1] - v[1]), kind]); } }
      if (kind === 1) { const d = Math.abs(((deg(Math.atan2(b[1] - a[1], b[0] - a[0])) - m[5]) % 360 + 540) % 360 - 180); if (d > 90) [p, q] = [q, p]; P.e.push([p, q, 1, [+m[3], +m[4]]]); } else P.e.push([p, q, kind]);
    }
    for (const m of part.matchAll(/<b class="net-tag[^>]*style="([^"]*)">([^<]*)</g)) P.tag.push([num(m[1], 'left') + num(m[1], 'width') / 2, num(m[1], 'top') + num(m[1], 'height') / 2, m[2]]);
    out.push(P);
  }); return out;
}
const off = (p, s) => { const [ax, ay, bx, by] = s, t = Math.max(0, Math.min(1, ((p[0] - ax) * (bx - ax) + (p[1] - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); return hyp(p[0] - ax - t * (bx - ax), p[1] - ay - t * (by - ay)); };
export function meets(s, z) { const [ax, ay, bx, by] = s, [cx, cy, dx, dy] = z, D = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (Math.abs(D) < 1e-6) return null; const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / D, v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / D; return t > 0.001 && t < 0.999 && v > 0.001 && v < 0.999 ? { x: ax + t * (bx - ax), y: ay + t * (by - ay), w: Math.asin(Math.min(1, Math.abs(D) / hyp(bx - ax, by - ay) / hyp(dx - cx, dy - cy))) * 180 / Math.PI } : null; }
/** In px and degrees: line: a line and the edge of a point it doesn't end in · disc: between two points · angle: two lines at one point · cross, knot: a flat crossing, a crossing near a point or another crossing · n: crossings · open: crossings without a gap · touch: the smallest target · edge: how far inside the plate everything stays */
export function legible(P) {
  const ids = Object.keys(P.x), r = P.u / 2, o = { line: 999, disc: 999, angle: 180, cross: 90, knot: 999, n: 0, touch: Math.min(...ids.map(i => P.t[i])), edge: Math.min(...ids.map(i => Math.min(P.x[i] - r, P.y[i] - r, P.w - P.x[i] - r, P.h - P.y[i] - r))) }, X = []; let cuts = 0;
  ids.forEach((a, i) => ids.slice(i + 1).forEach(b => { o.disc = Math.min(o.disc, hyp(P.x[a] - P.x[b], P.y[a] - P.y[b]) - P.u); }));
  P.e.forEach(([a, b], i) => { for (const c of ids) if (c !== a && c !== b) o.line = Math.min(o.line, off([P.x[c], P.y[c]], P.seg[i]) - r); cuts += P.gaps[i];
    P.e.slice(i + 1).forEach(([c, d], k) => { const z = [a, b].find(p => p === c || p === d), s = P.seg[i], t = P.seg[i + 1 + k]; if (z) { const A = a === z ? b : a, B = c === z ? d : c, v = deg(Math.atan2(P.y[A] - P.y[z], P.x[A] - P.x[z]) - Math.atan2(P.y[B] - P.y[z], P.x[B] - P.x[z])); o.angle = Math.min(o.angle, Math.abs((v % 360 + 540) % 360 - 180)); return; } const m = meets(s, t); if (!m) return; o.n++; o.cross = Math.min(o.cross, m.w); for (const p of ids) o.knot = Math.min(o.knot, hyp(P.x[p] - m.x, P.y[p] - m.y) - r); X.push(m); }); });
  X.forEach((m, i) => X.slice(i + 1).forEach(q => { o.knot = Math.min(o.knot, hyp(m.x - q.x, m.y - q.y)); })); o.open = o.n - cuts; return o;
}
/** Arrow heads: px to the nearest crossing on their own line, and to the middle of a thing that stands on the drawing (spots: [[x, y, size]]). Waves: crossings of two of them, and the smallest gap that a line leaves for one. */
export function marks(P, spots) {
  const o = { room: 999, clear: 999, waves: 0, gap: 999 }; P.e.forEach((e, i) => { if (e[2] === 1) { const [x, y] = e[3]; P.seg.forEach((s, j) => { const f = P.e[j]; if (j === i || f.slice(0, 2).some(p => e.slice(0, 2).includes(p))) return; const m = meets(P.seg[i], s); if (m) o.room = Math.min(o.room, hyp(m.x - x, m.y - y)); }); for (const [a, b, z] of spots || []) o.clear = Math.min(o.clear, hyp(a - x, b - y) - z / 2); }
    P.seg.forEach((s, j) => { const f = P.e[j]; if (j <= i || f.slice(0, 2).some(p => e.slice(0, 2).includes(p))) return; const m = meets(P.seg[i], s); if (!m) return; if (e[2] === 3 && f[2] === 3) o.waves++; if (e[2] === 3 || f[2] === 3) for (const h of P.hole) if (hyp(h[0] - m.x, h[1] - m.y) < 3) o.gap = Math.min(o.gap, h[2] * Math.sin(m.w * Math.PI / 180) / (h[3] === 3 && f[2] !== 3 ? 0.4 : 1)); }); }); return o;
}
/** What the brief of the world asks for on the smallest plate. */
export const LEAST = { line: 6, disc: 14, angle: 15, cross: 27, knot: 8, touch: 36, edge: 0 };
export const poor = o => Object.keys(LEAST).filter(k => o[k] < LEAST[k] - 0.05).map(k => `${k} ${o[k].toFixed(1)}`).concat(o.open ? ['a crossing without a gap'] : []);
/** The network that somebody reads off a picture: the ids in order, and lines between their numbers. */
export const network = (P, first) => { const ids = Object.keys(P.x).filter(i => i.startsWith(first)).sort((a, b) => a.replace(/\D+/, '').split('_').pop() - b.replace(/\D+/, '').split('_').pop()), k = Object.fromEntries(ids.map((id, i) => [id, i])); return { n: ids.length, e: P.e.map(([a, b, z]) => z === 1 ? [k[a], k[b], 1] : [Math.min(k[a], k[b]), Math.max(k[a], k[b]), z]) }; };
/** Every way to lay A on B, by trying all of them. look: 0 or 1 per point. */
export function matchings(A, B, lookA, lookB) {
  if (A.n !== B.n || A.e.length !== B.e.length) return []; const key = g => { const m = {}; g.e.forEach(([a, b, k]) => { m[a + ',' + b] = k === 1 ? 'out' : 'k' + (k || 0); m[b + ',' + a] = k === 1 ? 'in' : 'k' + (k || 0); }); return m; }, KA = key(A), KB = key(B), out = [], m = [], used = {};
  const go = i => { if (i === A.n) return void out.push(m.slice()); for (let q = 0; q < B.n; q++) { if (used[q] || (lookA && lookA[i] !== lookB[q])) continue; let ok = true; for (let j = 0; j < i && ok; j++) ok = KA[i + ',' + j] === KB[q + ',' + m[j]]; if (!ok) continue; used[q] = true; m[i] = q; go(i + 1); used[q] = false; m.length = i; } }; go(0); return out;
}
export const joined = (g, p) => g.e.flatMap(([a, b]) => a === p ? [b] : b === p ? [a] : []);
export const steps = (g, p, arrows) => { const d = { [p]: 0 }; let edge = [p]; for (let k = 1; edge.length; k++) { const next = []; for (const x of edge) for (const [a, b, z] of g.e) for (const [u, v] of arrows && z === 1 ? [[a, b]] : [[a, b], [b, a]]) if (u === x && d[v] === undefined) { d[v] = k; next.push(v); } edge = next; } return range(g.n).map(q => d[q] === undefined ? Infinity : d[q]); };
/** What stands in every point of a plate: { id: { t: text, sq, hat, b: text in the corner, cls } }. */
export function faces(html) {
  const o = {}, at = [...html.matchAll(/<(?:button|span) class="net-p[^>]*data-at="([^"]+)"[^>]*>/g)]; at.forEach((m, k) => {
    const part = html.slice(m.index, at[k + 1] ? at[k + 1].index : html.length).split('<div class="net-o"')[0], disc = /<i class="net-d([^"]*)">(.*?)<\/i>/s.exec(part), b = /<b class="[\w-]+-b[^"]*"[^>]*>([^<]*)</.exec(part);
    o[m[1]] = { t: disc && !/^</.test(disc[2]) ? disc[2] : '', sq: / [\w-]+-sq\b/.test(disc ? disc[1] : ''), hat: /-hat"/.test(part), b: b ? b[1] : '', cls: disc ? disc[1] : '', free: /<button/.test(m[0]) || / data-do=/.test(m[0]) };
  }); return o;
}
export const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
