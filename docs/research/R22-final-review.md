# R22 — The final review: eighteen reviewers, six fresh attackers, and what the lead decided

Written by the lead, 21 and 22 December 2026, UTC. The reports themselves (F00–F18, V1–V6) are working files and are not published; F and V numbers in the plan and below refer to them, their sources are in R23. Sections 1 to 8 are the first round, on v3.4; section 9 is the second, on the first draft of v4, with the last check of the finished files. Where the two differ, section 9 and the plan count: "leg" became *round*, "stranger" became *visitor*, "law" is no longer a word players see. Result: PLAN v4, CATALOGUE, CONTRACTS, LAW-PUZZLES, `docs/dev/params.json`.

## 1. How it was done, and what it can't tell us
Eighteen AI reviewers read plan v3.4, each with one job and without seeing the others: transfer sceptic, learning scientist, measurement, season simulator, game designer, puzzle designer, phone UX, delivery architect, AI, minimalist, inventor, brief-and-rules auditor, ethics and names, newcomer, enthusiast, sceptical returner, comparison with tools people already use, community. Several played the three sketches in a phone-sized browser and ran their own simulations. The lead wrote its own review (F00) first. All reviewers are AI agents of the same family: where they agree, that is a good reason to check, not proof. Nobody has played the trainer, because it does not exist yet. The scores below are guesses, made on one shared scale so that they can be compared.

## 2. Scorecard (as written → with that reviewer's own three changes)
Far = chance in % of a clear far effect; Stay = of 100 starters, still playing weekly in week 6; Fun and Beyond 0–10; Ship = chance in % of finishing to the bar.

| Reviewer | Far | Stay | Fun | Ship | Beyond |
|---|---|---|---|---|---|
| F00 lead | 8 → 14 | 18 → 30 | 5 → 7 | 20 → 55 | 8 → 8 |
| F01 transfer | 7 → 22 | 15 → 20 | 6 → 6.5 | 30 → 45 | 7 → 8 |
| F02 learning | 7 → 12 | 18 → 25 | 5 → 7 | 35 → 45 | 8 → 9 |
| F03 measurement | 8 → 11 | 17 → 21 | 6 → 6.5 | 30 → 45 | 7 → 8 |
| F04 season | 7 → 9 | 16 → 21 | 5.5 → 6.5 | 35 → 45 | 7 → 7.5 |
| F05 game | 6 → 8 | 14 → 28 | 4.5 → 7.5 | 30 → 40 | 6.5 → 8 |
| F06 puzzles | 5 → 7 | 18 → 28 | 5.5 → 7 | 30 → 50 | 7 → 8.5 |
| F07 phone | 9 → 10 | 20 → 30 | 5.5 → 7 | 40 → 50 | 8 → 8 |
| F08 delivery | 6 → 7 | 20 → 27 | 5.5 → 6.5 | 10 → 65 | 7 → 8 |
| F09 AI | 9 → 12 | 27 → 33 | 6 → 7 | 40 → 50 | 8 → 9 |
| F10 minimalist | 7 → 8 | 14 → 23 | 5.5 → 7 | 35 → 70 | 8 → 7.5 |
| F11 inventor | 8 → 13 | 15 → 21 | 5.5 → 7 | 35 → 42 | 6 → 8 |
| F12 auditor | 7 → 8 | 18 → 25 | 6 → 7 | 35 → 60 | 8 → 8 |
| F13 ethics | 6 → 6 | 14 → 17 | 6 → 6.5 | 30 → 40 | 7 → 7 |
| F14 newcomer | 15 → 17 | 15 → 25 | 5 → 7 | 40 → 45 | 7 → 7.5 |
| F15 enthusiast | 15 → 15 | 18 → 26 | 6 → 7.5 | 35 → 37 | 7 → 8 |
| F16 sceptic | 8 → 9 | 20 → 33 | 5 → 6.5 | 40 → 43 | 6 → 7 |
| F17 comparison | 8 → 8 | 20 → 28 | 6 → 7.5 | 35 → 38 | 7 → 8.5 |
| F18 community | 10 → 10 | 20 → 30 | 6 → 7 | 35 → 40 | 7 → 7.5 |
| **Median** | **8 → 10** | **18 → 26** | **5.5 → 7** | **35 → 45** | **7 → 8** |

