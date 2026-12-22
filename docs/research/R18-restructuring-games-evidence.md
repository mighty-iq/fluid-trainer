# R18 — Evidence on restructuring, invariants, games against rivals, second-order induction, diagnosis and spatial practice (research agent, 2026-12-19 08:27 UTC)

## How these notes were made

- Web search and page fetch only. Every page was read through a summarising fetch tool. I did not see the pages themselves, so each number below is "as the summary reported it". Where a summary looked inconsistent, that is said at the place.
- Effort: 19 searches and 28 page fetches (the brief suggested about 16 and 14). Four fetches returned nothing usable: two redirect stubs, one empty stored page, one refusal. A fifth returned a listing with no abstract.
- Places where a summary did not fit together, so the figure is left out or flagged: S1.1 (cell figures for one problem type in Experiment 3), S1.3 (F and p in Experiment 1), S1.4 (number of sessions), S3.2 (one interval), S3.4 (payment for a tie), S6.3 (degrees of freedom as printed).
- Read levels: FULL TEXT = whole paper through the summariser. PARTIAL = part of the paper (which part is stated). ABSTRACT ONLY. SECONDARY = known only from another paper's description.
- "(inference)" marks my own reading. "(my arithmetic)" marks a sum or difference I computed from numbers in a source.
- No source is quoted word for word.
- Overlap with earlier notes, not re-read here: chess, music and working-memory meta-analyses in `docs/research/R1-interventions.md`; case comparison and learning sets in `docs/research/R2-mechanisms.md`; the list of unopened sources in `docs/research/ACCESS.md`.

---

## Q1. Insight / restructuring problems and mental set

### Sources

- **S1.1** Knoblich, G., Ohlsson, S., Haider, H., & Rhenius, D. (1999). Constraint relaxation and chunk decomposition in insight problem solving. *Journal of Experimental Psychology: Learning, Memory, and Cognition, 25*(6), 1534–1555. Read at https://www.kognition.uni-koeln.de/literature/Knoblich_etal_1999.pdf. **PARTIAL**: first 100,000 of 117,457 characters (theory, all experiments, most of the discussion). DOI not confirmed.
- **S1.2** Kershaw, T. C., & Ohlsson, S. (2001). Training for insight: The case of the nine-dot problem. Paper in the proceedings of the 2001 Cognitive Science Society conference. Year and venue are taken from the address of the conference site that hosts the file; the page prints no year and no page numbers. Read at https://conferences.inf.ed.ac.uk/cogsci2001/pdf-files/0489.pdf. **FULL TEXT**. DOI not confirmed.
- **S1.3** MacGregor, J. N., Cunningham, J. B., & Walinga, J. (2020; volume dated 2019). An experimental comparison of approaches to training insight. *Creativity: Theories–Research–Applications, 6*(2), 155–181. doi:10.1515/ctra-2019-0010 (printed on the copy read). Read at https://dspace.library.uvic.ca/bitstreams/b37e9fbc-05d8-4b41-b192-4969288bacc1/download. **FULL TEXT**. Its Table 1 is my SECONDARY source for eight earlier training studies.
- **S1.4** Greenberg, J., Reiner, K., & Meiran, N. (2012). "Mind the trap": Mindfulness practice reduces cognitive rigidity. *PLoS ONE, 7*(5), e36206. doi:10.1371/journal.pone.0036206. Read at https://pmc.ncbi.nlm.nih.gov/articles/PMC3352909. **FULL TEXT**.
- **S1.5** Bilalić, M., McLeod, P., & Gobet, F. (2008). Why good thoughts block better ones: The mechanism of the pernicious Einstellung (set) effect. *Cognition* (the repository record lists it as in press; volume and pages not shown). Read at https://bura.brunel.ac.uk/handle/2438/2276?mode=full. **ABSTRACT ONLY**. DOI not confirmed.
- Known only through S1.3 (**SECONDARY**; I saw authors and year, not titles or journals): Ansburg & Dominowski (2000); Dow & Mayer (2004); Cunningham & MacGregor (2008); Chrysikou (2006); Patrick & Ahmed (2014); Patrick, Ahmed, Smy, Seeby & Sambrooks (2015); Wicker et al. (1978); Walinga, Cunningham & MacGregor (2011).

### Findings

What makes these problems hard
- S1.1, theory: the first reading of a problem brings in constraints and perceptual chunks that rule the answer out. The solver is stuck until a constraint is relaxed or a chunk is taken apart.
- S1.1: in matchstick arithmetic three constraints are named: values stay as they are, operators stay as they are, an equation is not a tautology. The wider a constraint, the less readily it is given up. Chunks whose parts mean nothing on their own (V, X) come apart less readily than composite numerals.
- S1.1 problem types: A = change a value, loose chunk. B = value and operator. C = operator and tautology. D = value, tight chunk.
- S1.1, median time to solve at first encounter (5-minute limit): Experiment 1A (N = 20) A 40 s, B 155 s, C 300 s, D 140 s. Experiment 1B (N = 38) 43, 126, 300, 104 s. Experiment 2 (N = 78) 61, 95, 300, 300 s.
- A median at the 300 s cap means half or more had not solved in time (inference from the cap).
- S1.2, nine-dot problem: the authors place the difficulty in several sources at once. A habit of turning only on dots. A habit of treating the lines as a closed outline, so no crossing and no picking up of interior dots. Limited look-ahead (taken from earlier work by MacGregor and colleagues).

One exposure (S1.1)
- Experiment 2: share solved rose from 66% in the first block to 96% in the second block (new problems of the same four types).
- Experiment 2: median time for type C fell from 300 s to 8 s, for type D from 300 s to 18 s. Experiment 1A second-block medians: A 33, B 38, C 10, D 42 s.
- The gain was significant for the hard types (C, D) and absent for type A, which was near ceiling.
- Experiment 3 (N = 34): in the group that met regular problems first, type C went from 61% to 100% solved across blocks (p < .001). Meeting the tautology form first made regular type C easy but did not help tight-chunk type D. The authors read this as two separate sources of difficulty. The summary's cell figures for type D were unclear, so none are given.
- All of this is inside matchstick arithmetic. No other problem was tested.

