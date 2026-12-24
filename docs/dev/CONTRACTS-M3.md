# CONTRACTS-M3 — 25 more types

Version 1, 24 December 2026. For the builders of the third build. Binding besides this file: `js/core/place.js` (the contract of a place) and the common brief of the second build (`scratch/build/COMMON2.md`: rules, words, sizes, tests, hand-in table). This file says only what is new. Ideas with checked examples: `scratch/build/ideas-m3-places.md` (new places) and `ideas-m3-worlds.md` (known places in new worlds).

## 1. Who builds what

| Builder | Types | Files |
|---|---|---|
| **A1** | switch, mix | `js/places/switch.js`, `mix.js`, `data/ideas/…`, `styles/…`, `tests/…` |
| **A2** | works, rival | the same for `works`, `rival` |
| **A3** | unspoken, objection.claims | `unspoken`; `js/places/claims.js` |
| **B1** | world Strings; sequence.strings, sort.strings | `js/worlds/strings.js`, `styles/strings.css`; `js/places/sequence-strings.js`, `sort-strings.js` |
| **B2** | world Networks; sequence.networks, flaw.networks | `js/worlds/networks.js`, `styles/networks.css`; `sequence-networks.js`, `flaw-networks.js` |
| **B3** | carry.strings, probe.strings (after B1) | `carry-strings.js`, `probe-strings.js` |
| **C1** | sequence.grids, missing.grids, sort.grids | `sequence-grids.js`, `missing-grids.js`, `sort-grids.js` |
| **C2** | flaw.numbers, guess.numbers, teach.numbers, twoways.numbers | `flaw-numbers.js`, `guess-numbers.js`, `teach-numbers.js`, `twoways-numbers.js` |
| **C3** | transform.machines, order.machines, twoways.machines, flaw.machines | `transform-machines.js`, `order-machines.js`, `twoways-machines.js`, `flaw-machines.js` |
| **C4** | sequence.figures, objection.echo | `sequence-figures.js`, `js/places/echo.js` |

Ideas in `data/ideas/<same name>.js`, tests in `tests/<same name>.test.mjs`, one style file per builder where needed. The lead writes all new names into the manifest first; nobody else touches it. No builder changes a finished place, a world, the engine or a screen; wishes go to `scratch/build/requests-m3.md`.

**Order.** A1, A2, A3, B1, B2 first (they need nothing new). Then C1 to C4 and B3, when the lead's groundwork of §2 is in. At most five at a time.

## 2. One hill, several worlds (groundwork by the lead)

- A type `sequence.strings` is a place of its own in the code: `TR.place({ id: 'sequence.strings', … })` with its own ideas, script, controls, levels, plate and tools. `TR.make('sequence.strings', …)` and `item.place === 'sequence.strings'` find it. A place without a dot works as before.
- **The hill is shared.** `TR.home('sequence.strings')` → `'sequence'`. Height, light, marks and the ideas met belong to the hill; so **idea ids are unique within a hill** (a test checks it: prefix them with the world's first letter where in doubt).
- The name of the hill is the same in all worlds. The place says in `world: 'beads'` (one or two words) what is new; the guided first puzzle is titled "Keep it going, with beads".
- `levels` (the six names of heights) may differ from world to world.
- `controls()` for every type: a player who knows the hill needs one step, a player who doesn't needs all; so write it for somebody who has never seen the hill, at most four taps.
- `TR.helps['sequence.strings']` with `ask`, `kind`, `where`, `decided` (CONTRACTS-LOOP §5) is part of every type now; put it at the end of the ideas file.

## 3. What a new type has to add

1. **Something new to see.** A known way of thinking in unknown material pays only if the old trick doesn't work here. Say in your notes in one sentence what a player who is good at the hill's first world gets wrong at first.
2. **The top.** Real players who are strong reached the last height of a hill after a few rounds and met the same rule four times. Every type has at least three ideas on each of the heights 7 to 12 that carry no law, and no idea may be the only one on a height.
3. **The bottom isn't dull.** At heights 1 to 3 at least one idea in three makes somebody smile.
4. **The third question.** The app has too few puzzles whose quick answer is a first reading that fits, while another fits as well (`trap.move: 'else'`). In A2 (works), A3 and wherever it is honest: at least four ideas per type whose untaught answer says how it is, although it can't be known or a second reading stands. The trap still has to be refuted by something on the screen.
5. **Held back:** switch, mix, works, rival and unspoken build the three to four ideas marked in their lists with `held: true`. They train nothing and are used later for measuring. Their level must be real: more parts, more steps, closer margins from height to height.
6. **Laws:** as marked in the idea lists. A law puzzle has `law: { id, without, turned? }`; the lead writes the sentences.
7. **Par:** testers and teachers know how few tests or cards would have done; `run` may say it after a solve ("Two cards would have done.").

## 4. Boards

The board and the way to answer stand in the idea lists at the top of each type ("Board"). Changes against them only for a reason written in the notes. Decided by the lead:
- **Unspoken rules** keeps a board of its own, the table. One puzzle in four is plain, so that the table itself is no signal. A freedom that isn't used by any other puzzle of the table must be possible with the hands from the first puzzle on (turn, carry over the edge, lay on top), and be seen in `controls()` without being named.
- **flaw.machines** is on probation: the fun gate decides. If a new player gives it 2 or less, it goes.
- **Read the rival**: an answer is two moves (luck 1 in 9). The library of habits is checked by a second program that doesn't come from its author.
- **Mixtures** starts at height 3; heights 1 and 2 have only what the controls need and two quick ones.
- **objection.echo**: the claim is an answer given before, sometimes the player's own (kept in the save as `S.echo`, at most five; the engine's part comes from the lead). Until then it runs on claims made by the generator.

## 5. Checks and reviews

As in the second build: own tests with rival readings and at least ten dumb players; `tools/shot.py fit` with 0 complaints; then two reviewers (Fable and Opus) on the same frozen copy who don't see each other's list; fixes; a second round by the one who didn't build; one new player. A type opens when it has passed.

**Done:** the hand-in table of the common brief · the three sentences of §3.1, §3.2 (ideas per height), §3.4 · notes in `scratch/build/<name>-notes.md`.
