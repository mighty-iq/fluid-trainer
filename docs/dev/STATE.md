# STATE (rewrite at every milestone; under 100 lines)

Phase 1, research and plan. At the **plan gate** with **PLAN v4 (final)**, 22 December 2026, UTC. Nothing is built before the owner's go.

## What stands
- `docs/dev/PLAN.md` (v4): one clean text, no version history. `CATALOGUE.md` + `catalogue.json` (generated), `CONTRACTS.md`, `LAW-PUZZLES.md`, `params.json`, `receipts/`.
- `tools/catalogue/catalogue.py --write` generates the catalogue and checks its tables.
- `tools/sims/season_check.py` plays the parameters for 300 rounds, 60 checks, exit code, same output every time. `tools/sims/measure_check.py` holds PLAN §9. `tools/workshop/opening_check.py` checks the opening puzzles, `tools/plan_check.py` the numbers quoted in the plan. All pass; last output in `docs/dev/receipts/`.
- Research notes R1 to R23; R22 is the synthesis of the final review (18 reviewers on v3.4, five on the first draft of v4, one on the finished files) with a decision per finding; R23 lists its sources with how much of each was read. `ACCESS.md`: what is still wanted.
- Decision board v5: a private page with a small database. Its address and identifiers stand only in the project's status note. Answers land in its collection `answers`, document `latest`, payload v:5.
- The git history starts with v4. The earlier local history was never published and is archived outside the repository.

## In progress
- Waiting for the owner: go or changes; the four decisions on the board; the name of a GitHub repository.

## Next three steps after the go
1. Read the board's answers, write them word for word into BRIEF.md, log the decisions, put the name and the look into the plan.
2. Attach the repository when it has a name and push `build`; `main` moves only after the owner's yes (locally it stands at the first version of v4); in a new container recreate the git-ignored `.privacy.local`, set `core.hooksPath` to `tools/githooks`.
3. M0: contracts as code. Port `season_check.py` to the app's composer. The reviewer's working slice (two places, one case, the run, a round, save, five screen sizes) is in `scratch/final-review/V2/` and in the checkpoint zip; use it as a sketch, not as code to copy unread.

## Open questions for the owner
- GitHub repository name; name, look, language models in the app, the draw (board).
- Credit for ideas from community work: ask the authors first? Links to other trainers: none unless named.
- After M2: is a beta wanted? Before M4: a yes to the host kit and the monthly questions. (The words of the Chimera welcome are taken over from the earlier tools of the project.)
- The picture that belongs to the community text discussed in R20 hasn't been seen; the note works from the words alone.

## Last verified (22 December 2026, UTC)
- Season check, 100 players per cell: all 60 lines hold. Stuck rule: false notes for 0 and 4 % of players at 12 and 24 rounds a week, a slump noticed in about four cases out of ten (400 to 600 players: 42 and 43 %).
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