Targeted exercises for the nine-dot problem (S1.2)
- N = 90 undergraduates, 30 per group, one session.
- Facilitating training: 12 one-minute exercises, six on crossing lines and picking up interior dots, six on turning at a point that is not a dot. Hindering training: 12 exercises solvable only by turning on dots without crossing. Control: no training. Test: a nine-dot variant, 4 minutes.
- Solved: facilitating 19/30 (63%), no training 11/30 (37%), hindering 8/30 (27%). Overall χ²(2, N = 90) = 8.84, p < .05. Facilitating against no training χ²(1, N = 60) = 4.27, p < .05.
- Mean time: 116 s (facilitating), 185 s (no training), 188 s (hindering).
- Inside the facilitating group, those who got at least six of the 12 exercises right solved 17/19 (89%); the rest 2/11 (18%).
- No training effect on the other test problems is reported.

Training on sets of insight problems (S1.3 Table 1; SECONDARY unless marked; solution rates)

| Study | Training | Test problems | Result |
|---|---|---|---|
| Ansburg & Dominowski 2000 | restructuring instructions plus practice | verbal (15); five experiments | 48–61% trained, 34–36% control; all five significant |
| Chrysikou 2006 | practice at listing alternative categories | verbal and spatial (7); two experiments | 54–61% trained, 34–42% control |
| Cunningham & MacGregor 2008 | training or none, realistic or puzzle-like wording | rebus, spatial, verbal | rebus 66% vs 49%; puzzle-like spatial 67% vs 27%; verbal: no significant effect |
| Dow & Mayer 2004 | training by problem type (spatial, mathematical, verbal) | 9 problems of the three types | Exp. 1: spatial training 50% on spatial problems, 21–26% after the other trainings. Exp. 2: spatial training 32%, verbal training 16%, no training 22% (spatial not significantly above no training) |
| Patrick & Ahmed 2014 | restructuring heuristics | verbal (9), three outside the scope of the training | in scope 49% vs 15% (Exp. 1) and 39% vs 6% (Exp. 2); out of scope: not significant |
| Patrick et al. 2015 | spotting an inconsistency plus awareness training | verbal (7) | Exp. 1: 68% vs 39% (practice only) and 30% (nothing). Exp. 2: 60% vs 30% and 30%. Exp. 3: 65%, 57%, 62% at no delay, 24 h, 48 h; untrained 25% |
| Walinga et al. 2011 | barrier/assumption training, goal training | spatial (8), matchstick (3) | combined 72%, barrier only 58%, goal training 42% |
| Wicker et al. 1978 | reformulation or visualisation | 11 problems | reformulation better; no figures in the summary |

- S1.3 Experiment 1 (FULL TEXT): N = 61, about 10 per cell. Restructuring, fluency or control script (about 430 words), spoken by an instructor or read as text. Five spatial problems, 4 minutes each.
- S1.3 Experiment 1, mean solved of 5: restructuring spoken 4.20 (SD 0.92); restructuring written 2.91 (1.30); control 2.70 (0.67) and 2.70 (0.95); fluency 2.20 (1.14) and 2.90 (1.73). Training effect η² = .14. The advantage held only for the spoken version. Post hoc power .71. (The F and p values in the summary did not fit each other, so they are left out.)
- S1.3 Experiment 2: N = 89, four scripts, no control group, up to 15 minutes of training, seven problems, 8 minutes each. Mean solved of 7: restructuring 3.80 (SD 1.78), originality 2.67 (1.59), fluency 2.14 (1.62), flexibility 1.95 (1.50); η² = .18.

By distance
- (a) Practised kind: one solved example of a constraint type nearly removes that difficulty in further problems of the type (S1.1).
- (b) Other problems of the same family: trained groups solved about 12 to 40 percentage points more new insight problems than controls (my arithmetic over the table), tested in the same session. One study kept the gain at 24 h and 48 h.
- (c) Beyond the trained type: mostly no gain where it was tested. Type-specific gains in Dow & Mayer. Nothing on out-of-scope problems in Patrick & Ahmed. Nothing on verbal problems in Cunningham & MacGregor. Nothing from a written script in S1.3.
- No study in this set used a reasoning or intelligence test as outcome, as far as the summaries show.
- No meta-analysis of insight training was found. S1.3 tabulates the studies one by one without a pooled estimate.

Mental set
- S1.5 (abstract): expert chess players who had found a familiar solution reported looking for a better one, while their eye movements stayed on the features tied to the solution they already had. Proposed mechanism: the first idea steers what is attended to. No numbers in the abstract.
- S1.4 is the only controlled attempt to reduce water-jar set found in this task.
- S1.4 Experiment 2: 76 people randomised, 38 to a six-week mindfulness programme and 38 to a waiting list; 27 and 26 analysed. The paper is inconsistent on dose: eight sessions in the abstract, seven two-hour sessions plus a half-day retreat in the Methods.
- S1.4 Experiment 2, rigidity score on the water-jar task after training (points for using the long formula where a short one worked, and for slow trials): 2.19 (SD 2.09) against 3.42 (SD 2.18), t(51) = 2.11, η² = .08. No water-jar pre-test, because the task cannot be given twice. On another rigidity task at baseline the groups did not differ (2.78 vs 3.50, not significant).
- S1.4 Experiment 1 was cross-sectional: 12 experienced meditators 1.17 against 15 novices 2.93; η² = .19.
- No study was found in which practice at breaking set on one kind of problem reduced set on another kind.

### Quality and limits
- Small cells (often 10–30), university students, single sessions, solution rate as the only outcome.
- Comparison groups are mostly untrained. In S1.3 the same script worked when spoken and failed when read, so the instructor may add something the script lacks.
- Eight training studies are known to me only through one table in S1.3.
- Insight problems have known answers; how each study screened for familiarity was not checked.
- S1.4: one study, waiting-list control, about 30% of those randomised not analysed (my arithmetic), post-test only, and the intervention is not puzzle practice.
- S1.5: abstract only.

### What this does not show
- That practice on restructuring puzzles improves reasoning tests or everyday problem solving: not tested.
- That a general restructuring skill carries across kinds of insight problem: the split results point the other way.
- Any effect lasting longer than 48 hours.
- That set-breaking can be trained by puzzle practice.
- (inference) What the data support is narrow: meeting a kind of hidden constraint once makes that kind easy afterwards. Repeated items of one restructuring type then measure memory for the trick. A puzzle family of this sort needs many distinct constraint types, and its scores read as knowledge of those types.

---

## Q2. Heuristic instruction for mathematical problem solving

### Sources
- **S2.1** Schoenfeld, A. H. (1979). Explicit heuristic training as a variable in problem-solving performance. *Journal for Research in Mathematics Education, 10*(3), 173–187. Read at https://users.ime.usp.br/~alpereir/cursosdosemestre/resprob/schoenfeld_heuristics_79.pdf (reached by a redirect from the www address of the same site). **FULL TEXT**. DOI not confirmed.

