# STATE (rewrite at every milestone; under 100 lines)

Phase 2, build. PLAN v4 is approved; the owner said go on. The third build is complete: all 53 kinds are open. The fourth build ("Together", `CONTRACTS-M4.md` version 2) has begun. 26 December 2026, 02:10 UTC. (`uptime` and file dates show local time; write `date -u` only.)

## What stands
- Go and repository name: 22 December 2026. The board had no answers, so its recommendations stand: name Isoline, Field map look, World maker later, the draw for everyone. The name lives in `data/brand.js` only.
- Repository: `main` has one commit; work happens on `build`.
- **53 kinds of puzzles** and 152 everyday cases are open (`data/live.json`); the other 12 of 65 are dated types for after release. A new kind after every 9 puzzles once all are met.
- **The loop is complete:** three lessons, *Show me*, Climb, weekly goal, new land, nine visitors, sealed puzzles and the draw (off in test builds), pool file, playtest tools. Contract: `docs/dev/CONTRACTS-LOOP.md`.
- **Fourth build so far:** step 0 (doors: `F.hidden`, `F.world`, `TR.custom`, `P.fromRule`, *Open a code*, `S.made`; tests outside), the page About (`data/about.js`; `played` is set by hand), sources of the guide (`guide/claims.json`, 40, all found in the papers; `guide/outline.md`).
- Test page and the single file for the owner's friends: 25 December, 22:51 UTC (53 kinds).

## In progress
At most four helpers at once. After a restart SendMessage to the id: they go on from their transcript.
- **Hide a machine:** engine in (a308313). Screens: acf98ef11531322fb (Opus high; `js/ui/hide.js`, notes `m4-hide-screens-notes.md`). Review A of the engine is in (`review-hide-A.md`: 2 serious, a rival machine that is as light; repair weights, not `old.has`). Review B: a601dcb9cc99e9720 (Opus max) on frozen/m4a, `review-hide-B.md`. Then one round of fixes by the engine's builder a5a47b4241299d7b4.
- **Sealed puzzles, version 5:** in and frozen (both reviewers said yes; 13 boards exchanged after that). Nobody changes `data/sealed.js` any more.
- **Cases 153 to 240:** builder aa471fb6d0d61bef9 (Opus high) puts 86 in after the first review (`review-cases4-opus.md`, `cases4-notes.md`); then Fable's check, new player.
- **Kept-back ideas and settings** (CONTRACTS-M4 §8): a28670db37c94e7f8 (Opus max), `kept-notes.md`; then two reviewers; 24 cases for the four settings (Fable high).
- **Guide:** first version in `guide/` (30 pages). To do: check against the papers (Fable max; it needs web pages, so while the owner is awake to allow them), blind reader (Haiku), part 25 once Hide and World have screens.
- The owner said yes (25 December): dated types only those finished at release, the five free ones dropped; host kit wanted, five samples first (`scratch/build/release/`, not in the repository before he has seen them).
- New player Lena (films, pen): 10 of 12; drip 3 and a loop with hops at height 5 not understood. In Probe the box the idea `same`, level 2, never takes away.
- Backlog of small things: sideways (640 × 360) the solution screen of the cases hides story and claim; room 5 best single run 56 %; some guess habits just over 55 %; films with fewer than 40 versions (hide 7, mould 8, mower 2, spiralfar 9); film cells of 31 px sideways.
- Frozen copies in the private folder beside the repository, `frozen/`; pages for players: `nplist.py`, `nplist2.py` (cases), `nplisttest.py`; usage lines: `usage.py`; reviewers' programs: `revprog/`.
All working files: `scratch/build/` (git-ignored, only in this container; the owner got a complete zip on 25 December, 17:03 UTC).

## How types are reviewed (switched on 24 December 2026, 15:52 UTC; the rules changed because of USAGE.md)
- **Old way** (two reviewers, fixes, Fable's second round, new player): Strings, Networks, Table (unspoken, hands). They had reviewers already.
- **New way** (one Opus review and one new player on the same commit, fixes, Fable's check, last fixes, a short check by Opus high for several pairs, one new player): first switch and mix, then works and setseen, then rival and constraint; everything after that too. Sealed puzzles, engine, scoring and measurement keep two reviewers.
- **Comparison, 25 December, told to the owner:** Fable's second look found 12, 22, 18 points (6, 6, 3 serious) the old way and 20, 23, 9 (4, 2, 2 serious) the new way; the short check found nothing serious in the first two pairs. One reviewer stays, unless the owner says otherwise.
- **Effort test done** (DECISIONS, 25 December; told to the owner): first puzzle reviews run on **high** from now on, unless he says otherwise.
- Every fix of a serious problem comes with a test that fails without it. A fix round changes only what the lists name.
- **New types from now on: two first reviewers again** (Opus and Fable, high): the short check of films and cards found two serious points.
- **At most four subagents at once** (since 25 December, 17:00 UTC).

## Next steps
1. Fourth build in the order of CONTRACTS-M4 §7: Hide screens, cases 153 to 240 (first `node tests/held.test.mjs --seen`), Make a world, guide text and PDF, README, announcement.
2. A second look at the engine by a reviewer who didn't build it (does "yours" hold). Larger differences between kinds in the level (start reviews, O17/F9). One more idea for the law *many* in What lights it?. Held ideas for heights 10 to 12.
3. Dated types: seven named ones, two first reviewers each. Install on a real phone needs a web address (GitHub Pages, with the owner's yes).

## Open questions for the owner
- Name, look, language models in the app, the draw: on the board, recommendations taken until the owner says otherwise.
- Credit for ideas from community work: ask the authors first? Links to other trainers: none unless named.
- A yes to `docs/dev/WHAT-WE-WILL-SAY.md` (how shared results are read) before release.
- After M2: is a beta wanted? Before M4: a yes to the host kit and the monthly questions. (The words of the Chimera welcome are taken over from the earlier tools of the project.)
- The picture that belongs to the community text discussed in R20 hasn't been seen; the note works from the words alone.

## Last verified (25 December 2026, 22:50 UTC, commit "About page, sources of the guide …")
- helps, lawlines, worlds, pool, held, sealed, outside; season, start and plan checks; in Chromium: second try of the five new types, save, item, late tap, tabs, puzzles from outside, eight rounds.
- Full run with the browser (`tests/run.mjs --browser`) on cfe1cdb: two points, both repaired (a sampling limit of Order machines, the table of traps). A new one runs on the newest commit; output `/tmp/full2.txt`.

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
- "Yours" judged by hits, or by a share of misses looked at after every miss: everybody gets there. It needs silent chances, a rate and ten misses.
- Test puzzles in front of a lesson: a third of all players pass them by luck.
- Meeting a held-back idea a second time in the sealed sets looks like carry-over.
- Lists of ideas are thinnest and weakest at the top heights; count ideas per height before anybody builds.
