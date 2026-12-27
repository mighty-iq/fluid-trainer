/* The contract of a place, as code. A place file calls TR.place({...}); an item is plain JSON and is rebuilt from its recipe.

   TR.place({
     id, name, version,
     how        two short sentences for the "?" in the header: how the screen works, never how to solve
     levels     six names, one per pair of levels (1-2, 3-4 … 11-12), at most 24 characters: what the depth marks mean
     world?     the word players read for its world, if its hill has several: 'beads' → "Keep it going, with beads". The id of such a place is the id of its type ('sequence.strings')
     top?, low? the highest and the lowest height it is dealt at (12 and 1 if they are left out). It never comes above its top, however good the player is, and its hill ends there
     ideas      [{ id, lv: [from, to], say, law?, draw(r, level) → item part or null }]
                most? after so many meetings the idea is gone for good, as long as the place has anything else: something that is no puzzle any more once it is known (a thing one takes for granted). Without it an idea is used up after three first-time solutions or five meetings, and comes back when nothing fresh is left
                law: { id, open?, turned?, holds: [1,0,1,1], breaks: { 1: 'why statement 1 fails here' } }  (order of the statements: data/laws)
     script     { name: () → item part }   the fixed puzzles of the opening (first_session)
     script['first_' + idea id]           optional: a guided easy puzzle for an idea that is played differently from the rest of the place; shown once before it, never counted.
                                             The function may carry `once: 'name'`: ideas with the same name share one
     controls() → item part with a guide: one easy puzzle that shows how the screen works and needs no insight

     An item part is { ask, data, answer, trap?, law?, retry?, d?, guide?, level?, sister? }  (level and sister only for script and controls:
       their fixed level, and the idea whose puzzle comes back on the Rematch shelf after a miss):
       ask      the question, at most 80 characters          data    whatever the place needs, plain JSON
       answer   the intended answer                          trap    { move: 'fits'|'settle'|'else'|'plan', answer }: what the untaught habit gives
       law      { id, without, open, turned }                retry   false if only one other answer is left
       d        0..1, how hard inside its level (0.5)        guide   [{ say, at }]: shown step by step; `at` is the data-do to tap, or 'main'
     `draw` may return null: the kit tries the next seed. The seed that worked goes into the recipe.

     start(item) → work                      the first state of the player's own work; plain JSON
     plate(item, work, box) → html           the puzzle, drawn for a box of box.w × box.h px
     tools(item, work, box) → html           the lower part: builder, tray, pad, options
     toolsHeight(item, view) → px            how much height the tools want (default 140; at most 284 at 360 × 560, 319 at 360 × 640 with large text, 148 at 640 × 300)
     tap(item, work, id) → work              a new work; the old one is never changed; the same object when nothing happened. fixed: true in it = something was seen
                                             (a test, the step to a second question): Undo does not go back before it. The screen takes the mark out again
     main(item, work) → { label, ready, final, why?, now? }   now: true = this work ends the try by itself, no tap on the button (a push after which it can't be solved, the last guess) · why: one short sentence, what is still missing (shown when the pale button is tapped) · final: false = the button only moves on inside the puzzle, then tap(item, work, 'main') is called
     ask?(item, work) → text                 the question line, if it changes while one plays (testing first, then answering)
     value(item, work) → answer              what the player says
     fill(item, answer) → work               the work in which this answer stands (the Voice and the explanation use it)
     judge(item, answer) → { right }         right if it looks right
     same?(item, a, b) → true                two answers mean the same (needed if they are not simply equal as JSON)
     keys?(item, work) → { key: data-do }    extra keys of the keyboard
     again?     what the line says on the second try while the answer is still the old one
     ruleFits?  true if a player can hold a rule of their own that fits (Missing piece, Do the same, Probe the box)
     run(item, answer, work) → { end, say, steps, work }     end: right · breaks: something on the screen says no, the last step has ok: false · none: no rule gives this answer; it shakes,
                                             say how many parts don't fit, never which · heavier: fits everything shown, a simpler rule gives something else; costs nothing the first time. An answer that is allowed but not the best (a dearer way) ends as breaks, the last step where the better one goes another way. run and tell get no box
     tell(item, work?) → { say, steps, work } the right rule, played slowly; `say` is why(item); `work` is what the player had
     refuted(item, answer, work?) → { at } | null   the first visible thing the answer contradicts (work: the player's own tests, where there are some)
     why(item) → one sentence, at most 25 words
     words(item, work) → neutral words for what is on screen (screen readers)
     tests?(item, work) → [0 … 1]            one number per test of the player: the share of ideas it was expected to remove, divided by that of the best test there was (goes into the log)
     looks?(item) → [work]                   states in the middle of a puzzle that the fit test should look at (a full tape, an open choice)
     demo?(item) → steps                     optional: the examples move once on a small, empty plate (the card at the end of a round)
     thumb(item, box) → svg                  the solved puzzle, small
     visitor? true for a kind that is met once and never trained: id 'v…', no ideas, eight fixed puzzles script.v1() … v8(); it isn't in the registry (CONTRACTS-LOOP §8)
   })

   data-at="id"  something the run may change: a step { at, show, ok } puts the html `show` inside it. `t` groups steps that play together.
   data-do="id"  something that can be tapped. Use <button> where possible.
   data-k="id"   a piece that moves: the screen glides it from its old place to its new one whenever the html changes. */