### Findings
- Design: 7 upper-division science and mathematics majors, volunteers, tested one at a time while thinking aloud. 4 assigned at random to heuristics, 3 to control.
- Five heuristics taught: draw a diagram; with an integer parameter look for an inductive argument; argue by contradiction or contrapositive; try a similar problem with fewer variables; set up subgoals.
- Dose: five sessions in about two weeks; four practice problems per session, up to 15 minutes each, with written and taped solutions; 20 practice problems in all.
- Both groups worked the same problems for the same time and saw the same solutions. Heuristics group: strategies named, list kept in view, solutions marked where each strategy was used, problems grouped by strategy. Control: same problems in scrambled order, nothing named.
- Tests: five problems before and five after, 20 minutes each. Post-test problems were new, from the same classes as the practice problems, not isomorphic to them.
- Result: control solved 5 problems in total before and 5 after (per person 2→2, 1→2, 2→1). Heuristics solved 4 before and 13 after (2→5, 0→2, 2→4, 0→2). All four heuristics students ended above all three controls; chance of that ordering 1 in 35.
- By heuristic: clear for "fewer variables" (3 of 4 against 1 of 3) and induction (4 of 4 against 0 of 3). Mixed for diagrams. Inconclusive for contradiction. Subgoals judged poorly taught.
- Practice alone: control students did not use the strategies on the new problems, although they could recall the practice problems.
- Knowing a strategy did not ensure using it. The post-test gave warnings near the end of the time, at which heuristics students were pointed to the strategy list; the author says several solutions would not have been reached without this.
- Invariants and impossibility proofs: one targeted search found no controlled study of teaching "look for an invariant" or of practice on impossibility-proof problems. None of the five heuristics in S2.1 is the invariant heuristic. **No controlled evidence found.**

### Quality and limits
- n = 7, one university, the instructor is the author. The author says the statistics cannot settle causation.
- Post-test problems came from the practised classes, and use of the list was prompted.
- No follow-up and no unrelated test.
- Only this one study was read. Later, larger studies and reviews were not opened.

### What this does not show
- Carry-over to problems outside the taught classes, to unprompted use, or to reasoning tests.
- Anything about invariants.
- The size of the effect in ordinary learners.
- (inference) The contrast that carries the result is naming and marking the strategy against the same practice without names, which produced no gain. Name the strategy, show where it applies, prompt its use: that part is supported in kind, not in size.

---

## Q3. Games against an opponent, and backward induction

### Sources
- **S3.1** Sala, G., Foley, J. P., & Gobet, F. (2017). The effects of chess instruction on pupils' cognitive and academic skills: State of the art and theoretical challenges. *Frontiers in Psychology, 8*, 238. doi:10.3389/fpsyg.2017.00238. Read at https://pmc.ncbi.nlm.nih.gov/articles/PMC5322219. **FULL TEXT**.
- **S3.2** Sala, G., & Gobet, F. (2017). Does far transfer exist? Negative evidence from chess, music, and working memory training. *Current Directions in Psychological Science, 26*(6), 515–520. doi:10.1177/0963721417712760. Read at https://pmc.ncbi.nlm.nih.gov/articles/PMC5724589. **FULL TEXT**.
- **S3.3** Sala, G., & Gobet, F. (2017). Does chess instruction improve mathematical problem-solving ability? Two experimental studies with an active control group. *Learning & Behavior, 45*(4), 414–421. doi:10.3758/s13420-017-0280-3. Read at https://pmc.ncbi.nlm.nih.gov/articles/PMC5709436. **FULL TEXT**.
- **S3.4** Gneezy, U., Rustichini, A., & Vostroknutov, A. (2010). Experience and insight in the Race game. *Journal of Economic Behavior & Organization, 75*, 144–155. doi:10.1016/j.jebo.2010.04.005 (printed on the copy read). Read at https://rady.ucsd.edu/_files/faculty-research/uri-gneezy/race-game.pdf. **FULL TEXT**.
- **S3.5** Dufwenberg, M., Sundaram, R., & Butler, D. J. (2010). Epiphany in the Game of 21. *Journal of Economic Behavior & Organization, 75*(2), 132–143. doi:10.1016/j.jebo.2010.03.025 (shown on the university record). Read at https://experts.arizona.edu/en/publications/epiphany-in-the-game-of-21/. **ABSTRACT ONLY**.
- **S3.6** Cooper, D. J., & Kagel, J. H. (working paper dated 16 November 2006). Learning and transfer in signaling games. Read at https://www.asc.ohio-state.edu/kagel.4/Cooper%20and%20Kagel,%20ET%20final%20submission.pdf. **FULL TEXT** of the working paper. The journal version was not opened and its details are not confirmed. DOI not confirmed.
- The chess meta-analysis itself (Sala & Gobet 2016) was not opened. Its figures below come from S3.1 and S3.2: **SECONDARY**, same authors.

### Findings

(i) Chess instruction
- Meta-analysis (via S3.1, S3.2): 24 studies, 40 effect sizes. Overall 0.34 SD [0.24, 0.44]. Mathematics 0.38 [0.23, 0.53]. Literacy 0.25 [0.13, 0.37]. Cognitive skills 0.33 [0.13, 0.53].
- Dose: larger effects with more hours. The authors put the minimum for a meaningful benefit at about 25–30 hours.
- Control groups: almost none of the pooled studies had an active control. The single one that did showed 0.10 SD (S3.2).
- Same pattern next door (S3.2): music training 0.25 [0.17, 0.34] (k = 64) against passive controls, 0.03 [−0.07, 0.12] (k = 54) against active controls. Working-memory training on far measures 0.18 (k = 34) against passive and 0.05 [−0.05, 0.15] (k = 40) against active controls. The interval reported to me for the 0.18 figure did not fit the estimate, so it is left out.
- Near transfer of working-memory training (other memory tasks) stayed at 0.44–0.46 SD with either kind of control (S3.2).
- Large trial described in S3.1 (Jerrim et al. 2016; SECONDARY): about 1,965 Year 5 pupils taught chess and about 1,900 controls, assigned at random by class as S3.1 describes it, 25–30 hours, passive control, tested a year after the lessons. No difference on any outcome. S3.1 points to the late test and a possible ceiling.
- S3.3 Experiment 1: N = 233, mean age 8.5, eight schools, classes assigned by convenience. Chess 53, checkers 82, regular lessons 98; 25 hours. Mathematical problem solving (six items, range 0–6), adjusted means 1.64, 1.75, 1.83; F(2, 228) = 0.39, p = .679. Metacognition F(2, 228) = 0.62, p = .541.
- S3.3 Experiment 2: N = 52, three fourth-grade classes assigned at random. 15 hours of chess or of Go taken out of mathematics and science time; third class regular lessons. Adjusted means: chess 2.30, Go 1.63, regular 2.60; F(2, 48) = 3.37, p = .043. Regular against chess p = .487; chess against Go p = .088; regular against Go p = .017 (p = .052 after correction). Metacognition: no difference (p = .694).
- The authors' position: benefits shrink as designs get stricter, and far transfer is not dependable.

