# STATE (rewrite at every milestone; under 100 lines)

Phase 2, build. PLAN v4 is approved; the owner said go on (23 December 2026, 23:05 UTC). The rest of the second build is being repaired after its reviews, the third build is being prepared. 24 December 2026, 23:00 UTC.

## What stands
- Go and repository name: 22 December 2026. The board had no answers, so its recommendations stand: name Isoline, Field map look, World maker later, the draw for everyone. The name lives in `data/brand.js` only.
- Repository: `main` has one commit; work happens on `build`.
- **28 of 65 kinds of puzzles** and 75 everyday cases are open (`data/live.json`). Every place had two item reviewers, repairs, a second round, one new player.
- **The loop is complete:** three lessons, *Show me*, Climb, weekly goal, new land, nine visitors, sealed puzzles and the draw (off in test builds), pool file, playtest tools. Contract: `docs/dev/CONTRACTS-LOOP.md` (§13 holds what changed after the reviews).
- The start of the level is rebuilt twice (`receipts/start_level.txt`); quick, careless strong players still need *Harder*, which the app now offers.
- Test page and the single file for the owner's friend: state of 24 December, 17:20 UTC (637ea17: loop repaired after four reviews, sealed puzzles version 2, clearer words).

## In progress (agents; after a restart SendMessage to the id: they go on from their transcript)
- Sealed puzzles, version 3 (184597b): all points of the second look repaired. Still open: a last look by two reviewers at what is new (ideas candle, stuck, relay, fair; vote band 2), because it is measurement.
- Third build, brief `scratch/build/BUILD3.md` (its last section: lessons from the first six pairs). None is open yet.
- **Through everything, old way:** sequence.strings, sort.strings. Networks (79f483f) are through but for their new player (`newplayer5-ne5.md`). unspoken and hands had their player; a short batch of words and first meetings by a67bb71b0875e7522, then open.
- **New way:** pairs 1 and 2 (switch, mix, works, setseen) after their last fixes (82a0d1c): short check by Opus on high (`review4-short.md`) and one new player, then open. Pair 3 rival and constraint: Fable's check a19a6aee2785a69fc (`review3-rival-fable.md`, copy `m3e`; builder ae863d858c6a50754). Pair 4 carry.strings and probe.strings: first review 28 points, 8 serious; round of fixes by a70466773cc9bf63d. Pair 5 teach.strings and missing.grids: `rev-teach-opus` aef7c4f63b590c147 and a new player (`review-teach3-opus.md`, `newplayer5-te5.md`, copies `m3e`, `m3ep`).
- For the comparison, Fable's second look with and without wishes: Strings 12 / 11, Table 18 / 13, Networks 22 / 15 (old way); switch and mix 20 / 14, works and setseen 23 / 13 (new way); serious ones 6, 3, 6 against 4, 2.
- Builders: `c1-grids` a8e29f4f5ee6a56bd (sequence, sort with pictures), `c2-numbers` a7398363cf90d7cc6 (guess, flaw, teach, twoways). Not started: C3.
- Frozen copies in the private folder beside the repository, `frozen/`: `strings` (6514b36), `m3b` (7c67899), `np3` (the same with the eight new types open, for players), `works-rev` and `works` (aa79b32; the second open for players). `strings2` (6d69a9b). Lists of puzzles for players: `nplist.py`, reviewers' programs: `revprog/`, both in the private folder.
All working files: `scratch/build/` (git-ignored, only in this container).

## How types are reviewed (switched on 24 December 2026, 15:52 UTC; the rules changed because of USAGE.md)
- **Old way** (two reviewers, fixes, Fable's second round, new player): Strings, Networks, Table (unspoken, hands). They had reviewers already.
- **New way** (one Opus review and one new player on the same commit, fixes, Fable's check, last fixes, a short check by Opus high for several pairs, one new player): first switch and mix, then works and setseen, then rival and constraint; everything after that too. Sealed puzzles, engine, scoring and measurement keep two reviewers.
- **Comparison after these three pairs** with the three old ones: problems that Fable's check still finds, and how many are serious. About 9 a pair in the second build; up to 15 is fine. More, or serious ones left in the short check at the end: back to two reviewers and tell the owner.
- **Only if that looks good:** every second Opus review of puzzles on high instead of max, compared the same way.
- Every fix of a serious problem comes with a test that fails without it. A fix round changes only what the lists name.
- **From 26 December at most four subagents at once.** Before that everything finished is pushed and the owner has a zip of `scratch/build`.

## Next steps
1. Run everything (`node tests/run.mjs --browser`; also flow small/desk, visitor, install, `fit` of all types), a second look at the engine by a reviewer who didn't build it (does "yours" hold), new test page.
   New players (Haiku, 24 December) got stuck at the second tap of a move card, at the lamp box and in the visitors Unknown games, Control room and One grain (none of eight). The words are clearer now; whether those three visitors are too hard for people needs a person.
2. Third build, `docs/dev/CONTRACTS-M3.md` v2: builders A1 to A4, B1, B2, then B3, C1 to C3; reviewed as said above; then `tools/golive.py`, and `then_every` 14 to 9 with new season receipts. The law *many* needs one more idea in What lights it?.
3. 165 more everyday cases. Held ideas for heights 10 to 12. Larger differences between kinds in the level (start reviews, O17/F9).
4. Install on a real phone needs a web address (GitHub Pages, with the owner's yes).

## Open questions for the owner
- Name, look, language models in the app, the draw: on the board, recommendations taken until the owner says otherwise.
- Credit for ideas from community work: ask the authors first? Links to other trainers: none unless named.
- A yes to `docs/dev/WHAT-WE-WILL-SAY.md` (how shared results are read) before release.
- After M2: is a beta wanted? Before M4: a yes to the host kit and the monthly questions. (The words of the Chimera welcome are taken over from the earlier tools of the project.)
- The picture that belongs to the community text discussed in R20 hasn't been seen; the note works from the words alone.

## Last verified (24 December 2026, 06:25 UTC, commit "The start of the level, second version …")
- Node tests of engine, level, season, loop, pool, sealed, climb and all nine visitors; season, measurement, start and plan checks; ten rounds played on the phone size and saves of three earlier shapes in Chromium.
- The full run (`tests/run.mjs --browser`) has not been made since the second build of 23 December.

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
