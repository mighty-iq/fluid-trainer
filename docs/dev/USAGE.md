# USAGE — what the helpers used

One line for every subagent that finishes, added the moment its report comes in. Tokens are the number the system reports for that run. It isn't known whether it counts everything an agent read, and a resumed agent reports each run by itself, so don't take the sums for a bill. "–" means no number is on record. Model names: Opus is Opus 5.6, Fable is Fable 5.2, Haiku is Haiku 5.5. Effort "chat" means none was set, and the agent ran at the effort of the main chat, which it can't see. Until 22 December 2026, 13:32 UTC no model or effort was set.

**Missed by the other** is only filled where two reviewers looked at the same thing without seeing each other's list. The lead compares the two lists by hand.

## First playable (M1)

| Job | Kind | Model | Effort | Tokens | Puzzle types | Found | Missed by the other |
|---|---|---|---|---|---|---|---|
| Do the same, first build | builder | Opus | chat | – | order.grids | | |
| Do the same, eight fixes | builder | Opus | chat | 384,730 | order.grids | | |
| Probe the box and Daily Machine, first build | builder | Opus | chat | – | probe.machines | | |
| Probe the box and Daily Machine, repairs | builder | Opus | chat | 623,083 | probe.machines | | |
| Truth-tellers and 20 cases, first build | builder | Opus | chat | – | truth, bet, objection, settle | | |
| Truth-tellers and 20 cases, repairs | builder | Opus | chat | 580,635 | truth, bet, objection, settle | | |
| Last move and Impossible?, first build | builder | Opus | chat | – | last, impossible | | |
| Last move and Impossible?, repairs | builder | Opus | chat | 123,029 | last, impossible | | |
| Missing piece and Teach the sorter, first build | builder | Opus | chat | 370,274 | missing.figures, teach.figures | | |
| Missing piece and Teach the sorter, repairs | builder | Opus | chat | 530,085 | missing.figures, teach.figures | | |
| Second check of Do the same | reviewer | Opus | chat | – | order.grids | 5 | one reviewer only |
| Second check of Probe the box and Truth-tellers | reviewer | Opus | chat | 322,515 | probe.machines, truth | 9 | one reviewer only |
| Second check of Last move and Impossible? | reviewer | Opus | chat | 342,885 | last, impossible | 12 | one reviewer only |
| Second check of Missing piece and Teach the sorter | reviewer | Opus | chat | 397,026 | missing.figures, teach.figures | 9 | one reviewer only |
| The same, second look after the repairs | reviewer | Opus | chat | 455,780 | missing.figures, teach.figures | 2 | one reviewer only |
| New player on the phone, careful adult | tester | Opus | chat | 154,976 | the whole app | 10 | see next line |
| New player on the phone, impatient, school English | tester | Opus | chat | 249,679 | the whole app | 10 | not counted |
| New player on the phone, 15 years old | tester | Haiku | default | 221,624 | the whole app | 8 | not counted |
| New player on a desktop, strong puzzler | tester | Haiku | default | 299,054 | the whole app | 8, of which 3 were wrong | not counted |

The counts of "found" are the numbered points in each report, not single puzzles.

## Second build (M2)

