# R2 — Transfer mechanisms for a varied-puzzle Gf trainer (working notes)
Started 2026-12-18 UTC. Sections appended as sources are read. "(inference)" = my own reasoning, not the source's claim.

## Source log (full detail per mechanism below)

### S1 Brunmair & Richter 2019 — interleaving meta-analysis
- Citation: Brunmair, M., & Richter, T. (2019). Similarity matters: A meta-analysis of interleaved learning and its moderators. Psychological Bulletin, 145(11), 1029-1052. PubMed 31556629 (PMID). Author PDF: psychologie.uni-wuerzburg.de (in-press version).
- Read: FULL TEXT (in-press PDF; fetch summarised first ~100k of 118k chars via the fetch tool, so SECONDARY-ish summarisation of full text).
- Numbers: 59 papers, 238 effect sizes, 158 samples, N=8,466. Overall Hedges g=0.42 [0.34,0.50]. Paintings g=0.67; photos 0.35; math 0.34; expository texts and tastes ns; WORDS g=-0.39 (blocking better). Larger effect when between-category similarity high and within-category similarity low, and for complex material. Immediate succession g=0.73 vs spaced presentation g=0.22.
- Meaning: interleaving helps inductive discrimination of confusable categories; can hurt otherwise. Tasks requiring classification of problem type were included; general problem-solving practice not directly covered. (inference) Interleave only confusable puzzle-rule families; do not blindly shuffle.

### S2 Wilson et al. 2019 — 85% rule
- Citation: Wilson, R. C., Shenhav, A., Straccia, M., & Cohen, J. D. (2019). The Eighty Five Percent Rule for optimal learning. Nature Communications, 10, 4646. https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579
- Read: FULL TEXT (PMC, first 100k of 135k chars via summariser).
- Numbers: theory for binary classification, gradient-descent learners, Gaussian noise: optimal training error ~15.87% (accuracy ~85%); ~82% for Laplacian noise, ~75% Cauchy. Tested in simulations (perceptron, 2-layer net on MNIST, Law & Gold monkey model). No human experiment in this paper. Not applicable to batch training, multi-category, perfect-memory Bayesian learner. Link to flow/engagement untested.
- Meaning: a principled target for adaptive difficulty, but evidence in humans is indirect. (inference) Treat 85% as a default dial setting and test it in-app (A/B 70/85/95 target).

### S3 Sinha & Kapur 2021 — productive failure meta-analysis
- Citation: Sinha, T., & Kapur, M. (2021). When problem solving followed by instruction works: Evidence for productive failure. Review of Educational Research, 91(5), 761-798. (DOI not verified here.)
- Read: SECONDARY only (via Kapur, Hattie, Grossman & Sinha 2022, Front. Educ. 10.3389/feduc.2022.956416; plus search snippets). Original not opened.
- Numbers (secondary): 53 studies, 166 comparisons; PS-then-instruction vs instruction-then-PS Hedges g=0.36 [0.20,0.51]; g 0.37-0.58 when design fidelity to PF principles high. The secondary source quotes a publication-bias-adjusted g=0.87 — odd; treat as unverified.
- Meaning: generate-then-consolidate sequence. Boundary: mostly maths/science concept learning with schooled students; not puzzles per se (inference).

### S4 Alfieri, Nokes-Malach & Schunn 2013 — case comparison meta-analysis
- Citation: Alfieri, L., Nokes-Malach, T. J., & Schunn, C. D. (2013). Learning through case comparisons: A meta-analytic review. Educational Psychologist, 48(2), 87-113. https://www.lrdc.pitt.edu/Schunn/papers/ContrastingCasesMeta-AlfieriEtAl2013.pdf
- Read: FULL TEXT (first 100k of 139k chars via summariser).
- Numbers: 57 experiments, 336 tests; d=.60 (experiment-level, CI .47-.72), d=.50 (test-level). Best when learners look for SIMILARITIES (finding differences only: d=-.19, 1 experiment). Principle presented AFTER comparison beat before/none. Perceptual > procedural content; procedural content in science d=.10 (3 papers); adolescents null (5 exps); near>far transfer except math; immediate>next-day tests. Prompted vs guided not a moderator.
- Meaning: Show 2-3 puzzles that share structure, ask learner to find the common rule, THEN name the principle.

