/* The bench: shows one puzzle in the real item screen. dist/bench.html?type=missing.figures&idea=x&level=3&seed=7 or &script=name or &script=controls; &look=dark; &text=130 */
(function () {
  'use strict';
  const TR = globalThis.TR, q = new URLSearchParams(location.search), app = document.getElementById('app');
  if (q.get('look')) document.documentElement.dataset.look = q.get('look');
  if (q.get('text')) TR.ui.size(+q.get('text'));
  if (q.get('calm')) { TR.ui.calm = true; document.documentElement.dataset.calm = '1'; }
  const B = globalThis.BENCH = { errors: [] };
  addEventListener('error', e => B.errors.push(String(e.message)));
  B.make = o => o.script ? TR.scripted(o.type, o.script) : TR.make(o.type, o.idea || TR.placeOf(o.type).ideas[0].id, +(o.level || 1), +(o.seed || 1));
  B.show = (item, state) => { if (B.screen) B.screen.destroy(); B.item = item; B.result = null; B.screen = TR.itemScreen(app, item, { dots: [4, 1], role: 'practice', state, onDone: r => { B.result = r; app.innerHTML = '<pre>' + TR.esc(JSON.stringify(r, null, 1)) + '</pre>'; } }); };
  /** Shows the item with this answer already filled in: 'answer', 'trap', 'without' or an answer. */
  B.fill = what => { const it = Object.assign({}, B.item, { guide: null }), p = TR.places[it.place], a = what === 'answer' ? it.answer : what === 'trap' ? it.trap && it.trap.answer : what === 'without' ? it.law && it.law.without : what; if (a === undefined || a === null) return false; B.show(it, { recipe: it.recipe, work: p.fill(it, a), phase: 'answer', tries: 0, first: null, firstAnswer: null, end: null, ms: 0, tapMs: null, guide: null, verdict: null, fits: false, refuted: null }); return true; };
  /** Shows the item in the middle of being played: work number k of looks(item), a full tape, an open choice … */
  B.look = k => { const it = Object.assign({}, B.item, { guide: null }), p = TR.places[it.place], w = p.looks ? p.looks(it)[k] : null; if (!w) return false; B.show(it, { recipe: it.recipe, work: w, phase: 'answer', tries: 0, first: null, firstAnswer: null, end: null, ms: 0, tapMs: null, guide: null, verdict: null, fits: false, refuted: null }); return true; };
  /** What does not fit on this screen. */
  B.fit = () => {
    const bad = [], inside = (n, box, what) => { const a = n.getBoundingClientRect(), b = box.getBoundingClientRect(); if (a.left < b.left - 1 || a.right > b.right + 1 || a.top < b.top - 1 || a.bottom > b.bottom + 1) bad.push(what + ' ' + Math.round(a.width) + '×' + Math.round(a.height) + ' in ' + Math.round(b.width) + '×' + Math.round(b.height)); };
    const plate = app.querySelector('.plate'), stage = app.querySelector('.stage'), tools = app.querySelector('.tools'), say = app.querySelector('.say');
    for (const c of stage.children) inside(c, plate, 'plate content'); for (const c of tools.children) inside(c, tools, 'tools content');
    for (const n of tools.querySelectorAll('[data-do]')) inside(n, tools, 'key ' + n.dataset.do);
    if (say.scrollHeight > say.parentElement.clientHeight + 1) bad.push('line too long: ' + say.textContent);
    for (const n of app.querySelectorAll('[data-do]')) { const r = n.getBoundingClientRect(); const least = n.closest('.tools') ? 43.5 : 35.5; if (r.width < least || r.height < least) bad.push('small target ' + n.dataset.do + ' ' + Math.round(r.width) + '×' + Math.round(r.height)); }
    for (const n of app.querySelectorAll('.tools button, .bar button')) if (n.scrollWidth > n.clientWidth + 1) bad.push('text cut in ' + (n.dataset.do || n.dataset.ui) + ': ' + n.textContent);
    const words = n => { const x = document.createRange(); x.selectNodeContents(n); return x; };
    for (const n of app.querySelectorAll('.tools button.cs-b')) { const h = words(n).getBoundingClientRect().height; if (h > n.clientHeight + 1) bad.push('text runs out of its button ' + (n.dataset.do || '') + ' by ' + Math.round(h - n.clientHeight) + ': ' + n.textContent.slice(0, 40)); }
    { const c = stage.querySelector('.vo-b p'), f = stage.querySelector('.vo-f'), v = f && f.closest('.vo'); if (c && f && !v.classList.contains('bounce')) { const over = Math.max(0, ...[...words(c).getClientRects()].map(z => z.bottom - f.getBoundingClientRect().top)); if (over > 4) bad.push('the fact covers the claim by ' + Math.round(over) + ': ' + c.textContent.slice(0, 30)); } }
    const slot = app.querySelector('.item.told .slot');      // the label “Solution” reaches into the plate: no word may lie under it
    if (slot) { const c = getComputedStyle(slot, '::before'), r = slot.getBoundingClientRect(), wide = parseFloat(c.width) + parseFloat(c.paddingLeft) * 2, x = r.left + parseFloat(c.left) - (c.transform === 'none' ? 0 : wide / 2), y = r.top + parseFloat(c.top), w = wide, h = parseFloat(c.height); for (const n of stage.querySelectorAll('*')) if ([...n.childNodes].some(z => z.nodeType === 3 && z.textContent.trim())) for (const z of words(n).getClientRects()) if (z.width && z.left < x + w && z.right > x && z.bottom > y + 3 && z.top < y + h) bad.push('the label Solution covers: ' + n.textContent.trim().slice(0, 30)); const l = slot.querySelector('.line'); if (l && l.firstElementChild && l.firstElementChild.getBoundingClientRect().top < y + h - 3) bad.push('the label Solution covers the solution'); if (l && l.scrollHeight > l.clientHeight + 2) bad.push('the solution has to be scrolled by ' + (l.scrollHeight - l.clientHeight)); }
    const box = plate.getBoundingClientRect();      // words that stick out of the picture
    for (const n of stage.querySelectorAll('*')) if ([...n.childNodes].some(t => t.nodeType === 3 && t.textContent.trim())) { const r = n.getBoundingClientRect(); if (r.width && (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1)) bad.push('words stick out: ' + n.textContent.trim().slice(0, 30)); }
    for (const root of [stage, tools]) for (const n of root.querySelectorAll('*')) { if (n.namespaceURI !== 'http://www.w3.org/1999/xhtml') continue; const c = getComputedStyle(n); if ((c.overflowX === 'hidden' && n.scrollWidth > n.clientWidth + 1 || c.overflowY === 'hidden' && n.scrollHeight > n.clientHeight + 2) && n.textContent.trim() && c.clipPath === 'none' && n.clientWidth > 2) bad.push('cut off in ' + (n.className || n.tagName) + ': ' + n.textContent.trim().slice(0, 30)); }
    return [...new Set(bad)];
  };
  if (q.get('type')) B.show(B.make({ type: q.get('type'), idea: q.get('idea'), level: q.get('level'), seed: q.get('seed'), script: q.get('script') }));
})();
