/* The flow without a screen: the app's own js/ui/flow.js in Node, with stand-ins for everything it draws. Whatever goes through the flow (levels, shelf, cards, sheets) can be tested in every type within seconds.
     const { TR, F, at, begin, answer, home } = stage();
     begin(S)      hands a save to the flow (a new one without S) and forgets what lay open
     at            what lies open now: at.item { item, o, st } a puzzle, with the options js/ui/flow.js hands to the item screen · at.sheet { html, o } · at.page { html, label, then } · at.card the card · at.lesson, at.line, at.where, at.visitor · at.home where the app went · at.toasts, at.rows
     answer(how)   answers the open puzzle the way js/ui/item.js does. how: { right } · { quick: true } the quick answer · { skip: 'easy' | 'hard' | 'later' } · { shown: true } "Show it. Counts as a miss." · { help: 1 | 2 } solved with help · { second: true } won back · { fits: true } "My rule fits too"
     tap(act)      taps a button of the open sheet */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { load, root } from './load.mjs';
const none = () => {};
export function stage(extra = []) {
  Object.assign(globalThis, { innerWidth: 390, innerHeight: 844, addEventListener: none, removeEventListener: none });
  globalThis.document = { body: { dataset: {}, append: none }, documentElement: { dataset: {}, style: { setProperty: none } }, addEventListener: none, removeEventListener: none, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, createElement: () => ({ style: {} }), hidden: false };
  const TR = load(extra), at = { toasts: [], rows: [] }, open = (what, x) => { for (const k of ['item', 'page', 'card', 'lesson', 'line', 'where', 'visitor', 'home']) at[k] = null; at[what] = x; };
  TR.composer.lessonsBuilt = 3;
  TR.ui = { $: () => null, $$: () => [], fs: 1, view: () => ({ w: 390, h: 844, wide: false, large: false }), reduced: () => true, wait: () => Promise.resolve(), icon: () => '', voice: '', thumb: () => '', give: none, swap: none, toast: t => at.toasts.push(t), sheet: (html, o) => { at.sheet = { html, o: o || {} }; }, full: (r, html, label, then) => open('page', { html, label, then }) };
  TR.sound = { play: none, set: none, unlock: none }; TR.goal = { line: () => '' }; TR.map = { svg: () => '', fit: none, point: () => [0, 0], H: 400, lineOf: () => [], hills: () => [] };
  TR.playtest = { errors: [], state: S => S.pt || (S.pt = { notes: [], rated: [] }), rate: (S, r, t, s, then) => then(), after: (S, w, s, then) => then(), send: none };
  TR.app = { go: (where, again, bye) => open('home', { where, bye }), redraw: none }; TR.climb = Object.assign({}, TR.climb, { back: none }); TR.daily = Object.assign({}, TR.daily, { number: () => 1, state: () => ({}) });
  TR.itemScreen = (r, item, o) => { const st = o.state || { recipe: item.recipe, work: {}, phase: 'answer', tries: 0, first: null, ms: 0 }; open('item', { item, o, st }); return { destroy: none, state: st, item, pause: none, wake: none, refresh: none, busy: false }; };
  TR.lessonScreen = (r, S, move, o, done) => open('lesson', { move, o, done }); TR.lineScreen = (r, S, law, now, told, done) => open('line', { law, now, told, done }); TR.whereScreen = (r, S, plan, w, told, done) => open('where', { plan, w, told, done });
  TR.sealedPage = (r, n, done) => open('page', { html: 'sealed', then: done }); TR.setPage = (r, name, list, done) => open('page', { html: 'set ' + name, then: done }); TR.latePage = (r, S, kinds, done) => open('page', { html: 'late', then: done }); TR.visitorScreen = (r, S, id, o, done) => open('visitor', { id, o, done });
  TR.store.save = () => Promise.resolve(); TR.store.addRow = x => { at.rows.push(x); return Promise.resolve(); }; TR.store.addEvent = none;
  vm.runInThisContext(fs.readFileSync(path.join(root, 'js/ui/flow.js'), 'utf8'), { filename: 'js/ui/flow.js' });
  const F = TR.flow; let S = null; F.card = () => open('card', S.card);
  const begin = save => { S = save || TR.store.fresh(); S.settings.playtest = false; for (const k in at) at[k] = Array.isArray(at[k]) ? [] : null; F.bind(S, { innerHTML: '', onclick: null, onkeydown: null }); return S; };
  const answer = (how = { right: true }) => {
    const { item, o, st } = at.item, r = { recipe: item.recipe, first: null, end: null, second: null, solved: false, skipped: false, passed: false, help: how.help || 0, helped: false, helpBefore: !!(how.help || how.shown), asked: null, ms: how.ms || 40000, tapMs: 900, firstAnswer: null, refuted: null, fits: false, tries: 0, trap: null, without: null }; at.item = null;
    const first = (ok, a) => { r.first = ok; r.firstAnswer = a; r.tries = a === null ? 0 : 1; if (o.onFirst) r.count = o.onFirst(ok, a, st); r.trap = item.trap && a !== null ? { move: item.trap.move, fell: !!how.quick } : null; };
    if (how.skip) Object.assign(r, { skipped: true, why: how.skip, end: 'skip' });
    else if (how.shown) { r.help = 3; r.end = 'shown'; first(false, null); }
    else if (how.help) Object.assign(r, { solved: true, helped: true, tries: 1, end: 'right', trap: item.trap ? { move: item.trap.move, fell: false } : null });
    else if (how.right) { first(true, item.answer); Object.assign(r, { solved: true, end: 'right' }); }
    else { first(false, how.quick && item.trap ? item.trap.answer : { other: 1 }); r.end = 'breaks'; if (how.fits) { r.fits = true; if (o.onUndoFirst) o.onUndoFirst(st); } else if (item.retry) Object.assign(r, { tries: 2, second: !!how.second, solved: !!how.second }); }
    o.onDone(r); return r;
  };
  /** Taps a button of the open sheet. A tap that closes it does what the real one does (js/ui/dom.js). */
  const tap = act => { const s = at.sheet; if (!s) return false; const close = () => { if (at.sheet === s) at.sheet = null; if (s.o.onClose) s.o.onClose(); }; if (act === 'close') close(); else if (s.o.on) s.o.on(act, { dataset: {} }, close, { querySelector: () => null }); return true; };
  return { TR, F, at, begin, answer, tap, save: () => S };
}