(function () {
  'use strict';
  const TR = globalThis.TR, NEED = ['start', 'plate', 'tools', 'tap', 'main', 'value', 'fill', 'judge', 'run', 'tell', 'refuted', 'why', 'words', 'thumb'];
  TR.place = function (p) {
    for (const f of NEED) if (typeof p[f] !== 'function') throw new Error('place ' + p.id + ' has no ' + f + '()');
    if (!/^[a-z]+(\.[a-z]+)?$/.test(p.id)) throw new Error('the id of a place is its type, small letters and at most one dot: ' + p.id);
    if (!p.toolsHeight) p.toolsHeight = () => 140;
    for (const k of ['low', 'top']) if (p[k] !== undefined && !(Number.isInteger(p[k]) && p[k] >= 1 && p[k] <= 12)) throw new Error('place ' + p.id + ': ' + k + ' is a height from 1 to 12');
    if (p.world !== undefined && !(typeof p.world === 'string' && /^\S.{0,15}$/.test(p.world))) throw new Error('place ' + p.id + ': world is one short word that players read');
    p.ideas = p.ideas || []; p.script = p.script || {};
    if (p.visitor && !/^v[a-z]+$/.test(p.id)) throw new Error('the id of a visitor is v and small letters: ' + p.id);
    TR.places[p.id] = p;
    return p;
  };
  /** The kinds that are never trained and met once: ids, in a fixed order. */
  TR.visitors = () => Object.keys(TR.places).filter(k => TR.places[k].visitor).sort();

  const TRIES = 400;
  const finish = (type, p, part, idea, level, seed) => {
    const item = Object.assign({ retry: true, d: 0.5, trap: null, law: null, guide: null }, part);
    item.type = type; item.place = p.id; item.idea = idea; item.level = level; item.seed = seed; item.v = p.version;
    item.recipe = [type, p.version, idea, level, seed.toString(36)].join('~');
    return item;
  };
  /** The place of a type, as its row in the registry says: its own ('sequence.strings'), or the first of its hill ('sequence'). Never another world's: undefined if the file isn't there. */
  const placeOf = TR.placeOf = type => { const t = TR.type(type); return TR.places[t ? t.place : type] || (t ? undefined : TR.places[type.split('.')[0]]); };

  /** Makes a puzzle. Deterministic: the same four arguments give the same item. Null if this idea has nothing for this level. */
  TR.make = function (type, ideaId, level, seed) {
    const p = placeOf(type), idea = p && p.ideas.find(i => i.id === ideaId);
    if (!idea) return null;
    let s = seed >>> 0;
    for (let i = 0; i < TRIES; i++) {
      const part = idea.draw(TR.rng(ideaId + ':' + level + ':' + s), level);
      if (part) {
        if (idea.law && part.law !== null) part.law = Object.assign({ id: idea.law.id, open: !!idea.law.open, turned: !!idea.law.turned }, part.law || {});
        return finish(type, p, part, ideaId, level, s);
      }
      s = TR.hash(s + '+');
    }
    return null;
  };
  /** A fixed puzzle: from the opening script, or 'controls'. */
  TR.scripted = function (type, name) {
    const p = placeOf(type), part = !p ? null : name === 'controls' ? p.controls && p.controls() : Object.prototype.hasOwnProperty.call(p.script, name) && typeof p.script[name] === 'function' ? p.script[name]() : null;      // only the place's own: a code can carry any word
    return part ? finish(type, p, part, '_' + name, part.level || 1, 0) : null;
  };
  /** A puzzle from outside (a friend's machine, a world): the place's own part, with an idea "_tag" that no recipe rebuilds. It is handed to F.play as o.item. */
  TR.custom = (type, part, tag, level) => finish(type, placeOf(type), part, '_' + tag, level || 1, TR.hash(JSON.stringify(part.data) + JSON.stringify(part.answer)));
  /** Rebuilds an item from its recipe. Null if this version of the app does not know it, or if the idea is never dealt at that height: a generator that is asked for one it wasn't made for can search for a minute. */
  TR.remake = function (recipe) {
    const m = /^([a-z.]+)~(\d+)~([A-Za-z0-9_.-]+)~(\d+)~([0-9a-z]+)$/.exec(String(recipe || ''));
    if (!m) return null;
    const p = placeOf(m[1]);
    if (!p || +m[2] !== p.version || !(p.visitor ? m[3][0] === '_' : TR.type(m[1]))) return null;
    if (m[3][0] === '_') return TR.scripted(m[1], m[3].slice(1));
    const lv = +m[4], idea = p.ideas.find(i => i.id === m[3]); if (!idea || lv < Math.max(1, idea.lv[0]) || lv > Math.min(12, idea.lv[1])) return null;
    const item = TR.make(m[1], m[3], lv, parseInt(m[5], 36));
    return item && item.recipe === recipe ? item : null;
  };
  /** Which ideas a place has for a level. */
  TR.ideasFor = (place, level) => TR.places[place].ideas.filter(i => level >= i.lv[0] && level <= i.lv[1]);

  /** Checks an item and the functions of its place against the contract. Returns a list of complaints. */
  TR.lint = function (item) {
    const p = TR.places[item.place], bad = [], say = (ok, what) => { if (!ok) bad.push(what); };
    say(TR.same(item, TR.clone(item)), 'item is not plain JSON');
    say(typeof p.name === 'string' && p.name.length <= 24, 'the place has no plain name');
    if (item.idea[0] !== '_') { const i = p.ideas.find(x => x.id === item.idea); say(i && i.lv[1] <= (p.top || 12) && i.lv[1] >= (p.low || 1), 'the idea lies outside the heights this place is dealt at'); }
    say(item.ask && item.ask.length <= 80, 'ask is longer than 80 characters: ' + item.ask);
    const w0 = p.start(item), box = { w: 336, h: 260 }, keep = JSON.stringify(w0);
    say(TR.same(w0, TR.clone(w0)), 'work is not plain JSON');
    say(typeof p.plate(item, w0, box) === 'string' && typeof p.tools(item, w0, box) === 'string', 'plate and tools return html');
    say(!p.judge(item, p.value(item, w0)).right, 'handing in the start is right');
    const full = p.fill(item, item.answer);
    say(TR.same(p.value(item, full), item.answer) || p.judge(item, p.value(item, full)).right, 'fill and value do not agree');
    say(p.judge(item, item.answer).right, 'the intended answer is not right');
    say(p.main(item, full).ready, 'the filled answer can not be set');
    const good = p.run(item, item.answer, full);
    say(good.end === 'right' && good.steps.every(s => s.ok), 'the run of the right answer does not end right');
    say((good.say || '').split(/\s+/).length <= 14, 'say is longer than 14 words: ' + good.say);
    say(p.why(item).split(/\s+/).length <= 25, 'why is longer than 25 words: ' + p.why(item));
    for (const [name, answer] of [['trap', item.trap && item.trap.answer], ['without', item.law && item.law.without]]) {
      if (answer === undefined || answer === null) continue;
      say(!p.judge(item, answer).right, name + ' is right');
      say(p.refuted(item, answer), name + ' is not refuted by anything visible');
      const r = p.run(item, answer, p.fill(item, answer));
      say(r.end === 'breaks', name + ' ends as ' + r.end);
      say(r.steps.length && r.steps[r.steps.length - 1].ok === false, 'the run of ' + name + ' has no last step with ok: false');
      say((r.say || '').split(/\s+/).length <= 14, 'say is longer than 14 words: ' + r.say);
      const ats = new Set([...p.plate(item, r.work || full, box).matchAll(/data-at="([^"]+)"/g)].map(m => m[1]).concat([...p.tools(item, r.work || full, box).matchAll(/data-at="([^"]+)"/g)].map(m => m[1])));
      for (const s of r.steps) say(!s.at || ats.has(s.at), 'step points at ' + s.at + ', which is not on the plate');
    }
    const t = p.tell(item);
    say(t.steps && t.steps.length && t.steps.every(s => s.ok), 'tell plays only good steps');
    const w1 = p.fill(item, item.trap ? item.trap.answer : item.answer); if (item.trap && p.main(item, w1).now) { const q = p.run(item, item.trap.answer, w1); say(q.work && !p.main(item, q.work).now, 'after a try that ended by itself run hands back no work to go on from'); }
    const all = (w, attr) => new Set([...(p.plate(item, w, box) + p.tools(item, w, box)).matchAll(new RegExp('data-' + attr + '="([^"]+)"', 'g'))].map(m => m[1]));
    for (const [what, steps, w] of [['the right run', good.steps, full], ['tell', t.steps, t.work || full]]) { const ats = all(w, 'at'); for (const s of steps) say(!s.at || ats.has(s.at), what + ' points at ' + s.at + ', which is not on the screen'); }
    let g = w0; for (const s of item.guide || []) { say(s.at === 'main' || all(g, 'do').has(s.at), 'the guide points at ' + s.at + ', which can not be tapped then'); if (s.at !== 'main' || !p.main(item, g).final) g = p.tap(item, g, s.at); }
    say(p.levels.length === 6 && p.levels.every(l => l.length <= 24), 'levels: six names of at most 24 characters'); say(p.how.length <= 420, 'how is longer than 420 characters');
    say(p.words(item, w0).length > 10, 'no words for the screen reader');
    say(/^<svg/.test(p.thumb(item, { w: 160, h: 72 })), 'thumb is not an svg');
    say(JSON.stringify(w0) === keep, 'something changed the work it was given');
    return bad;
  };
})();