(ii) Backward induction in simple games, and a changed game
- S3.4 design: race game G(15,3), 20 rounds against the same human partner; in four of six sessions followed by 10 rounds of G(17,4). (Two players take turns moving a counter forward by 1 to 3, and the one who lands on 15 wins: the rule as the name implies; the summary did not restate it.)
- S3.4 participants: 88 in all. 72 in the main treatment, 16 in a think-aloud treatment of 10 rounds. Pay: 20 dollars to whoever won more rounds.
- S3.4 error: leaving a winning position when a winning move exists. Random play would give 66% errors in G(15,3).
- S3.4 learning in the first game: errors 28.0% in rounds 1–10 and 6.3% in rounds 11–20 (16.7% overall).
- S3.4 by distance from the end, rounds 1–10 then 11–20: farthest positions (1–2) 51.8% then 11.7%; middle (4–6) 33.9% then 4.3%; nearest (8–10) 9.0% then 0.7%.
- S3.4 mean round of the last error: 1.44 for the nearest positions, 4.72 for the middle, 8.11 for the farthest. One error in 145 moves in the last round. About 72% made no error from the opening positions after round 10.
- S3.4 how it is learned: from the end backwards, one losing position at a time (11, then 7, then 3 in the verbal reports), after losses. Response times grow with distance from the end. The authors describe an insight that grows out of evaluated experience, not a sudden whole solution.
- S3.4 changed game G(17,4): errors 19.5% in rounds 1–5 and 6.4% in rounds 6–10. Farthest positions: 32.6% in rounds 1–5, 5.7% in rounds 6–10.
- S3.4 reading: play in the new game started better than naive play in the first game (51.8% at the farthest positions) and worse than trained play in the first game (11.7%), and the gap closed within about five rounds. The windows differ (five rounds against ten), and no group met G(17,4) first.
- S3.4 individual differences carried over: a participant's error measures in the first game predicted the same measures in the second (coefficients 0.206 for the round of last error and 0.613 for mean error, as far as the table could be read).
- S3.5 (abstract): a perfect-information zero-sum game easy enough to compute and hard enough that most players fail at first. The design controls for the realisation that an analytic solution exists and examines how learning carries from one game to another. No numbers seen.
- S3.6 design: a signalling game (a monopolist of high or low cost chooses an output; an entrant decides whether to enter). After experience with a version in which play settles on pooling, the entrant's payoffs were changed in mid-session so that the low-cost monopolist must separate by choosing higher outputs. Crossover: 3 sessions, 38 participants. Experienced controls: 5 sessions, 66 participants.
- S3.6 result: strategic play by low-cost monopolists in the first 12-game cycle after the change was 25.7%. Inexperienced controls in their first cycle of the new game: 8.5%. Controls experienced in the new game: 40%.
- S3.6 statistics: crossover effect in an ordered probit .585 (SE .151), significant at 1%; not different from experienced controls (−.028, SE .180). A participant's earlier strategic play predicted strategic play after the change.
- S3.6 mechanism, from a fitted model: the share of learners who reason about the other side's response was estimated at 18.8% among inexperienced and 32.4% among experienced players. Simple reinforcement-type learning predicts negative transfer; the data went the other way.
- S3.6 cites the authors' follow-up: with abstract labels in place of a meaningful business setting, transfer was zero or slightly negative (SECONDARY).

### Quality and limits
- Chess: the pooled 0.34 rests almost wholly on comparisons with untaught classes, so teacher, novelty and attention are not controlled. The better-controlled studies show nothing.
- S3.3 is itself weak: convenience assignment in one experiment, three classes in the other, a six-item test.
- All chess sources read here come from one research group.
- Race game: 72 participants, one family of games, no control group new to the second game. Carry-over is to a game of the same structure with other numbers.
- S3.6: 38 participants in the crossover, one family, mechanism inferred from a model, working-paper version.
- S3.5: abstract only.

### What this does not show
- That playing games against an opponent improves reasoning tests or school results once an active control is used.
- That learning backward induction in one take-away game helps in a game of different structure, or on any reasoning test. Only changes of numbers or payoffs were tested.
- How long the learned solution lasts.
- (inference) Inside a game family people find the backward solution within 10 to 20 rounds and rebuild it for new numbers in about five. A puzzle family built on such games turns into a remembered procedure unless the structure itself changes.

---

## Q4. Second-order induction (overhypotheses, learning sets)

### Sources
- **S4.1** Perfors, A., & Tenenbaum, J. B. (2009). Learning to learn categories. *Proceedings of the Annual Meeting of the Cognitive Science Society, 31*, 136–141. Read at https://escholarship.org/content/qt94c48453/qt94c48453.pdf. **FULL TEXT**. DOI not confirmed.
- Not opened: Kemp, Perfors & Tenenbaum (2007), a modelling paper by its title; Dewar & Xu (2010); Harlow (1949). For Harlow see `docs/research/R2-mechanisms.md`, which read a secondary account.

### Findings
- S4.1: 18 adults, about one hour, 30 trials. Half the trials gave category labels; in the other half people sorted the items themselves.
- S4.1 items had eight features, four that went with category membership and four that were random. Coherence 60%, 80% or 100%; 8 or 16 items per trial.
- S4.1 result: generalising at the second level (to new items and new feature values, that is, using "which kind of feature matters") was as good as at the first level. No significant difference with labels (p = .1176) or without (p = .7551).
- S4.1: performance was worse without labels (p = .0001). In unlabelled trials 67% of sortings had an adjusted Rand index above 0.5, and 92% beat chance.
- S4.1 always tested the same task with the same kind of stimuli. Speed of learning new categories was not measured.
- No study was found in this task in which adults who had acquired such a higher-order expectation in one family then learned problems of a different family faster. **No controlled evidence found for carry-over beyond the trained family.**