| Job | Kind | Model | Effort | Tokens | Puzzle types | Found | Missed by the other |
|---|---|---|---|---|---|---|---|
| Review of the builders' contract, A | reviewer | Opus | max | 638,915 | all 20 new types | 16 | 2; 8 were seen by both, 6 were already repaired when B looked |
| Review of the builders' contract, B | reviewer | Fable | max | 481,347 (last run after a restart) | all 20 new types | 25 | 17 |
| 98 ideas | ideas | Opus | high | 211,571 | lineup, who, knows, enough, sort, guess, kinds | | |
| 84 ideas | ideas | Opus | high | 267,174 | transform, twoways, flaw, sequence, carry, box | | |
| 96 ideas | ideas | Opus | high | 231,638 | spark, fault, barter, evidence, routes, crates, code, moving | | |
| 60 everyday cases, texts and numbers | ideas | Fable | high | 357,089 | bet, objection, settle | | |
| Three builders, stopped after four minutes when the rules for models changed | builder | Opus | chat | – | lineup, who, knows, enough, routes, crates | | |
| In or out, Guess my rule | builder | Opus | max | 286,607 (last run) | sort.figures, guess.figures | | |
| 55 cases and claims about cards | builder | Opus | high | 519,863 (last run) | bet, objection, settle, box | | |
| Draw the after, Two ways | builder | Opus | max | 436,075 (last run) | transform.grids, twoways.grids | | |
| The queue, Who has what | builder | Opus | max | 369,075 (last run) | lineup, who | | |
| What lights it?, Crack the lock | builder | Opus | max | 383,950 (last run) | spark, code | | |
| What broke?, The cheapest way | builder | Opus | max | 262,900 (last run) | fault, routes | | |
| Item review of Draw the after and Two ways, A | reviewer | Fable | max | 678,174 | transform.grids, twoways.grids | 10 | 5 of 10 (missed by Opus) |
| Item review of Draw the after and Two ways, B | reviewer | Opus | max | 540,978 | transform.grids, twoways.grids | 13 | 9 of 13 (missed by Fable) |
| Who knows?, Enough? | builder | Opus | max | 474,872 | knows, enough | | |
| Item review of In or out and Guess my rule, A | reviewer | Fable | max | 534,563 (last number) | sort.figures, guess.figures | 12 | 6 of 12 (missed by Opus) |
| Item review of In or out and Guess my rule, B | reviewer | Opus | max | 498,262 (last number) | sort.figures, guess.figures | 18 | 13 of 18 (missed by Fable) |
| Item review of The queue and Who has what, A | reviewer | Fable | max | 369,125 (last number) | lineup, who | 12 | 5 of 12 (missed by Opus) |
| Item review of The queue and Who has what, B | reviewer | Opus | max | 452,290 (last number) | lineup, who | 13 | 6 of 13 (missed by Fable) |
| How sure?, Three cups | builder | Opus | max | 500,242 (last number) | evidence, moving | | |
| One is wrong, Every jar its rule | builder | Opus | max | 465,799 (last number) | flaw.figures, kinds | | |
| Keep it going, Same rule, new things | builder | Opus | max | 556,343 (last number) | sequence.numbers, carry.figures | | |
| In or out, Guess my rule: 15 fixes | builder | Opus | max | 521,641 (last number) | sort.figures, guess.figures | | |
| Draw the after, Two ways: 14 fixes | builder | Opus | max | 168,321 (last number) | transform.grids, twoways.grids | | |
| Item review of What lights it? and Crack the lock, A | reviewer | Fable | max | 592,207 | spark, code | 9 | 6 of 9 (missed by Opus) |
| Item review of What lights it? and Crack the lock, B | reviewer | Opus | max | 606,329 | spark, code | 15 | 11 of 15 (missed by Fable) |
| Swap your way, Moving day | builder | Opus | max | 427,617 (last number) | barter, crates | | |
| Item review of 55 cases and Objection with cards, A | reviewer | Fable | max | 468,406 (last number) | bet, objection, settle, box | 18 | 5 of 18 (missed by Opus) |
| Item review of 55 cases and Objection with cards, B | reviewer | Opus | max | 474,320 | bet, objection, settle, box | 24 | 7 of 24 (missed by Fable) |
| Item review of What broke? and The cheapest way, A | reviewer | Fable | max | 553,937 (last number) | fault, routes | 13 | 4 of 13 (missed by Opus) |
| Item review of What broke? and The cheapest way, B | reviewer | Opus | max | 531,921 (last number) | fault, routes | 16 | 8 of 16 (missed by Fable) |
| Item review of Who knows? and Enough?, A | reviewer | Fable | max | 364,453 (last number) | knows, enough | 8 | 3 of 8 (missed by Opus) |
| Item review of Who knows? and Enough?, B | reviewer | Opus | max | 387,899 (last number) | knows, enough | 16 | 10 of 16 (missed by Fable) |
| The queue, Who has what: 13 fixes | builder | Opus | max | 554,846 (last number) | lineup, who | | |
| What lights it?, Crack the lock: 13 fixes | builder | Opus | max | 626,585 (last number) | spark, code | | |
| What broke?, The cheapest way: 14 fixes | builder | Opus | max | 518,175 (last number) | fault, routes | | |
| Item review of How sure? and Three cups, A | reviewer | Fable | max | 658,981 | evidence, moving | 11 | 6 of 11 (missed by Opus) |
| Item review of How sure? and Three cups, B | reviewer | Opus | max | 585,967 | evidence, moving | 17 | 11 of 17 (missed by Fable) |
| 55 cases, Objection with cards: 13 fixes, five new ideas | builder | Opus | max | 243,220 (last number) | bet, objection, settle, box | | |
| Item review of Swap your way and Moving day, A | reviewer | Fable | max | 582,691 | barter, crates | 14 | 10 of 14 (missed by Opus) |
| Item review of Swap your way and Moving day, B | reviewer | Opus | max | 559,510 | barter, crates | 18 | 13 of 18 (missed by Fable) |
| How sure?, Three cups: 14 fixes | builder | Opus | max | – | evidence, moving | | |
| Item review of One is wrong and Every jar its rule, A | reviewer | Fable | max | – | flaw.figures, kinds | 14 | 9 of 14 (missed by Opus) |
| Item review of One is wrong and Every jar its rule, B | reviewer | Opus | max | – | flaw.figures, kinds | 14 | 9 of 14 (missed by Fable) |
| Item review of Keep it going and Same rule new things, A | reviewer | Fable | max | 578,825 (last number) | sequence.numbers, carry.figures | 14 | 5 of 14 (missed by Opus) |
| Item review of Keep it going and Same rule new things, B | reviewer | Opus | max | – | sequence.numbers, carry.figures | 19 | 11 of 19 (missed by Fable) |
| Second round: Draw the after, Two ways, In or out, Guess my rule | reviewer | Fable | max | 493,443 (last number) | transform.grids, twoways.grids, sort.figures, guess.figures | 14 (4 of them old and not gone) | no second reader |
| Second round: What broke?, The cheapest way, cases, Objection with cards | reviewer | Fable | max | 668,644 (last number) | fault, routes, bet, objection, settle, box | 16 (4 of them old and not gone) | no second reader |
| Second round: The queue, Who has what, What lights it?, Crack the lock | reviewer | Fable | max | 557,284 (last number) | lineup, who, spark, code | 15 (4 of them old and not gone) | no second reader |
| Who knows?, Enough?: 11 fixes | builder | Opus | max | 283,344 (last number) | knows, enough | | |
| Swap your way, Moving day: 11 fixes | builder | Opus | max | 596,040 (last number) | barter, crates | | |
| The queue, Who has what: second-round fixes, one new idea | builder | Opus | max | 599,745 (last number) | lineup, who | | |
| What lights it?, Crack the lock: second-round fixes | builder | Opus | max | 685,705 (last number) | spark, code | | |
| What broke?, The cheapest way: second-round fixes | builder | Opus | max | 580,569 (last number) | fault, routes | | |
| 55 cases, Objection with cards: second-round fixes | builder | Opus | max | 517,851 (last number) | bet, objection, settle, box | | |
| New player: The queue, Who has what, What lights it?, Crack the lock | tester | Haiku | default | 146,206 | lineup, who, spark, code | 5 | |
| New player: What broke?, The cheapest way, Who knows?, Enough? | tester | Haiku | default | 140,167 | fault, routes, knows, enough | 4 | |
| New player: Swap your way, Moving day, How sure?, Three cups | tester | Haiku | default | 105,985 | barter, crates, evidence, moving | 4 (two places not understood) | |
| Second round: How sure?, Three cups | reviewer | Fable | max | 620,736 (last number) | evidence, moving | 17 (3 of them old and not gone) | no second reader |
| Second round: Who knows?, Enough?, Swap your way, Moving day | reviewer | Fable | max | 786,257 (last number) | knows, enough, barter, crates | 16 (4 of them old and not gone) | no second reader |
| The queue, Who has what: what the new player met | builder | Opus | max | 630,474 (last number) | lineup, who | | |
| What broke?, The cheapest way: what the new player met | builder | Opus | max | 621,313 (last number) | fault, routes | | |
| One is wrong, Every jar its rule: 14 fixes | builder | Opus | max | 129,529 (last number) | flaw.figures, kinds | | |
| Keep it going, Same rule new things: 8 fixes | builder | Opus | max | 357,304 (last number) | sequence.numbers, carry.figures | | |
| Draw the after, Two ways, In or out, Guess my rule: second-round fixes | builder | Opus | max | 216,617 (last number) | transform.grids, twoways.grids, sort.figures, guess.figures | | |
| Who knows?, Enough?, Swap your way, Moving day: second-round fixes | builder | Opus | max | 585,393 (last number) | knows, enough, barter, crates | | |
| New player: Keep it going, Same rule new things, One is wrong, Every jar its rule, Objection | tester | Haiku | default | 173,265 | sequence, carry, flaw, kinds, box | 6 (one: Objection didn't open at all) | |
| How sure?, Three cups: last round | builder | Opus | max | 773,270 (last number) | evidence, moving | | |
| New player: Draw the after, Two ways, In or out, Guess my rule | tester | Haiku | default | 179,886 | transform, twoways, sort, guess | 3 | |
| Second round: One is wrong, Every jar its rule | reviewer | Fable | max | 470,785 (last number) | flaw.figures, kinds | 11 (2 of them old and not gone) | no second reader |
| Second round: Keep it going, Same rule new things | reviewer | Fable | max | 506,859 (last number) | sequence.numbers, carry.figures | 14 (4 of them old and not gone) | no second reader |
| Second look at the 33 newest ideas | reviewer | Fable | max | 355,173 (last number) | ideas in guess, who, lineup, spark, box, routes, twoways, two cases | 11 (none of them stops a type) | no second reader |
| Last small fixes in seven places | builder | Opus | max | 769,879 | guess, who, lineup, routes, twoways, box, bet | | |
| Last fixes in five places | builder | Opus | max | 431,551 (last number) | carry, sequence, flaw, kinds, spark | | |
| Sentences for nine laws | ideas | Fable | high | 348,219 (last number) | all with a law | | |

## The rest of the loop, and preparing the third build

| Job | Kind | Model | Effort | Tokens | Puzzle types | Found | Missed by the other |
|---|---|---|---|---|---|---|---|
| Contract of the loop, A | reviewer | Fable | max | 484,070 | none (contract) | 43 | 8 |
| Contract of the loop, B | reviewer | Opus | max | 510,223 | none (contract) | 41 | 6 |
| 72 puzzles for nine visitors, specification | ideas | Fable | high | 387,248 | nine kinds that are never trained | | |
| The start of the level, help in the level | builder | Opus | max | 636,994 (last run after a restart) | all | | |
| Review of the starting level, A | reviewer | Fable | max | 396,545 (last run after a restart) | none (learner model) | 13 | 3 |
| Review of the starting level, B | reviewer | Opus | max | 464,217 (last run after a restart) | none (learner model) | 19 | 9 |
| Engine of the loop: lessons, the draw, visitors' schedule, stuck | builder | Opus | max | 690,811 (last run after a restart) | all | | |
| Visitors' screen, Unknown games, Control room, Puppet | builder | Opus | max | 620,643 (last run after a restart) | three visitors | | |
| More held-back ideas, three guides rewritten | builder | Opus | max | 782,996 (last run after a restart) | sort, barter, who | | |
| Cases (Small decisions), Tongues, Kin | builder | Opus | max | 500,821 (last run after a restart) | three visitors | | |
| Flow of the loop, three lessons, card and notices | builder | Opus | high | 561,136 (last run after a restart) | all | | |
| Climb, weekly goal, tabs, playtest tools | builder | Opus | high | 417,159 | all | | |
| Copycats, One grain, The bang | builder | Opus | max | 626,435 | three visitors | | |
| Review of the nine visitors, A | reviewer | Fable | max | 653,413 | nine visitors | 19 | 9 of 19 (missed by Opus) |
| Review of the nine visitors, B | reviewer | Opus | max | 637,552 | nine visitors | 27 | 17 of 27 (missed by Fable) |
| 288 sealed puzzles, pool file, what we will say | builder | Opus | max | 694,472 | sort, lineup, who, barter, evidence, fault | | |
| The start of the level, second version | builder | Opus | max | 345,543 (last run after a restart) | all | | |
| Review of engine, draw and sealed puzzles, A | reviewer | Fable | max | 615,746 (last run after a restart) | sort, lineup, who, barter, evidence, fault; engine | 22 | 11 of 22 (missed by Opus) |
| Review of engine, draw and sealed puzzles, B | reviewer | Opus | max | 703,205 (last run after a restart) | the same | 20 | 10 of 20 (missed by Fable) |
| Nine visitors: repairs after both reviews | builder | Opus | max | 477,205 (last run after a restart) | nine visitors | | |
| New player: three lessons, Show me, Climb | tester | Haiku | default | 221,489 | the loop | 9 | |
| New player: Family words, Copycats, One grain, The bang | tester | Haiku | default | 245,244 | four visitors | 3 (One grain and Family words not understood) | |
| New player: Unknown games, Control room, Puppet, Small decisions, Strange languages | tester | Haiku | default | 250,054 | five visitors | 4 (0, 0, 1, 7 and 4 of 8 right) | |
| Play-through of the loop (6 of 20 rounds, lessons, visitors, cards) | reviewer | Fable | max | 389,090 | the loop | 29 | no second reader |
| Check of the third build's contract and 250 idea examples | reviewer | Fable | max | 636,224 | 25 planned types | 45 | no second reader |
| Screens of the loop: repairs after the play review and new players | builder | Opus | high | 643,918 (last run after a restart) | all | | |
| Idea lists repaired and filled: 24 kinds, two ideas on every height | ideas | Fable | high | 588,486 (last run after a restart) | 20 types of the third build | | |
| 105 ideas for six replacement kinds | ideas | Fable | high | 440,569 (last run after a restart) | order.drawing, teach.strings, roles.networks, setseen, constraint, a planner | | |
| Show me, What decided it?, item screen | builder | Opus | high | 712,630 | all 28 places and the cases | | |
| 214 ideas for 19 kinds in new worlds (strings, networks, numbers) | ideas | Fable | high | 447,422 | sequence, missing, flaw, transform, order, carry, sort, guess, probe, teach, twoways, objection.claims | | |
| 95 ideas for five new places | ideas | Fable | high | 333,636 | switch, mix, works, rival, unspoken | | |
| New player, repaired loop: first screen and six rounds | tester | Haiku | default | 282,098 | first six rounds | | |
| New player, repaired loop: two lessons, five visitors | tester | Haiku | default | 295,181 | lessons 2 and 3, five visitors | | |
| Repairs of the engine and the measurement after both reviews | builder | Opus | max | 593,722 (last run) | engine | | |
| Sealed puzzles, second version: four held ideas a band, six places | builder | Opus | max | 380,214 (last run) | sort, lineup, who, barter, evidence, fault | | |
| World Strings and two types | builder | Opus | max | 526,489 (last run) | sequence.strings, sort.strings | | |
| One hill, several worlds: engine, screens, tests | builder | Opus | max | 250,090 (last run) | all | | |
| Sealed puzzles, second look | reviewer | Fable | max | 773,608 | the six sealed kinds | 17 (2 serious) | no second reviewer |
| Switchboard and Mixtures | builder | Opus | max | 596,129 (last run) | switch, mix | | |
| The table and Two hands | builder | Opus | max | 303,178 (last run) | unspoken, hands | | |
| World Networks and two types | builder | Opus | max | 506,263 (last run) | sequence.networks, roles.networks | | |
| Beads: first review, one of two | reviewer | Fable | max | 629,460 | sequence.strings, sort.strings | 18 (3 stop) | about 13 of these missed by the other |
| Beads: first review, two of two | reviewer | Opus | max | 717,629 | sequence.strings, sort.strings | 18 (8 serious) | about 13 of these missed by the other |
| Networks: first review, one of two | reviewer | Fable | max | 626,041 | sequence.networks, roles.networks | 19 (6 serious) | about 13 of these missed by the other |
| Networks: first review, two of two | reviewer | Opus | max | 611,349 | sequence.networks, roles.networks | 24 (9 serious) | about 18 of these missed by the other |
| Table and hands: first review, one of two | reviewer | Fable | max | 686,912 | unspoken, hands | 15 (5 serious) | about 9 of these missed by the other |
| New player, first part (stopped early, test menu) | tester | Haiku | default | 125,900 | switch, mix | | |
| Table and hands: first review, two of two | reviewer | Opus | max | 568,334 | unspoken, hands | 25 (4 serious) | about 19 of these missed by the other |
| New player, whole list of 18 | tester | Haiku | default | 187,066 | switch, mix | | |
| The works and Set and seen | builder | Opus | max | 534,138 (last run) | works, setseen | | |
| New player, list of 16 | tester | Haiku | default | 200,889 | works, setseen | | |
| Switch and mix: the only first review (new way) | reviewer | Opus | max | 672,667 | switch, mix | 30 (7 serious) | no second reviewer |
| Works and setseen: the only first review (new way) | reviewer | Opus | max | 675,495 | works, setseen | 22 (6 serious) | no second reviewer |
| Beads: round of fixes from both lists | builder | Opus | max | 723,541 (last run) | sequence.strings, sort.strings | | |
| Read the rival and Constraint | builder | Opus | max | 219,087 (last run) | rival, constraint | | |
| Table and hands: round of fixes from both lists | builder | Opus | max | 558,296 (last run) | unspoken, hands | | |
| Switch and mix: round of fixes | builder | Opus | max | 775,908 (last run) | switch, mix | | |
| Networks: round of fixes from both lists | builder | Opus | max | 696,878 (last run) | sequence.networks, roles.networks | | |
| New player, 11 of 18 | tester | Haiku | default | 222,325 | rival, constraint | | |
| Beads: Fable's second round (old way) | reviewer | Fable | max | 392,310 (last run) | sequence.strings, sort.strings | 12 (6 serious): 5 old ones not gone, 7 new | |
| Mixtures: portion, night wire | builder | Opus | max | 146,677 (last run) | switch, mix | | |
| Sealed puzzles, third version after the second look | builder | Opus | max | 407,742 (last run) | the six sealed kinds | | |
| Table and hands: Fable's second round (old way) | reviewer | Fable | max | 368,707 (last run) | unspoken, hands | 18 (3 serious): 10 old ones not gone, 8 new | |
| Works and setseen: round of fixes | builder | Opus | max | 250,750 (last run) | works, setseen | | |
| Rival and constraint: the only first review (new way) | reviewer | Opus | max | 388,339 (last run) | rival, constraint | 21 (6 serious) | no second reviewer |
| Switch and mix: Fable's check (new way) | reviewer | Fable | max | 536,876 (last run) | switch, mix | 20 (4 serious): 13 old ones not gone, 7 new | |
| Beads: last fixes | builder | Opus | max | 174,468 (last run) | sequence.strings, sort.strings | | |
| Networks: Fable's second round (old way) | reviewer | Fable | max | 660,191 (last run) | sequence.networks, roles.networks | 22 (6 serious): 7 old ones not gone, 15 new | |
| Table and hands: last fixes | builder | Opus | max | 642,968 (last run) | unspoken, hands | | |
| New player, 16 puzzles | tester | Haiku | default | 213,743 | sequence.strings, sort.strings | | |
| Works and setseen: Fable's check (new way) | reviewer | Fable | max | 580,209 (last run) | works, setseen | 23 (2 serious): 8 old ones not gone, 15 new | |
| New player, 17 puzzles | tester | Haiku | default | 208,446 | unspoken, hands | | |
| Rival and constraint: round of fixes | builder | Opus | max | 450,789 (last run) | rival, constraint | | |
| New player, 16 puzzles | tester | Haiku | default | 304,335 | carry.strings, probe.strings | | |
| Works and setseen: last fixes | builder | Opus | max | 374,899 (last run) | works, setseen | | |
| Carry, probe, teach with beads | builder | Opus | max | 431,476 (last run) | carry.strings, probe.strings, teach.strings | | |
| Switch and mix: last fixes | builder | Opus | max | 382,402 (last run) | switch, mix | | |
| Carry and probe with beads: the only first review (new way) | reviewer | Opus | max | 643,027 | carry.strings, probe.strings | 28 (8 serious) | no second reviewer |
| Networks: last fixes | builder | Opus | max | 171,597 (last run) | sequence.networks, roles.networks | | |
| New player, 16 puzzles | tester | Haiku | default | 199,912 | sequence.networks, roles.networks | | |
| New player, 16 puzzles | tester | Haiku | default | 280,713 (last run) | teach.strings, missing.grids | | |
| Rival and constraint: Fable's check (new way) | reviewer | Fable | max | 325,744 (last run) | rival, constraint | 9 (2 serious): 5 old ones not gone, 4 new | |
| Teach with beads, missing piece with pictures: the only first review (new way) | reviewer | Opus | max | 470,903 (last run) | teach.strings, missing.grids | 21 (6 serious) | no second reviewer |
| Short check of the last fixes, two pairs (new way) | reviewer | Opus | high | 351,925 (last run) | switch, mix, works, setseen | 9 (0 serious) | |
| Table and hands: words and first meetings | builder | Opus | max | 714,173 (last run) | unspoken, hands | | |
| New player, 20 puzzles of four finished types | tester | Haiku | default | 294,281 | switch, mix, works, setseen | | |
| Last fixes: Read the rival, One more line | builder | Opus | max | 544,410 (last run) | rival, constraint | | |
| New player, 16 puzzles with numbers | tester | Haiku | default | 233,562 | guess.numbers, flaw.numbers | | |
| First review, pair 6 (effort test) | reviewer | Opus | **high** | 317,055 | guess.numbers, flaw.numbers | 19, 5 serious | |
| New player, 16 puzzles | tester | Haiku | default | 269,921 | rival, constraint | | |
| Set or seen: new first four heights | builder | Opus | max | 521,215 (last run) | setseen | | |
| New player, 13 puzzles of the new start of Set or seen | tester | Haiku | default | 181,831 | setseen (1 of 13 at the first try: drawing and words) | | |
| Round of fixes: Same in new, Crack the machine, Teach with beads | builder | Opus | max | 740,513 (last run) | carry.strings, probe.strings, teach.strings | | |
| Three types with pictures, and the fixes of missing.grids | builder | Opus | max | 703,733 (last run) | missing.grids, sequence.grids, sort.grids | | |
| Read the rival: a lens for the record; One more line: first tap explained | builder | Opus | max | 633,028 (last run) | rival, constraint | | |
| New player, 16 machines | tester | Haiku | default | 247,863 | order.machines, twoways.machines (found program text on the second try of missing.figures) | | |
| New player, 16 pictures | tester | Haiku | default | 242,770 | sequence.grids, sort.grids | | |
| New player, 13 puzzles, Rival with its lens | tester | Haiku | default | 235,498 | rival, constraint | | |
| 84 everyday cases, texts and numbers | ideas | Fable | high | 580,485 | bet, objection, settle | | |
| Order with a drawing pen, and the two machine types | builder | Opus | max | lost at a restart | order.machines, twoways.machines, order.drawing | | |
| Check after fixes, pair 4 (new way) | reviewer | Fable | max | lost at a restart | carry.strings, probe.strings | 16, 5 serious | |
| Check after fixes, pair 5 (new way) | reviewer | Fable | max | lost at a restart | teach.strings, missing.grids | 14, 1 serious | |
| First review, pair 8 (effort test) | reviewer | Opus | **high** | lost at a restart | order.machines, twoways.machines | 21, 4 serious | |
| Set or seen drawn as a tree | builder | Opus | max | 670,339 (last run) | setseen | | |
| First review, pair 7 (effort test) | reviewer | Opus | max | 608,559 (last run) | sequence.grids, sort.grids | 19, 7 serious | |
| New player, drawing pen | tester | Haiku | default | 159,555 | order.drawing (2 of 8: which way the pen faces) | | |
| New player, Set or seen as a tree | tester | Haiku | default | 179,641 | setseen (first five right at once, then hard) | | |
| 81 everyday cases, 27 pictures, a small world for sums | builder | Opus | high | 515,436 (last run) | bet, objection, settle | | |
| Fixes of two types with numbers, two more built | builder | Opus | max | 495,867 (last run) | guess.numbers, flaw.numbers, teach.numbers, twoways.numbers | | |
| New player, 16 puzzles with numbers | tester | Haiku | default | 189,302 | teach.numbers (2 of 8), twoways.numbers (8 of 8) | | |
| New player for the cases (the tester page was broken: only one case opened) | tester | Haiku | default | 248,895 | bet, objection, settle | | |
| First review of 81 everyday cases (effort test) | reviewer | Opus | **high** | 422,380 | bet, objection, settle | 28, 4 serious | |
| Short check, pair 3 | reviewer | Opus | high | 255,221 | rival, constraint | 6, 0 serious | |
| Check after fixes, pair 6 (first review on high) | reviewer | Fable | max | 444,023 (last run) | guess.numbers, flaw.numbers | 15, 2 serious | |
| Set or seen, words and one step | builder | Opus | max | 625,916 (last run) | setseen | | |
| First review, pair 9 | reviewer | Opus | max | 512,178 (last run) | teach.numbers, twoways.numbers | 23, 6 serious | |
| Six small points: Read the rival, One more line | builder | Opus | max | 675,594 (last run) | rival, constraint | | |
| New player, 9 puzzles, Set or seen for the fourth time | tester | Haiku | default | 218,897 | setseen (heights 1 and 2 clear, from 3 on hard) | | |
| Short check, Set or seen | reviewer | Opus | high | 267,898 | setseen | 8, 0 serious | |
| Fix round for the machines, a gentler start for the drawing pen | builder | Opus | max | 141,567 (last run) | order.machines, twoways.machines, order.drawing | | |
| New player, 15 puzzles: drawing pen and machines | tester | Haiku | default | 260,427 | order.drawing (2 of 7), order.machines, twoways.machines | | |
| Round of fixes, three types with pictures | builder | Opus | max | 273,651 (last run) | sequence.grids, sort.grids, missing.grids | | |
| Round of fixes, 77 cases left | builder | Opus | high | 617,230 (last run) | bet, objection, settle | | |
| Last fixes, three types with beads | builder | Opus | max | 383,634 (last run) | carry.strings, probe.strings, teach.strings | | |
| Set or seen, last five points | builder | Opus | max | 691,425 (last run) | setseen | | |
| New player, 25 everyday cases | tester | Haiku | default | 226,111 | bet, objection, settle (21 of 25) | | |
| Last look at the sealed puzzles, A | reviewer | Fable | max | 552,549 | the six kinds of the draw | 13, 2 serious | see B |
| Check after fixes, pair 8 (first review on high) | reviewer | Fable | max | 530,185 | order.machines, twoways.machines | 11, 1 serious | |
| First review, the drawing pen | reviewer | Opus | max | 535,477 | order.drawing | 22, 3 serious | |
| New player, 17 puzzles with pictures and beads | tester | Haiku | default | 251,618 | sequence.grids (5 of 5), sort.grids, probe.strings, teach.strings | | |
| Check after fixes, 77 everyday cases (first review on high) | reviewer | Fable | max | 478,220 | bet, objection, settle | 13, 1 serious | |
| Check after fixes, pair 7 (first review on max) | reviewer | Fable | max | 514,828 | sequence.grids, sort.grids | 16, 6 serious | |
| Short check, pairs 4 and 5 | reviewer | Opus | high | 299,312 (last run) | carry.strings, probe.strings, teach.strings, missing.grids | 5, 0 serious | |
| Last fixes guess and flaw, round of fixes teach and two ways | builder | Opus | max | 692,888 (last run) | guess.numbers, flaw.numbers, teach.numbers, twoways.numbers | | |
| Last fixes, 77 everyday cases | builder | Opus | high | 677,470 (last run) | bet, objection, settle | | |
| Last fixes of the machines, round of fixes of the drawing pen | builder | Opus | max | 523,104 (last run) | order.machines, twoways.machines, order.drawing | | |
| Last fixes, films and cards with pictures | builder | Opus | max | 463,603 (last run) | sequence.grids, sort.grids | | |
| New player, 15 puzzles: drawing pen and cards | tester | Haiku | default | 208,861 | order.drawing (5 of 8), sort.grids (4 of 7) | | |
| Short check: cases, numbers, machines | reviewer | Opus | high | 345,857 | 77 cases, guess.numbers, flaw.numbers, order.machines, twoways.machines | 5, 0 serious | |
| Check after fixes, pair 9 (first review on max) | reviewer | Fable | max | 543,715 | teach.numbers, twoways.numbers | 16, 4 serious | |
| Last look at the sealed puzzles, B | reviewer | Opus | max | 96,608 (last run) | the six kinds of the draw | 27, 6 serious | A missed 5 of the serious ones, B missed 1 (gossip only as smaller) |
| Check after fixes, the drawing pen (first review on max) | reviewer | Fable | max | 543,978 | order.drawing | 16, 0 serious | |
| Last fixes, teach and two ways with numbers | builder | Opus | max | 772,386 (last run) | teach.numbers, twoways.numbers | | |
| Short check, pair 7 | reviewer | Opus | high | 288,059 | sequence.grids, sort.grids | 5, **2 serious** (one made worse by the last fixes, one older that both reviews had missed) | |
| Last fixes of the drawing pen | builder | Opus | max | 585,867 (last run) | order.drawing | | |
| Short check, pair 9 | reviewer | Opus | high | 313,977 | teach.numbers, twoways.numbers | 5, 0 serious (one false sentence made by the last fixes) | |
| Check of the contract for the fourth build | reviewer | Fable | max | 489,824 | CONTRACTS-M4 | 24 points, 10 must change first | |
| Teach and Two ways with numbers: points of the short check | builder | Opus | max | 226,788 | teach.numbers, twoways.numbers | five points repaired, each with a test | |
| Films and cards with grids: points of the short check | builder | Opus | max | 547,324 | sequence.grids, sort.grids | four points repaired, cradle out, films with few versions widened | |
| Short check of the drawing machines | reviewer | Opus | high | 254,758 | order.drawing | 4 found, 0 serious | |
| Sealed puzzles, version 4 | builder | Opus | max | 359,702 | six kinds of the draw | 44 new puzzles, three new held ideas, list of near neighbours | |
| Sources for the players' guide | research | Opus | high | 545,958 | guide | 40 claims, all found in the papers, 10 corrections to the notes | |
| Sealed puzzles, version 4, reviewer B | reviewer | Opus | max | 750,763 | six kinds of the draw | 9 found, 0 serious | wait for A |
| New player Lena: films and the drawing pen | player | Haiku | default | 191,292 | sequence.grids, order.drawing | 10 of 12 solved; two not understood (film ball 2, a loop with hops) | |
| Sealed puzzles, version 4, reviewer A | reviewer | Fable | max | 745,911 | six kinds of the draw | 8 found, 0 serious | A alone: 2-1-02, 2-2-14, half sentences; B alone: the fork in songs, the page of twelve solutions, candle and cups; both: the lunch box doubles, bridges, near neighbours |
| Engine of Hide a machine | builder | Opus | max | 744,284 | hide | 1.3 million checks, five changes to the contract | |
| Players' guide, text and PDF | builder | Opus | high | 443,114 | guide | 30 pages, six planted mistakes caught | |
| 88 everyday cases, 153 to 240 | writer | Fable | high | 540,879 | cases | 37 bets, 33 objections, 18 settle it; no case for the law *if* | |
| First review of the cases 153 to 240 | reviewer | Opus | high | 328,562 | cases | 40 found, 9 serious | blind 88 of 88 |
| Sealed puzzles, version 5 | builder | Opus | max | 510,872 | six kinds of the draw | 13 boards exchanged, seven points repaired | |
| Engine of Hide a machine, reviewer A | reviewer | Fable | max | 498,776 | hide | 9 found, 2 serious | wait for B |
| Screens of Hide a machine | builder | Opus | high | 351,408 | hide | 197 checks, 43 planted breaks caught | |
| 86 new cases put into the app | builder | Opus | high | 516,686 | cases | 83 repairs in, 15 drawings, all 9 serious points tested | |
| Engine of Hide a machine, reviewer B | reviewer | Opus | max | 523,896 | hide | 17 found, 4 serious | A alone: questions with next to no evidence, list order untested; B alone: outside view against the answer, link in an open tab, frozen first code; both: heavier twins, newcomer by link, decoy sentence, bad words with a space |
| Cases 153 to 238 after the fixes | check | Fable | max | 683,600 | cases | 8 found, 0 serious | 13 wishes; not solved blind |
| Engine of Make a world | builder | Opus | max | 257,103 | world | 21 patterns, 1,050 rules, 39 planted breaks noticed; tokens since the last restart only | |
| Last fixes of the new cases | builder | Opus | high | 511,230 | cases | 8 points and most wishes in; two dull ones out, 236 cases in all | |
| Kept-back ideas and settings, engine | builder | Opus | max | 234,267 | measurement | rule changed from the contract with a simulation; tokens since the last restart only | |
| 24 cases in kept-back settings | writer | Fable | high | 502,621 | cases, measurement | two per thought, six per setting | |
| Hide a machine, round of fixes | builder | Opus | max | 384,737 | hide | twelve points; the old engine fails seven groups of the new test; tokens since the last restart only | |
| Screens of Make a world | builder | Opus | high | 407,781 | world | 552 checks, 54 planted breaks noticed; tokens since the last restart only | |
| New player Tom: Hide a machine, Make a world | player | Haiku | default | 140,219 | hide, world | understood in 20 and 30 s; fun 4 and 3; 11 of 12 lines written as a chatbot hold up | |
| 24 cases in kept-back settings, first review | reviewer | Opus | high | 302,515 | cases, measurement | 17 found, 4 serious | blind 52 of 52 |
| Kept-back ideas, reviewer A | reviewer | Fable | max | 529,971 | measurement | 15 found, 2 serious | wait for B; tokens since the last restart only |
| Kept-back ideas, reviewer B | reviewer | Opus | max | 478,908 | measurement | 16 found, 4 serious | A alone: stories without a second opinion, hands/sharp solved by a habit, skipped pairs; B alone: second answers in rival/tally, dead end after an update; both: the inflated size, 'hardly' says too much, files of the same code, verdict without a test |
| Make a world, engine and screens | reviewer | Fable | max | 357,695 | world | 4 found, 0 serious | 7 of 10 planted breaks noticed; tokens since the last restart only |
| 24 kept-back cases put into the app | builder | Opus | high | 405,865 | cases, measurement | 45 more texts shortened, 32 old texts make the test fail | |
| Make a world, last fixes | builder | Opus | high | 509,564 | world | six points, 716 checks | |
| Guide against papers and app | check | Fable | max | 346,666 | guide | 26 found, 1 serious; 34 of 37 claims checked in the paper; tokens since the last restarts only | |
| Kept-back ideas, round of fixes | builder | Opus | max | 503,986 | measurement | 13 points, 22 planted breaks noticed; tokens since the last restart only | |
| Players' guide, round of fixes | builder | Opus | high | 334,741 | guide | all 26 points, 32 pages | |
| Blind reader of the guide | player | Haiku | default | 101,502 | guide | 9 of 10 questions right, one half; would play now | |
| 24 kept-back cases after the fixes | check | Fable | max | 510,638 | cases, measurement | 12 found, 1 serious; blind 99 of 99; as easy to read as their partners, a little easier to solve | |
| 24 kept-back cases, last fixes | builder | Opus | high | 448,791 | cases, measurement | 12 points, each with a test | |
| Engine, last look, reviewer B | reviewer | Opus | max | 751,514 | engine | 18 found, 4 serious | B alone: *Show it* does nothing at the first tap in 15 kinds, the plateau nobody looks for, a third of late rounds with nothing new; A alone: weakest players too hard for good, strong ones too easy at the start, the catch-up makes the level wander, a false sentence in *Fewer*; both: slips, kinds that stand out, skipping |
| Engine, last look, reviewer A | reviewer | Fable | max | 190,077 | engine | 19 found, 7 serious | see B; tokens since the last restart only |
| Backlog of small puzzle points | builder | Opus | max | 176,929 | probe, guess, pen, films, rival, cases, order.machines | nine points, numbers before and after; tokens since the last restart only | |
| Last look at the puzzles, second half | reviewer | Opus | high | 505,275 | 26 kinds and 40 cases, 278 puzzles solved before looking | 9 found, 4 serious | no other reviewer on this half; all four slipped through two or three earlier reviews |
| Engine fixes, part 2: the flow | builder | Opus | max | 578,153 | engine and screens, 16 points | the plateau check, skip with a reason, *Fewer*, hard puzzle in every kind of round; F8 for the weakest missed | |
| Last look at the puzzles, first half | reviewer | Fable | max | 572,699 | 27 kinds, own solvers for ten of them | 16 found, 3 serious | no other reviewer on this half; tokens since the last restart only |
| Engine fixes, part 1: the level | builder | Opus | max | 782,940 | the level | new, smaller model; slips 82 -> 27 % too low, careful 4 -> 1 %; still slow for kinds that stand out and for ability 4 and more | |
| Puzzle fixes after the last look | builder | Opus | max, then high | 282,613 | 15 kinds, 16 points | the first builder was stopped by the pause (its tokens are lost); these are the second one's | |
| Final review: words and fixed rules | reviewer | Fable | max | 534,555 | whole app, guide, README, announcement | 49 found, 6 serious | only reader |
| Final review: engine A | reviewer | Fable | max | 515,589 | engine | 14 found, 4 serious | wait for B |
| Final review: engine B | reviewer | Opus | max | 622,162 | engine | 15 found, 5 serious | both: standing still said to people who improve, the stuck card names the wrong place; A alone: care that never ends for who misses often, 'the map keeps what you had' after a fall; B alone: a third place that never comes, 'every idea near your height', 'bring most of them back' |
| Final review: privacy | reviewer | Opus | high | 250,949 | whole history and exports | 6 found, 1 serious | only reader |
| Final review: playing the first hours | reviewer | Fable | max | 404,307 | whole app by hand, 60 puzzles, Climb, day 2, week 3 | 12 found, 2 serious | tokens since the last restart only; the one who found that a rule text contradicts its game |
| Final review: code and robustness | reviewer | Fable | max | 409,706 | saves, codes, windows, clocks | 12 found, 4 serious | only reader; tokens since the last restart only |
| Final fixes E: engine | builder | Opus | max | 244,326 | 15 points | tokens since the limit stopped it only | |
| Final fixes W: words, release switch, privacy check | builder | Opus | high | 440,358 | whole app | 503 of 19,002 puzzles changed, words only | |
| Final fixes C: saves, codes, clocks | builder | Opus | max | 418,074 | save, windows, codes, Daily | 8 points; found three more faults by its own tests | |
| Final fixes G: what the player saw | builder | Opus | high | 633,397 | Last move, Missing piece, card, map, share texts | 10 points | |
| New player Mia, phone | player | Haiku | default | 112,724 | the opening | stopped after the opening, fun 3 3 2 3 | |
| New player Sam, computer | player | Haiku | default | 135,918 | the opening | stopped after the opening, fun 2 2 3 3 | |
| Last check of the fixes, A | reviewer | Fable | max | 585,582 | engine, saves, release switch | 11 found, 2 serious | release: yes after two sentences |
| Last check of the fixes, B | reviewer | Opus | max | 727,783 | engine, what the player saw, words | 12 found, 1 serious | A missed: the card that speaks of two places when three are found; both: good news to people who slip and stand still, the objection sentence in the guide |
| New player Lea, phone | player | Haiku | default | 83,168 | opening and one round | fun 4 2 4 2; the second puzzle's feedback confuses all three players | |
| New player Noa, phone, newest version | player | Haiku | default | 194,180 | opening and two rounds | fun 3 2 4 2, rounds 3 and 4, probably yes for tomorrow; one sentence of the sorter still misread | |

"Last run": a restart of the machine at about 18:04 UTC stopped these six builders after two to three hours. They went on from their saved state, and only the part after the restart has a number.

## Main chat
Measured once, on 22 December 2026, for the part since midday UTC: 95 requests, 202 fresh input tokens, 432 thousand written to cache, 33.9 million read from cache, 100 thousand output. Not comparable with the numbers above.

Measured again on 23 December 2026, 23:04 UTC, for the part since about 20:35 UTC the day before (most of the second build): 157 requests, 314 fresh input tokens, 1.08 million written to cache, 77.2 million read from cache, 165 thousand output. By weight: instructions 61 %, files and commands 28 %, starting helpers 5 %, the conversation 2 %, the rest 4 %.