Read it like this: v3.4 was strong on paper, middling as a game, too heavy at the start, and unlikely to be finished. Nobody thinks a clear far effect is likely; several name the change that would raise the odds most, and it is the same one: practise a few general moves until they are used unasked in unlike places.

## 3. What nearly all of them said, and what v4 does
1. **Mastery sits on the wrong thing** (F01, F02, F04, F05, F06, F11). Types get 10–12 puzzles a season. → Three moves and twelve laws are what a player masters; depth is counted per place; types only bring variety.
2. **Reward carrying over, not collecting** (F01, F05, F11). → Lines on the map: a law found in some places, used first time and alone in an unlike one.
3. **Nothing between the insight and its proof** (F02, F05, F07, F10, F14–F17). → At most one extra question per puzzle, two per leg; the player's own rule plays and stops where it breaks; second try.
4. **Short legs that end well, play first, no exam at the start** (F03–F05, F07, F10, F12, F14–F16, F18).
5. **Everyday cases: question first, name last, and count them** (F01, F02, F04–F06, F08–F12, F14–F16).
6. **Variety means different thinking and different roles, not new wallpaper** (F05, F06, F08, F10, F11, F17). → 22 kinds and 7 roles; 65 types instead of about 120.
7. **The first playable must contain the game** (F05, F06, F08, F10–F12, F17).
8. **The study as planned could not answer its question** (F01, F03, F04, F08, F12, F13, F18). → Everyone gets the full trainer; a draw decides which kinds open late; a two-group study only behind a gate.
9. **"Proven to have exactly one answer" is too strong** (F06, F08, F09, F12, F13, F17). → The simplest rule that fits; a list of rival rules; "My rule fits too".
10. **Release in steps, with a year of dated content on board** (F05, F08–F10, F12, F17, F18).

## 4. Where they disagreed, and the decision
| Question | Positions | Decision and reason |
|---|---|---|
| How fast do new types come? | F01: one in four sessions. F04: one per 12 puzzles. F10: one per session. F06: by kind | Seven to start; one per 8 puzzles until every open kind has been met (about leg 45), then one per 14; at most 12 active. F01's worry (exposure instead of training) is met by where depth accrues: at half pace a kind gets a median of 15 puzzles in twelve weeks, every puzzle carries a move |
| How much everyday reasoning? | F01: 40 %. F04, F02: an eighth. F07: a quarter | One case per leg, about a fifth of the time: about 130 cases in twelve weeks at half pace, 270 at full pace. 40 % would turn a puzzle trainer into a course, and the three player reviewers would leave |
| Explain first or try first? | F02: teach, then fade. F11: tell the controls, never the structure | Controls are always shown. The structure is told after two own tries. For each new type a coin decides "told before" or "told after", so the app learns which is better here |
| What stands on the map? | F05: regions with hidden laws. F07: regions as questions, 43 kinds. F01: lines | Regions are questions, places are puzzles, laws are the lines between them. A region can't give its law away, because laws don't live in regions |
| How many types at release? | F08: 26 in public. F10: 60. F06: 54 | 53 open, 12 dated. A second build with 28 types can go out as a beta if the owner says yes |
| Which types in the first playable? | six different lists | Seven types from seven kinds and four roles; four of them are puzzles few people have met. See PLAN §14 |
| Any random groups? | F03: order of twelve kinds. F11: share of each role. F08: study from R2 | A draw over six of 22 kinds: three open early, three after about ten hours. Less hidden from the player, enough for the question (section 6) |
| Verdicts for one player? | F03: yes, at two dates. F04: never | Counts all the time, a verdict at two checkpoints only, with its odds stated |
| AI at play time? | F09: World maker with any chatbot. F10: none. v3.4: a coach | World maker; no coach. A coach would reach nobody who opens a shared link |
| Seasons? | F18: four shared dates. F05: personal. F10: drop | No seasons. One opening a month on the same day for everyone |

## 5. Decision per finding
A = accepted, C = accepted in changed form, R = rejected. Numbers are the finding numbers in each report.

