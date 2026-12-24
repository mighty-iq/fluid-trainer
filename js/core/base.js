/* Base: the one global, random numbers, small helpers. No DOM here. */
(function (root) {
  'use strict';
  const TR = root.TR = root.TR || {};
  TR.version = '0.1.0';

  /* ---------- random numbers: the same seed gives the same puzzle on every device ---------- */
  TR.hash = function (text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
    return h >>> 0;
  };
  /** A random stream. r() is in [0,1). */
  TR.rng = function (seed) {
    let a = typeof seed === 'number' ? seed >>> 0 : TR.hash(String(seed));
    const r = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.int = n => Math.floor(r() * n);
    r.range = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
    r.chance = p => r() < p;
    r.pick = list => list[Math.floor(r() * list.length)];
    r.shuffle = list => {
      const x = list.slice();
      for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
      return x;
    };
    r.sample = (list, n) => r.shuffle(list).slice(0, n);
    return r;
  };

  /* ---------- helpers ---------- */
  TR.clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  TR.same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  TR.clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  TR.sum = list => list.reduce((s, x) => s + x, 0);
  TR.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  TR.sig = x => 1 / (1 + Math.exp(-x));
  TR.logit = p => Math.log(p / (1 - p));
  TR.med = list => { const s = list.slice().sort((a, b) => a - b); return s.length ? s[(s.length - 1) >> 1] : 0; };

  /* ---------- registries: filled by the files that load after this one ---------- */
  TR.places = {};
  TR.helps = {};
  TR.worlds = {};
  TR.laws = {};
  TR.registry = [];          // one entry per puzzle type, from data/registry.js
  TR.brand = {};
  TR.params = {};
  TR.type = id => TR.registry.find(t => t.id === id);

  /* ---------- one hill, several worlds ----------
     A hill stands on the map ("Keep it going"). Each of its worlds (numbers, beads …) is a place: a file of its own, puzzles of its own, a record of its own in the save. Most hills have one.
     Only what means the hill asks for it: the map and its sheet, the places of a line, the count of places. */
  const row = id => TR.registry.find(t => t.id === id || t.place === id);
  /** The hill of a type or of a place. A setting of real life and a visitor stand for themselves. */
  TR.hillOf = id => { const t = row(id); return t ? t.hill || t.place : id; };
  /** The rows of a hill, one for each of its worlds. */
  TR.worldsOf = hill => TR.registry.filter(t => !t.case && (t.hill || t.place) === hill);
  /** What players read. A place on a hill with several worlds: "Keep it going, with beads"; short, and for a hill: "Keep it going". */
  TR.nameOf = (id, short) => { const p = TR.places[id] || TR.places[(TR.worldsOf(id).find(t => TR.places[t.place]) || {}).place]; return !p ? '' : p.world && !short && p.id === id && TR.worldsOf(TR.hillOf(id)).length > 1 ? p.name + ', with ' + p.world : p.name; };
  /** The highest height a place is dealt at: 12, unless it says otherwise. */
  TR.topOf = id => TR.places[id] && TR.places[id].top || TR.params.level.levels;
  /** The word for the world of a place. The first places don't say theirs: nobody needs it before a second world is there. */
  const FIRST = { missing: 'figures', flaw: 'figures', carry: 'figures', sort: 'figures', guess: 'figures', teach: 'figures', transform: 'pictures', order: 'pictures', twoways: 'pictures', sequence: 'numbers', probe: 'numbers' };
  TR.worldOf = id => TR.places[id] && TR.places[id].world || FIRST[id] || '';
})(typeof window !== 'undefined' ? window : globalThis);
