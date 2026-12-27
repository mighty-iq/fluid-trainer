# CONTRACTS-LOOP — the rest of the second build

Version 2, 24 December 2026, after two reviews that didn't see each other (Fable 43 findings, Opus 41). For everyone who builds the parts of the loop that are still missing: the second and third question, *Show me*, sealed puzzles and the draw, visitors, Climb, weekly goal, new land, *stuck*, pool file. PLAN §3.5, §4.1, §4.4, §7, §9, §10, §12 say what a player gets; this file says who builds which file and how the parts talk to each other. **Where this file and PLAN differ, this file wins** (reasons in DECISIONS, 24 December). Numbers live in `params.json`.

## 1. Order and files

**Step 0 (the lead, done before anybody starts):** every field of §2 in `store.js`, the repairs in `record.js`, stubs with the signatures below, all new names in `tools/manifest.json` in the right order. All tests pass.
**First wave:** E, S, H, V. **Second wave:** F, C (they can start against the stubs; they finish when E and H are in).

| Part | Files (only the owner edits them) |
|---|---|
| **E Engine** | `js/engine/composer.js`, `moves.js`, `measure.js` (draw, sealed, visitors' schedule), `stuck.js`, `js/core/store.js`, `tests/season.test.mjs`, `tests/loop.test.mjs`, `tests/fake_places.js` |
| **S Sealed puzzles, pool file** | `data/sealed.js` (written by `tools/workshop/sealed.mjs`), `js/engine/pool.js`, `docs/dev/WHAT-WE-WILL-SAY.md` (a draft until the owner says yes), `tests/sealed.test.mjs`, `tests/pool.test.mjs` |
| **H Show me, item screen** | `js/ui/item.js`, `data/helps.js`, `styles/item2.css`, `tests/helps.test.mjs`, `tests/e2e/item_test.py`, `tests/e2e/guide_test.py` |
| **F Flow and lessons** | `js/ui/flow.js`, `line.js`, `lesson.js`, `styles/loop.css`, `tests/e2e/flow_test.py`, `save_test.py` |
| **C Climb, goal, tabs, playtest** | `js/ui/climb.js`, `data/climb.js` (written by `tools/climb.mjs`), `js/ui/app.js`, `you.js`, `map.js`, `playtest.js`, `styles/climb.css`, `tests/climb.test.mjs`, `tests/e2e/tabs_test.py` |
| **V Visitors** | V1: `js/ui/visitor.js`, `styles/visitor.css`, `tests/e2e/visitor_test.py`. Everyone: `js/visitors/<id>.js`, `styles/<id>.css`, `tests/<id>.test.mjs` |

Frozen: `js/core/place.js`, all places, `level.js`, `record.js`, `lines.js`, `params.json`, `base.css`, `app.css`, `tools/`. Wishes: one line each in `scratch/build/requests-loop.md`; the lead answers. **Nobody touches the manifest.** No commits by builders. An unfinished engine file stops every test of everybody: write it beside the tree and move it in when it loads.

## 2. The save (in `store.js` since step 0)

```
settings.left            main button on the left        settings.unseen   only types that work without sight (list: data/live.json "unseen")
goal                     null | 6 | 12 | 24            week: { id, rounds }    id = whole weeks since Monday 5 January 1970, UTC
moves[fits|settle|else]  { step, n, cue: day|null, miss: [[trap 0|1, day, 'puzzle'|'life'] … max 10 misses in silent chances], silent: number, own: day|null, look: day|null }
                         step: 0 not shown · 1 cued · 2 asked after · 3 silent        (old saves: 4 becomes 3)
helped                   { kind: number of the last five first tries that were solved with help }
draws.visitors           nine ids in an order drawn once (all nine, also those not built yet)
sealed                   { on, band: 0|1|2|null, level: at that moment, order: { kind: [16 numbers] }, done: { kind: [{ n, ok, part, round, passed? }] }, last: round, seenPage, opened: { kind: round opened by hand } }
visitors                 { done: { id: { round, marks: [1|0], played, of: 8, knew, stopped, test? } }, now: null | { id, marks }, last: round, notToday: visit number }
visit                    as now, plus past: [rounds of the last five visits], lesson: true if this visit had one
climb                    { week, i, misses, marks, over }     climbs: [{ week, right }] (last twelve)
stuck                    { on: null | { kind, place, change, from, before: [right, of], after: [right, of] }, past, quiet: { kind: round }, tries: { kind: [[ok, expected] … 26] } }
poolCode                 used by TR.pool only, never shown anywhere else
```

`sealed.on` is drawn into the save once from `TR.brand.draw` (false in test builds). An old save that has met one of the six kinds gets false. It is never switched on later.

## 3. Who asks whom

- **The composer decides what comes.** New step kinds: `{ what: 'lesson', move }` · `{ what: 'controls', type, guides: [script names] }` · `{ what: 'sealed', kind, part: 'before'|'after', list: [{ type, recipe, n }] }` (one or two puzzles, one dot).
- **A visitor is not a plan.** When the player taps *Continue* on a card inside a visit, F asks `TR.measure.visitorDue(S, day)` → id or null. If there is one it comes before the planned round, which stays exactly as it is and shows on the card as always. *Not today* goes on with the planned round; the next offer is in the next visit. A player whose last five visits had one round each is asked when a visit begins.
- **Everything is reported one puzzle at a time and saved at once:** `TR.measure.sealed(S, step, k, ok, day, passed)`, `TR.measure.visitorItem(S, id, k, ok)`, `TR.measure.visited(S, id, { knew, stopped, test }, day)` (counts the round for goal and visit), `TR.climb.set(S, ok, item)`. Then `C.left(S, step, null, null, day)` when the step is over. `S.now = { mode, at, state, got: [1|0 …] }` for lesson, sealed, visitor; Climb is kept in `S.side.climb`. Closing the app anywhere loses nothing and shows nothing twice.
- **After an update** (`renew`): an open sealed, visitor or Climb puzzle stays if its recipe still rebuilds; otherwise a sealed number counts as shown and the next number is taken.
- Sealed, visitor and Climb puzzles never go through `TR.record`.
- `TR.measure.free(item)` is false for a held idea, a sealed puzzle, a visitor. Sent codes, lessons, Climb, Rematch, *Open any puzzle* and *Play here* ask it. `TR.trained(place)` gives the ideas without the held ones. Everybody who picks an idea uses it.
- **Order on the second place:** lesson · question about a line · third place of a dotted line · controls of a kind in the draw · sealed pair · new type · floor · least practised. Held-back pieces come with the third build and are never the ideas of the six kinds in the draw.
- **Not too much without a run:** in any two rounds in a row at most one of lesson, sealed pair, visitor. From round 85 to 119 pairs may come every second round.
- F gives everyone the way to play a puzzle: `F.play(step, options)` (what is `puzzle()` today), and the doors `F.climb()`, `F.lesson(move, test)`, `F.visitor(id, test)`, `F.sealedShow(kind)` (the solutions of a finished set), `F.pairTest()`.

**The draw** (`TR.measure`): the six kinds stand in `params.draw.list`. `side(S, kind)` → 'early' | 'late' | null (null for all while `sealed.on` is false). `closed(S, kind)`: an early kind until its controls are shown (round 9 at the earliest) and its first six are done; a late one until round 120 and its first six are done. A closed kind isn't dealt, isn't in Climb, not in New land, not in *Play here*, unless the player opens it by hand (`opened`).
**The band** is chosen by the level alone (without offsets), as the one of `params.draw.at` nearest to level − logit(`right_at_start`), when the last ten first tries were about as expected (|sum of surprise| < 1.5) and 20 puzzles are done, at the earliest in round 9. Until then the first pair waits.

## 4. The three questions (`TR.moves`, owner E)

`due(S)` · `mode(S, step, item)` → `{ move, stage: 'cued'|'after'|'silent' } | null` · `first(S, step, item, result, day)` · `taught(S, move, known, day)` · `mine(S)` (data only; the sentences are S's).

- **A chance** is a puzzle whose `item.trap.move` is the question's, role practice or case, not a rematch, not a lesson, no help used before the first try. Puzzles and everyday cases that carry a law count too.
- After the lesson four chances are *cued* (the question stands after the puzzle's own), then four are *asked after*, then silent. Every chance of a stage counts, whether or not something could be asked. The composer gives each question whose lesson is over at least one chance in six practice puzzles (the third: one in ten), if a type in play has one; which types and levels have which traps is written by a tool into `data/live.json` "traps".
- **Judged by the misses.** A right answer says little, because most puzzles are solved. In silent chances only misses count: was the wrong answer the quick one (the trap's) or another?
  - *Yours:* at most one of the last five misses was the quick answer, and at least 14 days have passed since the last cue. Not taken back; looked at again after 30 days, and a bad look brings the question back as cue without a word about the player.
  - *One stage back:* three of the last four misses were the quick answer; at most once in ten chances.
  - The third question gets counts, no "yours", in this build: too few puzzles have it.
- **When lessons come:** after rounds 3, 8 and 14, and only when at least two types in play can give their trap (third question: Enough? and Three cups; while it waits, `C.newType` brings these two first). Never a held idea, never a closed kind.
- **The two opening puzzles** of a lesson are aimed at 55 % for this player, not at level 3 to 5: only who doesn't take the quick answer on hard ones hears "You already do this."
- **The three lessons** (F, at most 90 seconds, the Voice each time fast, sure and wrong; then one of the player's own):
  1. *Does it fit everything?* As it is.
  2. *What would settle it?* On Teach the sorter: the Voice shows two cards that fit what the Sorter already believes, and is happy that it agrees. "That told us nothing new. Tap the card that could have proved it wrong."
  3. *What else fits?* On Enough?: the Voice says how it is. Two pictures that both fit everything known stand below it. "Both are possible. Tap the thing that would tell them apart", or, if there is none on the screen, "What can be said now?"
- Nobody reads "move". The three questions are the names.

**What decided it?** (stage *after*; H): only after a solved puzzle, before *Next*, at most one per puzzle, two extra questions per round (`plan.asked`). `TR.helps[place].decided(item, work)` → `{ at, say } | null`: the thing on the plate that rules out the quick answer, and a sentence that names the quick answer. The player taps one thing; then the right thing lights up and the sentence stands there. No verdict on the tap. Null: not asked.

## 5. Show me (`data/helps.js`, owner H)

`TR.helps[place] = { ask: 'fits'|'settle'|'else', kind: sentence, where(item, work) → { at, say }, decided(item, work) }` for all 28 places and the three forms of case. The button stands between *Undo* and *Skip*. The first time a small sheet says what the three steps are and what they cost.
1. **Which question:** the question and one sentence for this kind of puzzle (at most 14 words).
2. **Where to look:** a ring, not like the guide's, on one thing that is shown (never a key of the answer) and a sentence computed from this puzzle (at most 16 words). A player who answers whatever is pointed at is right at most once in four. No sentence words a law.
3. **"Show it. Counts as a miss."** The rule plays as after a second miss; the puzzle is over.

State `st.help` 0 to 3, result `r.help`. Solved after step 1 or 2: `{ solved: true, first: null, helped: true }`. If the first try was a miss, `first` stays false. A helped solution lights nothing, moves no gauge, puts a sister on the shelf, weighs half a miss for the level, and is a "met" but never a stop of a line. After five helped in a row, once: "Only the ones you do alone lift a hill."
Hidden in guided, lesson, opening, sealed, visitor and Climb puzzles, the wall, the Daily Machine, and during a run.

## 6. The item screen (owner H)

- `sealed: true`: one try. After *Check* only "That’s right." or "Not this one.", then *Next*. No run, no reason, no *Show me*, no "My rule fits too". `heavier` keeps its free go and its sentence. A quiet **"I can’t tell"** goes on; it counts as not solved and is logged as passed. The phase is `closed`, never `told`: no state, no reload and no small picture may ever show the solution.
- `single: true` (Climb): one try with the run, then *Next*. *Skip* counts as a miss there.
- `marks: [1|0 …]` and `of`: the row of eight in the header for visitors. `note`: one short text in the header ("1 of 2").
- `after`: true or false; the screen calls `decided` itself. `cue`: the question. `settings.left` mirrors the bar.
- The rows (written by F) carry `help`, `move`, `stage`, `asked`, `passed`.

## 7. Sealed puzzles and the pool file (owner S)

`TR.sealed = { version, kinds: { k: { type, bands: [[{ part, recipe, idea, few: true|false } × 16], …] } } }` for the six kinds, built only from ideas with `held: true`, as **complete data** (`part` is the finished item): a mended generator must not change a puzzle that half of the players have met. The three bands lie within levels 3 to 9, at the difficulties in `params.draw.at`. In every band: at least three ideas, none more than six times of sixteen, half with few and half with many steps (S defines "step" for each type and writes it down); orders are drawn so that every six hold three of each and at most three of one idea. Measured, not promised: of 100 orders at least 95 give two sixes that differ by less than 0.1 logits. *In or out* gets more held ideas before S fills its bands (its builder, not S).
An idea that is played differently has a guided first puzzle. It is shown once before the first sealed puzzle that needs it, to everybody alike, and may explain the controls only; S lists guides that show the thought, the lead rewrites them.
A second program that didn't come from the generator's author checks every answer. `sealed.test.mjs` also tries every door by which a held idea could be trained.

**First pair:** a page before it, once: "Two puzzles nobody trains. You hear right or wrong; the solutions open when the set is done." **The reward:** when a kind's twelve are done, a notice opens all twelve solutions.
**Pool file:** `TR.pool.make(S, rows, events, { ai })`, CONTRACTS §13; leaves out visits with `test`, shifted days and every save with `sealed.on` false from the first comparison. `TR.pool.mine(S)` → finished sentences for *You*, about sealed puzzles, visitors and the three questions. "Up" only from the limits in `params.up`; visitors get counts, never "up"; "Too early to say." is a full answer.

## 8. Visitors (owner V)

Nine places with `visitor: true` and eight fixed puzzles, the same for everybody. Specification with all data and checks: `scratch/build/visitor-ideas.md` (binding; what can't be built goes back to the lead).

| Id | Name | Builder |
|---|---|---|
| `vgames` | Unknown games | V1 |
| `vcontrol` | Control room | V1 |
| `vpuppet` | Puppet | V1 |
| `vcases` | Small decisions (cases you can't prepare for) | V2 |
| `vtongues` | Strange languages | V2 |
| `vkin` | Family words | V2 |
| `vcopy` | Copycats | V3 |
| `vgrain` | One grain | V3 |
| `vbang` | The bang | V3 |

Contract of a place, without ideas, law or trap; `TR.scripted('vkin', 'v1')` and `TR.remake` work. A test per visitor goes through all answers (one right one, luck at most one in four), proves every sentence, and freezes the eight puzzles in a digest.

`TR.visitorScreen(root, S, id, o, done)`: first page ("A visitor", its picture, not puzzle 1, "You’ll meet it once. Nobody has shown you how it works.", *Start*, *Not today*) · eight puzzles through `o.play(recipe, options) → Promise(result)` with the row of marks · **"Did you know this kind of puzzle?"** right after the last one · the result · all eight solutions to watch (`tell`) · a line that asks to keep how it works to oneself, because everybody meets the same eight.
- *Finish here* stands in the pause sheet from the first puzzle on and is offered after four misses in a row. `of` is always 8, `played` says how many were seen.
- Result: from 4 of 8 on "5 of 8", with "on a kind you had never seen" only after a No. Below: "A strange one. The count is under You."
- After the first visitor: "Visitors help us find out together whether practice reaches puzzles nobody practised. That takes many players."

## 9. Climb, goal, tabs, playtest (owner C)

- **Climb** opens when seven kinds are met. `TR.climb.now(S, time)` · `set(S, ok, item)` · `card(S)` · `text(S)`. Number = weeks since `brand.dayOne`; after the last week of `data/climb.js` (60) the list starts again. On Monday an open ladder is dropped, one that is under way an hour later. Fifteen rungs, at least seven kinds, never a kind of the draw, no law puzzle, no held idea, no idea that needs its own guide, level 3 rising to 12, no type twice in a row; a type the player hasn't met shows its controls puzzle first, uncounted. Climb moves nothing: no level, light, shelf, line. The end: "Climb 7 · 11 of 15 · stopped by Last move", a row of fifteen signs, both links; under 3 rungs it doesn't lead with the count.
- **The wall** moves into the Rematch sheet; the row on *Play* is Daily Machine, Climb, Rematch.
- **Goal** (*You*): 6, 12, 24 or none; the hours it means, from the player's own last rounds. `TR.goal.line(S)` gives the ticks F puts on the card. E counts rounds in `C.finish` and `TR.measure.visited`. Missing it gets nothing, ever.
- **New land:** a tap on the fog asks once, then opens `C.newLand(S)`; a button does the same for the keyboard. Closed kinds stand in the fog as "opens later, drawn by lot", with the way to open one by hand.
- ***You*:** the sentences of `TR.pool.mine(S)`, the pool file, a small guest list of visitors met, *Main button*, *Without sight*.
- **Playtest:** the report carries lessons, stages, help, sealed pairs, visitors, Climb, goal, *stuck*; the three taps also after a visitor, a lesson and a Climb. Tools: any lesson, any visitor, a sealed pair, the solutions of a set, round 120, days and rounds skipped. They move nothing (`test: true`).

## 10. The card (owner F)

At most one notice; one that lost its place waits for the next card. Order: a kind of the draw opens (a scene of its own for the first late one) · the solutions of a set open · a question became yours · goal reached · *stuck* · "Harder?". None but the first two on the card of a hard round.
**"That was quick. Harder?"** when five of the last eight first tries were right and four of them took less than a third of the usual time, also during the start, not in *Harder*, not after a hard run, at most once in three rounds.
**Stuck** (`TR.stuck.look(S, day)`): as PLAN §7, with these limits. Two changes exist: one level lower for this kind, or the question's cue is back when at least half of the misses were the quick answer. "Crack the lock has been tough lately. For the next rounds it comes one step lower." While it runs the kind comes every second round. After eight more puzzles of the kind: both counts, no verdict. False notices for steady players at most 5 % in twelve weeks.
**The wall's sisters** (PLAN §3.6): when three of the last four puzzles of a fallen or standing wall's idea were solved first time, both dates are shown once.
**Chimera's invitation** also stands on the pool file's page, at a question that became yours, and with *stuck*.

## 11. Not in this build

Everyday cases in kept-back settings and kept-back ideas of known kinds: CONTRACTS-M4 §8. The coin per place and the world Glyphs were cut on 25 December.

## 12. Done

Own tests pass, each made to fail once on purpose · screens looked at on 390 × 844, 360 × 560, 360 × 640 with text at 130 %, 640 × 300 and 1366 × 768, in both looks, by keyboard, with calm movement · every new state survives closing and reloading · notes in `scratch/build/loop-<part>-notes.md`. The lead runs the whole.
`tests/loop.test.mjs` (E, with the real places under `REAL=1`) proves: closed kinds never dealt · 36 sealed puzzles for a player of 24 rounds a week, and nobody meets one without its controls · at least 14 practice puzzles per early kind before round 85 · visitors five rounds apart, never first in a visit, 6 of 9 for players of one round a visit · chances per question and twelve rounds: 4, 4, 1.5 · lessons really shown · a player who keeps the habit is told "yours" in at most 15 % of cases · false *stuck* at most 5 % · a player who takes help on every miss stays within one level of the truth · no two of lesson, pair, visitor in two rounds in a row outside rounds 85 to 119.

House rules of `scratch/build/COMMON2.md` hold (words, touch sizes, colours, both looks, no absolute paths, no names). Texts of at most two sentences. No sentence says what the player can't do. Every number a player reads is computed. Two CPUs are shared: one heavy process at a time, browser jobs through `flock -w 1500 /tmp/browser.lock`.

## 13. Changed after the reviews of the finished engine (24 December 2026)

Two reviewers (22 and 20 findings, about ten in common: `engine-review-*` in the working files). These points replace what stands above:

1. **Every lesson is shown to everybody.** No opening puzzles, no "You already do this." About a third of all players passed them by luck, whether they check or not. A lesson is the scene with the Voice and one puzzle of the player's own (aimed at 60 %), under 90 seconds; then *cued*. A new kind never opens in the same round, and no lesson comes right after a hard round.
2. **Yours** needs all three: at least 20 silent chances, the quick answer given in at most 10 % of the last 20, and at most two quick answers among the last ten misses (ten misses have to be there). Looked at after every fifth silent chance, not after each. Limits, with the players of all three (builder, both reviewers): habit kept at most 15 % by round 144 on every pace, habit gone at least 75 %. After a bad look *You* shows counts only.
3. **A quick answer (the trap's) weighs 0.4 of a miss for the level,** and the band is read the same way (`draw.band_reads_quick`: "part"). Otherwise a hasty player sinks to puzzles of height 1, where the quick answer is just as wrong. The band doesn't leave the quick answers out, because every sealed puzzle has one too: read without them, hasty players would get only 27 to 40 % of their first eighteen right instead of 38 to 59 %. One stage back at most once in 30 chances.
4. **Sealed sets: no idea twice.** Every band holds four ideas, four puzzles each. The first six of a kind use two of the ideas (three each), the second six the other two; which two come first is drawn per kind and player. So in the window nobody has met an idea before, on either side. Numbers 13 to 16 of the order (one per idea) are spare.
5. **The level of a held idea is more than a label:** its puzzles get longer or deeper from band to band (more people, places, steps, closer margins), and `sealed.test.mjs` fails when two bands of an idea have the same structure.
6. **Guides again** before the first pair of *every* set, early and late.
7. **Passes** ("Pass") are read both ways, as wrong and left out; a *yes* needs both. The player's sentence says how many were passed.
8. **Restoring a backup** of the same player keeps the union of everything that is met once (sealed answers, band, order, visitors, seen solutions) and notes `restored`. A sealed recipe or visitor that stands twice in the log takes the file out of the comparison.
9. **With the draw on** the test tools that show sealed puzzles, solutions, visitors and lessons are gone, *Open any puzzle* and sent codes refuse closed kinds.
10. **Help and skips** count for new kinds, for resting and for the band's 20 puzzles.
11. **Never a law puzzle in the first or last place**, also not as a rematch and not from Impossible?.
12. **Fresh ideas first:** before an idea solved three times comes back, one level up, one down and two up are searched.

## 14. Changed after the last look at the engine (26 December 2026)

Two reviewers let made-up players play the app's own flow for 300 rounds. These points replace what stands above; numbers in `params.json`, the way it was measured in DECISIONS.

1. **Skip asks one thing** before a first try: *Too easy*, *Too hard*, *Not now*. `R.left` gives the answer on: `E.skipped(L, type, item, beside, why)` with why `'easy' | 'hard' | 'later'`; the row in the log carries `why`. It is asked for practice puzzles and kept-back ideas in a round, *Play here* and Rematch. A case, a second try, Climb, the wall and a sent puzzle leave at once, as before. Nothing that was skipped goes on the shelf, and a skipped chance has had its turn (`moves[…].gap`).
2. **Fewer of these** holds for a type. `skips: { type: how often "Not now" }`, asked at the third (`recovery.skips_of_a_kind_before_asking`; the name is older than the rule) and then not again for `recovery.asks_again_after_rounds` rounds (`seen['fewer:' + type]` holds the round of the question). `fewer: { type: puzzles of it so far }`; a number as the key is a kind, from an old save, and holds for all its types. One question for everybody: `C.fewer(S, type)`. Such a type isn't brought by anything: shelf, question, floor, held-back idea, *stuck*, early kind of the draw; as a third place only when a line has waited and nothing else can be it. It comes by lot, with `novelty.fewer.lots`, and from the wish on each of its puzzles counts `counts_as` when it comes to resting. `C.asUsual(S, key)` under *You*.
3. **A kind that is stuck** (`TR.stuck.look`): the last `stuck.of_last` first tries brought so few right that luck alone does it at most `stuck.luck_at_most` of the time, if each of them went right with the chance that was expected of this player (`T.luck`, exact). Law puzzles aren't counted. The help ends after `stuck.change_for_rounds` rounds at the latest, or after `loop.stuck_recount_puzzles` puzzles; with fewer than `stuck.word_from_puzzles` it ends without a word. If the kind lay below what was expected even one height lower (`stuck.keeps_when_below`), it stays one height below where it stood when the help began (`stuck.on.level`); only what the level hasn't come down by itself is taken off (`TR.level.shift`). Every count is the kind's, so the card says "Puzzles like “X”" as soon as the player has met two types of it; `place` is the one with most of the misses, which `stuck.tries` remember.
4. **The whole level** (`TR.stuck.whole`, save field `still`): one line every `every_puzzles` puzzles, with where the player stands (`TR.level.stands`: the difficulty at which two of three go right). `look` is asked with the other notices, but its answer changes only at every full hundred (`look_every`): it compares the average over `over_puzzles` puzzles with the one that ended `after_puzzles` before, never with one of the start. It gives `{ what: 'still', up: true, by }` from `up` heights on, or `{ up: false, why: 'quick' | 'easy' | 'same' | 'none', move }` from `still_below` heights down; `told` starts the change (only for `up: false`). One word of either sort in `again_after_puzzles` puzzles. Its place among the notices is after *stuck*.
5. **The shape of a round is planned in `C.start`** with the middle times of the types in play and this player's speed. As many hard places as there is time for; with time for none, `slots[1].peak` makes the ordinary puzzle of the second place the hard one. In a bad run a hard place gives an easy puzzle and keeps its dot.
6. **The weakest.** Up to height `ideas.low_heights` nothing lies more than one height above the aim, a law puzzle nowhere more than one. A puzzle of the script that lies more than two heights above the careful level after two misses in a row goes to `S.later` and comes when it fits; if its line has found three places without it, it is dropped.
7. **The same idea** waits `ideas.rests_puzzles` puzzles as long as another one lies within one height. The player's own puzzle in a lesson counts as met and seen (`C.saw`).
8. **"Harder?"** after a no: thirty rounds of silence, also after a way back from *Harder*. Never when most of the last eight were as high as the place goes, or at height 11 or 12 (`R.atTop`).
9. ***Show me* before a first try** holds "yours" up for `loop.yours.help_holds_days` days (`moves[…].hold`) and no longer counts as a cue. **One stage back:** the quick answer in `quick_at_least` of the last `chances` silent chances (`loop.stage_back`), at most once in `chances_between`.
10. **"You've met every idea near your height"** (`C.dry`, `C.known`): asked for the heights in reach and for ideas that can still be dealt. The hill and the card ask the same question at the same height, the one of an ordinary place (`C.known`), the card at the moment it is made; it says it once for every number of ideas a place has (`seen['dry:' + place]` holds that number).
11. **"My rule fits too"** takes everything back: also `puzzles`, `sinceNew` and the counts of the whole level. From the third in twenty puzzles on it then counts like a puzzle solved with help (§15.4).
12. `stage()` in `tests/stage.mjs` is the flow without a screen, for Node tests of what the player is asked and told.

## 15. Changed after the final review (26 December 2026)

Two reviewers of the engine played the same frozen build with players of their own. What stands above in §14 is already in today's form; these are the rules that are new. Numbers in `params.json`.

1. **The care of the start ends.** After the start `L.mild` counts `level.care_ends_after` tries down and the care fades with it, whatever is missed.
2. **Beside the round** (*Play here*, a rematch by hand) a puzzle weighs `start.beside_counts` for the general level, after the start as well, and every `start.beside_for_a_try`-th uses up a try of the start (`L.side`).
3. **A dotted line promises only what can come** (`C.hasThird(S, law)`: a type in reach, or a story if neither of the two is one). `N.join` asks it before it joins two places, the sheet of a line before it says "in one of the next rounds". For the third place an idea is looked for all the way down to height 1.
4. **Leaving again and again.** `S.often { later, fits }` holds the number of puzzles at which it happened. The third *Not now* in `recovery.not_now.of_last` puzzles to one that wasn't sure goes to the level as `'often'` (how 5): a small part of a miss, no miss in a row, no try. The third "My rule fits too" in `recovery.objections.of_last` puzzles goes there like help; `R.objects(S)` tells the screen, and the sheet says it before the tap.
5. **The shelf** holds `recovery.shelf` puzzles; a sister opens a round from a chance of `recovery.rematch_from` on.
6. **What a card may say.** "You got higher in X" only at a height that wasn't named before (`places[].said`). "Every hill waits where you left it" only if no hill stands lower than at its first try of this round (`tally.from`, by hill, as the map draws it); otherwise the card says how it comes back. "The next ones are a little easier" once a visit (`visit.easier`), only if the next puzzle is easier than the last five were (`R.easier`).
7. **A question that is the player's own** and comes back as a cue has to be earned anew (`bad`, as after a bad look): *You* doesn't call it theirs meanwhile.
8. **The wall** remembers the chance this player had when it was picked (`wall.p`); `F.wallSays()` says what is true for it.
9. `tests/flow.test.mjs` plays whole seasons through `js/ui/flow.js` and holds every sentence of a card against the save.
10. **What the player sees after the final review.** `R.rises(S, round)` gives the hills that rose or keep more for good, `[[hill, from, to, kept]]`; the card keeps them as `S.card.rose` and shows four. `mark` says "In X, height 9 is yours for good."; the kind `back` stands for a height that was named before. The map writes *kept* beside a hill, the hill's sheet says what the next height takes (from `params.depth`).
11. **"What decided it?"** names the quick idea (`TR.helps.named(decided(…))` → `{ idea, rest }`) and is asked only where there is one; after the tap comes where it breaks, and the place's `why`. With no room the first half goes first.
12. **`F.back()`** is the line at the top of *Play* on another day, until the next round is done. The first wall (`seen.wall`) and the two buttons for makers (`seen.makers`, the number of rounds when they came) are introduced once.
13. **A step of a run with `second: true`** speaks of a second question that is still to come; the quick answer, watched after a solve, leaves it out.