**F01** — 1 A (as questions, not buttons: a button that checks for you does the thinking). 2 C (section 4). 3 C (a fifth, not 40 %). 4 A, without the tapping of story parts (too long). 5 C: "Two sides" is first in the queue after release. 6 A: floors in the parameter file. 7 A. 8 C: taught laws in new settings are a line of their own, reported as that. 9 A. 10 A: the centre of the game. 11 A. *Calls* → queue.
**F02** — 1 A, with laws found rather than taught. 2 A. 3 A. 4 A. 5 A. 6 A. 7 A. 8 A. 9 A. 10 A. 11 C: the run shows where; one tap at most once a leg. 12 C: a law opens only when three of its places have been solved.
**F03** — 1 C: six kinds in the draw instead of twelve. 2 A. 3 A: "strangers" replace the battery. 4 A. 5 A: general level plus small offsets. 6 A. 7 A. 8 A. 9 A: tags stay in the log. 10 A. 11 A. 12 A: two matched held-out sets.
**F04** — 1 A. 2 A. 3 A. 4 C: kinds are served by need, not by a fixed route. 5 A. 6 A. 7 A: there is no review queue any more. 8 A. 9 A. 10 A: legs are filled by seconds. 11 A. 12 A: one parameter file, played through by a check.
**F05** — 1 A; its gate in a softer form (engines go on, further screens wait for the owner's playtest). 2 A. 3 A. 4 C: the peak comes before the closing puzzle, so a leg doesn't end on its hardest. 5 A. 6 A, as one of three case forms. 7 C (section 4). 8 A. 9 A: the very hard puzzle on day one is offered, not dealt. 10 A. 11 A. 12 A.
**F06** — 1 A. 2 C: Teach the sorter instead of Guess my rule and the sequences. 3 A. 4 A. 5 C: more places than the 39 parts it asks for, because the new roles come on top. 6 A. 7 A. 8 A. 9 A. 10 A. 11 A. 12 A. Its three new puzzles A.
**F07** — 1 A. 2 A. 3 C: no placement test; the first leg climbs by itself. 4 A. 5 A. 6 A. 7 C: every leg has one case instead of one leg full of them. 8 A. 9 A. 10 A. 11 A. 12 A.
**F08** — 1 C: private playable, optional beta, release. 2 A. 3 A. 4 A. 5 A. 6 A. 7 C: the strangers are in the second build. 8 A. 9 A. 10 A. 11 A. 12 A.
**F09** — 1 A. 2 A. 3 A. 4 A. 5 C: two authors yes; typed answers and their scoring no, there is no study to score. 6 A. 7 A: Objection with claims. 8 A. 9 A. 10 A for the strangers. 11 A.
**F10** — 1 A. 2 A. 3 A. 4 A. 5 A. 6 R: a kind's first four puzzles come with feedback and then train; the far question needs puzzles nobody trains. 7 C: weekly floors. 8 R: twelve laws stay, because most are found in puzzles, not taught as a course; the case load is the same. 9 A. 10 C: plus the World maker.
**F11** — 1 A. 2 C: Teach the sorter and the everyday Objection in the first playable, the Box in the second build. 3 A. 4 A. 5 A. 6 C: Relay in the queue. 7 R: a second random design would fight the floors and needs about a thousand files. 8 C: queue. 9 A: paper on the list. 10 C: "What do you expect?" is Probe the box's one question at the asked-after step.
**F12** — 1 A. 2 A. 3 A: the beta supplies the first real data. 4 A. 5 A. 6 A. 7 A. 8 A. 9 A. 10 A. 11 A, done before this commit. 12 A.
**F13** — 1 A. 2 A. 3 A: the app never names a weakness. 4 A. 5 A. 6 A. 7 kept for the day the gate opens. 8 C: counts per kind, no dates, a file code, adults. 9 A. 10 A. 11 A. 12: a question for the owner.
**F14** — 1–9 A.
**F15** — 1 A. 2 A. 3 A. 4 A. 5 A. 6 A. 7 A. 8 A. 9 C: the second try covers slips. 10 A. Its climbing run A.
**F16** — 1–3 A. 4 kept for the gate. 5–12 A.
**F17** — endless play, skip, "harder", a gauge that moves after every answer, building instead of picking, dated openings and a limit on friction: A. Three puzzle ideas go into the dated openings.
**F18** — 1 A for shared puzzles. 2 A. 3 A. 4 A. 5 A. 6 C: monthly openings instead of seasons. 7 A in spirit: one route, no direct messages. 8 A. 9 A. 10 A. 11 A.

## 6. What the lead checked before deciding
Numbers of the final rules; both programs are in `tools/sims/`, their output in `docs/dev/receipts/`.
- **Season check.** A round takes 5.2 minutes at middle solving times (3.8 quick, 7.6 slow). At 12 rounds a week, twelve weeks bring 12.9 hours, 489 puzzles, 93 cases, 38 types, all 22 kinds, 12 named lines and 34 stops; 12 % of the time is measured. At 24 rounds: 24.5 hours, 1,080 puzzles, 143 cases, all 53 open types, 9 % measured. Solving times are estimates, learning is assumed.
- **The draw.** With six kinds, three early and three late, 60 files see a carry-over of 0.3 SD in 70 % of cases and 100 files in 92 %; 30 files see 0.5 SD in 81 %; 0.2 SD takes about 200 files. False alarms 6 %.
- **One player's counts.** 18 never-practised puzzles before and 18 after about ten hours, 36 and 36 after about twenty. "Up" from +6 and from +8: 7 % false alarms over both looks (11 % if meeting a kind again helps more than assumed). A gain that reaches 1 SD by twenty hours shows for 18 % after ten hours and 47 % by twenty, 27 % if everything rises at once.
- **Visitors with eight puzzles each:** the average change is known to ±0.21 SD with 60 files and ±0.15 SD with 100 (90 % interval).
- **Shared pages and AI:** the help page on sharing artifacts says that parts of a page that use the model don't work for people who only have the link. Read on 21 December 2026.

## 7. What was wrong in v3.4 (the lead's errors)
1. The study was said to detect 0.2 SD with 50–85 finishers per group. That figure belonged to a much longer test; the planned one needs several hundred (F01, F03, F04, F12, F13, F18). It was on the owner's decision board.
2. A 1 SD gain was said to show for half of the players by week 4 and three quarters by week 6. With the planned number of puzzles it is 10–14 % and 14–22 % (F03, F04, F12).
3. "About 120 task types" counted surfaces; by the test of one method card there were 17 kinds of thinking (F06).
4. "Proven to have exactly one answer" held only for the rules the solver knew (F06, F08, F09, F12, F13).
5. The AI coach was offered as "free inside claude.ai"; people who open a shared link don't get it (F09).
6. The plateau breaker and most modes were in no milestone; the plateau rule would have fired for about nine in ten players who were improving (F03, F04, F12).
7. A dozen citations said more than their notes (F12, annex E). They are corrected in PLAN v4 §5.

## 8. New sources the reviewers brought
Moved to R23, with links and with how much of each was read.

## 9. The second round: five fresh agents against the first draft of v4
| Who | Job | Verdict |
|---|---|---|
| V1 | Does the plan agree with itself, its data, the brief and the rules? | The figures are clean (38 of 42 agree), the rules are not: the draw works against itself, one law can never be found, the season check cannot fail |
| V2 | Could three builders start tomorrow? Built a working slice to find out | Not yet; about two pages of contract text are missing. With them the parts fit on all five screen sizes |
| V3 | Is every factual claim right? Opened the ten papers only one reviewer had read | Most numbers match. One study was reported the wrong way round, a dozen sentences said too much |
| V4 | Can twelve laws carry this game? Wrote 55 puzzles and checked them by program | Yes, for ten of the twelve. But a line proved nothing: players without any law got as many |
| V5 | Three players and a game director | The five-minute leg works, the game around it doesn't yet: the reward is not something the player does |

V5's scores for the first draft, and with its changes: Far 10 → 11, Stay 21 → 30, Fun 6.5 → 8, Ship 42 → 46, Beyond 8 → 8.5. Same scale and same caution as in section 2.

**What changed because of them**
1. **Lines** (V3, V4, V5, blocker). A law puzzle needs a wrong door; a dotted line gives the player something to look for; a stop needs that the player notices it. In the season check, players who never see a law now get 0.2 lines of their own in twelve weeks at the highest pace, players who have them all 11. V4's list replaces two laws that failed (neighbours; nobody said you couldn't) with *Silence is an answer too* and *The narrowest place sets the pace*, and renames three.
2. **Words** (V5). Round, visitor and line instead of leg, stranger and law; two of the five modes become taps on the map, one becomes *Easier*.
3. **The card** (V5) shows the next puzzle with its examples already moving.
4. **First weeks** (V5, V1). Visitors from rounds 9, 18 and 27, never first in a visit (except for people who come for one round at a time); lessons of 90 seconds; strong players leave the easy ground after round 2; the first miss takes a step back.
5. **Transform or Give the order in the first playable** (V2: drawing; V5: steps). Decided: *Give the order* comes first, because its answer is made of steps and always runs; *Transform* follows in the second build, answered by drawing. So the two stay different and nobody's reason is lost.
6. **Truth-tellers stays in the first playable** although V5 would drop it: without it the first build has no deduction at all. It gets pictures instead of sentences where possible, and V4's hat puzzle.
7. **Contracts** (V2): how a place is shown and tapped, a format for the run, a scale and names for levels, right-first-time per type, the opening script, cases as data, Daily and Send without a server. All ten gaps closed.
8. **The draw** (V1, V3): early kinds from round 9 on and kept in play, difficulty set once per player, order of the puzzles drawn, analysed as drawn, solutions only when a kind is done.
9. **The season check can fail** (V1, V3). It has 60 checks and an exit code. On its first run, with 55, 20 of them failed; what they found and what was changed: new kinds may open a round; planning and second readings can no longer dry up; at most two types of one kind are active; law puzzles leave the first and last place; the scale got two easier levels; the stuck rule looks at thirteen puzzles; a move is the player's own after eight of ten chances, not four of five; an everyday case doesn't use up the round's law puzzle.
10. **Evidence texts** (V3): all replacement rows are in PLAN §5; the study on hints is told the right way round; gauges are called what they are, a level and not a gain.
11. **360 ideas instead of 160** (V1, V6), because 160 would have run out in week 8, and because twelve weeks at the highest pace use up about 270.

