# CONTRACTS-M3 — 25 more types

Version 2, 24 December 2026, after a check by a reviewer who didn't write it (45 findings, 5 of them blocking; about 250 examples solved again, the choosing measured with stand-ins for all 52 types). Binding besides this file: `js/core/place.js` (the contract of a place), the common brief of the second build (`scratch/build/COMMON2.md`: rules, words, sizes, tests, hand-in table) and CONTRACTS-LOOP §5 for `TR.helps` (the brief still says "no `helps`"; that is lifted). Ideas with checked examples: `scratch/build/ideas-m3-places-v2.md`, `ideas-m3-worlds-v2.md`, `ideas-m3-six.md`.

## 1. Who builds what

| Builder | Types | New files besides `js/places/<name>.js`, `data/ideas/<name>.js`, `tests/<name>.test.mjs`, one style file |
|---|---|---|
| **A1** | switch, mix | |
| **A2** | works, setseen | |
| **A3** | unspoken, the new planner | |
| **A4** | rival, constraint | |
| **B1** | world Strings; sequence.strings, sort.strings | `js/worlds/strings.js` |
| **B2** | world Networks; sequence.networks, roles.networks | `js/worlds/networks.js` |
| **B3** | carry.strings, probe.strings, teach.strings (after B1) | |
| **C1** | sequence.grids, missing.grids, sort.grids | |
| **C2** | flaw.numbers, guess.numbers, teach.numbers, twoways.numbers | the Sorter's ladder for numbers stands in `teach-numbers.js` |
| **C3** | order.machines, twoways.machines, order.drawing | `js/worlds/cards.js` (the open row of number cards and its tray) |

A type with a dot has file names with a dash (`sequence-strings.js`); classes start with the file name. The lead writes all names into the manifest first; nobody else touches it. No builder changes a finished place, a world, the engine or a screen; wishes go to `scratch/build/requests-m3.md`. Order: A1 to A4, B1, B2 first, then B3, C1, C2, C3. At most six at a time.

**Not built** (reasons in the review): flaw.machines, sequence.figures, flaw.networks, transform.machines, objection.claims, objection.echo. In their place: order.drawing, teach.strings, roles.networks, setseen, constraint and a third planner.

## 2. One hill, several worlds (groundwork by the lead)

- A type `sequence.strings` is a place of its own everywhere: in `TR.places`, in the save, in tests, tools, helps and traps. Its registry row says both: `{ id: 'sequence.strings', place: 'sequence.strings', hill: 'sequence', world: 'strings' }`. For a type without a dot, `hill` is its place.
- Only what means the hill asks for `hill`: the map and its sheet (the hill is the best of its worlds; the sheet lists them), the places of a line, the count of places, the test tools' names.
- Idea ids need to be unique within a type only. Heights have names per type.
- **Reuse of a finished hill:** read its place; keep its run, its second try, its main button and its wording; say in your notes what differs and why. Nothing is exported from a finished file; ask, if you need a function.
- `world: 'beads'` on the place is the word players read ("Keep it going, with beads").
- `controls()` is written for somebody who has never seen the hill, at most four taps. It is shown to everybody once per type.
- `TR.helps['sequence.strings'] = { ask, kind, where, decided }` stands at the end of the ideas file.
- **A new type is played before it rests:** three puzzles in its first six rounds, whatever its kind. (With the old choosing a new type got 4.3 puzzles in twelve weeks, and types of the most played kinds almost none.)

## 3. What a new type has to add

1. **Something new to see.** Say in your notes in one sentence what a player who is good at the hill's first world gets wrong at first.
2. **The top.** At least two ideas without a law on every height; a type whose top can't be filled well says `top: 9` (or whatever it is) and never comes above it. A third idea on heights 7 to 12 wherever you find a good one. No idea is the only one on a height.
3. **The bottom isn't dull.** At heights 1 to 3 one idea in three makes somebody smile.
4. **The third question** (*What else fits?*) has too few puzzles. Switchboard carries it (seven ideas in which a lamp can't be known), setseen (five) and works (five): `trap.move: 'else'`, and something on the screen refutes the quick answer.
5. **Held back:** the ideas marked in the lists for switch, works, rival, unspoken, setseen, constraint and the planner get `held: true`. They train nothing. Their level is real: more parts, more steps, closer margins from height to height.
6. **Laws:** as marked in the lists, if the catalogue row of the type names the law too (the lead adds the missing ones). A law puzzle has `law: { id, without, turned? }`; if a plainer rule than the law solves it as well, it carries none.
7. **Par:** testers, teachers and programmers know how few tests, cards or steps would have done, and `run` says it after a solve ("Two cards would have done.").
8. **Rules held back elsewhere stay out:** no idea of sort.strings or sort.grids trains a rule of the held-back ideas of *In or out*. `tests/<name>` compares with their `say`.

## 4. Boards

The board and the way to answer stand in the idea lists at the top of each type ("Board"). Changes against them only for a reason written in the notes. Decided by the lead:
- **Unspoken rules** keeps a board of its own, the table. The hand works by taps: tap a thing, then tap where it goes, on a lattice that always includes the margin, the top of a thing and the edge of a tile; tap a thing twice and it turns. One puzzle in four is plain, so that the table is no signal. Every freedom of the hand is used in the plain puzzles too. Players read the name "The table".
- **Read the rival**: an answer is two moves (luck 1 in 9). A habit library by a second author (`checkers/rival.mjs`) checks every tape.
- **Mixtures** starts at height 3 for the composer; heights 1 and 2 are the controls and two quick ones.

## 5. Checks and reviews

As in the second build: own tests with rival readings and at least ten dumb players; `tools/shot.py fit` with 0 complaints; then two reviewers (Fable and Opus) on the same frozen copy who don't see each other's list; fixes; a second round by the one who didn't build; one new player. A type opens when it has passed.

**Done:** the hand-in table of the common brief · §3.1 in one sentence, §3.2 as a table (ideas per height), §3.4 in numbers · notes in `scratch/build/<name>-notes.md`.
