# STATE (rewrite at every milestone; under 100 lines)

**Release gate.** All reviews and fixes are done; the release check is with the owner. Nothing goes to `main` without a yes. (`uptime` and file dates show local time; write `date -u` only.)

## What stands
- Name Isoline, Field map look, World maker later, the draw for everyone. The name lives in `data/brand.js` only.
- Repository: `main` has one commit; work happens on `build`.
- **53 kinds of puzzles** and 236 everyday cases are open (`data/live.json`); the other 12 of 65 are dated types for after release. A new kind after every 9 puzzles once all are met.
- **The loop is complete:** three lessons, *Show me*, Climb, weekly goal, new land, nine visitors, sealed puzzles and the draw (off in test builds), pool file, playtest tools. Contract: `docs/dev/CONTRACTS-LOOP.md`.
- **Fourth build:** Hide a machine (two reviews, fixes), Make a world (one review, fixes), kept-back ideas (two reviews, fixes) and 24 cases in kept-back settings, 236 everyday cases, About, README, announcement, guide (32 pages, checked against the papers but three; a blind reader got 9 of 10). Cut: coin per place, Glyphs, host kit (until the owner asks), dated types before release.
- Sealed puzzles, version 5: frozen. Nobody changes `data/sealed.js` any more.
- Last test build: commit 41284d2. `node tools/build.mjs --release` switches the playtest off.

## In progress
After a restart SendMessage to the id; if its settings are lost, start a new one with the same brief. Helpers that wait for a web page stop everything: no web without the owner.
- **Release candidate: 41284d2** (27 December 2026). Reviews r1 and r2, their fixes and the release table (`VERIFICATION.md`) are in.
- **Full run: finished**, in parts, not as one run on one commit. The node tests and the browser tests ran on 25f8182; the screen fit of all 53 kinds ran on 25f8182 or de3889d. What failed was fixed and checked again on 41284d2 or just before it: hands, setseen, guess.numbers, order.machines and twoways.machines whole; of settle, objection and bet the one idea or case that failed (stormnear, twotests, repairshops). Every kind's last result has 0 complaints. `fullrun.py` in the private folder starts it again.
- **At the yes:** answers of the check; `brand.address`, `brand.draw`, release date; `python3 guide/build.py` and `--check --release`; announcement with the address; `node tools/build.mjs --release`, commit, privacy `--history`; merge `build` into `main`; Pages from `main`; look at the live page; `--test` again on `build`; build log (`scratch/build/build-log-isoline.md`) and status note into the project.
- **Guide:** all 37 claims are checked in the papers . Only the interval of Scherer's 0.15 is unsure; it isn't printed. `python3 guide/build.py --check --release` fails until `brand.address` is set.
- Backlog: more ideas at heights 11 and 12 (the strongest meet tricks again after about 200 rounds); a second question for roles.networks; films with fewer than 40 versions (tunnel 1 and 2, worm 2, diagonal 5, hide 5, ball 3); Make a world: 2 % of the cards after a miss are medium.
- Frozen copies in the private folder beside the repository, `frozen/`; pages for players: `nplist.py`, `nplist2.py` (cases), `nplisttest.py`; usage lines: `usage.py`; reviewers' programs: `revprog/`; safety copies: `safety/`.
All working files: `scratch/build/` (git-ignored, only in this container).

## How types are reviewed
- New puzzle types: two first reviews (Opus and Fable, high) and a fresh player on one commit; fixes; a second look by Fable; last fixes; a short check. Changed types: one first review. Engine, scoring, measurement and sealed puzzles: always two reviewers. Numbers behind this: DECISIONS, 25 December, and USAGE.md.
- Every fix of a serious problem comes with a test that fails without it. A fix round changes only what the lists name.
- Never more than four helpers at a time.

## Next steps
1. The release (list above). 2. What playtesters report. 3. Dated types; ideas at heights 11 and 12.

## Open questions for the owner
- Name, look, language models in the app, the draw: on the board, recommendations taken until the owner says otherwise.
- Credits and links to other trainers: none unless named.
- A yes to `docs/dev/WHAT-WE-WILL-SAY.md` (how shared results are read) before release.

## Last verified (27 December 2026)
- See the full run above. Two reviewers on r2: yes to a release after a few sentences, which are fixed. Three new players: the first puzzle in a few taps, trouble in the second to fourth.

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
