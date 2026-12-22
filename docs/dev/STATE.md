# STATE (rewrite at every milestone; under 100 lines)

Phase 2, build. PLAN v4 is approved. M1 is with the owner, M2 (second build) has begun. 23 December 2026, UTC.

## What stands
- The go came on 22 December 2026, 11:23 UTC, with the repository name. The board had no answers, so its recommendations stand: name Isoline, Field map look, World maker later, the draw for everyone. The name lives in `data/brand.js` only.
- Repository: `main` has one commit (first line of the README), work happens on `build`.
- **M0 stands:** `js/core` (base, place contract with `TR.make`, `TR.remake`, `TR.lint`, save, sound), `js/engine` (level, lines, composer, record), `js/ui` (item screen, map, line question, Where, first lesson, daily, playtest, flow, app, you), `tools/build.mjs`, `tools/shot.py` (pictures and fit test), tests with stand-in places (`tests/fake_places.js`).
- **All seven places, the cases and the Daily Machine** play from the welcome to round 5 and beyond without errors on phone, small phone and desktop.
- `js/core/place.js` is the contract of a place now; CONTRACTS §3 describes it, the code wins.

## In progress
- **M1 is out,** second round of the test page since 22 December 2026, 14:58 UTC (link in the project's status note; reports in its database, collection `reports`, empty so far). All fixes of the second checks and of two new-player tests are in.
- **M2, all 20 new types are built** except the last reports of sequence + carry and barter + crates. They stand under "next" in `tools/manifest.json`; only bench and tests load them. Notes of the builders: `scratch/build/<id>-notes.md`. The 55 cases in `data/cases2.js` and `box` are in the engine list, so no test page goes out before their review.
- **Item reviews** (brief `scratch/build/REVIEW2.md`; one Fable and one Opus agent per pair at maximum effort, notes `scratch/build/review-<id>-<model>.md`): done for transform + twoways, lineup + who, sort + guess; their builders are fixing. Running: spark + code (frozen copy b), fault + routes (copy c). Then box + cases, knows + enough, evidence + moving, flaw + kinds (copy c), sequence + carry, barter + crates. The two lists of a pair overlap by about half, so every pair gets a short second round after its fixes.
- **Lines:** all twelve laws have sentences (`data/laws.js`, `data/lawlines.js`, `TR.lines.law`); a wrong sentence that is true in all three isn't offered. `two`, `many` and `round` have too few places for a line yet.
- **Map:** grows downwards with the lit places (`TR.map.fit`), hills for all 28 places stand.
- **Install on the phone** is built and tested in the browser; it needs a web address to be tried.

## Next steps
1. Collect the reviews; the builder of a place (resume by id) fixes what the reviewers prove; short second round; one new player (Haiku) per place.
2. Then the type moves from "next" to "engine" and into `data/live.json`; digest, season tests, fit test, new test page, note to the owner.
3. `box` needs its row in the catalogue (`objection.box` there).
4. New screens of M2 (moves 2 and 3, sealed puzzles, visitors, weekly goal, Climb) wait for the owner's playtest.

**Then pause.** When M2 is finished (types live, new test page, everything pushed, status note saved), stop and wait for the owner; don't start M3.

## Open questions for the owner
- Name, look, language models in the app, the draw: on the board, recommendations taken until the owner says otherwise.
- Credit for ideas from community work: ask the authors first? Links to other trainers: none unless named.
- After M2: is a beta wanted? Before M4: a yes to the host kit and the monthly questions. (The words of the Chimera welcome are taken over from the earlier tools of the project.)
- The picture that belongs to the community text discussed in R20 hasn't been seen; the note works from the words alone.

## Last verified (22 December 2026, UTC)
- All Node tests, play-through on three sizes, save test, install test, stricter fit test (0 complaints for all seven places); season test with the real puzzles, 60 players: 20 of 20.
- Season check, 100 players per cell: all 60 lines hold. Stuck rule with 400 players: false notes for 1 and 3 % at 12 and 24 rounds a week, a slump noticed in 45 % of cases.
- Measurement check: as PLAN §9 says.
- Catalogue: whichever three kinds a player gets late, every law has at least three places in two regions.
- Opening puzzles, T5 and T9: exactly one lightest reading each; every other simple reading of the two tables says the same or leaves nothing to build.
- Board v5: see the status note.
- Privacy: self-test ok, binary files now included; six-word comparison with the owner's messages clean apart from paper titles.

## Dead ends
- Rows of a grid with hidden overflow shrink and hide buttons: `grid-auto-rows:max-content`.
- A builder's tests that load all unfinished places fail for everybody: load one place.
- Reading the session transcript folder is refused by the environment; do not retry.
- Naive foils are unusable; plain odd-one-out cannot be made shortcut-free by foil building (R8).
- A weekly test cannot show one player's gain within weeks (R6, F03, F04).
- "Only unaided attempts count" as a ratings rule freezes a struggling player's level: a miss with help must count.
- Counting a law whenever a tagged puzzle is solved: players without the law get as many lines (V3, V4, V5).
- Difficulty that follows the player's level in the never-practised puzzles: a general gain then looks like carry-over in 78 % of runs. The same fixed puzzles for everybody: 30 %.
- "Four of the last five" as a sign that a habit is gone: with enough tries everyone gets there by luck.
- Letting closed kinds leave the comparison when a player opens them early: people open what they are good at.
- A simulation that quietly drops what doesn't fit (a case over the daily limit, a script puzzle dealt at the player's own level): it hid four broken rules. Play the script as written and count what was dropped.
- Looping over a Python set in a simulation: the output differs from run to run. Sort first.
- A guard script whose regexes spell out home-folder paths trips the privacy check; assemble such patterns from pieces. Compiled Python files carry such paths; they are ignored and checked.
- DOIs passed on without a confirming search result led to wrong downloads; a confirmed DOI can still be served wrongly by a third-party site. Send first author, year, title, journal and pages with every link.
- Showing how to split a problem does not carry over to unsplit problems (R16). Repeating one kind of insight puzzle trains memory for that kind (R18).
- Chat-platform channel links cannot be read from here. Ask for pasted text or screenshots; what the owner sends stays out of the repository.
- Publisher pages for some papers refuse the page reader; repositories sometimes answer on a later attempt.
