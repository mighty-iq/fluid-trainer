/* Puppet, a visitor: met once, never trained. Strings run from three to five handles to the parts of a puppet; which handles make it stand like its shadow?
   item.data   { start, target: the steps of the five parts (0 to 2), handles: [[part, +1 | -1] …] per handle, why }
   work        { pulled: [numbers of the chosen handles], done }   done: Pull was tapped, the puppet has moved, and the try is over */
(function () {
  'use strict';
  const TR = globalThis.TR, ASK = 'Which handles must be pulled so that the puppet stands like its shadow?';
  const PARTS = ['head', 'armL', 'armR', 'legL', 'legR'], NAME = { head: 'head', armL: 'arm on the left', armR: 'arm on the right', legL: 'leg on the left', legR: 'leg on the right' };      // left and right as seen on the screen: the puppet looks at us
  const STEPS = { h: ['bowed', 'straight', 'thrown back'], a: ['down', 'level', 'up'], l: ['down', 'half lifted', 'lifted high'] }, no = p => PARTS.indexOf(p), side = p => p.endsWith('L') ? -1 : 1;
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

  /* ---------- the rule: every pulled handle moves each part on its strings one step, up or down; pulls on one part add up; past the last step the strings jam and nothing moves ---------- */
  const sum = (d, pulled) => pulled.reduce((s, h) => { for (const [p, k] of d.handles[h]) s[no(p)] += k; return s; }, d.start.slice());
  const jam = s => PARTS.filter((_, i) => s[i] < 0 || s[i] > 2), fits = (d, pulled) => TR.same(sum(d, pulled), d.target);
  const pose = (d, pulled) => { const s = sum(d, pulled); return jam(s).length ? d.start : s; };
  /** The handles in an order in which no part is ever pulled past its last step on the way. */
  function order(d, pulled) {
    const go = (done, left) => { if (!left.length) return done; for (const h of left) { const q = done.concat(h); if (!jam(sum(d, q)).length) { const r = go(q, left.filter(x => x !== h)); if (r) return r; } } return null; };
    return go([], pulled) || pulled;
  }

  /* ---------- the eight tasks, the same for everybody: start and shadow are the steps of head, left arm, right arm, left leg, right leg ---------- */
  const SHORT = { h: 'head', a: 'armL', b: 'armR', l: 'legL', m: 'legR' };      // a b the arms, l m the legs, each left and right as seen on the screen
  const task = (start, target, handles, answer, why) => () => ({ ask: ASK, retry: false, data: { start: [...start].map(Number), target: [...target].map(Number), handles: handles.split(' ').map(h => h.match(/[hablm][+-]/g).map(x => [SHORT[x[0]], x[1] === '+' ? 1 : -1])), why }, answer });
  const TASKS = {
    v1: task('00000', '11000', 'a+ h+ m+', [0, 1], 'A pull moves everything on its strings one step. The shadow lifts its head and the arm on the left: handles 1 and 2.'),
    v2: task('00000', '11010', 'a+m+ h+ l+m+ a+l+', [1, 3], 'The leg on the right stays down: not 1, not 3. Handle 4 lifts the arm and leg on the left, 2 the head.'),
    v3: task('00000', '11201', 'h+b+ a+b+ a+ m+', [0, 1, 3], 'Two steps for the arm on the right: 1 and 2. They lift the other arm too, so not 3. Handle 4 lifts the leg.'),
    v4: task('00100', '11100', 'b+ h+l+ a+l+ h+a+b-', [0, 3], 'Handle 4 lifts the head and the arm on the left, but lets the other arm down. Handle 1 brings that arm back up.'),
    v5: task('00001', '02111', 'b+ h+a+ a+l+ a+b+l+ l-', [2, 3, 4], 'The arm on the left needs 3 and 4. Together they lift the leg below it one step too far, and 5 takes it back.'),
    v6: task('01101', '02202', 'a+b- b+m+ a+m- h-l+ b+', [0, 1, 4], 'Handle 1 lifts the arm on the left but lets the other one down. So that one needs two pulls up: 2 and 5.'),
    v7: task('11100', '22120', 'h+b-l+ h+ a+m+ h-b+l+ a+', [0, 1, 3, 4], 'Handles 1 and 4 undo each other at the head and one arm, but lift the leg twice. Then 2 and 5 do the rest.'),
    v8: task('00000', '10101', 'b+ h+m+ a+l+ a+', [0, 1], 'The arm on the left stays down: not 3, not 4. Handles 1 and 2 lift the head, the other arm and a leg.')
  };

  /* ---------- the figure, in units around the middle of its shoulders ---------- */
  const W = 336, H = 318, PX = 86, SX = 252, FY = 158, ARM = [14, 90, 150], LEG = [0, 50, 100], HEAD = [36, 0, -36], rad = x => x * Math.PI / 180, SHO = [20, 8], HIP = [10, 60], REACH = 48, THIGH = 38, NECK = -3;
  const DEG = { h: HEAD, a: ARM, l: LEG }, deg = (p, step) => DEG[p[0]][step] * (p === 'head' ? 1 : -side(p)), spin = (x, y, a) => [x * Math.cos(rad(a)) - y * Math.sin(rad(a)), x * Math.sin(rad(a)) + y * Math.cos(rad(a))];
  /** Where a string is tied on a part, for each step of the part. */
  const TIE = { a: [REACH, 24, 0], l: [36, 12, 60], h: [[19, -41], [-8, -49], [-32, -36]] };
  function tie(part, step, slot) {
    const s = side(part), a = deg(part, step);
    if (part === 'head') { const [x, y] = spin(...TIE.h[slot], a); return [x, y + NECK]; }
    if (part[0] === 'a') { const [x, y] = spin(step ? 0 : s * 12, TIE.a[slot], a); return [s * SHO[0] + x, SHO[1] + y]; }      // on an arm that hangs the arrows sit on its outer side: the arm can be seen, and they are nowhere near the leg
    const q = TIE.l[slot], [x, y] = spin(0, Math.min(q, THIGH), a); return [s * HIP[0] + x, HIP[1] + y + Math.max(0, q - THIGH)];
  }
  const turn = (a, b, inner) => `<g class="vpuppet-turn" style="--a:${a}deg;--b:${b}deg">${inner}</g>`;
  /** The figure in a pose; it turns there from the pose before. bare: without face and buttons (the shadow). */
  function figure(now, was, bare) {
    was = was || now; const limb = (p, inner) => turn(deg(p, was[no(p)]), deg(p, now[no(p)]), inner), back = (p, inner) => turn(-deg(p, was[no(p)]), -deg(p, now[no(p)]), inner), face = x => bare ? '' : x;
    const arm = p => `<g transform="translate(${side(p) * SHO[0]} ${SHO[1]})">${limb(p, `<path class="vpuppet-limb" d="M0 0V${REACH - 6}"/><path class="vpuppet-sleeve" d="M0 0V${REACH - 13}"/><circle class="vpuppet-skin" cy="${REACH}" r="8"/>`)}</g>`;
    const leg = p => { const s = side(p); return `<g transform="translate(${s * HIP[0]} ${HIP[1]})">${limb(p, `<path class="vpuppet-limb" d="M0 0V${THIGH}"/><path class="vpuppet-pants" d="M0 0V${THIGH}"/><g transform="translate(0 ${THIGH})">${back(p, `<path class="vpuppet-limb" d="M0 0V30"/><path class="vpuppet-pants" d="M0 0V28"/><path class="vpuppet-shoe" d="M${-6 * s} 27h${12 * s}q${9 * s} 1 ${9 * s} 11h${-21 * s}z"/>`)}</g>`)}</g>`; };
    const head = `<g transform="translate(0 ${NECK})">${limb('head', `<path class="vpuppet-limb" d="M0 0V-8"/><path class="vpuppet-skin" d="M16-27q17 0 21 3.5q1.5 5-20 7.5"/><circle class="vpuppet-skin" cy="-23" r="18"/>${face('<circle class="vpuppet-ink" cx="7" cy="-28" r="2.6"/><path class="vpuppet-line" d="M4-13q5 3 9 0"/><circle class="vpuppet-cheek" cx="0" cy="-17" r="3.4"/>')}<path class="vpuppet-hat" d="M-19-27q0-16 19-16q12 0 17 9q-10-3-20 0q-9 2-16 7z"/>`)}</g>`;
    return `${leg('legL')}${leg('legR')}<path class="vpuppet-body" d="M-21 1q21-7 42 0q3 10-3 27l2 34q-20 7-40 0l2-34q-6-17-3-27z"/>${face('<path class="vpuppet-line" d="M-17 46q17 6 34 0"/>' + [14, 25, 36].map(y => `<circle class="vpuppet-ink" cy="${y}" r="2.2"/>`).join(''))}${arm('armL')}${arm('armR')}${head}`;
  }
  /** The three places of every hand, knee and nose, as dots on a thin arc. */
  const ARCS = (() => {
    const one = (x, y, r, from, angles) => { const at = a => { const [p, q] = spin(...from.map(v => v * r), a); return `${(x + p).toFixed(1)} ${(y + q).toFixed(1)}`; }; return `<path d="M${at(angles[0])}A${r} ${r} 0 0 ${angles[2] > angles[0] ? 1 : 0} ${at(angles[2])}"/>` + angles.map(a => { const [p, q] = at(a).split(' '); return `<circle cx="${p}" cy="${q}" r="2.1"/>`; }).join(''); };
    return `<g class="vpuppet-arcs">${['armL', 'armR'].map(p => one(side(p) * SHO[0], SHO[1], REACH + 15, [0, 1], ARM.map(a => -side(p) * a))).join('')}${['legL', 'legR'].map(p => one(side(p) * HIP[0], HIP[1], THIGH + 15, [0, 1], LEG.map(a => -side(p) * a))).join('')}${one(0, NECK, 50, [0.87, -0.49], HEAD)}</g>`;
  })();

  /* ---------- the handles and their strings ---------- */
  const hx = (d, h) => W / 2 + (h - (d.handles.length - 1) / 2) * 64;
  /** Every string with its place on the part: on the left arm the first handle is tied furthest out, on the right arm the last one; on the head a string that pulls down is tied in front. */
  function strings(d) {
    const all = d.handles.flatMap((hs, h) => hs.map(([part, k], j) => ({ h, j, of: hs.length, part, k })));
    for (const p of PARTS) { const mine = all.filter(s => s.part === p); if (p === 'armR' || p === 'head') mine.reverse(); if (p === 'head') mine.sort((x, y) => x.k - y.k); mine.forEach((s, i) => { s.slot = i; }); }
    return all;
  }
  const tag = s => `<path d="${s.k > 0 ? 'M-9 9.5v-14l9-9l9 9v14z' : 'M-9-9.5v14l9 9l9-9v-14z'}"/><text text-anchor="middle" y="${s.k > 0 ? 6.5 : 3}">${s.h + 1}</text>`;
  /** Handles, strings and puppet. now, was: the poses; on: the chosen handles; bad: the parts that jam. */
  function rig(d, on, now, was, bad) {
    was = was || now; const px = (s, q) => { const [x, y] = tie(s.part, q[no(s.part)], s.slot); return [PX + x, FY + y]; }, cls = s => (on.includes(s.h) ? ' on' : '') + (on.includes(s.h) && bad && bad.includes(s.part) ? ' jam' : '');
    const line = s => { const x0 = hx(d, s.h) + (s.j - (s.of - 1) / 2) * 15, y0 = on.includes(s.h) ? 50 : 41, go = q => { const [x, y] = px(s, q), dx = x - x0, dy = y - (s.k > 0 ? 12 : 8) - y0; return [(Math.atan2(dy, dx) * 180 / Math.PI).toFixed(2), (Math.hypot(dx, dy) / 100).toFixed(4)]; }, a = go(was), b = go(now); return `<path class="vpuppet-string${cls(s)}" d="M0 0H100" style="--x:${x0}px;--y:${y0}px;--a:${a[0]}deg;--p:${a[1]};--b:${b[0]}deg;--q:${b[1]}"/>`; };
    const S = strings(d), knot = s => { const a = px(s, was), b = px(s, now); return `<g class="vpuppet-move" style="--ax:${a[0].toFixed(1)}px;--ay:${a[1].toFixed(1)}px;--bx:${b[0].toFixed(1)}px;--by:${b[1].toFixed(1)}px"><g class="vpuppet-tag${s.k > 0 ? '' : ' down'}${cls(s)}">${tag(s)}</g></g>`; }, chosen = s => on.includes(s.h);
    const knots = S.filter(s => chosen(s) && bad && bad.includes(s.part)).map(s => { const [x, y] = px(s, now), x0 = hx(d, s.h) + (s.j - (s.of - 1) / 2) * 15; return `<path class="vpuppet-knot" transform="translate(${((x + x0) / 2).toFixed(1)} ${((y + 50) / 2).toFixed(1)})" d="M-8 2q-2-9 6-8t5 9t-9 3t2-11t12 1t-3 10"/>`; }).join('');
    return `${S.filter(s => !chosen(s)).map(line).join('')}<g transform="translate(${PX} ${FY})">${ARCS}${figure(now, was)}</g>${S.filter(chosen).map(line).join('')}${knots}${S.filter(s => !chosen(s)).concat(S.filter(chosen)).map(knot).join('')}${d.handles.map((_, h) => `<g class="vpuppet-grip${on.includes(h) ? ' on' : ''}" transform="translate(${hx(d, h)} ${on.includes(h) ? 12 : 3})"><rect x="-27" y="0" width="54" height="37" rx="11"/><text text-anchor="middle" y="25.5">${h + 1}</text></g>`).join('')}`;
  }
  const shadow = (d, x, ok) => `<g data-k="shadow" class="vpuppet-shadow${ok ? ' ok' : ''}" transform="translate(${x} ${FY})">${ok ? '' : ARCS}${figure(d.target, null, true)}</g>`;
  const HATCH = '<defs><pattern id="vpuppet-h" width="6.5" height="6.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="vpuppet-h0" width="6.5" height="6.5"/><path class="vpuppet-h1" d="M0 0V6.5"/></pattern></defs>';
  function plate(item, w, box) {
    const d = item.data, k = Math.min(box.w / W, Math.max(box.h, 230) / H, 1.75), s = sum(d, w.pulled);
    return `<div class="vpuppet" style="width:${Math.floor(W * k)}px;height:${Math.floor(H * k)}px"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${HATCH}<g data-at="shadow">${shadow(d, SX)}</g><g data-at="rig">${rig(d, w.pulled, w.done ? pose(d, w.pulled) : d.start, d.start, w.done ? jam(s) : null)}</g></svg>${d.handles.map((hs, h) => `<button class="vpuppet-btn" data-do="h${h}" aria-pressed="${w.pulled.includes(h)}" aria-label="Handle ${h + 1}: ${hs.map(([p, way]) => `arrow ${way > 0 ? 'up' : 'down'} at the ${NAME[p]}`).join(', ')}" style="left:${(100 * (hx(d, h) - 31) / W).toFixed(2)}%;width:${(6200 / W).toFixed(2)}%;height:${(5200 / H).toFixed(2)}%"></button>`).join('')}</div>`;
  }

  /* ---------- the place ---------- */
  const say = a => PARTS.map((p, i) => NAME[p] + ' ' + STEPS[p[0]][a[i]]).join(', ');
  TR.place({
    id: 'vpuppet', name: 'Puppet', version: 1, visitor: true, ideas: [], script: TASKS,
    how: 'Tap a handle to choose it, tap it again to let go. The arrow on a string shows which way it moves a part: one step, from dot to dot. Nothing moves until you tap “Pull”. If a part would go past its last dot, the strings get stuck and nothing moves at all.',
    levels: ['one', 'two', 'three', 'four', 'five', 'six'],
    start: () => ({ pulled: [], done: false }), plate, tools: () => '', toolsHeight: () => 44,
    /* Pull moves the puppet and ends the try */
    tap(item, w, id) {
      const m = /^h(\d)$/.exec(id), h = m && +m[1]; if (w.done) return w;
      if (id === 'main') return w.pulled.length ? { pulled: w.pulled, done: true, fixed: 'move' } : w;
      if (!m || !item.data.handles[h]) return w; return { pulled: w.pulled.includes(h) ? w.pulled.filter(x => x !== h) : w.pulled.concat(h).sort(), done: false };
    },
    main: (item, w) => ({ label: 'Pull', ready: w.pulled.length > 0, final: w.done, now: w.done, why: 'Choose at least one handle first.' }),
    value: (item, w) => w.pulled, fill: (item, a) => ({ pulled: a.slice().sort(), done: false }), judge: (item, a) => ({ right: fits(item.data, a) }),
    keys: item => Object.fromEntries(item.data.handles.map((_, h) => [h + 1, 'h' + h])),
    /* the chosen handles are pulled one after another; then the parts are held against the shadow, from the head down */
    run(item, a) {
      const d = item.data, s = sum(d, a), bad = jam(s), right = fits(d, a), steps = pulls(d, a); if (bad.length) return { end: 'breaks', say: `The strings get stuck at the ${NAME[bad[0]]}.`, steps: [{ at: 'rig', show: rig(d, a, d.start, null, bad), ok: false }], work: { pulled: a, done: false } };
      const off = PARTS.find((p, i) => s[i] !== d.target[i]), i = no(off), by = off ? s[i] - d.target[i] : 0;
      steps.push(right ? { at: 'shadow', show: shadow(d, PX, true), ok: true } : { at: 'shadow', ok: false });
      return right ? { end: 'right', say: 'It stands like its shadow.', steps, work: { pulled: a, done: true } } : { end: 'breaks', say: `The ${NAME[off]} is ${Math.abs(by) === 1 ? 'one step' : 'two steps'} too ${by > 0 ? 'high' : 'low'}.`, steps, work: { pulled: a, done: false } };
    },
    tell(item) { const d = item.data; return { say: d.why, steps: pulls(d, item.answer).concat({ at: 'shadow', show: shadow(d, PX, true), ok: true }), work: { pulled: [], done: false } }; },
    refuted: (item, a) => fits(item.data, a) ? null : { at: 'shadow' },
    why: item => item.data.why,
    words(item, w) { const d = item.data, s = sum(d, w.pulled), bad = w.done ? jam(s) : []; return `The puppet: ${say(w.done ? pose(d, w.pulled) : d.start)}. Its shadow: ${say(d.target)}. ${d.handles.length} handles with strings.` + (w.pulled.length ? ` Chosen: ${list(w.pulled.map(h => h + 1))}.` : '') + (bad.length ? ` The strings are stuck at the ${NAME[bad[0]]}.` : ''); },
    looks: item => [{ pulled: item.data.handles.map((_, h) => h), done: false }, { pulled: item.data.handles.map((_, h) => h), done: true }, { pulled: item.answer, done: true }],
    thumb(item, box) { return `<svg viewBox="-92 -64 184 220" width="${box.w}" height="${box.h}" aria-hidden="true">${figure(item.data.target)}</svg>`; },
    /* the picture on the first page: another pose, on two strings that hang from a cross of wood */
    cover: () => `<svg viewBox="-150 -118 300 262" aria-hidden="true"><path class="vpuppet-wood" d="M-78-94L78-104M-14-112L18-84"/><path class="vpuppet-string bare" d="M-74-94L-44-34M74-104L68 8M2-98L8-46M-34-98L-39 78"/>${figure([2, 2, 1, 1, 0])}</svg>`,
    rule: { sum, order, pose, tags: (d, now) => strings(d).map(s => tie(s.part, now[no(s.part)], s.slot)) }
  });
  /** One step per handle, in an order that never jams on the way. */
  function pulls(d, a) { const o = order(d, a); return o.map((_, i) => ({ at: 'rig', show: rig(d, o.slice(0, i + 1), sum(d, o.slice(0, i + 1)), sum(d, o.slice(0, i))), ok: true })); }
})();