### Quality and limits
- One small conference study, within one task, accuracies given only in figures, no comparison condition without higher-order structure.
- The named classics were not opened.

### What this does not show
- Carry-over beyond the trained family, in either direction.
- Durability, or any link to reasoning tests.
- (inference) "Learning what kind of rule to expect" is something adults do inside a family after a few examples. That is the same thing as getting to know a generator's grammar. Nothing read here shows it reaching past that grammar.

---

## Q5. Diagnostic reasoning and troubleshooting

### Sources
- **S5.1** Schaafstal, A., Schraagen, J. M., & van Berlo, M. (2000). Cognitive task analysis and innovation of training: The case of structured troubleshooting. *Human Factors, 42*(1), 75–86. Read at https://research.utwente.nl/en/publications/cognitive-task-analysis-and-innovation-of-training-the-case-of-st/. **ABSTRACT ONLY**. DOI not confirmed.
- **S5.2** Billman, D., Catrambone, R., Feldman, J., Caddick, Z., Eurich, S., Leventhal, J., Martin, R., & Sliwinska, K. (2018). Training for generalization: The role of integrated skills and knowledge in technology domains. *Proceedings of the Human Factors and Ergonomics Society 2018 Annual Meeting*, 1434–1438. doi:10.1177/1541931218621326. Read at https://humanfactors.arc.nasa.gov/publications/Train_for_Gen_HFES_2018.pdf. **FULL TEXT**.

### Findings
- S5.1 (abstract): structured troubleshooting pairs a strategy that does not depend on the system with a functional breakdown of the particular system at several levels.
- S5.1 (abstract): technicians trained this way solved twice as many malfunctions, in less time, than technicians trained the usual way, and the course was shorter. No sample size, no test statistics, and nothing about untrained systems in the abstract.
- S5.2 describes S5.1 as showing much better transfer than standard training when a functional device model was paired with the strategy, and cites Kieras & Bovair (1984) for a device model plus procedures helping on novel problems (SECONDARY, no figures).
- S5.2 own study: 27 engineering students, 13 with integrated and 14 with component-wise training of the same content. One session of about four hours on a simulated life-support system. Five transfer tasks, none trained, some requiring recovery from failures.
- S5.2 result: success was similar on three tasks. One task favoured integrated training (Fisher exact p < .05). On writing a new procedure the integrated group included more of the needed elements (median 15 against 5, p = .049). The authors call the study exploratory. It did not teach a diagnosis strategy.
- Half-split search: nothing read.
- No controlled study was read that taught a general diagnosis strategy and then tested diagnosis in an untrained system or domain. **Not established by what was read.**

