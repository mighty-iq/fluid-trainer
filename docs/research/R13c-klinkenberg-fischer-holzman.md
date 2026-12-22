# R13c — Klinkenberg (2011), Fischer (1973), Holzman (1983): full-text notes

Notes compiled 2026-12-18 (UTC). All wording is my own paraphrase. Items marked "(inference)" are mine, not the authors'.

---

## Part 1. Klinkenberg, Straatemeier & van der Maas (2011)

Klinkenberg, S., Straatemeier, M., & van der Maas, H. L. J. (2011). Computer adaptive practice of Maths ability using a new item response model for on the fly ability and difficulty estimation. *Computers & Education, 57*, 1813–1824.

Read level: FULL TEXT (owner-supplied copy)

Not read reliably: nothing essential. Equations 1–9 were checked on the page image (the text layer was garbled for them). Figures 3 and 8 were read only approximately from the plots (values below marked "≈"). Figs 5, 6, 7, 9–13 were not extracted number by number. Equation 10 (transformed rating) was read from garbled text only, so its exact form is a reading, not verified on the image. The scoring rule itself comes from an unpublished (at the time) manuscript by Maris & van der Maas; this paper gives the rule but not its derivation.

### 1.1 Setting
- Maths Garden: a web game for practice plus monitoring of arithmetic (four domains: addition, subtraction, multiplication, division). Item counts per domain: 738, 723, 659, 664.
- Each item: a question with six answer options (chosen to be informative distractors), a coin bag, a "?" button (don't know), a stop sign, and a shrinking coin bar. A session = 15 items, then the player returns to the garden.

### 1.2 Scoring rule (HSHS = "high speed, high stakes")
- Symbols: x_ij = 1 if correct, 0 if wrong; t_ij = response time; d_i = time limit (20 s in the game); a_i = discrimination constant.
- Eq. 6: S_ij = (2·x_ij − 1) · (a_i·d_i − a_i·t_ij).
  - Correct: score = a_i × (time left). Wrong: same magnitude, negative. So a fast wrong answer is penalised most; a slow wrong answer costs little; at the limit the score is 0.
  - In the game: 20 coins at stake, one coin disappears per second; the remaining coins are added if right, subtracted if wrong. Time-out or "?" = 0 coins won or lost (and, in the paper's description, this is simply "nothing happens").
  - They set a_i = 1/d_i, so S runs from −1 to +1 (S = ±(1 − t/d)). (My restatement of the effect of a_i·d_i = 1.)
- Eq. 7 (expected score, from the Maris–van der Maas model): E(S_ij) = a_i d_i · [ (e^{2 a_i d_i (θ_j − β_i)} + 1) / (e^{2 a_i d_i (θ_j − β_i)} − 1) ] − 1 / (θ_j − β_i).
  - With a_i d_i = 1 this is coth(θ−β) − 1/(θ−β) (inference: simplification is mine). Zero at θ=β (limit), approaches +1 for very easy items.
  - The authors say that with a_i = 1/d_i the effective discrimination equals that of a 1PL model.
- Plain-accuracy variant used in simulation ("Elo + 1PL"): the usual logistic expectation with outcome 0/1 (the paper does not print this formula; it just says accuracy-only data with the 1PL model).

### 1.3 Rating update and K factor
- Eq. 1–2 (chess Elo, background): new rating = old + K × (result − expected result); expected result = 1 / (1 + 10^(rating difference / 400)). As printed, the exponent has the player's own rating first (θ_j − θ_k) with no minus sign, which would make a stronger player's expected score fall; this looks like a typo in the printed formula (inference). The CAP model itself works on the natural-logit scale (Eq. 7–8), not the 400-point scale.
- Eq. 3: player: θ_j ← θ_j + K_j (S_ij − E(S_ij)); item: β_i ← β_i + K_i (E(S_ij) − S_ij). Both updated after every response.
- Eq. 4: K_j = K · (1 + K₊·U_j − K₋·U_i); K_i = K · (1 + K₊·U_i − K₋·U_j).
  - K = 0.0075 (value with no uncertainty), K₊ = 4, K₋ = 0.5. "Determined through extensive simulations" (no details given).
  - Meaning: a player's own uncertainty raises that party's step size by up to 5× (1 + 4); the opponent's uncertainty lowers it by up to a half-factor-unit (so a certain player facing a totally uncertain item moves least: K·(1 − 0.5) = 0.5K).
  - Range: with U's in [0,1], K_j between 0.5K and 5K (my arithmetic).
- Eq. 5 (uncertainty), same for players and items: Û = U − 1/40 + D/30, with 0 ≤ U ≤ 1; start U = 1.
  - Per administration it drops by 1/40 (so 0 after 40 plays). D = days of not playing; each day adds 1/30 (so 1 after 30 days away). (Reading: D counts days since last play — the paper says "30 days D of not playing"; whether D is cumulative or incremental when applied is not spelled out. (inference))
- Scale check (inference): K = 0.0075 with scores in [−1, +1] gives a very small step per item (at most about 0.04 logit for a fully uncertain player), while the plotted ratings span roughly −5 to +10. I could not reconcile this from the paper (the scale of S, or a different effective K, may differ in the live system); so the constants must not be copied without a simulation on our own scale.
- Starting values: player and item start at U = 1. Initial item ratings were set from an analysis of the Dutch school maths material (not random). The starting player rating is not stated in the paper.
- Drift: Elo ratings inflate/deflate; here young players enter low and leave high, causing downward drift in items. Authors say it doesn't break the system because players and items drift together, but ratings are not comparable over time, so they show users a transformed score (Eq. 10: mean of logistic probabilities of success across all items of the domain, with a scale-and-shift pair a, b; read from garbled text).

### 1.4 Item selection
- Target mean success probability about .75. (In the first few months it was set to .70.)
- Eq. 8: target item difficulty β_t = θ̂_j + ln(P / (1 − P)); P is drawn at random from a normal with mean .75, SD .1, restricted to .5 < P < 1. The item with the smallest |β_i − β_t| is given.
  - So there is no menu of chosen "difficulty levels": the only levels are this random draw around .75. A player-selected level is not part of the paper (contradicts the brief's question 2).
  - Note the target is computed on the logit scale for accuracy (1PL); the expected-score model (Eq. 7) has a different success probability for the same θ−β gap (inference — the paper does not discuss this).
- Repeats: an item can return only after 20 other items.
- Opening of a play history in simulation: first item with −0.5 < β < 0.5.

### 1.5 Game elements
- Coins (reward amount depends mostly on how often you play, not on ability, since success is ~equal for all — authors' own footnote). Flowers grow with progress; flower beds wither if the player does not play, and a new 15-item session undoes the withering. Prize cabinet where coins buy virtual prizes. Time bar visible; "?" button explicitly taught in the pilot (teachers explained the scoring and the "?" button). The scoring rule was not explained on the website itself.
- Access to addition/subtraction for the youngest grades was made dependent on proficiency, because early free access caused heavy "?" use.

### 1.6 Data
- Aug 2008 – early June 2009 (≈10 months). 35 schools, 8 remedial teachers, 32 families; N = 3648 active players, plus 334 kindergarten children; >3.5 million answered items. 33.2% of problems were solved outside school hours. Grade counts (kindergarten 103/231 for the two ages, then grades 1–6: 529, 681, 526, 513, 574, 416; secondary 75).
- Play frequency vs ability: tiny correlations (addition .15, subtraction .12, multiplication .05, division .09), among children with ≥15 items. Authors read this as weaker players being as motivated. (A correlation of play frequency with rating is not a direct motivation test; inference.)
- "?" use about 7.3% of responses.
- Proportion correct per grade and domain mostly .6–.8; lowest for multiplication/division (so the .75 target was missed in some groups).

### 1.7 Measurement precision (simulation only)
- 300 items with β ~ N(0,1); 4000 abilities ~ N(0,1); 40 items per simulated person; random starting rating; compared with the published standard-CAT results (Eggen & Verschoor 2006, WML estimator).
- Reading from Fig. 3 (≈): at target .75 the SE (SD of estimate − true) is about .38 for Elo+HSHS, about .41–.42 for the standard CAT, and about .43 for Elo+1PL (accuracy only); theoretical 1PL minimum about .365. Elo+HSHS SE exceeds standard CAT below about .69 target and is lower above it; above about .78 it even falls below the 1PL information bound (because RT adds information). Bias: Elo+HSHS had the smallest negative bias at high targets; Elo+1PL the worst.
- Important: the response times in the simulation must have been generated by the HSHS model, so the advantage is shown only if real response times follow that model. The paper says nothing about real RT fit. (inference)
- With accuracy-only Elo, success targets above .7 clearly lose precision (matches Eggen & Verschoor); the paper's own remedy is to add RT.

### 1.8 Validity and reliability
- Convergent validity vs national CITO maths scale: r = .78–.84 across the four domains (N = 964 with CITO scores; fig: addition .83, multiplication .80, subtraction .84, division .78). Two CITO scores one half-year apart correlate .95.
- Grade effect on rating: ω² = .78 (addition), .74 (subtraction), .62 (multiplication), .53 (division); all grades differ except grades 5 and 6.
- Correlations between domains: .67–.88.
- Mirrored items (7+4 vs 4+7; 2×4 vs 4×2): difficulty correlation .88 (addition, 48 pairs) and .98 (multiplication, 81 pairs). Discrimination (a) estimated by logistic regression on rating differences: mirrored-item correlations .74 and .71.
- Stability: initial (hand-set) item ratings correlate .85 with ratings 40 weeks later; established week-44 ratings stay above .95 over the next 32 weeks. Authors state difficulties converge in about eight playing weeks.
- Item reuse: no learning effect for repeated items (N = 478 pairs, after removing 90 pairs >30 min apart): no effect of number of items or time between presentations (R² < .001, p = .53 and .93). Authors warn this may differ in other domains.

### 1.9 Diagnosis and difficulty
- Typical error types per child (zero errors, borrowing errors, etc.) vs grade; progress charts; single-item trajectories with RT.
- Difficulty insights: ×10/×100 items among the 10% easiest; nn:n divisions very easy; 8+6, 5000+5 and 50+60 nearly equally hard. A companion paper (submitted) reports that combined item effects (problem size, ties, the 5 effect) explained 90% of difficulty variance in simple multiplications — cited only, no details here.

### 1.10 Problems and limits (authors)
- Fit statistics for the HSHS model were "still in development" and not reported; they relied on checking assumptions, reliability and validity instead. Fit in CAT is hard (sparse person × item matrix).
- Drift/inflation of Elo ratings; ratings not comparable over time.
- Convergence speed set by simulation; better to base uncertainty on aberrant responses.
- Unidimensionality is surely violated to some degree; robustness of the algorithm not examined.
- Individual differences in how children respond to the HSHS rule were not analysed.
- No analysis of speed–accuracy trade-off on real data; no analysis of effects of target success on motivation or learning (only a description that success was .6–.8). No comparison group; no learning-outcome evidence.
- Population: Dutch primary school children, arithmetic with six-option multiple choice; no adult or reasoning-puzzle data.

---

## Part 2. Fischer (1973)

Fischer, G. H. (1973). The linear logistic test model as an instrument in educational research. *Acta Psychologica, 37*, 359–374.

Read level: FULL TEXT (owner-supplied copy)

Not read reliably / caveats: the OCR text layer was garbled for formulas, so I checked the key equations (5)–(14) and Tables 2 and 3 and Fig. 1 on page images. Eq. 3 (the weighted least-squares criterion of the earlier Scheiblechner approach) and the second-derivative matrix, Eq. 15 (asymptotic covariances), were not reproduced exactly; I only describe them in words. The Table 1 item formulas were not transcribed (only the count and the type are used). The paper does not print its own iteration scheme; it points to technical reports.

### 2.1 The model
- Starting point: Rasch model for right/wrong items. P(subject v solves item i) = exp(ξ_v − σ_i) / (1 + exp(ξ_v − σ_i)); ξ = ln θ (ability), σ_i = −ln ε_i (difficulty), with θ and ε ratio-scale ability and easiness.
- Linear constraint on the item parameters (the "linear logistic model", Eq. 6): ln ε_i = −σ_i = Σ_j f_ij · η_j + c. Here f_ij is the known weight of basic operation j in item i (from the researcher's hypothesis; it may be a 0/1 indicator or a count), η_j is the easiness of operation j (so a negative η means the operation makes items harder), c is a normalisation constant. F is the k × m weight matrix of the k items.
- Predecessors: Suppes et al. (1968) regressed the observed logit of proportion correct on features (largest number, number of operations etc.), by plain least squares; Scheiblechner (1972) put the logic-operation weights into a subject-level Rasch model, estimated item difficulties first and then regressed them by weighted least squares (weights = information); his correlation of 0.93 between estimated and rebuilt difficulties used only three operations. Fischer calls such regressions approximations.

### 2.2 Assumptions, identifiability, estimation, fit
- Assumptions: the Rasch model holds for the item set (one ability dimension, equal discrimination, no guessing, local independence); each item's difficulty is fully determined by the operations it contains (apart from a constant); operations combine additively on the logit scale; the weights F are correct and the same for every pupil (everyone uses the same solution route — he later admits this was violated).
- Identifiability: F must have m < k columns and rank m (full column rank); the constant c can be set to 0 for estimation because the conditional likelihood is unchanged by rescaling all item parameters (and then it is fixed by a normalisation such as zero-sum of difficulties). (Inference: a column of F that is a linear combination of others, e.g. an operation present in every item, cannot be separated from c.)
- Estimation: conditional maximum likelihood (CML): given each person's raw score, the likelihood of the response matrix does not depend on ability. Eq. 5: L = [number of score matrices with the given marginals] × Π_i ε_i^(a_0i) / Π_r γ_r^(n_r), where a_0i = number of subjects who solved item i, n_r = number of subjects with raw score r, γ_r = elementary symmetric function of order r of the ε's. Substituting Eq. 6 gives Eq. 7: the data enter only through s_j = Σ_i a_0i·f_ij, which are minimal sufficient statistics for the η_j (Eq. 8–9: the probability of s is proportional to the likelihood).
- Estimating equations (Eq. 12): for every operation α: Σ_i f_iα · [ a_0i − ε_i · Σ_r n_r · γ_{r−1}^(i) / γ_r ] = 0, where γ_{r−1}^(i) omits item i. Solved numerically (gradient method; Fortran programme in a technical report). Recursions (Eq. 13–14) for the symmetric functions: γ_r = (1/r) Σ_i ε_i γ_{r−1}^(i) and γ_r^(i) = γ_r − ε_i γ_{r−1}^(i). Asymptotic covariances of the estimates come from the inverse of the matrix of second derivatives.
- Fit: a conditional likelihood-ratio test of the LLTM against the unrestricted Rasch model (Andersen's approach); the LLTM is nested in the Rasch model. The paper also used Rasch's graphical model control for the Rasch part. He warns that a correlation between rebuilt and free difficulties should not be significance-tested (it depends on the number of items), and says the real test of usefulness would be to predict new items and check them in a new sample (cross-validation), not done.

### 2.3 Application
- Items: 36 first-derivative problems on explicit functions (differentiation, written answer; only correctness judged, simplification not required); 7 removed because pupils solved them in different ways or knew them by heart (e.g. sin x / cos x), leaving 29.
- Sample: 287 pupils, 11th grade of Austrian academic secondary schools (AHS), Vienna. Small; classes had been taught differently and at different stages (some had just met a rule, others had practised for long). Sample size also made the Rasch graphical check weak, but the author judged the Rasch fit adequate.
- Eight operations were hypothesised: (1) differentiating a polynomial, (2) product rule, (3) quotient rule, (4) compound (chain) functions, (5) sin x, (6) cos x, (7) exp x, (8) ln x.
- Key modelling result (first attempt): a weight matrix that counted how often a rule is applied (a polynomial with five terms = five uses of the power rule; a square root as the same rule) gave nonsense, including negative difficulty for some operations. Reason: pupils who can differentiate polynomials do it correctly regardless of length. Second attempt: F contains only 0/1 for "the operation is present in the item", independent of order and number of occurrences. With that, all operations had positive difficulty except two that were not significantly different from 0.
- Table 3 operation easiness estimates η_j (SE about .03–.044): polynomial −0.199; product rule 0.061; quotient rule −0.290; compound functions −1.750 (hardest by far); sin x −0.626; cos x −0.759; exp x 0.020; ln x −0.388. Product rule and exp were ≈0 (explained as: exp only needs copying, plus the inner derivative which is carried by the compound-function operation; product rule perhaps over-practised — author admits this explanation is not fully satisfying). Correlations between the estimates' sampling errors are also tabulated; the largest in size is −0.85 (polynomial with compound functions) and −0.68 (polynomial with quotient rule), so those operations are partly confounded in this item set.
- Item difficulty fit: freely estimated Rasch σ_i vs. rebuilt σ_i* correlate 0.87 across 29 items (vs 0.93 in Scheiblechner with 3 operations). Likelihood-ratio test of the restricted vs the free model: χ² = 158, df = 28, "extremely significant" → the 8-operation model explains the difficulty only approximately (a discrepancy: for 29 free item parameters and 8 operation parameters I would expect df of 20; the paper prints 28 and I did not resolve it (inference: probable typo or different counting)). Biggest gaps in Table 2 (free σ vs rebuilt σ*): item 9 (1.80 vs 0.91), item 11 (1.19 vs 0.77), item 14 (−0.85 vs −0.16), item 27 (0.35 vs 0.91), item 17 (0.80 vs 0.25) and item 29 (0.91 vs 1.53; rebuilt harder than observed). Item 2 and 23 match closely.
- Count mismatch to remember: the abstract and discussion say "seven" operations; the tables show eight (two of them ≈0). (Inference: the "seven" is probably a slip or counts nonzero operations differently; I use eight.)
- The hardest rebuilt item (29, σ* = 1.53) holds polynomial, quotient, compound, sin and cos together (from Table 2); more distinct operations → harder.

### 2.4 Educational-research use and cautions
- Intended use: in subject areas where each task is solved by a limited, well-defined set of rules or operations (maths, mechanics are named); test which steps are psychological units (e.g. a whole polynomial differentiation behaves as one step); use operation parameters to design learning steps and curricula (Atkinson & Paulson's call for quantitative difficulty parameters). It is also described as suitable for experimental psychology with factors (Cox).
- Measuring change/instruction: only a recommendation, no data. Repeat the analysis several times in a school year to follow learning, to test how training changes the operation parameters, and to see whether the item set stays Rasch-homogeneous over the course of learning. (The paper has no group comparison, no class comparison and no transfer analysis. Differences between classes appear only as a nuisance: unequal teaching and unequal progress weakened the results.)
- Cautions: (1) the hypothesis matrix is a theory of the solution path; choices (count vs presence; polynomial as one step or n steps) change results, and mathematical rules need not be psychological operations; (2) different solution routes in different classes violate a single F; the matrix could not be adapted per pupil; (3) small sample; (4) the LR test rejects, so the model is approximate; (5) no cross-validation on new items; (6) areas without defined rules or clear right/wrong are out of reach for now; (7) the model does not claim to give a final account of the solving process.

---

## Part 3. Holzman, Pellegrino & Glaser (1983)

Holzman, T. G., Pellegrino, J. W., & Glaser, R. (1983). Cognitive variables in series completion. *Journal of Educational Psychology, 75*(4), 603–618.

Read level: FULL TEXT (owner-supplied copy)

Not read reliably: nothing essential. Tables 1, 3, 4, 5 and Fig. 2 were checked on page images. Fig. 2 and Fig. 3 percentages are approximate readings from the plots (marked ≈); Fig. 3 (category of relation) was only described via text. Item-by-item counts of each feature (how many items per cell) are not given in the paper beyond a few figures (48 items with period 2–3; only 4 items with high magnitude in that subset; hierarchical items only at period length one). The abstract's "more than 10%" of variance is inconsistent with the text (70–78%); I treat it as a misprint.

### 3.1 Tasks and item features
- Task: complete a number series by typing the next number; the whole string appears at once; 45-second limit per item (matched to about 30 s per item on the standardized test); latency recorded.
- 100 series made (10 practice, 90 analysed). Random order, but every third item was easy (at most one placekeeper; identity, addition or subtraction only) to avoid long runs of hard items.
- Nine features manipulated or coded:
  a) Working-memory placekeepers (WMP): number of distinct memory locations (M1, M2, M3 and N-type for a changing step) needed to write and run the rule: 0, 1, 2 or 3. Example: a constant series (64 64 64 …) = 0; a constant step (3 7 11 15 …, +4) = 1; a step that changes hierarchically (36 34 30 22 …, subtract an amount that doubles) = 2 (one for the running value, one for the step); a three-register cycle (72 43 90 71 47 85 70 51 80: −1, +4, −5 across three interleaved tracks) = 3.
  b) Period length: how many elements before the relation cycle repeats: 1, 2 or 3. (3 7 11 … = 1; 12 12 13 13 14 14 = 2.)
  c) Pattern description length (PDL): count of all characters in a formal notation of the rule (brackets, commas, subscripts, operators…). Range 3–31. Table 1 examples: [64] = 4; [M1, +4(M1)] = 11; [M1, −N1(M1), ×2(N1)] = 19; the 3-track example = 31. (PDL, period length and WMP are correlated at average r ≈ .65.)
  d) Periodicity-discovery approach (period 2 or 3 only): "adjacent" (the cycle shows itself as regular breaks in the relation between neighbouring items, e.g. 12 12 13 13 14 14) versus "nonadjacent" (the relation only shows up at a fixed gap, e.g. 45 36 44 36 43 36, where −1 or identity repeats every second element). Coded 1 if the item forces the nonadjacent approach.
  e) Relational complexity: simple vs hierarchical (an operation whose size is itself changed by another operation, e.g. subtrahend doubling). Hierarchical items exist only with period length 1 and two placekeepers.
  f) Category of operation: addition, subtraction, multiplication, division (and identity). Coded as dummies against identity. For hierarchical items the category is that of the operation that changes the step (the paper says the relation needed to produce the blank decides it for periods 2–3).
  g) Magnitude of the operation: addends/subtrahends 1–4 = low, 5–8 = high; multiplier/divisor 2 = low, 3 = high. (Series with ×/÷ restricted to 2 and 3 so the numbers stay small.)
  h) String length shown: 3 to 12 numbers.
  i) Directional conflict: the component relations push in opposite directions (e.g. 2 1 6 5 10 9 14 …, up then down) versus all in one direction (2 3 7 8 12 13 17).