**Not followed.** V1: closed kinds that a player opens early leave the comparison (V3 showed that this produces a false effect). V2: drawing in *Transform* from the first build on. V4: *Keep it level* only after its line has a name (kept as advice; one of the three founding places can be the case about the shorter Friday). V5: two kinds answered by steps in the first playable; a choice of two doors on every card (first see whether players miss it).

**The last check (V6).** A sixth agent compared the finished files with each other, ran every program again and worked through all 55 puzzles, 14 cases and ten sheets. Counts, parameters and answers agreed almost everywhere. Eighteen findings, all taken over; the ones that change what a player gets:
1. *The first question about a line had two right sentences.* The table of round 2 has four rows now, and each of the three wrong sentences breaks in one of the three places. The four sentences for *Order matters* are written.
2. *The case that completes the second line never came* for people who play four rounds in a row, because of the limit of two cases a day. The script goes before the limit.
3. *5 to 16 % of the players would have practised a closed kind before its "before" puzzles were done.* It stays closed until they are.
4. *The level climbed on easy puzzles that are the same for everybody,* and round 3 was too hard for average players (54 % right instead of 76 %). A puzzle of the script counts for the climb only if this player was not expected to get it right anyway.
5. *A dotted line could promise a third place that wasn't open.* It is only drawn when there is one, a puzzle place or, if neither of the two is one, an everyday case; it then comes after 2 rounds (median), nine times in ten within 7.
6. *Whoever plays one round at a time never met a visitor.* Now they do.
7. *One puzzle needed five figures where the world has at most four; another had a tray of four cards where the contract asks for eight.* Both are rewritten and checked by `tools/workshop/opening_check.py`.
8. *The board promised a classic study from 400 volunteers on* and named 250 to 500 finishers a group two lines below. It says about 1,000 now, and that the draw tells about new puzzles of the same kind, not about thinking in general.

After the repairs the same agent read the changed places once more and found seven small things, all taken over. The season check had not noticed 2, 3, 4 and 6 because it quietly dropped or adapted what didn't fit. It now plays the script as written, knows people who come for one round at a time, and has a line for each of these.

**What was wrong in the first draft of v4** (the lead's errors): lines and own laws that proved nothing; a season check described as failing when it could only print; closed kinds that opened before they were measured for anyone under ten rounds a week; 36 sealed puzzles that would have blocked every new type for three weeks; one law with all its homes in one region; three different descriptions of the first day; van Peppen et al. (2022) reported as if hints had helped.
