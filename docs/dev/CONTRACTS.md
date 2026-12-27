# CONTRACTS — what a builder needs before the first line

Part of PLAN v4, 22 December 2026, UTC. M0 turned this into code; the code is right, and where they differ the block "As built" says so. It answers the 17 open questions from F08 (last section) and closes the ten gaps V2 found when it built a slice from the first draft (two places, one case, the run, a round, save and links; it played through on all five screen sizes).

## As built (M1, 22 December 2026)
The contract of a place is the comment at the top of `js/core/place.js` plus `TR.lint`; `tools/manifest.json` is the load order. Different from the sections below:
- `recipe = type~version~idea~level~seed`. No dials, no choices: the app rebuilds an item by running the generator again (all are fast enough; tests watch the time). An item is plain JSON.
- `main()` may return `why`, what is still missing; the pale button says it when it is tapped. `refuted(item, answer, work)`. Optional: `same`, `keys`, `ruleFits`, `demo` (the examples move once on the card at the end of a round).
- `heavier` the first time costs nothing: neutral sign, no miss, the try is still open.
- `item.retry: false` for a bet: one try, then the better choice is named.
- "My rule fits too" (or "Something is wrong here") asks once whether it fits everything, and takes a few words if the player likes. The puzzle then counts neither way; from the third time in twenty puzzles on it counts like one solved with help (CONTRACTS-LOOP §15).
- A bet can be a stop of a line but never a filled one: one of two is right by luck.
- Every law puzzle of a round counts towards the limit of one, also a rematch and a puzzle from the script. A puzzle in which the law's first sentence isn't true (`law.holds[0] = 0`) never becomes one of the three.
- The card says "Round n is done", shows one mark per puzzle (full: first try, half: second, empty: not yet), then the sentence.
- Players read *height*, not depth: the places are hills. *Set* became *Check*, *On* became *Next* or *Continue*, *Give the order* became *Do the same* (new-player tests).
- A large window (900 × 800 and more) gets a larger picture and 15 % more text.

## 1. House rules
- Plain JavaScript, classic scripts, one neutral global `TR` until the tool has its name. What a player sees of the name, the Chimera texts, the address and day one of the Daily stand in `data/brand.js`; the lead fills it before M1. Also neutral: database `tr-save`, cache prefix `tr-`.
- Runs from `file://`, GitHub Pages, a sandboxed `srcdoc` preview and phones. No server, no network request in play.
- One owner per file. Shared files (`params.json`, `registry`, `strings`, `styles`) change only through the lead; each owner has one fragment file that the build joins.
- Registry data load at once, engines on first use. In the single file every engine is an inert block. The linked build stores all files after the first visit, so an offline player is never dealt a type that isn't there.

Folders: `js/core` (store, clock, routing, sound) · `js/engine` (level, composer, laws, moves, draw, visitors, daily, climb, links) · `js/engine/finder.js` (a small rule finder for live types, the Sorter, Hide a machine and the World maker) · `js/worlds/<world>` · `js/places/<place>` · `js/cases` · `js/ui` · `checkers/` (only in the build; share nothing with generators or the finder) · `data/` (ideas, laws, banks, cases, openings, brand) · `tools/` · `tests/`.

