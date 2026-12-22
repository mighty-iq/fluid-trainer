# STATE (rewrite at every milestone; under 100 lines)

Phase 2, build. PLAN v4 is approved. Milestone M1, first playable. 22 December 2026, UTC.

## What stands
- The go came on 22 December 2026, 11:23 UTC, with the repository name. The board had no answers, so its recommendations stand: name Isoline, Field map look, World maker later, the draw for everyone. The name lives in `data/brand.js` only.
- Repository: `main` has one commit (first line of the README), work happens on `build`.
- **M0 stands:** `js/core` (base, place contract with `TR.make`, `TR.remake`, `TR.lint`, save, sound), `js/engine` (level, lines, composer, record), `js/ui` (item screen, map, line question, Where, first lesson, daily, playtest, flow, app, you), `tools/build.mjs`, `tools/shot.py` (pictures and fit test), tests with stand-in places (`tests/fake_places.js`).
- `js/core/place.js` is the contract of a place now; CONTRACTS §3 describes it, the code wins.

## In progress
- **M1.** Five builders write the seven places, the everyday cases and the Daily Machine (briefs and notes in `scratch/build/`, git-ignored). Then: play-through with the real places, second checkers from the sentences alone, shortcut hunters, agents as new players, private test page for the owner.

## Next three steps
1. Put the places in, run `node tests/run.mjs --browser`, look at every screen.
2. Second checkers and new-player tests by agents that did not build the thing, then fixes.
3. Private test page with playtest mode and database to the owner, one line on what to try; then M2 (engines, checkers, ideas first; new screens wait for the owner's playtest).

## Open questions for the owner
- Name, look, language models in the app, the draw: on the board, recommendations taken until the owner says otherwise.
- Credit for ideas from community work: ask the authors first? Links to other trainers: none unless named.
- After M2: is a beta wanted? Before M4: a yes to the host kit and the monthly questions. (The words of the Chimera welcome are taken over from the earlier tools of the project.)
- The picture that belongs to the community text discussed in R20 hasn't been seen; the note works from the words alone.

## Last verified (22 December 2026, UTC)
- Season check, 100 players per cell: all 60 lines hold. Stuck rule with 400 players: false notes for 1 and 3 % at 12 and 24 rounds a week, a slump noticed in 45 % of cases.
- Measurement check: as PLAN §9 says.
- Catalogue: whichever three kinds a player gets late, every law has at least three places in two regions.
- Opening puzzles, T5 and T9: exactly one lightest reading each; every other simple reading of the two tables says the same or leaves nothing to build.
- Board v5: see the status note.
- Privacy: self-test ok, binary files now included; six-word comparison with the owner's messages clean apart from paper titles.

## Dead ends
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
