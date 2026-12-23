# CONTRACTS-LOOP — the rest of the second build

Version 1, 23 December 2026. For everyone who builds the parts of the loop that are still missing: moves 2 and 3, *Show me*, sealed puzzles and the draw, visitors, Climb, weekly goal, new land, *stuck*, pool file. PLAN §3.5, §4.1, §4.4, §7 (Stuck), §9 and §12 say what a player gets; this file says who builds which file and how the parts talk to each other. Numbers come from `params.json`. Where this file and the code of a finished part differ, the code wins and this file is corrected.

## 1. Who owns which file

| Part | Files (only the owner edits them) |
|---|---|
| **E Engine** | `js/engine/composer.js`, `js/engine/moves.js` (new), `js/engine/measure.js` (new: draw, sealed, visitors' schedule), `js/engine/stuck.js` (new), `js/core/store.js`, `tests/season.test.mjs`, `tests/loop.test.mjs` (new) |
| **S Sealed puzzles and pool file** | `data/sealed.js` (written by `tools/workshop/sealed.mjs`, new), `js/engine/pool.js` (new), `docs/dev/WHAT-WE-WILL-SAY.md` (new), `tests/sealed.test.mjs`, `tests/pool.test.mjs` |
| **F Flow and lessons** | `js/ui/flow.js`, `js/ui/line.js`, `js/ui/lesson.js` (new; the first lesson moves there), `styles/loop.css` (new), `tests/e2e/flow_test.py` |
| **H Show me** | `js/ui/item.js`, `data/helps.js` (new), `tests/helps.test.mjs`, `tests/e2e/item_test.py` |
| **C Climb, goal, the three tabs** | `js/ui/climb.js` (new), `data/climb.js` (written by `tools/climb.mjs`, new), `js/ui/app.js`, `js/ui/you.js`, `js/ui/map.js`, `styles/climb.css` (new), `tests/climb.test.mjs`, `tests/e2e/tabs_test.py` (new) |
| **V Visitors** | `js/ui/visitor.js` (new, builder V1), `js/visitors/<id>.js`, `styles/visitor-<id>.css`, `tests/visitor-<id>.test.mjs` |

`js/core/place.js`, all places, `js/engine/level.js`, `record.js`, `lines.js` and `params.json` are frozen; the lead changes them on request (`scratch/build/requests-loop.md`, one line per request). `tools/manifest.json`: each owner adds the lines for their own new files, nothing else. No commits by builders.

## 2. The save

New fields, made by `TR.store.fresh` and filled in for old saves by `migrate` (owner E):

```
settings.left      main button on the left (false)
settings.unseen    only types that work without sight (false)
settings.draw      the draw is on (default: TR.brand.draw, which is false in test builds)
goal               null | 6 | 12 | 24      week: { id, rounds }      id = whole weeks since Monday, 5 January 1970, UTC
moves              { fits|settle|else: { step: 0…4, n, cue: day|null, last: [[clean 0|1, day, home 'puzzle'|'life'] …max 10], own: day|null, look: day|null } }
draws.coins        { place: 0|1 }          drawn once, the first time a place opens
draws.visitors     nine ids, shuffled within each set of three (set 1 = V1–V3 … is NOT fixed: the nine are shuffled as a whole)
sealed             { band: 0|1|2|null, order: { kind: [16 numbers, shuffled] }, done: { kind: [{ n, ok, part: 'before'|'after', round }] }, last: round }
visitors           { done: { id: { round, puzzles, right, of, knew: true|false|null, stopped } }, last: round, visit: number, notToday: round }
climb              { week, i, misses, marks: [1|0 …], over }      and best: [{ week, right }] (last twelve)
stuck              { on: null | { kind, change, from, until, before: [right, of] }, past: […max 6], quiet: { kind: round } }
```

An old save whose player is past the round of a lesson gets the lessons one by one, never two in a visit.

## 3. Steps of the plan

The composer stays the only place that decides what comes. New kinds of step:

| Step | Made by | Played by | Reported with |
|---|---|---|---|
| `{ what: 'lesson', move }` | `C.second` | `TR.lessonScreen(root, S, move, play, done)`; `done({ known })` | `TR.moves.taught(S, move, known, day)`, then `C.left(S, step, null, null, day)` |
| `{ what: 'sealed', kind, part, list: [{ type, recipe, n }, …] }`, one or two puzzles, one dot | `C.second` | two item screens in a row with `sealed: true` | `TR.measure.sealed(S, step, [ok, ok], day)`, then `C.left` |
| A round that is a visitor: `S.plan = { round, visitor: id, slots: [], i: 0, … , step: { what: 'visitor', id } }` | `C.start` | `TR.visitorScreen(root, S, id, o, done)`; `done({ right, of, knew, stopped })` or `done(null)` for *Not today* | `TR.measure.visited(S, id, result, day)`; the round counts for goal and visit, not for the 12-round floors |

`C.left(S, step, null, null, day)` works for every step without a puzzle. After a restart in the middle, `S.now` holds `{ mode: 'sealed'|'visitor'|'lesson', at, state }`; a sealed puzzle or a visitor's puzzle that was open comes back with the same work.

**Order of claims on the second place:** lesson · question about a line · third place of a dotted line · sealed pair · new type · held-back piece (from round 124; the function returns null while no trained type has held pieces) · floor · least practised.

**The draw** (`TR.measure`): `on(S)`; `closed(S, kind)` true for a kind that must not be dealt, opened by itself or be used by Climb, New land or a sent puzzle's "stay here"; with the draw off nothing is closed and no sealed pair comes. A kind opened early by hand: `S.measureOpened[kind] = round`. The band is set once, before the first sealed puzzle, from the level at that moment.

## 4. Moves (`TR.moves`, owner E; screens F)

- `due(S)` → move or null. `mode(S, item, role)` → `{ cue: text | null, after: true | false, move }` for a puzzle that is about to be shown. `first(S, item, answer, day, home)` after the first try. `taught(…)`. `mine(S)` → `[{ move, name, step, own, last }]` for *You*.
- A **chance** is a puzzle with `item.trap.move === move`, not a law puzzle, not a rematch, role practice or case. `home` is 'life' for the three case forms, otherwise 'puzzle'. The mistake is made if the first answer is the trap's answer (`same` where the place has it).
- After a lesson: four chances *cued* (the question stands after the puzzle's own question), then four *asked after*, then silent. The composer sees to it that at least one of six practice puzzles is a chance for a move that is not silent yet, if a type in play can give one at this level.
- Three mistakes in the last five chances: one step back (silent → asked after → cued), at most once in ten chances. *Own* as in PLAN §4.1. After 30 days `look` starts again.
- Lessons use the player's own types: traps of the move at level 3 to 5 from types in play; if there are fewer than two, from any open type.
- **"What decided it?"** (asked after): after the verdict of the first or second try, before *Next*, at most one per puzzle and two extra questions per round. The player taps one thing on the plate (`data-at`). Right is what `p.refuted(item, trap answer)` or, for 'settle', the test with the greatest worth names; for 'else' the two readings are shown as two cards and the player taps the thing that would tell them apart, or *Nothing here*. No right or wrong mark for the player: the thing lights up, one sentence, done. An item for which no such thing can be computed is not asked about.
- Nobody reads "move". The three questions are the names: *Does it fit everything?*, *What would settle it?*, *What else fits?*

## 5. Show me (`TR.helps`, owner H)

`TR.helps[place] = (item, work) => ({ ask: 'fits'|'settle'|'else', where, say })`. Three taps on *Show me* in the bar (from the second build on, between *Undo* and *Skip*):
1. **Which question fits here:** the question and one short sentence for this kind of puzzle (at most 14 words, the same for every puzzle of the place).
2. **Where to look:** `where` is a `data-at` or `data-do` on the screen, which gets a ring, and `say` a sentence computed from this puzzle (at most 16 words). It points, it never gives the answer or a part of it.
3. **The rule played once:** `tell(item, work)` as after a second miss; the puzzle is over.

Used help is kept in the state (`st.help` 0 to 3) and in the result (`r.help`). A solution after help 1 or 2 is `solved: true, first: null, helped: true`: it lights nothing, moves no level and no gauge, counts as met but not as won, and puts a sister on the Rematch shelf. A miss with help counts as a miss. Help 3 before a first try counts as a miss and is told. The rows carry `help`. *Show me* is hidden in guided puzzles, sealed puzzles, visitors, Climb, the wall, the Daily Machine, and while a run is on.

## 6. The item screen (owner H)

New options of `TR.itemScreen`: `sealed: true` (one try; no run, no reason, no solution: after *Check* one line, "That’s right." or "Not this one.", then *Next*; no *Skip*, no *Show me*, no "My rule fits too"), `single: true` (one try with the run, then *Next*; used by Climb), `after: { text, targets, say }` (the question "What decided it?" after the verdict), `cue`. `settings.left` mirrors the bar. With `sealed` the row's role is `sealed`, for a visitor `visitor`, in Climb `climb`.

## 7. Sealed puzzles (owner S)

`TR.sealed = { version, kinds: { 2: { type, bands: [[16 recipes], [16], [16]] }, … } }` for the six kinds 2, 7, 8, 10, 13, 15 and their types `sort.figures, lineup, who, barter, evidence, fault`. They are built only from the ideas with `held: true` of these places. In a band the sixteen puzzles are equally hard as far as our difficulty says, half with few and half with many steps, no two look alike, and the sixteen numbers can be cut into any two sets of six without one set being harder (show it by drawing sets). `tests/sealed.test.mjs` fails if a recipe no longer rebuilds the same puzzle (digest per puzzle), if a held idea can be dealt anywhere else, or if a second program disagrees with an answer. Law and trap are allowed, but the band's sum of both is balanced.

**Pool file** (`TR.pool.make(S, rows, events)` → text; `TR.pool.mine(S)` → what *You* shows): CONTRACTS §13. `mine` gives finished sentences for "never practised", visitors and the three questions, with "Too early to say." as a full answer; "up" only from the limits in `params.up`. `WHAT-WE-WILL-SAY.md` states, before any file has been read, the sentence for each possible result of each question in PLAN §9.4.

## 8. Visitors (owner V)

A visitor is a place with `visitor: true` and eight fixed puzzles, the same for everybody:

```
TR.place({ id: 'v-…', visitor: true, name, how, levels: [six words, unused], ideas: [], script: { v1() … v8() }, …the functions of the contract… })
```

It is not in the registry of types and has no level, no law, no trap from the three moves unless it is one (then `trap` as usual; it is logged as a silent chance and moves nothing). `TR.scripted('v-…', 'v1')` has to work: V1 asks the lead for the two lines in `place.js`. Puzzles 1 and 8 are easy, 2 to 7 rise. A puzzle takes 20 to 60 seconds. Nothing explains how it works beyond the question line and the "?": finding that out is the point, but nobody may be stuck because a control isn't seen as one.

`TR.visitorScreen(root, S, id, o, done)`: a page "A visitor" with the picture, the sentence "You’ll meet it once. Nobody has shown you how it works.", *Start* and *Not today* · eight item screens with `sealed: true` and a row of eight marks · after four misses in a row the offer *Finish here* · "5 of 8 on a kind you had never seen." with all eight solutions to watch (`tell`), then one question, "Did you know this kind of puzzle?" Yes / No, then done. The first visitor's page also says that visitors are how the app finds out whether anything carries over.

No visitor may use the world, the board or the trick of a trained place. Whoever builds visitors reads no idea files and no laws, only `js/core/place.js`, `js/ui/item.js` and the names in `docs/dev/catalogue.json`.

## 9. Climb, goal, tabs (owner C)

- `TR.climb`: `now(S, time)` → this week's ladder and state; `F.climb()` plays the next rung with `single: true`; two misses end it. The card: "Climb 7 · 11 of 15 · stopped by Last move", a row of fifteen signs, no puzzle given away, the app link and the Chimera link. `data/climb.js` holds 60 weeks of fifteen recipes: at least seven kinds, never a kind of the draw, no law puzzle, level rising from 3 to 12, no idea twice in a week, no type twice in a row, no guide needed (types whose controls the player hasn't seen show the controls puzzle first, uncounted). A recipe that no longer rebuilds its puzzle fails the test.
- **Goal** under *You*: 6, 12 or 24 rounds a week or none; the hours it means at this player's pace; a quiet line of ticks on the card and under *You*. Reaching it gets one sentence. Missing it gets nothing, ever, no colour, no word, no "last week".
- **New land:** a tap on the fog of the map opens the next place this player hasn't met (`C.newLand(S)`, owner E, → type or null; never a closed kind). With nothing left it says so.
- *You* gets "What you can say so far" from `TR.pool.mine(S)` and `TR.moves.mine(S)`, the pool file under *Your progress* ("For adults. Shown in full before it is copied."), *Main button* left or right, *Without sight*.
- In playtest mode: *See a lesson* (1 to 3), *Meet a visitor* (any), *Switch the draw on or off*. These move nothing except the visitor's own result, which is marked `test: true`.
- *Play* gets the tile *Climb* beside Daily Machine and Rematch; the wall moves into the Rematch sheet if four tiles don't fit at 360 px.

## 10. Card and notices (owner F)

At most one notice per card, in this order: opening of round 120 (own scene) · *stuck* · harder offered · goal reached. A notice is one sentence with at most one link.
**Too easy?** After a round with everything right first time and all of it in less than half the usual time: "That was quick. *Harder*?" At most once in three rounds; not in *Harder*.
**Stuck** (`TR.stuck.look(S, day)`, called in `C.finish`, returns `{ text, kind, change }` or null): PLAN §7. The text names the kind of puzzle by its place, what changes and why, never the person: "Crack the lock hasn’t moved for a while. For the next rounds it comes one step lower." After twelve rounds: whether it helped, with both counts.

## 11. For everyone

House rules of `scratch/build/COMMON2.md` hold (words, touch sizes, colours, both looks, no absolute paths, no names). Texts in at most two sentences. No sentence says what the player can't do. Every number a player reads is computed.

**Done** means: own tests pass; `node tests/run.mjs` passes; `tools/build.mjs` runs; screens looked at on 390 × 844, 360 × 560, 640 × 300 and 1366 × 768 in both looks; notes in `scratch/build/loop-<part>-notes.md` with decisions, what was measured and what is open. Two CPUs are shared: one heavy process at a time, browser jobs through `flock -w 1500 /tmp/browser.lock`.
