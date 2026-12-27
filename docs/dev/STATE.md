# STATE (rewrite at every milestone; under 100 lines)

End of phase 2; PLAN v4 is approved. Phase 3 runs: the review of everything before a release. (`uptime` and file dates show local time; write `date -u` only.)

## What stands
- Name Isoline, Field map look, World maker later, the draw for everyone. The name lives in `data/brand.js` only.
- Repository: `main` has one commit; work happens on `build`.
- **53 kinds of puzzles** and 236 everyday cases are open (`data/live.json`); the other 12 of 65 are dated types for after release. A new kind after every 9 puzzles once all are met.
- **The loop is complete:** three lessons, *Show me*, Climb, weekly goal, new land, nine visitors, sealed puzzles and the draw (off in test builds), pool file, playtest tools. Contract: `docs/dev/CONTRACTS-LOOP.md`.
- **Fourth build:** Hide a machine (two reviews, fixes), Make a world (one review, fixes), kept-back ideas (two reviews, fixes) and 24 cases in kept-back settings, 236 everyday cases, About, README, announcement, guide (32 pages, checked against the papers but three; a blind reader got 9 of 10). Cut: coin per place, Glyphs, host kit (until the owner asks), dated types before release.
- Sealed puzzles, version 5: frozen. Nobody changes `data/sealed.js` any more.
- Last test build: commit 428f0be.

## In progress
At most four helpers at once. After a restart SendMessage to the id; if its settings are lost, start a new one with the same brief. Helpers that wait for a web page stop everything: no web without the owner.
- **Fixes after the last look at engine and puzzles: all merged** (commit 428f0be, 26 December, 18:55 UTC): flow, the new level, puzzles. Old saves go on.
- **Phase 3: all reviews of `frozen/r1` (428f0be) are in** (notes `review-r1-engine-A, -engine-B, -words, -privacy, -play, -code.md`). Fixes decided in `R1-FIX.md`; builders, each with notes `r1-fix-<part>-notes.md`: **E** engine (af0449d5792016669), **W** words and release switch (a968d64edc07aa0d6), **C** saves, codes, clocks (ac0a0296ee71bad33). All work in this folder, uncommitted; copies in `safety/r1-fix/`. **G** (what the player saw) starts when E is finished.
- Then: commit, short check of the fixes (engine by both models, the rest by one), two new players (Haiku), `node tests/run.mjs --browser --full`, release table, build log (`scratch/build/build-log-isoline.md`), playbook, checklist page.
- **Guide:** all 37 claims are checked in the papers . Only the interval of Scherer's 0.15 is unsure; it isn't printed. `python3 guide/build.py --check --release` fails until `brand.address` is set.
- Backlog: more ideas at heights 11 and 12 (the strongest meet tricks again after about 200 rounds); a second question for roles.networks; films with fewer than 40 versions (tunnel 1 and 2, worm 2, diagonal 5, hide 5, ball 3); Make a world: 2 % of the cards after a miss are medium.
- Frozen copies in the private folder beside the repository, `frozen/`; pages for players: `nplist.py`, `nplist2.py` (cases), `nplisttest.py`; usage lines: `usage.py`; reviewers' programs: `revprog/`; safety copies: `safety/`.
All working files: `scratch/build/` (git-ignored, only in this container).

## How types are reviewed (switched on 24 December 2026, 15:52 UTC; the rules changed because of USAGE.md)
- **Old way** (two reviewers, fixes, Fable's second round, new player): Strings, Networks, Table (unspoken, hands). They had reviewers already.
- **New way** (one Opus review and one new player on the same commit, fixes, Fable's check, last fixes, a short check by Opus high for several pairs, one new player): first switch and mix, then works and setseen, then rival and constraint; everything after that too. Sealed puzzles, engine, scoring and measurement keep two reviewers.
- **Comparison, 25 December:** Fable's second look found 12, 22, 18 points (6, 6, 3 serious) the old way and 20, 23, 9 (4, 2, 2 serious) the new way; the short check found nothing serious in the first two pairs. One reviewer stays, unless the owner says otherwise.
- **Effort test done** (DECISIONS, 25 December): first puzzle reviews run on **high** from now on.
- Every fix of a serious problem comes with a test that fails without it. A fix round changes only what the lists name.
- **New types from now on: two first reviewers again** (Opus and Fable, high): the short check of films and cards found two serious points.
- **At most four subagents at once** (since 25 December, 17:00 UTC).

## Next steps
1. Phase 3, on one frozen commit: code, play-through of the first two hours, new players (Haiku), items by sampling over all kinds, words and claims, privacy, install; then fixes, `node tests/run.mjs --browser --full`, table of every fixed requirement and every instruction in the brief, build log, lessons for the playbook.
2. Release checklist as a page of taps for the owner; web address (GitHub Pages) and the merge to `main` only with the owner's yes. Dated types after release.

## Open questions for the owner
- Name, look, language models in the app, the draw: on the board, recommendations taken until the owner says otherwise.
- Credits and links to other trainers: none unless named.
- A yes to `docs/dev/WHAT-WE-WILL-SAY.md` (how shared results are read) before release.

## Last verified (26 December 2026, 09:40 UTC, commit 2b51a25)
- digest, words, outside, pool, world, pieces, cases4, cases5, held, plan, traps, guide; in Chromium: kept, kept stories, world, hide, outside, tabs, eight rounds; a save of the version of 25 December brought back in the new one.
- Full run with the browser on be986ef: no failure in all node tests, the browser tests and the fit of the first 27 kinds; stopped there because the commit was old. A new full run is due after the engine's fixes.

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
- Chat-platform channel links cannot be read from here. Ask for pasted text or screenshots.
- Publisher pages for some papers refuse the page reader; repositories sometimes answer on a later attempt.
- "Yours" judged by hits, or by a share of misses looked at after every miss: everybody gets there. It needs silent chances, a rate and ten misses.
- Test puzzles in front of a lesson: a third of all players pass them by luck.
- Meeting a held-back idea a second time in the sealed sets looks like carry-over.
- Lists of ideas are thinnest and weakest at the top heights; count ideas per height before anybody builds.
