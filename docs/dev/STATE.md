# STATE (rewrite at every milestone; under 100 lines)

Phase 2, build. PLAN v4 is approved. **The pause is over:** the owner said go on (23 December 2026, 23:05 UTC). The rest of the second build is under way. 24 December 2026, 06:05 UTC.

## What stands
- The go came on 22 December 2026, 11:23 UTC, with the repository name. The board had no answers, so its recommendations stand: name Isoline, Field map look, World maker later, the draw for everyone. The name lives in `data/brand.js` only.
- Repository: `main` has one commit (first line of the README), work happens on `build`.
- **M0 stands:** `js/core` (base, place contract with `TR.make`, `TR.remake`, `TR.lint`, save, sound), `js/engine` (level, lines, composer, record), `js/ui` (item screen, map, line question, Where, first lesson, daily, playtest, flow, app, you), `tools/build.mjs`, `tools/shot.py` (pictures and fit test), tests with stand-in places (`tests/fake_places.js`).
- **All seven places, the cases and the Daily Machine** play from the welcome to round 5 and beyond without errors on phone, small phone and desktop.
- `js/core/place.js` is the contract of a place now; CONTRACTS §3 describes it, the code wins.

## The second build
- **28 kinds of puzzles are open** (27 types and claims about cards) and 75 everyday cases (`data/live.json`). The test page has them, with "Try any place" on the start page while playtest mode is on. A friend of the owner has the single file.
- Every new place: two item reviewers (Fable and Opus, neither saw the other's list), fixes, a second round by one reviewer, more fixes, one new player (Haiku). Findings: 135 by Fable, 183 by Opus, about 73 in common. Not looked at again after the very last fixes: boss, variety, swap in `kinds`; five kites in `who`; the new starts in `guess`; the guided first game of Three cups and the reworded guide of Moving day have not met a new player.
- New types open one by one (`TR.composer.open`, `rest`, `newType`): one after 8 puzzles until every kind is met, then after 14; at most 12 in play.
- All twelve laws have sentences (`data/laws.js`, `data/lawlines.js`); `two`, `many`, `round` have too few places for a line.
- The map grows downwards with the lit places. Working files of the reviews and builders are in `scratch/` (git-ignored, only in this container).

## In progress: the rest of the second build
- Two playtests came in (fun 3 and 5; clear 3 to 5; difficulty 3 and 1 to 2). Two findings: Undo in a guided puzzle left the guide behind (fixed, `tests/e2e/guide_test.py`); slips on the easy script puzzles drop the level far too low, so strong players get easy puzzles for eight rounds.
- The start of the level: first version committed (8cdf776), two reviews (`scratch/build/start-review-*.md`, 13 and 19 findings), agent `start-fixes` (Opus max) repairs it; notes `scratch/build/start-fixes-notes.md`. The test page gets it together with the Undo repair **after** that.
- **All parts of the loop are committed:** engine, flow with three lessons, *Show me*, Climb/goal/tabs/playtest, nine visitors, 288 sealed puzzles, pool file. Notes `scratch/build/loop-*-notes.md`, `visitors-*-notes.md`.
- At work: `start-fixes` (id a8181f9db5b876aa6), `visitors-fixes` (a3f0da720714ee147, after `visitors-review-*.md`), reviewers on the frozen copy: `engine-review-fable` (ab4eb1108da79f67d), `engine-review-opus` (a292a7bb630c493b0), `play-review-fable` (af5cbe5321140a33e); lists `scratch/build/engine-review-*.md`, `play-review-fable.md`.
- Then: fixes; new players (Haiku) for lessons, Show me, visitors, Climb; full test run (`node tests/run.mjs --browser`); test page.
- Waits for the owner: a yes to `docs/dev/WHAT-WE-WILL-SAY.md` before release.
- `docs/dev/CONTRACTS-LOOP.md` **v2** after two reviews: who builds which file. Step 0 (save fields, `record.js`, stubs, load order, `params.loop`) is committed. Specifications of nine visitors: `scratch/build/visitor-ideas.md`.
- Builders run by part; their notes `scratch/build/loop-<part>-notes.md`, wishes `scratch/build/requests-loop.md`.
- Ideas for the third build are written: `scratch/build/ideas-m3-places.md` (95), `ideas-m3-worlds.md` (214).

## Next steps
1. Fixes after the three reviews, start-fixes and visitors-fixes merged, new players, test page with one line on what to try.
2. In the third build: more places with a trap of the third question, held ideas for heights 10 to 12, larger differences between kinds in the level (O17/F9 of the start reviews).
3. Then M3 (25 more types, 12 dated ones, 240 cases). Install on a real phone needs a web address (GitHub Pages, with the owner's yes).

## Open questions for the owner
- Name, look, language models in the app, the draw: on the board, recommendations taken until the owner says otherwise.
- Credit for ideas from community work: ask the authors first? Links to other trainers: none unless named.
- After M2: is a beta wanted? Before M4: a yes to the host kit and the monthly questions. (The words of the Chimera welcome are taken over from the earlier tools of the project.)
- The picture that belongs to the community text discussed in R20 hasn't been seen; the note works from the words alone.

## Last verified (23 December 2026, 11:40 UTC, commit "Second build")
- All 33 Node tests; every place opened, guided and played right and wrong on four screen sizes; play-through of six rounds on three sizes; save, item and install tests; same puzzle in Node and Chromium (10,540, fresh and warm); fit test with 0 complaints for every type at its last change; season with the real puzzles and 24 players: 22 of 22.
- Making a puzzle: median under 8 ms, worst 354 ms (one in about a thousand).
- Season check, measurement check, opening puzzles: as before (22 December); the draw and the visitors haven't changed.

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