### Quality and limits
- S5.1 is known from its abstract only.
- The trained package in S5.1 includes knowledge of the particular system, so the share due to the general strategy cannot be separated (inference from the abstract's description).
- S5.2: small, exploratory, one simulated system, no retention test.

### What this does not show
- That a general strategy alone improves diagnosis in new systems.
- Anything outside technical equipment, or about reasoning tests.

---

## Q6. Spatial training and its reach

### Sources
- **S6.1** Uttal, D. H., Meadow, N. G., Tipton, E., Hand, L. L., Alden, A. R., Warren, C., & Newcombe, N. S. The malleability of spatial skills: A meta-analysis of training studies. The author copy read prints no year, journal, volume or pages; the brief gives 2013; journal details not confirmed in this task. Read at https://groups.psych.northwestern.edu/uttal/vittae/documents/Themalleabilityofspatialskillsametaanalysisoftrainingstudies.pdf. **PARTIAL**: first 100,000 of 248,513 characters (methods and main results; end of the discussion and references not read). DOI not confirmed.
- **S6.2** Hawes, Z. C. K., Gilligan-Lee, K. A., & Mix, K. S. (2022). Effects of spatial training on mathematics performance: A meta-analysis. *Developmental Psychology, 58*(1), 112–137. doi:10.1037/dev0001281. Read at https://openresearch.surrey.ac.uk/esploro/outputs/journalArticle/Effects-of-Spatial-Training-on-Mathematics/99783428802346. **ABSTRACT ONLY** (repository record).
- **S6.3** Cortes, R. A., Peterson, E. G., Kraemer, D. J. M., Kolvoord, R. A., Uttal, D. H., Dinh, N., Weinberger, A. B., Daker, R. J., Lyons, I. M., Goldman, D., & Green, A. E. (2022). Transfer from spatial education to verbal reasoning and prediction of transfer from learning-related neural change. *Science Advances, 8*(31), eabo3555. doi:10.1126/sciadv.abo3555. Read at https://pmc.ncbi.nlm.nih.gov/articles/PMC9365289/. **PARTIAL**: first 100,000 of 135,620 characters (main text; supplementary tables with group means not read).

### Findings
- S6.1 scope: 217 papers reviewed; after removal of outliers 206 studies with 1,038 effect sizes; search window January 1984 to March 2009.
- S6.1 overall effect of training on spatial measures: g = 0.47 (SE 0.04).
- S6.1 control groups gained a lot from test to retest: mean gain 0.45 (SE 0.04) in controls, 0.62 (SE 0.04) in trained groups.
- S6.1 design: studies without a control group gave 0.75, between-subjects designs 0.43, mixed designs 0.40. Controls kept busy with a spatial filler lowered the effect by 0.17 compared with non-spatial fillers.
- S6.1 transfer to untrained spatial tasks: 0.48 (SE 0.04; 170 studies, 764 effect sizes). To different tasks of the same kind 0.51 (SE 0.05; 94 studies). To tasks of a different kind in the authors' two-by-two scheme 0.55 (SE 0.10; 51 studies).
- S6.1 durability: immediate and delayed post-tests did not differ (p > .67). Only four studies waited longer than a month.
- S6.1 moderators: type of training (courses, video games, practice on spatial tasks) made no significant difference. Difference between the sexes in gains 0.01. Children against older participants 0.17, not significant. Studies that selected low scorers 0.68 against 0.44.
- S6.1 publication status: published 0.56, unpublished 0.39.
- S6.1: every transfer outcome was spatial. The authors note the lack of studies with science or mathematics outcomes.
- S6.2 (abstract): 29 studies, N = 3,765, 89 effect sizes, ages 3 to 20. Spatial training raised mathematics relative to controls by g = .28 (SE .07) and spatial scores by g = .49 (SE .09).
- S6.2 (abstract) moderators: larger effects with older participants, with concrete materials than with computer-only training, and for mathematics outcomes close in content to the training. Type of control group, dose, size of the spatial gain, time of post-test, design and publication status did not moderate. Tests for publication bias not significant. The authors say the mechanism of transfer is poorly understood.
- S6.3 design: quasi-experiment, not randomised. 77 high-school students (mean age about 16.6) who chose a year-long geoscience course built on mapping software, 45 minutes daily or 90 minutes on alternate days, against 105 students from the same five schools matched by propensity score.
- S6.3 outcome: speeded verbal syllogisms scored as correct answers per second, 20 with spatial relations and 20 with non-spatial relations.
- S6.3 result, group by time: F = 5.60, p = .019, partial η² = .034 for all reasoning trials; F = 6.65, p = .011, partial η² = .040 for the non-spatial trials. Embedded-figures test (not taught): F = 5.38, p = .022, partial η² = .033. Mental rotation: no difference (F = 1.40, p = .239).
- S6.3 mediation: gain on embedded figures predicted gain in reasoning (β = 0.288) and carried part of the course effect (indirect effect p = .028). Group means were not in the part read.
- Intelligence or matrix tests as outcome of spatial training: no controlled study found in this task. One search; the hits were about working-memory training or were not opened.

### Quality and limits
- S6.1: large and careful, but controls gain nearly as much as trained groups from retesting, so design decides the estimate. Spatial outcomes only. Few long delays. Read in part.
- S6.2: abstract only. "Nearby mathematics gains more" suggests shared content more than a general effect (inference).
- S6.3: self-selected students, one course, small effects, a laboratory task with 20 non-spatial trials, reasoning moved although mental rotation did not. No replication seen.

### What this does not show
- That spatial practice raises scores on intelligence or matrix-reasoning tests: no evidence found.
- That short game-like spatial practice, as opposed to a year-long course, moves verbal reasoning.
- That the mathematics gain holds for content far from the trained spatial material.

---

## Q7. Spontaneous transfer without a hint

### Sources
- **S7.1** Gick, M. L., & Holyoak, K. J. (1980). Analogical problem solving. *Cognitive Psychology, 12*(3), 306–355. Read at https://deepblue.lib.umich.edu/bitstream/handle/2027.42/23210/0000139.pdf;sequence=1. **FULL TEXT** (two passes over 148,171 characters). DOI not confirmed.
- **S7.2** Gick, M. L., & Holyoak, K. J. (1983). Schema induction and analogical transfer. *Cognitive Psychology, 15*(1), 1–38. doi:10.1016/0010-0285(83)90002-6 (shown on the repository record). Read at https://deepblue.lib.umich.edu/items/196ea13e-fb69-4a74-a6f9-864c81aed465. **ABSTRACT ONLY**.
- **S7.3** Catrambone, R., & Holyoak, K. J. (1989). Overcoming contextual limitations on problem-solving transfer. *Journal of Experimental Psychology: Learning, Memory, and Cognition, 15*(6), 1147–1156. Read at https://sites.lifesci.ucla.edu/psych-reasoninglab/wp-content/uploads/sites/273/2021/04/Catrambone_Holyoak1989.pdf. **FULL TEXT**. DOI not confirmed.
- **S7.4** Kubricht, J. R., Lu, H., & Holyoak, K. J. (2015). Animation facilitates source understanding and spontaneous analogical transfer. Cognitive Science Society conference paper. Year and venue are taken from the file name; the page prints neither, nor page numbers. Read at https://reasoninglab.psych.ucla.edu/wp-content/uploads/sites/273/2021/04/Kubricht_etal.cogsci.2015.pdf. **FULL TEXT**. DOI not confirmed.

### Findings

S7.1 (target: the radiation problem; counted: the idea of several weak rays converging)
- Experiment I (N = 40, 10 per condition; told to use the story, with prompts from the experimenter): 100% after the matching military story, 10% and 20% after stories suggesting other solutions, 0% with no story.
- Experiment II (booklets, no experimenter; told the story might help): 76% after the matching story (57% complete, 19% partial; n = 47). 49% after a story that contained the same action but was not analogous as a problem (n = 45). 8% with no story (n = 50).
- Experiment III (solve the military problem yourself, then the target; told it may help): 22 of 45 produced the convergence idea for the military problem. Of those, 9 of 22 (41%) used it on the target, against 3 of 23 (13%) of the others.
- Experiment IV (N = 27; story memorised among two unrelated stories): with a hint 11 of 12 (92%); without a hint 3 of 15 (20%); G²(1) = 15.5, p < .001. The authors judged that only 1 of the 15 had really noticed the analogy. 12 of the 15 said afterwards that using the stories had not occurred to them.
- Experiment V (N = 47), story first (n = 17): 41% solved before any hint, a further 35% after the hint, 24% never.
- Experiment V, problem first and then the story (n = 20): 10% before the story, 35% after the story without a hint, 30% after the hint, 25% never.
- Experiment V, control with an unrelated story (n = 10): 10%, all before the story.
- Experiment V, the two story groups together: about 43% without a hint, 76% in the end.
- The authors' reading: the story was encoded well enough, since nearly everyone used it when told to. What fails is noticing that it applies.

S7.2 (abstract; no rates given)
- With one story, summarising it, stating the principle in words or adding a diagram did little.
- With two stories, people who described what the stories shared often formed a general schema, and the quality of that schema predicted transfer. Principle statements and diagrams helped when attached to two stories.

S7.4's introduction sums up the classic figures as about 10% with no story, about 30% unprompted after one dissimilar story, about 80% once hinted (SECONDARY).

S7.3 (two stories unless stated; before the hint / total after the hint)
- Experiment 1 (N = 77; same session): two stories with an instruction to compare 47% / 68%. Two stories without comparison 16% / 74%. One story plus an unrelated one 16% / 53% and 25% / 30%. Baseline without a story: not more than 10%.
- Experiment 2 (N = 97; delay of 30 minutes, or one week with a change of room): 11% and 10% before a hint at 30 minutes; 7% and 6% at one week. Totals 71%, 58%, 47%, 38%.
- Experiment 3 (N = 65; target reworded to cue the shared feature): 10–23% before a hint; totals 46–65%.
- Experiment 4 (N = 90 plus 16 controls): less directed comparison questions 10% before a hint. More directed questions plus a third problem solved with the stories: 18% with the old wording of the target and 53% with the reworded target. Pooled 36% against 10%, G²(1) = 7.11, p < .01. Control 0%.
- Experiment 5 (N = 23; one-week delay and new context; directed comparison; three stories, or two stories plus a solved problem): 64% and 83% before any hint (74% pooled); 91% and 92% in total. No control group here; the comparison with the 7% and 23% of the earlier one-week groups is across experiments.
- S7.3 describes Spencer & Weisberg (1986) as finding very low unprompted transfer once the context changed, and Holyoak & Koh (1987) as finding unprompted transfer after days when source and target shared a salient surface feature (SECONDARY, no figures).
- The authors' conclusion: comparing two examples is not enough once time and context change. Unprompted use needed directed questions about what the examples share, three examples, and a target whose wording points at the shared feature. They could not separate these ingredients.

S7.4 own data
- 126 students, 42 per condition. Source: four cannon scenarios illustrating convergence, spoken only, with static diagrams, or with animation. A 10–15 minute matrix test came between source and target.
- Unprompted convergence solutions: 55% (spoken), 50% (diagrams), 81% (animation). After the hint: 83%, 69%, 90%. Animation against diagrams χ²(1) = 8.90, p = .003. No group without a source.

Pooled figure
- No meta-analytic rate of unprompted transfer was found. The case-comparison meta-analysis noted in `docs/research/R2-mechanisms.md` concerns the benefit of comparing cases, not the base rate of unprompted use.

### Quality and limits
- One target problem dominates this literature. Cells of 10–50, undergraduates, minutes between source and target in most experiments.
- "Before the hint" includes people who would have solved with no story at all (0–10% in these samples).
- S7.4 used four source scenarios and a short gap, so its 50–55% cannot be set beside the one-story figures.
- S7.3 Experiment 5 rests on 23 people and has no control.
- S7.2: abstract only.

### What this does not show
- A base rate for other principles and other targets.
- Rates after days or weeks under ordinary conditions: the few figures are 6–23%, rising to 64–83% only with the full package in one small experiment.
- That unprompted transfer can be trained as a general habit.
- (inference) Without a cue most adults do not use a matching example they read minutes earlier; with a cue most do. A trainer that wants principles used on new-looking problems has to supply cues, comparison of two or better three differently dressed examples with questions about what they share, and has to measure unprompted use apart from prompted use.

---

## Summary table

| Topic | Best evidence for near gains | Evidence for carry-over | Strength of the carry-over evidence |
|---|---|---|---|
| Q1 Insight / restructuring | One exposure: 66% → 96% solved, 300 s → 8 s on the hardest type (S1.1, N = 78). Targeted exercises: 63% vs 37% on a nine-dot variant (S1.2, N = 90) | New insight problems of the trained type: about +12 to +40 points in the same session, to 48 h in one study (secondary table). Other problem types: mostly no gain. Reasoning tests: not tested | Moderate within a type; thin across types, and mostly negative; none for reasoning tests |
| Q1 Mental set | None read for practice on set problems | One randomised study: a six-week mindfulness programme lowered water-jar rigidity (2.19 vs 3.42, η² = .08; waiting-list control) | Thin; none for set-breaking practice |
| Q2 Named heuristics | Heuristics group 4 → 13 problems solved, control 5 → 5 (S2.1, n = 7) | New problems of the taught classes, with prompts. Nothing beyond. Invariants: no study found | Thin; none for invariants |
| Q3(i) Chess instruction | Not covered by the sources read | Pooled 0.34 SD [0.24, 0.44], mostly passive controls; 0.10 in the one active-control study; no advantage over checkers or Go (N = 233; N = 52); no effect in a trial of about 1,965 + 1,900 pupils | Thin, and the stricter studies point to no effect |
| Q3(ii) Backward induction | Race-game errors 28.0% → 6.3% in 20 rounds (S3.4, N = 72) | Same game with new numbers: 19.5% at first, 6.4% within 10 rounds. Signalling game after a payoff change: 25.7% strategic play vs 8.5% in newcomers (S3.6, N = 38) | Moderate inside a game family; none beyond it |
| Q4 Second-order induction | Adults generalise at the second level as well as at the first inside one category task (S4.1, n = 18) | None found beyond the trained family | None beyond the family; thin within |
| Q5 Diagnosis strategy | Twice as many malfunctions solved, in less time (S5.1, abstract, no N) | Untrained systems: asserted in a later paper, figures not seen. Other domains: nothing | Thin |
| Q6 Spatial training | g = 0.47 on spatial measures (S6.1, 206 studies) | Other spatial tasks 0.48–0.55. Mathematics g = .28 (S6.2, 29 studies, more for nearby content). Verbal syllogisms partial η² = .034–.040 in one quasi-experiment (S6.3). Intelligence tests: nothing found | Strong for spatial to spatial; moderate for mathematics; thin for non-spatial reasoning; none for intelligence tests |
| Q7 Unprompted transfer | With a hint: 76–92% in S7.1 (100% with prompts from the experimenter); 30–92% across the conditions of S7.3 | Without a hint: 16–41% after one story minutes earlier; 10–20% after 30 minutes and 6–23% after a week with two stories; 47–53% with directed comparison; 64–83% with three examples plus directed questions (n = 23) | Strong that unprompted use is the minority outcome without added support; no pooled rate |

---

## Not opened

| Title | Link | Why |
|---|---|---|
| Sala & Gobet (2016), Do the benefits of chess instruction transfer to academic and cognitive skills? A meta-analysis | https://researchonline.lse.ac.uk/id/eprint/102237 | Budget; figures taken from the same authors' later papers (S3.1, S3.2). Journal details and DOI not confirmed |
| Kershaw & Ohlsson (2004), Multiple causes of difficulty in insight: the case of the nine-dot problem | https://pubmed.ncbi.nlm.nih.gov/14736292 | Not fetched; the 2001 conference paper (S1.2) was read instead. Journal details not confirmed |
| Bilalić, McLeod & Gobet (2008), full text | https://bura.brunel.ac.uk/bitstream/2438/2276/1/Einstellung-Cognition.pdf | Budget; only the repository record was read. The PubMed record https://pubmed.ncbi.nlm.nih.gov/18565505/ came back as an empty page |
| Dufwenberg, Sundaram & Butler (2010), full text | https://ideas.repec.org/a/eee/jeborg/v75y2010i2p132-143.html | The listing has no abstract and points to a subscriber-only copy; results and numbers not seen |
| Gick & Holyoak (1983), full text | https://deepblue.lib.umich.edu/items/196ea13e-fb69-4a74-a6f9-864c81aed465 | The record shows only the publisher link; no open file |
| Kubricht et al. (2017), a later paper on spontaneous analogical transfer (the search listing showed only the file name; title not confirmed) | https://reasoning.psych.ucla.edu/KH%20pdfs/Kubricht_etal.2017.pdf | Fetch refused: the site's rules for automated access could not be read. Not retried; the 2015 conference paper (S7.4) was read |
| Ansburg & Dominowski (2000); Dow & Mayer (2004); Chrysikou (2006); Patrick & Ahmed (2014); Patrick et al. (2015); Walinga et al. (2011); Wicker et al. (1978) | none opened | Budget; known through Table 1 of S1.3 only |
| A listing titled "Training insightful problem solving: effects of realistic and puzzle-like contexts", which fits the description of Cunningham & MacGregor (2008) in S1.3 | https://www.bohrium.com/paper-details/training-insightful-problem-solving-effects-of-realistic-and-puzzle-like-contexts/811908506931167232-8507 | Aggregator page, not opened; the study is known through S1.3 |
| Luchins, water-jar studies | not searched for directly | Budget |
| Einstellung defused: interactivity and mental set | https://researchinnovation.kingston.ac.uk/en/publications/einstellung-defused-interactivity-and-mental-set-2/ | Listed in search results; not opened (budget) |
| The mechanisms and boundary conditions of the Einstellung effect in chess: evidence from eye movements | https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3790829/ | Listed; not opened (budget) |
| Overcoming the mental set effect in programming problem solving | https://arxiv.org/pdf/2307.06673 | Listed; not opened (budget) |
| Schoenfeld's later work (1985 book and after); any meta-analysis of heuristic instruction | none found in one search | Budget |
| Jerrim et al. (2016), the large school chess trial | not searched for | Known through S3.1 only |
| Cooper & Kagel, Lessons learned: generalizing learning across games | https://iro.uiowa.edu/esploro/outputs/journalArticle/Lessons-Learned-Generalizing-Learning-Across-Games/9984420935102771 | Listed; not opened (budget) |
| Cooper & Kagel, Learning and transfer in signaling games, journal version of S3.6 | https://iro.uiowa.edu/esploro/outputs/journalArticle/Learning-and-transfer-in-signaling-games/9984420836402771 | Listed; not opened (budget). Journal, volume and pages not confirmed |
| Kemp, Perfors & Tenenbaum (2007), Learning overhypotheses with hierarchical Bayesian models | https://sites.socsci.uci.edu/~lpearl/courses/readings/KempPerforsTenenbaum2007_LearningOverhypotheses.pdf | Listed; not opened (budget). Journal details not confirmed |
| Dewar & Xu (2010); Harlow (1949) | not searched for | Budget; Harlow is covered by a secondary account in `docs/research/R2-mechanisms.md` |
| Schaafstal, Schraagen & van Berlo (2000), full text | https://repository.tno.nl/SingleDoc?docId=8615 | Listed; not opened. Sample size, statistics and any test on untrained systems not seen |
| Uttal et al., remainder of the author copy | same link as S6.1 | Only the first 100,000 characters were summarised |
| Cortes et al. (2022), remainder and supplementary tables | same link as S6.3 | Only the first 100,000 characters were summarised |
| Knoblich et al. (1999), last part | same link as S1.1 | Only the first 100,000 characters were summarised |
| Is early spatial skills training effective? A meta-analysis | https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7485443/ | Listed; not opened (budget) |
| Training generalized spatial skills (title from the file name) | https://dash.harvard.edu/bitstream/1/3128711/1/Kosslyn_TrainingGeneralizedSpatial.pdf | Listed; not opened (budget) |
| Spencer & Weisberg (1986); Holyoak & Koh (1987) | none confirmed | Known only through the description in S7.3. Two publisher files appeared in the same search without titles (https://link.springer.com/content/pdf/10.3758/BF03197150.pdf and https://link.springer.com/content/pdf/10.3758/BF03197035.pdf); whether they are these papers was not checked |
| Pedone et al. (2001), a paper on analogical transfer by its place in the search (title not confirmed) | https://sites.lifesci.ucla.edu/psych-reasoninglab/wp-content/uploads/sites/273/2021/04/Pedone_etal.MC_.2001.pdf | Listed; not opened (budget) |

---

## Remembered, not verified

Nothing in this section was seen during this task. Authors and years are from memory too. No result figures are given, and none of it should be used as evidence until read.

- Luchins's water-jar studies: a written warning before the critical problems is remembered as reducing set for some solvers without removing it.
- Bilalić, McLeod & Gobet, a second 2008 paper on inflexibility of experts: the set effect is remembered as shrinking with playing strength.
- Öllinger, Jones & Knoblich (2008): repeated solving of matchstick problems needing one kind of change is remembered as producing set that hurt problems needing another kind.
- Weisberg & Alba (1981): telling solvers of the nine-dot problem to draw outside the square is remembered as helping only a little.
- A meta-analysis of problem-solving instruction by Hembree (early 1990s) is remembered as finding positive effects of heuristic instruction, strongest for drawing diagrams.
- Schoenfeld's later course studies (1980s) are remembered as showing gains for students of a problem-solving course over a comparison course, with small groups.
- Levitt, List & Sadoff (2011): strong chess players are remembered as doing well in race games while not playing the backward-induction solution in the centipede game.
- Burgoyne and colleagues (2016): a meta-analysis is remembered as finding a modest correlation between chess skill and cognitive ability, which says nothing about training.
- Kemp, Perfors & Tenenbaum (2007) is remembered as a model of how a learner acquires a bias such as "shape matters for object names" from a few categories. Dewar & Xu (2010) is remembered as showing such higher-order generalisation in infants. Harlow (1949) is remembered as showing, in monkeys, one-trial solution of new discrimination problems after hundreds of problems of the same form.
- Reviews of troubleshooting training from the 1980s (Morris & Rouse) are remembered as finding that practice on abstract fault-finding tasks carried over to real equipment only in part, and that people seldom adopt half-split search unprompted.
- A very large randomised study of children's cognitive training (Judd & Klingberg, 2021) is remembered as finding that spatial kinds of training helped later mathematics learning more than other kinds.
- Classroom spatial programmes (Lowrie, Logan & Ramful, 2017) and a first-year spatial course for engineering students (Sorby) are remembered as reporting gains in mathematics or course results, without random assignment in the latter.
- Problem-oriented study of the source (trying to solve it rather than memorising it) is remembered as raising unprompted transfer (Needham & Begg; Lockhart and colleagues).