### S5 Bisra et al. 2018 — self-explanation meta-analysis
- Citation: Bisra, K., Liu, Q., Nesbit, J. C., Salimi, F., & Winne, P. H. (2018). Inducing self-explanation: A meta-analysis. Educational Psychology Review, 30, 703-725. https://doi.org/10.1007/s10648-018-9434-x
- Read: SECONDARY (reprint of the meta-analysis in Bisra's dissertation, core.ac.uk/download/389667863.pdf; original paper not opened).
- Numbers: 69 effect sizes, 64 reports, N=5,917; g=.55 [.45,.65]; vs no explanation .67, vs instructional explanation .35, vs other strategy .30; transfer outcomes g=.53; math .44, science .57; I²=65%; time cost mostly unreported.
- Meaning: prompt "why did that rule work/fail" after each puzzle; caution on time cost.

### S6 LeGris, Vong, Lake & Gureckis 2024 — H-ARC
- Citation: LeGris, S., Vong, W. K., Lake, B. M., & Gureckis, T. M. (2024). H-ARC: A robust estimate of human performance on the Abstraction and Reasoning Corpus benchmark. arXiv:2409.01374. https://arxiv.org/html/2409.01374v1
- Read: FULL TEXT (HTML, via summariser).
- Numbers: ~1,729 MTurk adults, all 800 ARC tasks, ~10-12 per task. 3-attempt accuracy: training 76.2%, evaluation 64.2%; first-attempt 59.9% / 47.8%. 790/800 tasks solved by >=1 person. Self-correction gains 21-26% on 2nd attempt. Participants wrote natural-language solution descriptions.
- Meaning: ARC-like items are solvable by ordinary adults with feedback and multiple attempts; difficulty calibration data exists (inference: could seed item difficulty priors). Not a training study.

### S7 Johnson et al. 2021 — human program induction on ARC
- Citation: Johnson, A., Vong, W. K., Lake, B. M., & Gureckis, T. M. (2021). Fast and flexible: Human program induction in abstract reasoning tasks. arXiv:2103.05823. https://arxiv.org/pdf/2103.05823
- Read: FULL TEXT (via summariser).
- Numbers: N=95 MTurk, 40 ARC tasks, 10 tasks each (~23.5/task). Mean accuracy 83.8% (SD 16.7); hardest task solved by 38.1%. Longer average natural-language description length predicted lower accuracy (b=-0.17, p=.03; task-level r=-0.50). Logic/rotation/flip tasks hardest; colour manipulations easiest. Errors were typically "near misses" that respected object priors.
- Meaning: description length (a nameability/compression proxy) correlates with difficulty. (inference) A generator that emits each puzzle with its program and program length can order difficulty a priori.

### S8 Amalric et al. 2017 — language of geometry
- Citation: Amalric, M., Wang, L., Pica, P., Figueira, S., Sigman, M., & Dehaene, S. (2017). The language of geometry: Fast comprehension of geometrical primitives and rules in human adults and preschoolers. PLoS Comput Biol 13(1). https://pmc.ncbi.nlm.nih.gov/articles/PMC5305265
- Read: FULL TEXT (via summariser). (Author list from memory, unverified.)
- Numbers: octagon-location sequence prediction; complexity K = length of shortest expression in primitives + repetition + nesting. French adults N=23: error vs K rho=.75; preschoolers N=24/23: rho~.52, failed rotational symmetry and 3-level nesting; Munduruku N=20 close to adults on most sequences.
- Meaning: difficulty tracks description length in a defined primitive language; primitives differ in availability across ages/cultures (inference: level design should be primitive-by-primitive, not just longer).

### S9 Planton et al. 2021 — theory of memory for binary sequences
- Citation: Planton, S., van Kerkoerle, T., Abbih, L., Maheu, M., Meyniel, F., Sigman, M., Wang, L., Figueira, S., Romano, S., & Dehaene, S. (2021). A theory of memory for binary sequences: Evidence for a mental compression algorithm in humans. PLoS Comput Biol 17(1): e1008598. https://pmc.ncbi.nlm.nih.gov/articles/PMC7845997 (authors from memory)
- Read: FULL TEXT, first ~100k of 253k chars (discussion not seen).
- Numbers: 5 experiments; LoT complexity vs subjective rating r=.94 and vs deviant detection r=.98 (exp 1, 16-item); complexity effect grows with sequence length (+1, +11, +24, +52 ms/unit at lengths 6, 8, 12, 16); beyond working-memory span compression matters more than transition statistics.
- Meaning: difficulty is the compressed description, not raw length; for short sequences use transition statistics instead.

### S10 Rule, Tenenbaum & Piantadosi 2020 — The child as hacker
- Citation: Rule, J. S., Tenenbaum, J. B., & Piantadosi, S. T. (2020). The child as hacker. Trends in Cognitive Sciences, 24(11), 900-915. https://par.nsf.gov/servlets/purl/10226808 (volume/pages from memory)
- Read: FULL TEXT, opinion piece (via summariser).
- Claim: learning = program induction with edit/refactor/library-building operations; learners hold multiple strategies and select by context. No effect sizes; theory.
- Meaning: (inference) "library learning" suggests letting learners name and reuse discovered sub-rules across puzzles.

### S11 Kovacs & Conway — process overlap theory
- Citation: Kovacs, K., & Conway, A. R. A. (2016). Process overlap theory: A unified account of the general factor of intelligence. Psychological Inquiry, 27, 151-177 (original NOT opened). Read instead: Conway, Kovacs, Hao, Rosales & Snijder (2021), J. Intelligence, https://pmc.ncbi.nlm.nih.gov/articles/PMC8293439
- Read: SECONDARY/related paper, ~100k of 139k chars.
- Numbers: g arises from several domain-general executive-attention processes sampled across tests, compensatory within a domain, not across; simulation N=1000 (3 processes explain ~48% of g variance); reanalysis N=243/234/945: updating predicted g (beta ~.53-.68), inhibition/shifting not.
- Meaning: predicts transfer to tasks that tap the SAME bottleneck processes (e.g., updating/ binding of relations), not "general reasoning". (inference) Vary puzzle families but keep them loading on updating/relational integration, and probe with a different-format task that shares the bottleneck.

### S12 Kievit et al. 2017 — mutualism, cross-lagged
- Citation: Kievit, R. A., et al. (2017). Mutualistic coupling between vocabulary and reasoning supports cognitive development during late adolescence and early adulthood. Psychological Science. https://pmc.ncbi.nlm.nih.gov/articles/PMC5641983 (author list truncated by me)
- Read: FULL TEXT (via summariser).
- Numbers: N=785 (14-25 y), 566 retested ~1.48 y later; vocabulary T1 -> matrix reasoning gain r=.203; matrix reasoning T1 -> vocabulary gain r=.144. Observational; two subtests, two waves.
- Meaning: supports mutualism as a developmental description, NOT as a training result. van der Maas et al. 2006 NOT opened. (inference) Mutualism suggests pairing reasoning practice with the vocabulary of relations/strategies (named abstractions), but this is a hypothesis.

### S13 Halford, Cowan & Andrews 2007
- Citation: Halford, G. S., Cowan, N., & Andrews, G. (2007). Separating cognitive capacity from knowledge: A new hypothesis. Trends in Cognitive Sciences, 11, 236-242. https://pmc.ncbi.nlm.nih.gov/articles/PMC2613182
- Read: FULL TEXT (via summariser).
- Numbers: WM ~3-4 chunks; reasoning limited to ~4 interrelated variables (quaternary relations; chance at 5-way interactions); WM accounts for ~.60 of Gf variance (cited from Kane et al.). Practice enlarges chunks but the capacity estimate stays ~3-4; training of capacity not addressed.
- Meaning: control arity (relations needing simultaneous binding) separately from rule knowledge; block chunking when you want to measure capacity.

### S14 Draheim, Tsukahara & Engle 2023 — attention control
- Citation: Draheim, C., Tsukahara, J. S., & Engle, R. W. (2023). Replication and extension of the toolbox approach to measuring attention control. Behavior Research Methods. https://pmc.ncbi.nlm.nih.gov/articles/PMC10228888
- Read: FULL TEXT first ~100k of 162k chars.
- Numbers: N=301; attention control explains ~83% (complex span) / 67% (running span) of the WMC-Gf link; correlational; training not tested here.
- Meaning: attention control (resisting distraction, maintaining goal) is a plausible bottleneck; puzzle design should manipulate distractors/interference, and the app can log it. Correlational only.

### S15 Gobet & Sala 2022 — cognitive training far transfer
- Citation: Gobet, F., & Sala, G. (2022/2023). Cognitive training: A field in search of a phenomenon. Perspectives on Psychological Science. https://pmc.ncbi.nlm.nih.gov/articles/PMC9903001/ (year per PMC record; unverified)
- Read: first ~100k of 205k chars.
- Numbers: second-order meta-analysis of 14 meta-analyses, 332 samples, 1,555 effect sizes, N=21,968; far transfer uncorrected 0.04-0.19; after publication-bias correction + active controls ~0.00.
- Meaning: the default expectation for far transfer from any trainer is ~zero; every mechanism below is a bet, and the app must measure transfer honestly (held-out tasks, active control).

### S16 Contextual interference meta-analysis (motor)
- Citation: "The effect of contextual interference on transfer in motor learning - a systematic review and meta-analysis" (2024). PubMed 39205981 https://pubmed.ncbi.nlm.nih.gov/39205981/ (authors/journal not captured)
- Read: ABSTRACT ONLY.
- Numbers: 34 studies in meta-analysis; random vs blocked practice SMD=0.55 for transfer; lab 0.75, applied 0.34 (ns); adults .54, older adults 1.28, young .12.
- Meaning: motor domain, not cognitive puzzles; benefit smaller outside the lab and in young learners.

### S17 Kornell & Bjork 2008 (via replication) 
- Citation: Kornell & Bjork (2008) Psychological Science 19, 585-592 (original NOT opened; pubmed 18578849 listed). Read: Verkoeijen & Bouwmeester (2014) Frontiers in Psychology, https://pmc.ncbi.nlm.nih.gov/articles/PMC3978334 — FULL TEXT of the replication.
- Numbers: original d=.41; preregistered replication N=123 analysed (MTurk): interleaved hit rate .75 vs .66 blocked, d=.37 [.18,.55]; pooled d=.39. 71% of learners believed blocking was better.
- Meaning: interleaving works for style/rule induction but learners will rate it as worse; app should explain why and not rely on self-reported preference (inference).

### S18 Barbieri et al. 2023 — worked examples meta-analysis (maths)
- Citation: Barbieri, C. A., Miller-Cotto, D., Clerjuste, S. N., & Chawla, K. (2023). A meta-analysis of the worked examples effect on mathematics performance. Educational Psychology Review, 35, 11. https://link.springer.com/content/pdf/10.1007/s10648-023-09745-1.pdf
- Read: ABSTRACT/first part (via summariser).
- Numbers: 43 articles, 55 studies, 181 effects; g=0.48; correct-only examples > incorrect-only or mixed; adding self-explanation prompts did not help (moderator; authors question pairing).
- Meaning: for brand-new rule families show a worked example first. Fading/expertise-reversal NOT confirmed by this source (inference from the classic literature; not read).

### S19 Perkins & Salomon (1992) — transfer
- Citation: Perkins, D. N., & Salomon, G. (1992). Transfer of learning. In International Encyclopedia of Education (2nd ed.). https://openlab.citytech.cuny.edu/fywpd/files/2020/01/transferoflearning.pdf
- Read: FULL TEXT (via summariser).
- Claim: low-road transfer = triggered routines in similar contexts; high-road = deliberate abstraction. Conditions: varied thorough practice, explicit abstraction, self-monitoring, analogies. Hugging (mimic target) + bridging (prompt abstraction/metacognition). Conceptual framework; no effect sizes.

### S20 Dignath & Büttner 2008 — SRL training
- Citation: Dignath, C., & Büttner, G. (2008). Components of fostering self-regulated learning among students. Metacognition and Learning, 3, 231-264. https://doi.org/10.1007/s11409-008-9029-x
- Read: ABSTRACT ONLY.
- Numbers: 84 studies, 357 effects, mean 0.69; larger in maths than reading/writing; larger when researchers delivered it.
- Meaning: strategy/metacognitive training is effective for school-task performance; says nothing here about transfer to untrained reasoning tests.

### S21 Raviv, Lupyan & Green 2022 — variability
- Citation: Raviv, L., Lupyan, G., & Green, S. C. (2022). How variability shapes learning and generalization. Trends in Cognitive Sciences. https://par.nsf.gov/servlets/purl/10349008
- Read: ~100k of 184k chars; review, no pooled effect sizes.
- Claim: variability may hurt initial learning but typically helps generalization; types = numerosity, heterogeneity, situational diversity, schedule; novices may need low variability early; ~30% of cited studies only measured training performance.

### S22 Thomas — "Learning to learn" encyclopedia entry (Harlow context)
- Citation: Thomas, R. K. Learning to learn (encyclopedia entry, UGA preprint). https://www.psychology.uga.edu/sites/default/files/inline-files/Learning%20to%20learn%20Final%20MS%2029%20May%202019_0.pdf Harlow (1949), Psychological Review 56, 51-65: NOT opened.
- Read: SECONDARY (full entry).
- Numbers: monkeys ~85% trial-2 accuracy after ~400 six-trial problems (Warren 1965); rats ~87% after 60 olfactory problems; learning set transfers across new stimulus pairs within the same task structure, not shown for different problem types here.

### S23 Braun, Mehring & Wolpert 2010 — structure learning in action
- Citation: Braun, D. A., Mehring, C., & Wolpert, D. M. (2010). Structure learning in action. Behavioural Brain Research, 206, 157-165. https://pmc.ncbi.nlm.nih.gov/articles/PMC2778795
- Read: first ~100k of 115k chars (review; stats not reported).
- Claim: random visuomotor ROTATION training sped a later +60° rotation, but random general linear transforms did not; 3D facilitation specific to trained axis. (inference) learning-to-learn is selective to a shared parameterised structure; training on too-loose variation gave no benefit.

---
# MECHANISM-BY-MECHANISM (evidence | conditions | recipe | in-app check | novelty)

## M1. Analogical encoding / case comparison
- Evidence: Alfieri 2013 d≈.50-.60 (S4). Gentner, Loewenstein & Thompson (2003, J. Educ. Psychol. 95, 393-408): NOT opened; known only from search listings of the negotiation paper (comparison of two cases improved later transfer vs. studying separately; numbers not read).
- Conditions: gains largest when comparison seeks commonalities; principle named after comparison; null for adolescents (5 exps), weak for procedural content in science; near > far transfer except maths.
- Recipe: after 2 solved puzzles of the same rule family with different surface (shape/colour/domain), show them side by side and ask "what is the same?"; then reveal the rule name; then 3rd puzzle with new surface. Never show the rule label before the comparison.
- In-app check: random half of users get label-first vs compare-first for new families; outcome = first-try accuracy on a surface-novel item of that family two sessions later.
- Novelty: well-tested in classroom/negotiation; under-tested for puzzle trainers.

## M2. Learning sets / structure learning / variability (schema)
- Evidence: Harlow via S22 (within-structure transfer only); Braun S23 (structure-specific facilitation); Raviv S21 (variability hurts early training, helps generalisation, weakest evidence on adult puzzle tasks).
- Conditions: variation must be along a shared parameterised structure; unstructured variation gave no benefit in Braun; novices overwhelmed by high variability.
- Recipe: organise content as ~8-12 rule "families", each with a generator that varies surface and parameters; early sessions low-variability (1-2 surfaces), later raise heterogeneity; introduce held-out surface/ parameter values for testing only.
- In-app check: learning-set curve = accuracy on first exposure to a NEW instance of a family across the nth family encountered; rising curve = learning-to-learn. Also first-trial accuracy on held-out surfaces.
- Novelty: classic; learning-set curves in human puzzle apps are under-tested.

## M3. Contextual interference / interleaving (schedule)
- Evidence: Brunmair & Richter g=.42 (S1); words g=-.39; spacing within sequence lowers g (.22 vs .73 immediate). Kornell & Bjork d≈.39 (S17). Motor CI SMD .55 lab / .34 applied ns / young .12 (S16).
- Conditions: helps when categories are similar to each other and examples within a category vary; can hurt when material is not about discrimination. Inductive category learning only; general problem-solving not covered by S1.
- Recipe: blocked for the first 2-3 items of a new family (worked example + practice), then interleave families that are CONFUSABLE (share surface features or operations), with the "which rule is this?" step made explicit; do not interleave unrelated families.
- In-app check: within-user crossover: sessions with blocked vs interleaved scheduling of confusable pairs, outcome = delayed rule-identification and solving of new instances; log perceived difficulty too (learners prefer blocking, S17).
- Novelty: moderate evidence for categories; under-tested for abstract-rule puzzles.

## M4. Worked examples / fading / productive failure
- Evidence: worked examples g=.48 maths (S18); PF g=.36 [.20,.51] over instruction-first (S3, secondary); the .87 bias-adjusted figure unverified.
- Conditions: PF fidelity moderates (.37-.58); worked-example advantage is for novices (classic; not verified in my reads); correct examples beat flawed.
- Recipe: expertise-adaptive entry to each new family. Low prior accuracy -> worked example then faded problem (remove last step, then last two). Higher prior accuracy in related families -> short generate-first attempt (2-3 min, no hints, no penalty), then a consolidating contrast of correct solution vs the learner's attempt.
- In-app check: assign new-family entry mode by coin flip within ability bands; compare accuracy on family items 3-8 and time to 80% accuracy; check interaction with prior skill (expertise reversal).
- Novelty: PF for puzzles is under-tested.

## M5. Self-explanation
- Evidence: g=.55 overall, .67 vs no explanation, .35 vs instructional explanation, transfer g=.53 (S5, secondary); heterogeneity I²=65%; time cost unknown. Barbieri found no added value of prompts on top of examples (S18).
- Recipe: after errors and after the first correct solve of a new family, one forced-choice or short-text "why does the rule work/fail here?" prompt, with a menu of candidate principles (cheap to score).
- In-app check: A/B with/without prompts; log added time and subsequent accuracy; check if benefit shrinks with free-text length.
- Novelty: tested; benefit in a game setting under-tested.

## M6. Retrieval and spacing applied to strategies/principles
- Evidence: Carpenter, Pan & Butler 2022 (S: abstract/reference list only; no effect sizes). Pan & Rickard (2018) transfer meta-analysis NOT opened. Limits: testing effect shrinks as material complexity rises (title-level only).
- Recipe: each learned rule/strategy becomes a "card": at expanding intervals, the scheduler asks the learner to recall the rule in own words, then use it on a new instance; spacing across days for families, interleaving across families.
- In-app check: held-back families on fixed vs expanding schedules, test accuracy at 7 and 28 days.
- Novelty: for abstract strategy retention, under-tested.

## M7. Explicit bridging (Feuerstein; Perkins & Salomon) and metacognitive/strategy instruction
- Evidence: P&S is conceptual (S19). Dignath & Büttner mean .69 on school tasks (S20, abstract). Feuerstein Instrumental Enrichment: NOT opened (no effect sizes). Klauer & Phye (2008) inductive-reasoning training meta-analysis: NOT opened; search only.
- Recipe: end-of-set "bridge" screens: (a) state the rule in one sentence, (b) name 2 situations outside puzzles where the same structure would show (user-generated; the app offers a short menu of tagged real-life structures: e.g. "rotation/ cycle", "one-to-one mapping", "exception to a pattern"), (c) a mini real-life scenario item that uses the structure. Also a planning prompt before hard items and a monitoring prompt after.
- In-app check: bridge-prompt on/off by family; outcome = accuracy on the app's "real-life scenario" probe items for that family (note: self-built probes, weak external validity).
- Novelty: under-tested for transfer to real life; main honest bet.

## M8. Adaptive difficulty at ~85% / desirable difficulties
- Evidence: Wilson 2019 (S2): theory for binary gradient-descent learners; ~85% (82% Laplacian, 75% Cauchy noise); no human test in-paper. Desirable-difficulties literature = M3, M5, M6, M4 above.
- Recipe: scheduler targets ~80-90% rolling accuracy per family via item parameters (arity, distractors, nameability length); stay within band for 5+ items before moving up.
- In-app check: randomise the target (70, 85, 95%) and compare learning rate and return rate; model the optimum from data (inference: human optimum may differ since humans are not simple gradient learners and tasks are multi-category).
- Novelty: under-tested in humans.

## M9. Capacity / attention-control basis (Engle, Kane; Halford; POT; mutualism)
- Evidence: S13, S14, S11, S12 above; far-transfer baseline is null (S15). WM-capacity training itself has been the main failed far-transfer program (S15; Melby-Lervåg/ Sala & Gobet 2019 not opened).
- What these theories predict (inference): transfer occurs only to tasks sharing the bottleneck process (relational binding/updating/goal maintenance), and compensation within a domain means near tasks may share more than far ones.
- Recipe: parametric ladder where relational arity (1-4), number of simultaneous distractors, and update demand are scaled separately from rule knowledge; train items with a fixed rule vocabulary but varied arity. Use matched "probe" items with rules known to the user but arity up.
- In-app check: arity-capacity probe (fixed known rule, rising arity) given at weeks 0, 2, 4 with a non-trained comparison; track the arity at which accuracy falls to 70%.
- Novelty: capacity-targeted training = repeatedly weak evidence (S15); arity-ladder-with-rule-knowledge-controlled is under-tested.

## M10. Program-induction / compression accounts and Chollet's definition
- Evidence: S7, S8, S9, S10 (difficulty tracks description length / compression; people use object priors; near-miss errors). Chollet (2019) "On the measure of intelligence", arXiv:1911.01547: NOT opened here (known only by name). H-ARC (S6): adults reach 76% (train) / 64% (eval) in 3 tries; self-correction adds 21-26%.
- Recipe: every puzzle is generated from a short program with a published description length and primitive list; difficulty = length + number of primitives new to the user; add a "describe it in as few words as possible / name the primitive" step; the learner builds a personal "library" of named rules reused in later puzzles. Score efficiency: attempts and time-to-correct-rule per new family (Chollet-like skill-acquisition efficiency), not raw accuracy.
- In-app check: does generator description length predict item solve rate in OUR users (calibrate)? Does first-exposure efficiency on new families improve with experience (M2)?
- Novelty: new/under-tested as a TRAINING (evidence is about difficulty, not transfer).

## Honest-transfer harness (cross-cutting)
- Because far transfer is the default null (S15), keep held-out families and a non-puzzle probe set permanently out of training; compare with a waitlist/active-control variant if the community allows (inference).