## 2. Worlds
**Attribute worlds** (Figures, Numbers, Glyphs): a state is a record of features with ranges.
**Program worlds** (Grids, Strings, Machines, Networks; Drawing belongs to the Plotter's pen, a type of the third build): a state is data, a rule is `run(program, state) → state | null`.

| Function | Returns |
|---|---|
| `draw(state, box)` | SVG at any size; never less than 12 px per example cell |
| `look(state)` | a key that is equal exactly when two drawings look equal |
| `say(state)` | neutral words for what is on screen, never the rule |
| `tell(rule)` | the rule in at most 8 words. `why`, `run`, `helps`, the Sorter and the question about a line use it; no place words a rule of its own |
| `builder(state, limits)` | an editor model with `tap`, `undo`, `value`, `rows` (what to show, what is on); starts as a copy of the nearest example and can be rebuilt from a list of taps |
| `play(rule, state)` | the frames of the rule acting on a state |
| `rules` | with weights; attribute worlds have three sorts: *steps* (one more, one darker), *table rules* `at(rule, table, row, column) → value, null or "can't be"` (same, own per column, one more, one less, each once, same total, one feature decides another), *yes/no rules* `fits(rule, state)` |

**Figures:** shape (circle, square, triangle, diamond), fill (empty, striped, full), size (small, medium, large), count (1 to 4): 144 figures that all look different. Fill, size and count have an order, shape has none. The builder shows all four at once, two rows of seven keys, 44 px, one touch per change.

Which place works in which world is written in the catalogue. There is no other pairing.

## 3. Places
**Work.** Everything the player has done in an open puzzle is one plain JSON value, `work`. It is saved after every tap. After a reload the screen is drawn from `item` and `work` alone.

| Function | Returns |
|---|---|
| `make(idea, dials, seed, choices)` | an item: examples, question, intended answer, rule, trap, `recipe`. Without `choices` it searches and checks; with them it rebuilds without a solver |
| `start(item)` | the first `work` |
| `plate(item, work, box)` | the puzzle as HTML for a box of this size. What the run may touch has `data-at="id"`, what can be tapped has `data-do="id"` |
| `tools(item, work, box)` | what stands in the lower part of the slot: builder, tray, pad, options or nothing. Same two attributes |
| `tap(item, work, id)` | the next `work`; never changes the old one |
| `main(item, work)` | `{ label, ready, final }`. With `final: false` the main button only moves on inside the puzzle |
| `value(item, work)` | the answer for `judge` |
| `judge(item, answer)` | `{ right, parts }`: right only if it looks right; `parts` is logged, never counted |
| `run(item, answer, work)` | what plays after the answer, below |
| `refuted(item, answer)` | the first visible example, clue or fact that the answer contradicts, or null (move 1) |
| `rivals(item, work)`, `worth(item, test)` | the ideas still possible (move 3); the share of them a test would remove (move 2) |
| `helps(item)` | three hint steps: which question fits, where to look, the rule played once |
| `why(item)` | one sentence, at most 25 words |
| `effort(item)` | steps of an efficient solution, for the first difficulty |
| `thumb(item, box)` | the solved puzzle in 160 × 72 px, for the card and the question about a line |
| `controls` | one easy item that shows how the screen works and needs no insight |
| `how` | two sentences for the "?" in the header |
| `levels` | twelve rows `{ name, dials, ideas }`, two rows share a name |
| `world`, `top`, `low` | only where they are needed: the word players read for the world ("Keep it going, with beads"), the highest and the lowest level that is ever dealt |

**The run** is `{ end, say, steps, work }`. A step is `{ at, show, ok }`: `at` is a `data-at` on the screen, `show` is what stands there during the step, `ok: false` is the last step. 0.3 s a step, all steps together when right, 3 s at most. A tap ends the run at once and does what the button says. `say` has at most 14 words and speaks about the answer ("Your piece says …"), never about the player. `work` is what the second try starts from. `end` is one of
- `right`;
- `breaks`: a rule of the library gives this answer and fails on something visible. Of several: the one that holds for the most examples, counted from the first; then the lightest; then the first in the table. For law puzzles the rule behind the wrong door comes before all others;
- `none`: no rule gives this answer. It shakes once, and the line says how many parts don't fit, never which;
- `heavier`: the rule fits everything shown but is heavier than ours. All examples play: "That fits too. A simpler rule gives something else."

`refuted` is the place where the run stopped. The share in move 1 leaves `none` out: that is a slip, not a habit.

Feedback on the way only uses what the screen lets us see: worth of a test (testing places), covered prices opened (Routes), the first push after which it can't be solved (Crates), clue or fact broken (deduction). A place without anything to observe gives none.

## 4. An item is its recipe
`recipe = type · version · idea · dials · seed · choices`, only letters, digits and `. _ ~ -`. The app rebuilds an item from it without a solver. Every build rebuilds all items in banks, sealed sets, visitors, daily pools and climbs and compares digests. If one differs, the type's version goes up and the old items are kept as complete data. Types whose check takes under 2 ms on the build machine after a warm-up are made live and checked on the phone by `finder.js`; all others come from a bank of 1,000 recipes per level.

**One intended answer:** no rule of the same weight or lighter in the checker's language gives another answer; no fair rival on the list does, or its answer is accepted as well; every step of the rule changes something in at least one example. Difficulty is that of the lightest rule found.

## 5. Ideas, laws, levels
**Idea** = one entry in `data/ideas/<place>.js`: `{ id, say, tags, draw(random, dials) }`. Ids are never used twice. The tags say what an idea allows, as a range; the dials in a recipe say what this puzzle has.

Tags: `kind` · `role` · `law` (one or none) · `falseScent` 0–2 · `dependence` 0–2 · `rules` 1–3 · `demand` (logged only) · `held` (never trains) · `opens` (month or null) · `sight` (works without seeing). The habit's answer depends on the puzzle, so `make` returns it: `item.trap = { move, answer }`.

**Law puzzles** also return `item.law = { id, without, open, turned }`: `without` is the answer people give without the law. A test drops the item unless `without` is wrong, is refuted by something visible, and is avoided by blind luck at most one time in four. `open: true` marks the easy puzzles of the first two lines, which show the law; they need no wrong door, and this test skips them. `turned: true` marks those in which the cheap version of the law fails; one in three.

**`data/laws/<law>.js`**: the sentence, three suggested names (the usual one among them), and four short statements for the question: the law; one that sounds good and is false in one of the three puzzles; two about looks, each true of one or two of them. Exactly one statement may hold in all three. Every law idea says which statements hold for it. A test checks each triple the composer can deal. The tapped statement is played on the three puzzles with the steps of `run` and stops where it fails; nothing is counted, the event keeps the first tap.

**Levels.** Level = floor((difficulty − zero) / 0.6) + 1, from 1 to 12, `zero` −4.2. The general level starts at −0.8, from there the first tries take over. Levels 1 and 2 are for the opening, for everybody who misses there, and for people who need an easier start. A puzzle of the opening script has its own fixed level (1 to 4, in `first_session`), the same for everybody; the open versions of a law are easier than the row their idea stands in later. A puzzle made from a row must have a difficulty inside its band (test). The composer asks `pick(place, difficulty, met, law) → { idea, dials }`: the row of that level, in it the idea met least, and if a law is due, one that carries it.

**Gauge** = the depth this player solves three times out of four here: general level + kind + world − 1.1. It is read again after a first try in that place, rises only after a right one and falls by one mark only when three of the last five there were misses.

**The first 30 counted tries** are read together (`E.read` in `level.js`): the level is the middle of what all of them say, with room for slips; a new player starts on heights 1 to 2. Then step by step: **one step** = k0 × (sure + unsure × uncertainty) × share × (right − expected) × catching up; shares one half general, a quarter kind, a quarter world. Catching up is 1 as long as the last ten answers agree with what was expected; when they keep saying the same (better, or worse), it grows up to 4 until they agree again (`catch_up`). Without it players whose level was too low after the opening got the peak right 71 % of the time instead of 60 % (season test).

**What the levels mean in the first playable** (first guesses)

| Type | 1–2 | 3–4 | 5–6 | 7–8 | 9–10 | 11–12 |
|---|---|---|---|---|---|---|
| Teach the sorter | one look decides, a card to spare | the same, with look-alikes in the tray | "anything but", none to spare | a Sorter with a habit | two looks together | corners, "must be", never both |
| Do the same | one card, everything moves | one card with a blank | two cards | two cards, and the order counts | the picture says what happens | the whole order first, then three pictures |
| Probe the box | one step | two steps | only lamps answer | a hidden condition | it remembers the last one | two machines in one |
| Missing piece | one thing changes | two things change | the first row misleads | one thing decides another | three rules | three rules, one behind another |
| Last move | win at once | win next time | leave a lost position | perhaps no move wins | a new board | a new way to win |
| Impossible? | odd or even | odd or even, well hidden | something else stays the same | only some places count | looks hopeless and can be done | it never changes, and yet isn't the reason |
| Truth-tellers | each speaks about one other | someone speaks about two | a sign about everybody | what one would say of another | four people, one speaks about all | what one would say another would say |

## 6. Registry, one line per type
`place` is the file that makes the puzzles and the record in the save, `hill` where the type stands on the map. They differ only for another world of a hill: `sequence.strings` is a place of its own on the hill `sequence`. What means the hill (the map, the places of a line, the count of places) asks `TR.hillOf`.

`id, place, hill, world, kind, role, version, status (live | resting | withdrawn), opens, x, y on the map, seconds per level, weight table, held-out sets, tests receipt`. A withdrawn type is no longer dealt; its rows stay and shared puzzles that use it can be played without counting.

## 7. Save, version 1
Everything is written after every tap. Without a database, rows stay in memory and the app says so. A **visit** begins at the first tap after 30 minutes away; it counts as finished with one finished round.
- **Core** (small, rewritten): version, player id, file code, settings, draws (order of the six kinds, the band, the order of the sealed puzzles, the order of the visitors, one coin per place), level and offsets, step of each move, laws (places met, own name, stops, last four chances), depth per place, types active and resting, Rematch shelf, wall, weekly goal, rounds played, the plan of the current round, notices shown, and `open: { recipe, work, phase, tries, first, firstAnswer, help, ms, before }`.
- **Rows** (append only), written once, when the player leaves the puzzle: id, UTC time, round, place in the round, type, version, recipe, dials, difficulty, expected, role of the item (practice, lesson, sealed, visitor, held, wall, daily, climb, sent), display, help steps, first try right or wrong, `answer` (the first one; leaves the device only in the playtest report), `end` (right, breaks, none, heavier), second try, seconds to the first tap and to the answer, tests with their worth, refuted (yes/no), trap (which, fell or not), law (which, `without` given or not, turned), told before or after, `skipped`, "my rule fits too", interrupted, app version. Cases: type `case.bet`, `case.objection` or `case.settle`, `choice`, `first` = better option chosen or right verdict.
- **Events** (append only): lesson, dotted line, question about a line with the first tap, "Where?" with what was tapped and how many pictures were shown, stop, mark held, opening, update, install notice.

Level, gauge, climb and the count of misses move at the first try. `before` holds their old values; "My rule fits too" puts them back. *Skip* before the first try is no try and moves nothing. After a first miss the miss stands. The second try starts from the player's own answer; the button stays pale until it differs.

**When saving goes wrong** (27 December 2026; `js/core/store.js`, `js/ui/app.js`, `tests/saves.test.mjs`, `tests/e2e/windows_test.py`). What is owed stays in memory until its transaction has completed. A write that fails is tried once more over a new connection; then `store.lost` is true, one bar stands on Play and on the card, and it is tried again with every save and every five seconds. Before every write the window looks at what lies there: a save of a newer version, or of another player (deleted, or a backup brought back, in another window), is never written over; `store.out` says why, and one page with *Reload* takes the place of everything. *Delete everything* and a backup are written by force, in one step. `migrate` puts damaged fields right one by one; a save the app still can't show is left untouched behind a page with *Copy my save*, *Bring back a backup*, *Start new*. `TR.remake` builds nothing at a height the idea isn't dealt at.

Merging two saves is a union by id. A backup holds everything. Import checks, shows what will change, and can be undone. Rows are never edited; a later correction is an event.

## 8. The composer
`nextRound(save, now) → places`, then `nextItem(place)`. It reads `params.json`, plans in seconds, and is the code the season check runs from M0 on; `tools/sims/season_check.py` is the sketch that came before it, and its checks are the list to port. Order of claims on the second place: lesson, question about a line, third place of a dotted line, sealed pair, new type, held-back piece, floor, least practised. If the second place is taken and a new type is due, it takes the first. A closed kind of the draw is not offered as a new type before its first six sealed puzzles are done. Two places are joined by a dotted line only when a third place with that law is open: a puzzle place, or an everyday case if neither of the two is in Real life. From the next round on the puzzle goes before everything but a lesson and a question about a line; if only a case can complete the line, the round's case carries that law. At least six rounds pass between two naming questions; "Where?" has no such limit. On the day a line gets its name it gets no stop, except from the script's case in round 5. Half of the cases carry a law whose line already has a name. The rule for bad runs overrides every target. A dot per place planned at the start; a place dropped for time takes its dot along. The composer writes one line per decision into a debug log that the playtest report includes.

**The opening script** stands in `params.json` (`first_session`): four puzzles before the map, then fixed entries in rounds 1, 2, 3, 5, 6, 7 and 8; the composer fills the rest. The script goes before the limit of two cases a day; the composer adds no case of its own before round 9. "One new type per 8 puzzles" counts from the seventh type on.

**The first place** is what stood on the last card: the oldest sister on the Rematch shelf that now has 80 % or more, a new type, or an ordinary puzzle at 90 %.

**The card's sentence** is the first that is true: a dotted line · a stop · a line named · a place lit · a new deepest mark · a gauge higher than before the round · a rematch won · a puzzle won on the second try · the best test of the round · "One round more. Everything is where you left it."

**Harder** and **Easier** change the targets of all later puzzles until changed back; they never touch the level.

**Bad runs:** "a type the player has solved before" is, on the first day, the type with the most wins on either try, one level lower.

## 9. The item screen
States: `reading → answering → set → right | broke → second try → right | told → next`. Header 44, plate, slot 200 (168 on short screens, up to 60 % of the height for builders and cases; one height per puzzle), bar 56. The plate sits on the slot, spare height goes to the top.
- **The slot has two parts.** The *line*: two rows, at most 80 characters, first the question, later the verdict. The *tools* below it. After a second miss the line takes the whole slot (25 words need four rows). Cards and boards on the plate keep their contrast while taps are off.
- **The main button** has a fixed width: 112 px, 134 at 130 % text, and never moves. Labels: *Check* (*Run it* in Do the same, *Predict* in Probe the box, *Play* in Last move), *Try again, Next*. *Undo* is an icon, at 130 % *Show me* too. Undo belongs to the screen: it keeps the last 50 `work` values. A test that was made can't be undone; the place marks that `work` with `fixed: true`.
- **Wider than high and under 480 px:** two columns, plate on the left, slot and bar on the right, 360 px wide.
- **Transform:** pairs and the new before in two columns, example cells at least 12 px, the frame enlarged in the tools, 3 × 44 px, with the palette beside it; its place is outlined on the new before.

Leaving the screen stops every clock. An item whose hidden part was already shown when the player left is dropped without counting. `Back` goes item → pause → home.

Fit test: 360 × 560, 360 × 640 at 130 % text, 640 × 300, 390 × 844, 1366 × 768.

## 10. First playable, type by type
What plays after a wrong answer stands in the catalogue ("The run"). What counts as right first time, and how often luck gets there:

| Type | Right means | By luck |
|---|---|---|
| Teach the sorter | the Sorter holds exactly this rule. The player gets the fewest cards that can do it, on levels 1 to 4 one more; the number stands on screen from the start. While choosing, the Sorter only says how many cards it has seen | 3–14 % (levels 1–4: up to 50 %) |
| Do the same | the cards give the right result on every picture shown, and on the new one; any such order counts. The tray holds at least eight cards; a card can have one blank with up to five values | under 1 % from two cards on |
| Probe the box | numbers: one prediction, two from level 7; lamps: three in a row for three inputs | lamps 1 in 27 |
| Missing piece | looks like the answer | about never |
| Last move | the move wins, or "no move wins" is true. Nothing is marked on the way | 1 in 6 to 10 |
| Impossible? | all four starts sorted **and** one step more: the way for one the player has marked "can", or the reason for one marked "can't". One answer, judged at the end | under 1 in 16 |
| Truth-tellers | everyone marked rightly, or "can't be known" (offered from level 1; from level 5 on one puzzle in three has a spare sentence) | 1 in 9 with three people |

**Do the same** in detail. Up to level 10 every card acts on the new picture at once; the examples stay as they were, so holding the rule against them is still the player's work. *Run it* plays the cards on the examples one after the other and stops at the first cell that differs. From level 11 on nothing moves before *Run it*, and there are three new pictures.

**Three lines can be named in M1:** *One thing decides* (Do the same, Probe the box, Missing piece; by script in rounds 1 and 2), *Order matters* (Do the same, Probe the box, the voucher; by script in rounds 6 to 8) and *Something never changes* (Impossible?, Probe the box and the case about the shorter Friday; Last move only once the line has its name). *A few can fool you* and *Something else did it* live in cases and in Probe the box; no player sees a name for them yet. 56 ideas, 8 a type.

**The opening script, item by item** (`first_session` in `params.json`). The puzzles of the two lines, the Plotter's easy ones, *Who can get home?* and two of the three cases stand in `LAW-PUZZLES.md`; the other six (both Sorter puzzles, "darker along each row", the two recipes, "win at once", "each speaks about one other") are written in M1.

| When | Type | What |
|---|---|---|
| before the map | Teach the sorter | shown: one full small circle goes in, the Sorter believes "small ones go in"; the player adds a big one |
| | Teach the sorter | alone: one look decides, a card to spare |
| | Do the same | shown: "everything falls". The examples move once, a tap on the card moves the new picture, *Run it* |
| | Do the same | alone: "everything slides to the wall with the lamp" (law *One thing decides*, open) |
| round 1 | Missing piece | darker along each row |
| | Bet | the two recipes |
| | Probe the box | a box with a lamp: on, it adds two; off, it takes one away (*One thing decides*, open) |
| | Do the same | mirrored. The card then joins Do the same and Probe the box |
| round 2 | Missing piece | full ones grow, empty ones shrink, no look-alike row (*One thing decides*, open): third place |
| | the question | what do the three have in common? The line gets its name |
| | Last move | win at once |
| round 3 | Impossible? | who can get home, with two rows instead of four |
| round 4 | lesson | *Does it fit everything?* |
| round 5 | Truth-tellers, then a case | each speaks about one other · website ticket or machine ticket: first chance for a stop |
| round 6 | Do the same | "fall first, or clear first?" (*Order matters*, open) |
| round 7 | Probe the box | "+3" and "double" on the box, which comes first? (*Order matters*, open). The card joins the two |
| round 8 | case | the voucher and the discount: third place; the question follows in round 10 or 11, after the second lesson |

## 11. An everyday case is data, never code
`{ id, form, law, setting, text (≤ 45 words), ask, why (≤ 25 words), names, numbers, picture, play }`. `picture` is one small drawing per setting, for "Where?"; `play` is two or three steps `{ show, ok }` for the question about a line. And
- **Bet:** `options` (2), `better`, `impulse` (which one tempts; in one Bet of three it is the better one), `world: { model, numbers, sentence, piles }`. `model` is one of six shared small worlds: a few draws from a mix, extremes drift back, a second cause, a common or rare start, a sum that stays, two steps in either order. It returns a hundred outcomes from a seed.
- **Objection:** `claim`, `facts` (4, each `sinks`, `helps` or `nothing`; none sinks = let it stand). One claim in three stands.
- **Settle it:** two explanations, three checks, which check tells them apart.

A case moves no level and has no gauge. A tap selects, *Check* commits. A Bet has no second try, an Objection has one.

## 12. Shared things
Every shared text ends with the app link and, in angle brackets, the Chimera link. No player id, no free text except a name the player typed for it.
- **Daily Machine:** `data/daily.js` is a list of days, each with three recipes of Probe the box: levels 3, 8 and 12. Number = whole UTC days since `brand.dayOne`, plus one; after the last entry the list starts again. The first playable carries 60 days. A stage: test as often as you like, then predict; a wrong prediction adds a cross and sends you back to testing. The first run of a day makes the card. Rows have the role `daily` and move nothing. Before release the strip of signs is looked at for a hundred machines and four ways of testing: friends must get different cards, and no fixed list of tests may crack them all.
- **Climb:** `data/climb.js`, one list of fifteen recipes per ISO week, at least seven kinds, level rising from 3 to 12. Never uses a kind that is closed for anyone.
- **Send:** `<address>#p=<recipe>`. The receiver rebuilds the puzzle; no bank is needed. An unknown type or idea, a held-out one or an older version: "This puzzle needs another version of the app", and Play. While `brand.address` is empty (first playable, file, preview) *Send* copies the bare recipe and Play has *Open a code*. Sealed puzzles, visitors and held-out items have no link. A sent puzzle of a closed kind can be played; it doesn't open the kind.
- **Hide a machine:** one to three operations; the engine shows whether it can be cracked and its par.
- **World code:** rule cards + plain title. Parsed, never executed; cards checked against the held-out register without naming it.

## 13. Pool file
Text, shown in full before copying. Adults only. File code (used nowhere else), app version, rounds played, week number.
- Per draw kind: early or late, opened early by hand (yes/no), band, sealed right/shown before and after, by number of steps; practice puzzles so far.
- Visitors: order, right of eight, "knew it before", mistakes of each move.
- Per type and level: first tries, right.
- Moves: silent chances, mistakes; per trap: shown to untaught players, fell for it.
- Tests: mean worth of the first ten and the last ten; false claims shown and let through, first ten and last ten.
- New kinds: first two unaided tries right, for the first six and the last six kinds met.
- Lines: met, named, "Where?" asked, right, pictures shown; first tries on law puzzles before and after naming; taught laws in kept-back settings: shown, right.
- Held-back assumptions, move systems and ideas: shown, right.
- Coin: in a second world, the first two tries before any explanation, per side.
- "Did you use an AI or other help?"

No player id, no dates, no typed text, no device facts.

## 14. Playtest mode
On in every test build, behind a setting that is off from the release candidate on. After a round: three taps (fun, clear, hard) for each kind of puzzle in it and one for the round. A note button on every screen. "Copy playtest report": ratings, notes, device facts, frame times, errors, composer log, answers, where the player stopped. Every place can be opened directly, every level set by hand, days skipped.

## 15. Tests
Checkers and generators share no code; the checker's author sees only the sentence and the item format. Each engine keeps a receipt: hash of its files and result of its last full run. A round of work re-runs what changed; a release needs a valid receipt for every live type. Long runs in shards. In the browser each type is played once by touch and once by keyboard, with screen, look and host rotating; the full cross runs on five types. The season check and the measurement check run on every change of `params.json`, the catalogue or the composer.

## 16. The 17 questions
| # | Question | Answer |
|---|---|---|
| 1 | What is a state? | §2, two kinds of world |
| 2 | When are two states the same? | `look()` |
| 3 | What does "one answer" mean? | §4 |
| 4 | What identifies an item? | The recipe, §4 |
| 5 | How is a built answer judged? | `judge()`, right only if it looks right |
| 6 | Dials, levels, weights? | §5; one weight table per type in the registry, append-only |
| 7 | First difficulty of a place with its own engine? | `effort()`, ends set by hand, refitted from rows |
| 8 | How is one step split? | Half to the general level, a quarter each to kind and world; offsets shrink to zero |
| 9 | What is in a row? | §7 |
| 10 | What is a process trace? | §3, only what the screen shows |
| 11 | Who supplies hints and reasons? | Each place: `helps`, `why`, `run`; the world words the rule with `tell` |
| 12 | How is a round filled? | By seconds, §8 |
| 13 | What happens on day one? | PLAN §3.1; `first_session` in `params.json` |
| 14 | Who may change what? | §1 |
| 15 | Names before there is a name? | §1 |
| 16 | How does code load? | §1 |
| 17 | How big is the answer area? | §9 |
