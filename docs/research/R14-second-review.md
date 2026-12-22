# R14 — Second review of the plan, after the owner's papers (lead, 2026-12-18 UTC)

The owner supplied full texts and asked for the plan to be reviewed again with far transfer in mind. This note records what was read, what it changes, what it does not change, and the parameters that now have a source. Full notes on the papers: `docs/research/R13a-embretson-primi.md`, `R13b-gonthier-bastani.md`, `R13c-klinkenberg-fischer-holzman.md`.

## 1. What was read this round

| Source | Read level |
|---|---|
| Embretson (1998), Psychological Methods 3(3), 380–396 | FULL TEXT (owner-supplied copy); the weight table checked on the page image by the lead |
| Primi (2001), Intelligence 30, 41–70 | FULL TEXT (owner-supplied copy); key numbers checked against the text by the lead |
| Gonthier & Thomassin (2015), JEP: General 144(5), 916–924 | FULL TEXT (owner-supplied copy); Experiment 1's method and results read by the lead; the online supplement was not available |
| Bastani et al. (2025), PNAS 122(26), e2422633122 | FULL TEXT (owner-supplied copy); key passages read by the lead; the SI appendix and the content of the published correction were not available |
| Klinkenberg, Straatemeier & van der Maas (2011), Computers & Education 57, 1813–1824 | FULL TEXT (owner-supplied copy) |
| Fischer (1973), Acta Psychologica 37, 359–374 | FULL TEXT (owner-supplied copy; two formulas only described in words) |
| Holzman, Pellegrino & Glaser (1983), J. Educational Psychology 75(4), 603–618 | FULL TEXT (owner-supplied copy; some values read off plots) |
| O'Brien, Mitchell, Duncan & Holmes (2022). Cognitive segmentation and fluid reasoning in childhood. Quarterly Journal of Experimental Psychology. doi:10.1177/17470218221116054 — https://pmc.ncbi.nlm.nih.gov/articles/PMC7614553 | FULL TEXT via the fetch tool's summariser (lead's own search) |
| Duncan, Chylinski, Mitchell & Bhandari (2017). Complexity and compositionality in fluid intelligence. PNAS 114(20), 5295–5299. doi:10.1073/pnas.1621147114 | ABSTRACT, plus its description in O'Brien et al. (2022); the publisher page refused the fetch |

Two of the ten files received were other papers (a 1960 note on child psychotherapy and a 2016 research letter on e-cigarettes) and one paper arrived twice. The first of these traces to a wrong DOI that the lead passed on for Simon & Kotovsky (1963) from an unverified note; the confirmed DOI is 10.1037/h0043901.

## 2. Verdict

None of the seven papers trains anyone or tests transfer. They do three useful things: they say what makes reasoning items hard (so the trainer can aim practice at the real bottlenecks and calibrate difficulty from day one), they give one randomised result on a teachable strategy that raises scores on the classic matrix test, and they show — together with two further sources — that help which does the thinking for the learner improves practice and not learning. The plan's bottom line is unchanged: far transfer cannot be promised, the design now uses every lever these and the earlier sources support, and the community study is what decides. Plan v3 makes six changes.

## 3. What the papers change

### 3.1 "Solve first" becomes the default way to answer pick-one items
- Evidence (R13b): Gonthier & Thomassin, Experiment 1 — 250 undergraduates randomly assigned. One instruction at the start (study the matrix, work out the rules, picture the missing piece, then look for it) plus a two-step display for each item: the matrix alone for at least 15 s, then the eight options together with the matrix. Scores on 18 items of the advanced matrices: 12.77 (SD 2.35) against 10.45 (SD 3.70) in the ordinary display; partial eta² = .13; about 0.7 pooled SD (lead's arithmetic). Predicted scores at one SD below the working-memory mean rose from 8.63 to 12.13, at one SD above from 12.00 to 13.32; the correlation of working memory with the score fell from .34 to .20. Experiment 2 (N = 93, ordinary display, four-item self-report after the test): reported constructive matching correlated +.45 with the score and reported response elimination −.40; with both in the model the working-memory correlation fell from .33 to .13.
- Limits: the display and instruction were in force during the test itself; nothing was trained, retained or transferred; instruction and delay were not separated; one test, one population; the mediation rests on a short retrospective self-report.
- Change: in training, every pick-one item opens with the stem alone; the player reveals the options when they have an answer in mind (a short minimum scaled to the item — the paper's fixed 15 s is the tested value, the scaling is ours); the stem stays visible. The four-step instruction is the first Toolkit lesson. Built answers are the pure form of the same idea (untested in the paper). Probes and the far battery always use the ordinary display, so a habit has to show up without enforcement. Every response is tagged with its display mode, because enforced solving-first compresses score spread. A two-tap strategy self-report at weeks 0, 6 and 12 gives the study a mediator.
- Why it matters for transfer: this is a general habit for any reasoning question with answer options, and the largest randomised effect on a matrix test in the project's notes. Whether a trained habit persists unaided is the open question the app can answer.

### 3.2 "Earned, not given": only unaided answers count, and scaffolds make the player do the work
- Evidence: Bastani et al. (R13b) — nearly 1,000 students, classes randomised; with a plain chat model practice scores rose 48 % and the later unaided exam fell 17 % (−0.054 on a 0–1 scale, SE .022); with a guarded tutor practice rose 127 % and the exam did not differ from no AI (−0.004); the plain model's answers were right 51 % of the time; students did not notice the harm, and tutor students believed they had learned more. O'Brien et al. — 115 children: showing three-part matrix problems already split into parts raised accuracy from .56 to .89 (partial eta² = .77), with no carry-over to unsplit problems when the split version came first (order effect F = 0.01). Earlier note R4: hints slightly lowered performance in a large study.
- Change: ratings, seals, Atlas mastery and every readout use unaided first attempts only; assisted successes are logged and shown separately as "with help". Scaffolds are prompts the player answers (never the solution), they fade on unaided success, and every scaffolded or hinted item schedules an unaided sibling. Hints are graded and process-level. The Coach gives no hints on puzzles at all (a guarded tutor bought no learning in the only field trial), and the app says plainly that practice feeling easy is not evidence of learning.

### 3.3 "Split it": self-segmentation as a taught strategy (new, under-tested bet)
- Evidence: Duncan et al. (abstract) propose that the core of fluid reasoning is splitting a complex whole into separately attended parts; their modified matrix problems are easy once split, people with low fluid scores fail them in the usual layout, and a layout that aids splitting removes most errors. O'Brien et al. replicate the layout effect in children and find that it helps all ability levels and does not carry over by itself.
- Bet: what does not transfer when given might transfer when taught and practised — players learn to do the splitting themselves (choose one attribute or part, solve it alone, record it, move on), with a player-driven "isolate one layer" scaffold that fades, and built answers composed one attribute at a time. Untested anywhere, so it is tagged as a new bet with its own check (unaided accuracy on multi-part items before and after the lesson, and the study).

### 3.4 The difficulty model gets measured starting values and one new first-class dial
- Matrices (R13a). Embretson: "memory load" is the sum of rule levels (identity 1, pairwise progression 2, figure addition or subtraction 3, distribution of three 4, distribution of two 5), weight +.25 logit per point (SE .02); overlay +.62 (SE .18); distortion +.55 (SE .26); fusion −.42 (SE .22); load alone correlates .71 with difficulty; item structures explain 77–80 % of difficulty variance, and 27 % of item variance sits within structures; high-load items discriminate less, with guessing suspected. Primi: with elements, rules, rule type and perceptual organisation crossed, only perceptual organisation predicted accuracy across all 64 items (R² = .408; B = .675, SE .103); in the 48 non-spatial items R² = .534, and a post-hoc "amount of information" variable added .108; rule type had no independent effect on accuracy; misleading organisation raised solving time from 59.71 s to 91.65 s.
- Change: "perceptual organisation" becomes a first-class dial for figural items, built from three switches (make non-corresponding elements look alike; add decoy attributes that follow no rule; displace corresponding elements so alignment breaks). Starting weights go into the parameter file with their uncertainty; per-template offsets stay (the structure-level variance justifies them); pick-one items are capped in rule-level sum and high loads use built answers.
- Number series (R13c). Holzman et al.: working-memory placekeepers dominate (standardised weights −.67 to −.89; 70–78 % of item variance explained over 90 items), then non-adjacent periodicity, multiplication and division (an arithmetic-fluency effect), magnitude, and hierarchical relations for children; period length and description length add nothing once placekeepers are in. Change: the Numbers world's difficulty prior follows that order; the sequence strategy card teaches the paper's process steps (differences, adjacent then non-adjacent periodicity, name the tracks, locate the blank, check) with a write-the-differences scaffold.
- Model form (R13c). Fischer's linear logistic test model is the frame: difficulty as a weighted sum of features. Lessons from his own data: coding an operation as present or absent worked where counting each use did not; rebuilt difficulties correlated .87 with free ones, yet the likelihood-ratio test rejected the model (χ² = 158), so expect "approximately right" and keep offsets; different solution routes break the model. Fit is checked by rebuilt-against-free difficulty on fixed probe forms and on held-out templates.

### 3.5 Ratings and target success follow a tested practice system
- Evidence (R13c): Klinkenberg et al. — Elo updates with a K that rises with the player's own uncertainty and falls with the item's (K = K0·(1 + 4·U_own − 0.5·U_other)), uncertainty dropping by 1/40 per play and rising by 1/30 per day away; each item's target success drawn from a normal distribution with mean .75 and SD .10 (kept between .5 and 1); an item returns only after 20 others; ratings correlated .78–.84 with a national maths test (N = 964) and item difficulties were stable over months. The speed-and-accuracy scoring rule's precision advantage was shown by simulation only; the paper has no evidence on what a success target does to learning.
- Change: untimed play uses accuracy-only Elo with that uncertainty structure (K0 set by our own simulation; uncertainty never reaches zero); the Expedition target becomes a jittered .75 instead of a fixed 78 %; the speed rule is used only in the opt-in timed mode on its own rating; players see a domain-referenced level, not raw points.

### 3.6 Measurement details
- Parallel forms are not equal by construction (27 % of item variance within structures; Embretson), so far-battery forms are assigned in counterbalanced random order per player and equated empirically.
- The probe model anchors item parameters; the study's secondary analysis can use time and arm-by-time columns in the same model family (an extension the lead infers; Fischer only recommends repeated measurement). The primary analysis stays the simple baseline-adjusted comparison.

## 4. Claims corrected in the plan
- "Strategy use explains much of matrix performance" now carries Gonthier & Thomassin's numbers and limits.
- Description length is not a general difficulty index: placekeepers subsumed it in number series (Holzman) and perceptual organisation dominated in matrices (Primi). The naming bet (N) keeps only what the sources show.
- "Number of rules" has no clean published weight: Embretson's variable is a sum of levels, Primi's information variable was defined after seeing the data.
- A fixed 78 % success target had no source; the jittered .75 has a system-level precedent and no learning evidence either, and the plan says so.
- An AI tutor with guardrails did not improve unaided performance; the plan no longer suggests the Coach helps learning.

## 5. What the papers do not change
- The everyday-reasoning loop, the far battery and the three-arm study stand as in v2.
- Instruction-first entry still rests on an abstract (Sinha & Kapur 2021 was not among the files).
- None of the seven papers shows that practising such items improves fluid reasoning; the trainer's claims stay with what the study will measure.

## 6. Residual risks to far transfer after v3
1. The solve-first effect is known only while enforced; persistence of a trained habit is our own open question (measured by ordinary-display probes and the strategy self-report).
2. Self-segmentation training is untested anywhere.
3. Gains in the reasoning layer may still be specific to the app's item families; only the far battery against the control arm can say.
4. Enforced solving-first and scaffolds add friction; whether the game stays fun is for the owner's playtest.
5. The feature weights come from one sample of recruits and one of undergraduates on other item sets; they are priors, to be refitted on our own data.

## 7. Parameters that now have a source (for the parameter file)

| Parameter | Starting value | Source | Confidence |
|---|---|---|---|
| Solve-first: stem-only minimum | 15 s in the tested design; ours scales with the template's median solve time (floor 3 s, cap 15 s) | Gonthier & Thomassin 2015; scaling is ours | medium for 15 s; low for the scaling |
| Rule levels | identity 1, pairwise 2, addition/subtraction 3, distribution of three 4, distribution of two 5 | Embretson 1998 (after Carpenter et al. 1990) | high as an ordering |
| Weight per rule-level point | +0.25 logit (SE 0.02) | Embretson 1998, Table 4 | medium (other sample, other items) |
| Overlay / distortion / fusion | +0.62 (0.18) / +0.55 (0.26) / −0.42 (0.22) | Embretson 1998, Table 4 | low to medium |
| Non-harmonic organisation | about +0.7 logit (B = .675–.794; coding not reported) | Primi 2001 | sign high, size low |
| Number-series feature order | placekeepers ≫ non-adjacent periodicity > multiply/divide > magnitude > hierarchical | Holzman et al. 1983 | high as an ordering |
| K multiplier | K0·(1 + 4·U_own − 0.5·U_other) | Klinkenberg et al. 2011 | structure medium; K0 by our simulation |
| Uncertainty schedule | −1/40 per play, +1/30 per day away, floor above 0 (floor is ours) | Klinkenberg et al. 2011 | medium |
| Target success | drawn from normal(0.75, 0.10), kept in (0.5, 1) | Klinkenberg et al. 2011 | medium as practice; no learning evidence |
| Repeat gap | an item or template instance returns only after at least 20 others | Klinkenberg et al. 2011 | medium |
| Feature coding | present/absent unless data support counting | Fischer 1973 | medium |

## 8. Addendum after the independent check (R15), same day

An independent reviewer checked plan v3 against the notes and the papers (`docs/research/R15-review-plan-v3.md`). The numbers held; these points of this note were corrected in the plan:
- §3.1: an enforced solve-first display is itself given help, of the same kind as the pre-split layout that did not carry over. The plan now treats it as a scaffold in three stages that fades to the ordinary display, limits it to forms whose options can be pictured, gives the display a term in the difficulty model, and measures the habit by time before reveal on free-reveal probes; the strategy self-report is exploratory only.
- §3.2: "only unaided answers count" would have frozen a struggling player's rating. The plan now separates conditions (modelled), help (a success earns nothing, a failure still counts) and mastery (ordinary display, no scaffold, no help). The statement that a guarded tutor bought no learning "in the only field trial" was too strong: it is the largest school trial in the notes, and R5 records trials in which tutors stepping through vetted solutions helped.
- §3.3: the Split-it tool is player-driven (the player picks what belongs together before anything dims), its use counts as help, and the lesson's arrival is randomised.
- §3.5: the validity evidence of the practice system belongs to its speed-scored ratings; accuracy-only ratings at a 75 % target were the least precise variant in that paper's simulation.
- §3.6: forms assembled from matched structures differed very little in the generated bank (forms explained .005 of between-person variance), so the reason for counterbalancing is that the battery's forms are short and not structure-matched; they are equated by design.
- §7 table: the number-series ordering is the adult one; multiplication, division and magnitude are arithmetic-fluency features.
- The battery's parts now carry distance ratings made in advance, the primary outcome uses only the parts rated far, the study starts with two arms, and the first playable milestone is smaller.
- Duncan et al. (2017) was read in full after the owner sent it: see `docs/research/R16-duncan2017.md`. It adds that neither meeting the pre-split format first nor two guided practice problems helped adults on unsplit problems, which makes "Split it" the plan's longest shot.