- Pretests: all grade levels of the Cognitive Abilities Test (CAT) number-series subtest, group-administered, with the manual's time limits; a 32-item arithmetic computation test built to contain every operation used in the series (adults also got exponentiation items); WAIS backward digit span, individually, twice on separate days, averaged.

### 3.2 Samples
- 54 people: 18 university undergraduates (4 men, 14 women); 36 children of grades 4–5 in two private schools, in two groups of 18: high IQ (mean 144.78, range 130–158 on Stanford-Binet; 10 boys, 8 girls) and average IQ (Otis-Lennon mean 96.17, range 86–103; 11 boys, 7 girls; none diagnosed as learning-disabled). Children were the 18 highest and the 18 lowest IQ pupils available in different schools (so groups differ in school as well as IQ). Adults were almost at ceiling on the computation pretest.
- Means (Table 2): CAT number series .63 (average-IQ), .76 (high-IQ), .98 (adults); experimental series .49, .58, .85; backward digit span 3.97, 4.53, 6.11. The experimental set was 13–18 points harder than the CAT. Correlation of the experimental score with CAT: .51, .78, and .43 (adults, range-restricted).

### 3.3 Results
- Item-level accuracy and mean latency per item correlate −.81 (average IQ), −.84 (high IQ), −.92 (adults); the authors therefore analysed accuracy only. Item accuracy ranged from 0 to 1 for children and .22 to 1 for adults; mean latency per item 1.2–33 s.
- Regression of the proportion correct on features, 90 items, one analysis per group. Variance explained: 77.6% (average-IQ), 76.4% (high-IQ), 70.4% (adults), with 10 predictors. Standardized coefficients (Table 3) for the 90-item analysis (average-IQ / high-IQ / adults):
  - Working-memory placekeepers: −.67 / −.89 / −.89 (B = −.28 / −.32 / −.19 in proportion correct per extra placekeeper); the only significant process variable in all three groups.
  - Period length: .04 / .13 / .16, pattern description length: .05 / .13 / −.09, string length: −.01 / −.10 / −.18, directional conflict: .03 / −.01 / .14 — none significant. Taking out period length and PDL leaves variance explained at 77.4 / 75.2 / 69.9%; taking out placekeepers drops it to 71.4 / 65.9 / 59.9%. So the other two are largely subsumed by placekeepers (they correlate with it).
  - Complexity (hierarchical = 1): −.17 / .01 / .16; significant only for average-IQ children (p < .05).
  - Operation category vs identity (β; avg / high / adults): addition +.17 / +.16 / +.27; subtraction +.18 / +.31 / +.32; multiplication −.43 / −.40 / −.14; division −.17 / −.18 / −.20. Significance: all four significant for children; for adults the multiplication contrast was not significant. (Coefficients are relative to identity items, which are the very easiest.)
