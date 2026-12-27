/* Climb: fifteen puzzles a week, the same for everybody, level 3 to 12. The second miss ends it. And the weekly goal. (docs/dev/CONTRACTS-LOOP.md §9)
     S.climb   { week, i, misses, marks: [1|0 …], over, page: for how many marks the page between two rungs was shown, stop: the place of the second miss, test?, real? }
     S.climbs  [{ week, right }], the last twelve ladders
   For js/ui/flow.js: open(S) · now(S, time) → { week, type, recipe, i, of, over, page: null|'start'|'slip'|'camp', button } or null · page(S) · turn(S): the page was read · set(S, ok, item) · card(S) · text(S)
   The ladder moves nothing: no level, no light, no shelf, no line.
   The picture: every rung is a contour line of the week's mountain. A solved one is inked. The mountain comes from the number of the week, so everybody climbs the same one. */
(function () {
  'use strict';
  const TR = globalThis.TR, K = TR.climb = {}, P = () => TR.params.climb, OF = () => P().puzzles, sum = a => a.reduce((s, x) => s + (x ? 1 : 0), 0), nameOf = TR.nameOf;
  const W = 360, H = 292;

  /* ---------- the ladder ---------- */
  /** The number of this week's ladder: 1 in the week of the first day. */
  K.week = time => Math.max(1, TR.measure.week(Math.floor(time / 864e5)) - TR.measure.week(Date.parse(TR.brand.dayOne + 'T00:00:00Z') / 864e5) + 1);
  /** Its fifteen recipes. After the last week the list starts again. */
  K.list = week => { const all = TR.climbWeeks || []; return all.length ? all[(week - 1) % all.length] : null; };
  /** The kinds this player has met. */
  K.kinds = S => new Set(S.open.map(TR.type).filter(t => t && !t.case).map(t => t.kind)).size;
  K.open = S => !!(S.climb || K.kinds(S) >= P().kinds_min) && !!K.list(1);
  /** The week that counts for this player: a ladder that is under way may be finished for one hour after Monday begins. */
  const mine = (S, time) => { const c = S.climb, before = K.week(time - 36e5); return c && !c.test && !c.over && c.i && c.week === before ? before : K.week(time); };
  const fresh = week => ({ week, i: 0, misses: 0, marks: [], over: false, page: null, stop: null });
  /** On Monday an open ladder is dropped, with the puzzle that was open in it. */
  const roll = (S, week) => { if (S.climb && S.climb.week === week) return; S.climb = fresh(week); if (S.side) delete S.side.climb; };
  /** The page that comes before the next rung. */
  const pageOf = c => { const n = c.marks.length; if (c.over || c.page === n) return null; return !n ? 'start' : c.misses === 1 && !c.marks[n - 1] ? 'slip' : n === 5 || n === 10 ? 'camp' : null; };
  K.now = function (S, time) {
    if (!K.open(S)) return null; const week = mine(S, time); roll(S, week);
    const c = S.climb, recipe = c.over ? null : K.list(week)[c.i], page = pageOf(c);
    return { week, type: recipe && recipe.split('~')[0], recipe, i: c.i, of: OF(), over: c.over, page, button: page === 'start' ? 'Start climbing' : page ? 'Go on' : null };
  };
  K.turn = S => { if (S.climb) S.climb.page = S.climb.marks.length; };
  /** One rung is answered: save right after it. A second call for the same rung changes nothing. */
  K.set = function (S, ok, item) {
    const c = S.climb; if (!c || c.over) return; const recipe = K.list(c.week)[c.i]; if (item && item.recipe !== recipe) return;
    c.marks.push(ok ? 1 : 0); c.i++; if (!ok) c.misses++;
    if (c.misses >= P().ends_at_miss) c.stop = TR.placeOf(recipe.split('~')[0]).id;
    c.over = c.misses >= P().ends_at_miss || c.i >= OF(); if (c.over && !c.test) S.climbs = S.climbs.filter(x => x.week !== c.week).concat({ week: c.week, right: sum(c.marks) }).slice(-12);
  };
  K.best = S => S.climbs.reduce((b, x) => !b || x.right > b.right ? x : b, null);
  /** What stands on the tile. off: it can't be tapped yet. */
  K.tile = function (S, time) {
    if (!K.open(S)) return { off: true, text: `Opens with ${P().kinds_min} kinds of puzzle. You know ${K.kinds(S)}` };
    const c = S.climb && S.climb.week === mine(S, time) ? S.climb : null; if (!c) return { fresh: true, text: 'New this week' };
    return { text: c.over ? sum(c.marks) < 3 ? 'See your card' : `${sum(c.marks)} of ${OF()}. See your card` : c.i ? `Go on: ${c.i + 1} of ${OF()}` : 'New this week', fresh: !c.i && !c.over };
  };
  /** For the test tools: a ladder that counts nowhere, with the first `from` rungs solved. The real one waits. */
  K.test = function (S, from, end) {
    K.back(S); const real = S.climb, side = S.side && S.side.climb, week = K.week(TR.flow ? TR.flow.time() : Date.now() + (S.dayShift || 0) * 864e5); if (S.side) delete S.side.climb;
    S.climb = Object.assign(fresh(week), { test: true, real: real || null, side: side || null }); for (let k = 0; k < from; k++) K.set(S, k !== 6 || !end); if (end) K.set(S, false); S.climb.page = from ? S.climb.marks.length : null;
  };
  K.back = S => { const c = S.climb; if (!c || !c.test) return; S.climb = c.real; if (S.side) delete S.side.climb; if (c.side) (S.side = S.side || {}).climb = c.side; };

  /* ---------- the words ---------- */
  const SIGN = ['✕', '▲'], stopped = c => c.stop ? `stopped by ${nameOf(c.stop)}` : sum(c.marks) === OF() ? 'every single one' : 'up to the top';
  /** The card as text. After fewer than three it doesn't begin with the count. */
  K.text = function (S) {
    const c = S.climb, n = sum(c.marks), row = Array.from({ length: OF() }, (_, k) => k < c.marks.length ? SIGN[c.marks[k]] : '·').join(''), b = TR.brand;
    return `${b.name}\n${n < 3 ? `Climb ${c.week} · ${stopped(c)}` : `Climb ${c.week} · ${n} of ${OF()} · ${stopped(c)}`}\n${row}\n${b.address ? b.address + '\n' : ''}Made by the Chimera community: <${b.chimera}>`;
  };

  /* ---------- the mountain ---------- */
  const lands = {};
  /** Fifteen closed contour lines, one inside the other, and a road that crosses one of them per rung. The same for the same week. */
  K.land = function (week) {
    if (lands[week]) return lands[week];
    const r = TR.rng('mountain' + week), n = OF(), wave = [[2, 0.55], [3, 0.4], [5, 0.2]].map(([m, a]) => [m, a * (0.7 + r() * 0.5), r() * 6.283]), dx = (r() - 0.5) * 34, dy = 4 + r() * 16, side = r.chance(0.5) ? 1 : -1;
    const from = [W / 2 - dx * 0.4, 128], w = a => wave.reduce((s, [m, k, f]) => s + k * Math.cos(m * a + f), 0) / 1.2;
    const at = (k, a) => { const t = k / (n - 1), R = 146 * (1 - t) + 9 * t, q = R * (1 + 0.21 * (1 - t) * w(a)); return [from[0] + dx * t + Math.cos(a) * q * 1.12, from[1] - dy * t + Math.sin(a) * q * 0.93]; };
    const rings = Array.from({ length: n }, (_, k) => Array.from({ length: 60 }, (_, j) => at(k, j / 60 * 2 * Math.PI)));
    let a = Math.PI / 2 - side * 0.75, go = side; const stops = [];
    for (let k = 0; k < n; k++) { stops.push(k === n - 1 ? [from[0] + dx, from[1] - dy] : at(k, a)); const t = k / (n - 1), R = 146 * (1 - t) + 9 * t, step = (19 + 20 * (1 - t)) / R; if (Math.abs(a + go * step - Math.PI / 2) > 1.02 + 0.5 * t) go = -go; a += go * step; }
    const xs = rings.flat().map(p => p[0]), ys = rings.flat().map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), z = Math.min((W - 16) / (Math.max(...xs) - x0), (H - 26) / (Math.max(...ys) - y0)), mx = (W - (Math.max(...xs) - x0) * z) / 2, fit = ([x, y]) => [mx + (x - x0) * z, 6 + (y - y0) * z];      // the whole mountain is on the sheet
    const at15 = stops.map(fit); return lands[week] = { rings: rings.map(p => p.map(fit)), stops: at15, start: [at15[0][0] - side * 26, H + 12] };
  };
  const f1 = x => x.toFixed(1), closed = p => { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = m(p[p.length - 1], p[0]); return 'M' + s.map(f1).join(' ') + p.map((q, i) => 'Q' + q.map(f1).join(' ') + ' ' + m(q, p[(i + 1) % p.length]).map(f1).join(' ')).join('') + 'Z'; };
  /** A smooth road through the points. */
  const curve = p => p.slice(1).reduce((d, q, i) => { const a = p[i], z = p[i - 1] || a, e = p[i + 2] || q, c = 0.17; return d + `C${f1(a[0] + (q[0] - z[0]) * c)} ${f1(a[1] + (q[1] - z[1]) * c)} ${f1(q[0] - (e[0] - a[0]) * c)} ${f1(q[1] - (e[1] - a[1]) * c)} ${f1(q[0])} ${f1(q[1])}`; }, 'M' + p[0].map(f1).join(' '));
  const dot = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  /** Everything on the picture as [path, line colour, width, fill, dash, name]. The page draws it as SVG, the picture to send on a canvas. */
  K.scene = function (c) {
    const L = K.land(c.week), n = c.marks.length, out = [], up = L.stops.slice(0, n), top = c.marks.lastIndexOf(1), next = !c.over && n < OF() ? n : -1;
    L.rings.forEach((p, k) => { const m = c.marks[k]; out.push([closed(p), m ? 'ink' : m === 0 ? 'bad' : 'edge', m ? 1.9 : m === 0 ? 1.5 : 0.8, null, m === 0 ? [5, 5] : null, m ? 'won' : 'ahead']); });
    const road = curve([L.start].concat(L.stops)); out.push([road, 'edge', 6.4], [road, 'bg', 4]);
    if (up.length) out.push([curve([L.start].concat(up)), 'ink', 3]);
    L.stops.forEach(([x, y], k) => {
      if (k < n) { out.push([dot(x, y, 5.6), 'bg', 1.6, c.marks[k] ? 'ink' : 'bg']); if (!c.marks[k]) out.push([dot(x, y, 5), 'bad', 1.8, 'bg'], [`M${f1(x - 2.2)} ${f1(y - 2.2)}l4.4 4.4M${f1(x + 2.2)} ${f1(y - 2.2)}l-4.4 4.4`, 'bad', 1.8]); }
      else out.push(k === next ? [dot(x, y, 6.5), 'mark', 2.8, 'bg', null, 'next'] : [dot(x, y, 3), 'edge', 1.4, 'bg']);
    });
    if (top >= 0) { const [x, y] = L.stops[top]; out.push([`M${f1(x)} ${f1(y - 4)}V${f1(y - 33)}`, 'ink', 2.2], [`M${f1(x)} ${f1(y - 33)}l21 6.500l-21 6.500Z`, 'ink', 1.4, 'mark', null, 'flag']); }      // the flag stands on the highest one solved
    return out;
  };
  /** The numbers 5, 10 and 15 beside the road: [text, x, y]. */
  const numbers = c => [4, 9, 14].map(k => { const s = K.land(c.week).stops, [x, y] = s[k], top = s[c.marks.lastIndexOf(1)], left = k === 14 ? (top || s[13])[0] < x ? 1 : -1 : x > W / 2 ? 1 : -1; return [String(k + 1), x + left * 15, y + 4]; });
  K.svg = (c, grow) => `<svg class="climb-map${grow ? ' grow' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${c.marks.length ? `${sum(c.marks)} of the first ${c.marks.length} rungs solved, ${OF()} in all` : `A mountain with ${OF()} rungs`}">${K.scene(c).map(([d, s, w, f, dash, name], i) => `<path${name ? ` class="climb-${name}"` : ''}${name === 'won' ? ` pathLength="1"` : ''} style="--i:${i};stroke:var(--${s});stroke-width:${w};fill:${f ? `var(--${f})` : 'none'}${dash ? ';stroke-dasharray:' + dash.join(' ') : ''}" d="${d}"/>`).join('')}${numbers(c).map(([t, x, y]) => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="middle">${t}</text>`).join('')}</svg>`;

  /* ---------- the pages ---------- */
  const KEY = [['yes', '▲', 'solved'], ['not', '✕', 'missed'], ['', '·', 'not reached']], keys = c => KEY.filter(([k]) => k === 'yes' ? sum(c.marks) : k === 'not' ? c.marks.length > sum(c.marks) : c.marks.length < OF());
  const signs = c => `<div class="climb-signs" role="img" aria-label="${c.marks.map((m, k) => `${k + 1} ${m ? 'solved' : 'missed'}`).join(', ')}">${Array.from({ length: OF() }, (_, k) => `<i class="${k < c.marks.length ? c.marks[k] ? 'yes' : 'not' : ''}"></i>`).join('')}</div><p class="climb-key" aria-hidden="true">${keys(c).map(([k, , t]) => `<span class="climb-one"><span class="climb-signs one"><i class="${k}"></i></span>${t}</span>`).join('')}</p>`;
  const two = (c, html, grow) => `<div class="climb"><div class="climb-see">${K.svg(c, grow)}</div><div class="climb-txt">${html}</div></div>`;
  K.page = function (S) {
    const c = S.climb, what = pageOf(c), n = c.marks.length, best = K.best(S), later = '<button class="link sm" data-climb="home">Not now</button>';
    if (what === 'start') return two(c, `<h1>Climb ${c.week}</h1><p class="climb-lead">Fifteen puzzles, the same for everybody, new every Monday. The last ones are meant to be beyond almost everybody.</p><p>One try each. The second miss ends it, and a skip is a miss.</p><p class="mute sm">Your map stays as it is.${best && best.right > 2 ? ` Your highest so far: ${best.right} of ${OF()}.` : ''}</p>${later}`);
    if (what === 'slip') return two(c, `<h1>One slip is free.</h1><p class="climb-lead">You’ve used it now. The next miss ends the climb.</p>${later}`, true);
    return two(c, n === 5 ? `<h1>First camp.</h1><p class="climb-lead">Five rungs are behind you. From here it gets steep.</p>${later}` : `<h1>Second camp.</h1><p class="climb-lead">Ten rungs are behind you. The next five are meant to be beyond almost everybody.</p>${later}`, true);
  };
  K.card = function (S) {
    const c = S.climb, n = sum(c.marks), before = S.climbs.filter(x => x.week !== c.week).reduce((m, x) => Math.max(m, x.right), -1), low = n < 3, b = TR.brand, esc = TR.esc;
    const head = low ? `<h1>A steep one.</h1><p class="climb-lead">It ended at ${esc(nameOf(c.stop))}. The next mountain comes on Monday.</p>` : `<h1><b class="num">${n}</b> of ${OF()}</h1><p class="climb-lead">${esc(stopped(c)[0].toUpperCase() + stopped(c).slice(1))}</p>`;
    return `<div class="climb-card come">${two(c, `<p class="climb-top"><b>${esc(b.name)}</b><span>Climb ${c.week}</span></p>${head}${signs(c)}${!low && before >= 0 && n > before ? '<p class="climb-best">Your highest so far.</p>' : ''}<p class="climb-from">discord.gg/chmr</p>`, true)}</div>
      <div class="climb-do"><button class="btn" data-climb="picture">Send the picture</button><button class="btn" data-go="share-climb">Copy as text</button></div>${low ? '' : `<p class="sm">Who got higher? <a href="${b.chimera}" target="_blank" rel="noopener">Chimera on Discord</a></p>`}`;
  };

  /* ---------- the picture to send ---------- */
  K.picture = function (S) {
    const c = S.climb, n = sum(c.marks), z = 3, pad = 20, w = W + 2 * pad, h = H + 196, el = document.createElement('canvas'), x = el.getContext('2d'), css = getComputedStyle(document.documentElement), col = v => css.getPropertyValue('--' + v).trim(); el.width = w * z; el.height = h * z; x.scale(z, z);
    x.fillStyle = col('bg'); x.fillRect(0, 0, w, h); const say = (t, px, weight, left, y, v, align) => { x.font = `${weight} ${px}px Recursive, system-ui, sans-serif`; x.textAlign = align || 'left'; x.fillStyle = col(v || 'ink'); x.fillText(t, left, y, w - 2 * pad); };
    say(TR.brand.name, 17, 750, pad, 34); say('Climb ' + c.week, 17, 600, w - pad, 34, 'mute', 'right');
    x.save(); x.translate(pad, 46); x.beginPath(); x.rect(0, 0, W, H); x.clip(); x.lineJoin = x.lineCap = 'round';
    for (const [d, s, lw, f, dash] of K.scene(c)) { const p = new Path2D(d); x.setLineDash(dash || []); if (f) { x.fillStyle = col(f); x.fill(p); } x.strokeStyle = col(s); x.lineWidth = lw; x.stroke(p); } x.setLineDash([]);
    for (const [t, a, y] of numbers(c)) { x.font = '700 11px Recursive, system-ui, sans-serif'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = col('bg'); x.strokeText(t, a, y); x.fillStyle = col('mute'); x.fillText(t, a, y); } x.restore();
    let y = 46 + H + 40; if (n < 3) say('A steep one.', 30, 800, pad, y); else say(`${n} of ${OF()}`, 36, 800, pad, y); say(stopped(c)[0].toUpperCase() + stopped(c).slice(1), 16, 600, pad, y += 25); y += 22;
    for (let k = 0; k < OF(); k++) { const a = pad + 8 + k * 24.5, m = c.marks[k]; x.beginPath(); if (m) { x.moveTo(a, y - 7); x.lineTo(a + 8, y + 7); x.lineTo(a - 8, y + 7); x.closePath(); x.fillStyle = col('ink'); x.fill(); } else if (m === 0) { x.moveTo(a - 6, y - 6); x.lineTo(a + 6, y + 6); x.moveTo(a + 6, y - 6); x.lineTo(a - 6, y + 6); x.lineWidth = 3; x.strokeStyle = col('bad'); x.stroke(); } else { x.arc(a, y, 2.5, 0, 7); x.fillStyle = col('edge'); x.fill(); } }
    let kx = pad; y += 26; for (const [, , t] of keys(c).map((q, i) => [q, i, q[2]])) { const k = t === 'solved' ? 1 : t === 'missed' ? 0 : 2; x.beginPath(); if (k === 1) { x.moveTo(kx + 6, y - 10); x.lineTo(kx + 12, y); x.lineTo(kx, y); x.closePath(); x.fillStyle = col('ink'); x.fill(); } else if (!k) { x.moveTo(kx + 1, y - 10); x.lineTo(kx + 11, y); x.moveTo(kx + 11, y - 10); x.lineTo(kx + 1, y); x.lineWidth = 2.4; x.strokeStyle = col('bad'); x.stroke(); } else { x.arc(kx + 6, y - 5, 2.5, 0, 7); x.fillStyle = col('edge'); x.fill(); } say(t, 13, 550, kx + 18, y, 'mute'); kx += 18 + x.measureText(t).width + 18; }
    say('Built by the Chimera community · discord.gg/chmr', 12, 500, pad, h - 16, 'mute'); return el;
  };
  /** Sends the picture with whatever this device has: the share sheet, the clipboard, a file. */
  K.send = async function (S) {
    const U = TR.ui, name = `${TR.brand.file}-climb-${S.climb.week}.png`; let blob = null; try { await document.fonts.load('800 36px Recursive'); blob = await new Promise(ok => K.picture(S).toBlob(ok, 'image/png')); } catch (e) { /* the text is still there */ }
    if (!blob) return U.give(K.text(S), 'No picture here. The text is copied.');
    try { const f = new File([blob], name, { type: 'image/png' }); if (navigator.maxTouchPoints && navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); return U.toast('The picture is copied. Paste it anywhere.'); } catch (e) { /* not allowed here */ }
    try { const c = globalThis.claude; if (c && c.use) throw new Error('a preview'); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); U.toast('The picture is saved.'); } catch (e) { U.give(K.text(S), 'No picture here. The text is copied.'); }
  };
  if (globalThis.document) document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-climb]'); if (!b || !TR.app || !TR.app.state) return; if (b.dataset.climb === 'home') TR.app.go('play'); if (b.dataset.climb === 'picture') K.send(TR.app.state); });

  /* ---------- the weekly goal ---------- */
  const G = TR.goal = {};
  /** A ruler with one tick per round. Nothing about what is missing. */
  G.line = function (S, day) {
    if (!S.goal) return ''; const d = day === undefined ? TR.flow && TR.flow.day ? TR.flow.day() : Math.floor(Date.now() / 864e5) : day, n = TR.measure.rounds(S, d);
    return `<span class="ticks" role="img" aria-label="${n} ${n === 1 ? 'round' : 'rounds'} this week. Your goal is ${S.goal}.">${Array.from({ length: S.goal }, (_, k) => `<i class="${k < n ? 'on' : ''}${(k + 1) % 6 ? '' : ' long'}"></i>`).join('')}</span><span class="ticks-say">${n >= S.goal ? 'Goal reached this week' : 'This week'}</span>`;
  };
  /** How long a round of this player takes, in seconds: the middle of the last eight, by the clock. rows: the log. Pauses don't count. Null with fewer than three rounds. */
  G.round = function (rows) {
    const by = new Map(); for (const r of rows) if (['practice', 'case', 'piece', 'keptcase', 'lesson', 'sealed'].includes(r.role) && r.t && r.ms) (by.get(r.round) || by.set(r.round, []).get(r.round)).push([Date.parse(r.t), r.ms]);
    const len = [...by.entries()].sort((a, b) => a[0] - b[0]).slice(-8).filter(([, l]) => l.length > 2).map(([, l]) => { l.sort((a, b) => a[0] - b[0]); return l.reduce((s, [t, ms], i) => s + (i ? Math.min(Math.max(t - l[i - 1][0], ms), ms + 45000) : ms + 8000), 0) / 1000; }); return len.length < 3 ? null : TR.med(len);
  };
  /** "about 40 minutes", "about 70 minutes", "about 2 hours", "about 2 hours and 10 minutes": the same words as in the table of the guide (guide/build.py, span). */
  G.time = secs => { const m = secs / 60; if (m < 90) return `about ${Math.max(5, Math.round(m / 5) * 5)} minutes`; const t = Math.round(m / 10) * 10, h = Math.floor(t / 60); return `about ${h} ${h === 1 ? 'hour' : 'hours'}${t % 60 ? ` and ${t % 60} minutes` : ''}`; };
  /** What a goal takes in a week, in seconds: from the season check, like the table of the guide (TR.weekMinutes, written by the build), until the player's own rounds are known (js/ui/you.js, later). */
  G.week = rounds => ((TR.weekMinutes || {})[rounds] || rounds * TR.params.round.seconds / 60) * 60;
})();