- Regression for the 48 period-2/3 items (Table 4); variance explained 82.5 / 84.9 / 74.7%. Standardized coefficients (avg / high / adults): placekeepers −.33 / −.45 / −.60; nonadjacent discovery −.35 / −.36 / −.24 (all significant; B = −.25, −.23, −.10); magnitude (high = 1) −.20 / −.12 / −.05 (significant for average-IQ only); directional conflict not significant; string length significant only for adults (−.25; post hoc explanation: strings longer than the usual span of 7–8); category pattern as before (multiplication −.50 / −.39 / −.10, division −.28 / −.22 / −.22).
- ANOVA (arcsine-transformed proportions; item cells with ≥ 6 items): adults > children F(1,51) = 73.29, p < .001; high-IQ > average-IQ children F(1,51) = 4.93, p < .05.
  - Placekeepers (≈ % correct, read from Fig. 2): average-IQ children ≈ 95, 63, 23, 12 at 0, 1, 2, 3 placekeepers; high-IQ ≈ 94, 71, 38, 19; adults ≈ 97, 90, 78, 48 (text says "about 50%" at 3). Adults fall off later than children (the "breaking point" for adults is three placekeepers; for children two). No interaction between placekeepers and IQ among children: the capacity difference tracks age, not IQ (in this range).
  - Digit span (Table 5, all 54 subjects): simple correlation with accuracy at 0, 1, 2, 3 placekeepers = .21, .54, .66, .57. With the 0-placekeeper level partialled out: .55, .67, .56 (levels 1–3); with levels 0–1 partialled: .45 (2 WMP) and .29 (3 WMP); with 0–2 partialled: .06 (3 WMP, ns). Children only: simple .16, .23, .34, .24; partial 0: .29, .42, .28; partial 0–1: .32, .17; partial 0–2: .02. Within each group (n = 18) the simple correlations were tiny (.04, .08, .16, .16), so much of the digit-span link is between groups (inference: age-confounded).
  - Hierarchical vs simple relations (two-placekeeper items): children .27 vs .44 correct; adults .85 vs .83 (no cost, slightly easier). Average-IQ children .16 vs .41; high-IQ children .38 vs .47.
  - Adjacent vs nonadjacent periodicity: .84 vs .59 overall; children .78 vs .48; adults .95 vs .81; no IQ interaction.
  - Category: addition and subtraction easier than multiplication and division, more so for children and less so for high-IQ children; multiplication harder than division overall (F(1,1887) = 39.18) but less so for adults. Average-IQ children did better on addition, high-IQ on subtraction (unexpected, p < .05).
  - Magnitude: low .81 vs high .61 overall; children .74 vs .46; adults .96 vs .90; no IQ interaction. Also shown on one-placekeeper, period-1 items (balanced 2 low and 2 high per operation): all groups find high magnitude harder.
  - Computation pretest correlates .43 (p < .01) with children's experimental series score and the same with their CAT score.
- Error types: the paper analyses only correct/incorrect and latency, not the content of wrong answers (contradicts the brief's question about error types; there is none).

### 3.4 Process model and individual differences
- Four-phase solution model from Simon & Kotovsky (letter series): (1) detect relations between elements, (2) discover periodicity (adjacent versus nonadjacent), (3) complete the pattern description (find the relation for every position in the period), (4) extrapolate (find the position of the blank, take that part of the rule, compute). The authors extended it with arithmetic operation category, magnitude and hierarchical relations because number series have more kinds of relation than the identity/next/previous-letter set.
- Rule maintenance uses working-memory "placekeepers". They locate the main source of difficulty in the amount of information to be coordinated while assembling and applying the rule; this separates adults from children (age), not high-IQ from average-IQ children.
- Individual/group differences located in: (a) working-memory coordination capacity (age-related; may partly reflect better access to number knowledge, they caution, citing Chi); (b) ability to assemble unfamiliar, "unentrenched" higher-order relations such as an operation on an operation (separates average from high-IQ children; adults unaffected); (c) arithmetic content knowledge (category and magnitude), larger for children, more for average-IQ children; (d) adjacent-vs-nonadjacent periodicity detection (all groups, more in children). Adults' scores reflect reasoning more purely because content knowledge is nearly automatic for them; for children the test mixes reasoning and computation skill.
- Instruction/training: not studied. The authors only say it is an open question whether these differences respond to direct or indirect instruction, and they call for research on how teachable the assembly of novel relations is.
- Limits stated or visible: ceiling for adults on easy items makes age interactions partly artifacts (checked once without the zero-placekeeper items; interaction remained); string-length effect post hoc; adjacent vs nonadjacent is inferred from item structure (a solver may use either); the effect of magnitude in the 48-item subset rests on only four high-magnitude items; IQ measured with different tests in different schools; 18 per group.

---

## Design consequences

Everything in this section that is not a direct statement of a paper is my inference. "Paper" facts are cited by name.

### (a) Rating updates, K schedule, cold start, target success

**Untimed default (binary outcome).**
- Use the Elo form from Klinkenberg's Eq. 3 with a plain 0/1 outcome and a logistic expectation: p = 1 / (1 + exp(−(θ − β))); player: θ ← θ + K_p·(x − p); template/item: β ← β − K_i·(x − p) (equivalent to Eq. 3 with the sign convention of difficulty). Natural-logit scale; a ".75 target" is a gap of θ − β = ln 3 ≈ 1.10 logits.
- K with uncertainty: adopt the structure of Eq. 4 and Eq. 5 (own uncertainty raises K, the other party's uncertainty lowers it; uncertainty falls with plays and rises with time away): K_p = K0·(1 + 4·U_p − 0.5·U_i), K_i = K0·(1 + 4·U_i − 0.5·U_p), U ← clamp(U − 1/40 + D/30, 0, 1). The relative multipliers (a factor of 10 between the highest and lowest K) are the transferable part. The paper's absolute K0 = 0.0075 is not: it was tuned for a different score (HSHS score in [−1, 1]) and its size looks too small to move a logit-scale rating quickly (see the scale check in Part 1). Set K0 for our own scale by simulation (target: a new player's rating within about 0.5 logit of truth after roughly 20–40 items, a settled player's rating not wobbling by more than about 0.1–0.2 logit per item). These targets are mine, not the paper's.
- The "30 days away → full uncertainty" and "40 plays → zero uncertainty" constants came from simulations in a Dutch school setting with weekly play; for a free trainer with irregular play, keep them as defaults but expose them to tuning. Floor U at a small positive value rather than 0 (inference), because Klinkenberg reports Elo drift and inflation, and a K of exactly zero-uncertainty leaves no way to follow learning.
- Keep ratings only relative (as Klinkenberg does): show users a transformed, domain-referenced score (Eq. 10: mean predicted success over the item bank), not raw rating points, because drift makes raw points non-comparable over time. Never use raw Elo points for before/after change claims (see c).

**Timed mode.**
- Only here use Klinkenberg's HSHS rule: S = (2x − 1)(1 − t/d) with a_i = 1/d_i, E(S) = coth(θ − β) − 1/(θ − β), same update equations. Keep a separate rating track for timed play (inference): the score scale differs (a fast right answer earns near +1, a fast wrong answer near −1), so a timed θ is not the untimed θ. The paper's evidence for HSHS rests on a simulation in which (presumably) the response times were generated from the HSHS model itself, plus 3648 children's data that were not used to test speed–accuracy; no empirical fit statistics were reported. So label timed mode as experimental and log t for later fit checks.
- State the rule to the player in plain words before timed play. In the paper the rule was explained by teachers in the pilot, not on the site. Rules that punish fast wrong answers change behaviour (more thought, fewer guesses by design), so a visible clock and a skip option should be part of the timed mode only.
- Skip / "I don't know": Klinkenberg's "?" gives zero coins and was used for 7.3% of answers; the paper does not say whether S = 0 entered the Elo update (if it did, the update is S − E(S) = −E(S): a mild penalty). Decide explicitly: for an untimed puzzle trainer, I suggest counting a skip as an error with a reduced K (or as "no information") and showing the answer; avoid making skip free for hard items if rating is to be informative (inference).

**Cold start.**
- New player: U = 1, θ start from a short onboarding of 5–8 items spanning the range (the paper does not give a starting player rating; the simulation used a random start). Use a higher K for the first plays by the uncertainty rule above.
- New item template: U = 1 and an initial β from the feature model (c, d) rather than a constant. Klinkenberg's initial item ratings, set from analysis of school materials, still correlated .85 with ratings 40 weeks later, and well-established ratings correlated above .95 over 32 weeks: so good priors matter, and about eight weeks of play at his volume (about 1,250 responses per item on average, my calculation from 3.5 million responses over about 2,800 items) were needed for convergence. For us, volume per template will be far lower, so rate at the template level (not instance level) and treat instance features as fixed offsets from the feature model (inference).
- Re-use: Klinkenberg required 20 other items before a repeat and found no repeat-learning effect in arithmetic facts (N = 478 pairs). For puzzles with a re-learnable rule that need not hold; keep a minimum gap and test it on our own data (inference).

**Target success level.**
- Klinkenberg: not a menu. Each item gets a target P drawn from a normal with mean .75 and SD .1 (restricted to .5 < P < 1), β_t = θ̂ + ln(P/(1−P)), nearest item chosen; in the first months the mean was .70. Observed proportion correct was .6–.8, lower for multiplication and division. There is no evidence in this paper on how different targets affect motivation or learning; the choice of .75 was by assumption (children find ~50% discouraging), and the precision penalty of high targets is real for accuracy-only data (Eggen & Verschoor, cited; Klinkenberg's own Elo+1PL result at .75 was the worst SE of the three methods).
- Offer: default ≈ .75 (mean of the jittered draw), plus optional lighter (≈ .85) and "stretch" (≈ .60–.65) levels as our own design choices, clearly labelled as untested here. Use the same random jitter (SD .1) so players see variety. Probes are separate and non-adaptive (see c).

### (b) Whether and how to use response time

- In the untimed default: record RT, do not feed it into θ or β. Reasons: (1) HSHS was built for a time limit with a visible shrinking bar; without a limit the score has no meaning, and a "reward for speed" would undermine the stated no-pressure design; (2) the paper's precision gain is shown only by simulation; (3) in Holzman's data (45-s limit) item latency and item accuracy correlated −.81 to −.92 across items, so RT adds little beyond accuracy for ranking items (inference: this is item-level, not person-level).
- Use RT only as a side signal: flag very fast errors as possible guesses and very long times as strategy or interruption (inference); show nothing to the player.
- In timed mode: HSHS as above, with d fixed per template (set from the template's median solution time, inference), and keep a second, accuracy-only rating computed from the same responses so we can see whether the timed rating adds information.

### (c) Feature-based difficulty model: validity, fit checks, change measurement

**When a linear logistic test model (LLTM) is valid (Fischer).**
1. The items fit a Rasch model (equal discrimination, one dimension, local independence, no guessing). Klinkenberg's a-parameters (discrimination) varied and were only moderately reproducible across mirrored items (r = .74 and .71), so unit discrimination is an approximation; six-option items also admit guessing. Check discrimination per template.
2. The weight matrix F states what the item requires. A column must reflect a psychological unit, not just a formal rule. Fischer's first F (counting rule applications) failed; his second (0/1: operation present or absent, repeated use not adding difficulty) worked.
3. Everyone uses the same solution route. Fischer's classes taught different methods and the matrix could not follow; Holzman's nonadjacent/adjacent coding had the same issue (a solver may always use the nonadjacent route).
4. F has full column rank, with fewer columns than items, and contains items that vary the features independently (Holzman's features are correlated at about .65, and period length and PDL vanished once placekeepers were in, so they cannot be told apart from each other in that design).
5. Enough responses; Fischer's 287 pupils was judged too few.

**How to check fit.**
- Compare the LLTM to the free-difficulty model (Rasch/Elo template ratings) by (i) the correlation between freely estimated and feature-rebuilt difficulties (Fischer: .87 with 8 operations; Scheiblechner .93 with 3), (ii) the conditional likelihood-ratio test of the restricted vs the free model (Fischer: χ² = 158, df printed as 28; rejected, so the model was "approximately" right), and (iii) the item-level residuals (which items are harder/easier than the rebuilt value, e.g. Fischer's items 9, 11, 14, 27 and 29). Our adaptive Elo data do not give a clean conditional-likelihood test (the item-by-person matrix is sparse and selection-dependent; Klinkenberg also reports no fit statistics for adaptive data), so run the formal LLTM test on fixed-form probe data or a randomised calibration block (inference).
- Cross-validate: predict the difficulty of held-out templates and check in a new sample. Fischer did not (he said it remained to be done). Klinkenberg's companion (cited, not read) reports 90% of variance in multiplication difficulty explained by combined item effects, but I have not seen it.
- Use stability of ratings over time and mirror-item agreement (Klinkenberg: r = .88 and .98 for difficulty) as sanity checks on the item side.

**Using the same model family to measure change (inference; Fischer only recommends it).**
- Between time points, within a study arm: treat each template at each time point as a separate "virtual item" and add to F a column that flags the time point; its η estimates the shift in the whole item set's difficulty, i.e. the average change in ability expressed on the Rasch logit scale, because items are the same in content. Use the identical fixed probe items at each time (not adaptive Elo practice items, whose ratings drift).
- Between arms: the same, with columns for arm × time point; the arm × time coefficient is the difference in change. The operation parameters can also be allowed to differ by time or arm (e.g. "compound functions" got easier after instruction), which is exactly the use Fischer mentions (testing the influence of training on operation parameters and whether the item set stays homogeneous during learning).
- Preconditions: the Rasch fit must hold at both times (Fischer asked whether the set stays homogeneous during learning, unanswered); the F-structure must be the same at both times; item parameters must be fixed (anchored), not re-estimated by practice. Elo rating differences from adaptive practice are unsuitable as outcome: drift/inflation (Klinkenberg) and the practice-only selection to ~.75 success.

### (d) Number-series generator: difficulty features, weights, teaching, prerequisites

**Ordinal difficulty weights (from Holzman; ordering is what the data support, magnitudes are for children and adults in a 45-s task, not for our players).**
1. Working-memory placekeepers 0 < 1 < 2 < 3: by far the largest effect (standardized β −.67 to −.89; ≈ −.2 to −.3 proportion correct per placekeeper; accuracy drops from about 95% (0) to about 12–48% (3)).
2. Nonadjacent periodicity (relation only visible at a gap) ≫ adjacent: β −.24 to −.36 (B −.10 to −.25) on period-2/3 items; .59 vs .84 correct overall.
3. Operation category: addition/subtraction easiest (≈ identity or easier) < division < multiplication for children (β: multiplication −.40 to −.50, division −.17 to −.28; adults: division −.20, multiplication ns); treat × and ÷ as an arithmetic-fluency feature, not a reasoning feature.
4. Magnitude: high (addend ≥ 5, factor 3) harder than low (.61 vs .81 correct), strongest for average-IQ children.
5. Hierarchical relation (operation on an operation) adds difficulty beyond its extra placekeeper for children (.27 vs .44), none for adults.
6. Little or no unique effect, once placekeepers are modelled: period length, description length (PDL), string length, directional conflict (string length mattered only for adults on long strings, post hoc).
- Suggested generator rule (inference): the difficulty prior is a sum on the logit scale of: placekeepers (largest weight), adjacent/nonadjacent, operation category, magnitude bin, hierarchical flag; ignore PDL and period length as separate terms but keep period length ≤ 3 and string length at least 2 full cycles plus the blank(s) (so the rule is identifiable). Fit the actual weights from our own ratings (c), using Holzman only to fix the ordering and the priors. Count a feature once, not per occurrence (Fischer's lesson: repeated use of the same operation did not add difficulty).
- Letter series: the same four-phase model, with only three relations (identity, next, previous) in Simon & Kotovsky's analysis (quoted in Holzman); the placekeeper count should again be the lead feature. Holzman did not test letters.

**Strategy steps to teach (follow the process model; efficacy of teaching these is untested in these papers).**
1. Write the differences/ratios between neighbouring numbers (relations detection).
2. Ask "does one relation repeat, or does it break regularly?" — adjacent test; then test every 2nd, every 3rd element (nonadjacent test) when the adjacent relations vary.
3. Name the tracks (A, B, C) and write the rule for each track, including whether a step itself changes (hierarchical).
4. Locate the blank's position in the cycle; take that track's rule only; compute; check against the neighbouring elements.
5. Offload working memory by writing each track's running value (this is my suggestion from the placekeeper result; not tested in the paper).

**Prerequisites to check before/within series practice.**
- Arithmetic fluency for the operations and magnitudes used (computation pretest correlated .43 with children's series scores). Check × and ÷ with factors 2–3 and ± with addends 5–8 first.
- A working-memory estimate (backward digit span was used by Holzman; digit span links to accuracy at 1–2 placekeepers, but within-group correlations were small, so do not use it as a gate).
- Familiarity with hierarchical relations (accelerating steps) before they appear.

### (e) What these papers do NOT show

- Klinkenberg: no evidence that practising at a .75 target (or any other target) improves learning or maths scores; no comparison with other targets, no control group; no empirical speed–accuracy analysis or HSHS fit; precision claims are by simulation; Dutch children, arithmetic, six-option items; no puzzles, no adults; drift remains; the constants' derivation is not documented; the one-dimensionality assumption is untested.
- Fischer: no analysis of group differences, classes or transfer; no data on instructional effects (only a suggestion); no cross-validation; the model was rejected by its own test; 8 (or "7") operations in one calculus topic, 287 Austrian pupils, 1973.
- Holzman: no training or instruction; no analysis of wrong answers; item-level regressions on 90 items with correlated predictors; groups of 18; school and IQ confounded in the child groups; adult ceiling effects limit age interactions; timed (45 s) so the effects may shift when untimed; cross-sectional, so no development within persons; no Elo or adaptive procedure; no letter series.
- None of the three shows that these puzzle types train fluid reasoning (transfer), and none tests an untimed condition against a timed one, or a free browser setting.
