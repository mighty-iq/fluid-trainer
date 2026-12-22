# R13a — Embretson (1998) and Primi (2001): full-text notes

**Paper 1.** Embretson, S. E. (1998). A cognitive design system approach to generating valid tests: Application to abstract reasoning. *Psychological Methods, 3*(3), 380–396.
**Paper 2.** Primi, R. (2001). Complexity of geometric inductive reasoning tasks: Contribution to the understanding of fluid intelligence. *Intelligence, 30*, 41–70.

Read level: FULL TEXT (owner-supplied copy)

Notes written 2026-12-18 (UTC). All wording is mine; "(inference)" marks my own reasoning rather than the authors' claims.

**Pages/tables not read reliably:** see the end of each paper's section (Embretson: none material; Primi: filled in below).

---------------------------------------------------------------------------

# PART A — Embretson (1998)

Note on the source: the "ART" (Abstract Reasoning Test) in this paper is the item bank; its model paper is Embretson (1995b, *Intelligence*, 20, 169–190), which is cited for the choice of the memory-load operationalisation but which I have NOT read.

## A1. The cognitive model (what is actually scored)

Theory base: Carpenter, Just & Shell (1990) account of Raven APM. Two capacities are named as sources of individual differences: working-memory capacity (WM) and abstraction capacity; Carpenter et al. found WM more important. Rules are ordered by level, and the theory says low-level rules are tried before high-level ones, so a person has to hold in memory which relations have already been tried.

Rule (relationship) levels, ordered by complexity (p. 384–385):
1. identity (an element is the same along the row/column)
2. pairwise progression (an attribute steps systematically, e.g. size grows)
3. figure addition/subtraction (first two entries combine to give the third)
4. distribution of three (an object/attribute occurs once in each row and column)
5. distribution of two (distribution of three in which one value is null, i.e., one matching element is missing)

**Memory load (the central predictor):** every rule in the item gets its level 1–5; the item's memory load is the SUM of these levels. Worked example in the text: one distribution-of-three + two pairwise progressions = 4+2+2 = 8. (Discrepancy: the caption of Figure 1 prints "Memory Load = 7" for the same pair of items while the text says 8; I checked the page image — the caption does say 7. Treat the text's 4+2+2=8 as the scoring rule; the caption looks like a misprint (inference).) Note that this variable mixes number of rules and level of rules into one number; the paper never fits number of rules separately (see A3). Scores seen in Figure 3's x-axis run from about 3 to about 18 (read off the plot, approximate).

**Abstraction:** defined as involved when (a) the rule uses null values, (b) correspondence is on attributes ("large things") instead of objects, or (c) corresponding objects are distorted. Figure 1's caption lists an Abstraction score (0 for the example), but NO abstraction variable appears in the fitted models or Table 4. The paper cites Carpenter et al. as finding little evidence for abstraction because few APM items met the definition. So abstract correspondence is described but not tested here.

**Perceptual "drawing principles"** (each scored 0/1 per item structure, held constant within a structure):
- Overlay = 1 when the independent objects are drawn on top of one another; 0 when they sit side by side in the same cell position.
- Fusion = 1 when side-by-side objects look like a single object.
- Distortion = 1 when the shape of corresponding objects is altered (bent, twisted, stretched…).

**Key position** (of the 8 response alternatives displayed in two columns) was a control variable, coded with dummy/contrast variables (7 dummies for the structure-only model; contrast codes in the cognitive models). Not shown in Table 4.

Excluded by design: "linked" relational structures (where attribute values across two rules co-vary), because they could effectively cut the number of independent rules. In the examples, rules vary independently and co-occurrence of attributes and objects is fully counterbalanced.

## A2. Item generation scheme

- Item = 3×3 matrix, last cell missing, **8 response alternatives** (1 key + 7 distractors), displayed in two columns.
- **Item structure** = a full specification of every cell's properties via a notation (letters for object terms, e.g., A, C, D placed in a Latin-square/distribution pattern; letter B with numeric subscripts = attribute values, e.g., i = frame density, j = orientation for the H in Figure 1). The structure fixes number and level of rules; objects and attribute values are "slotted in" later.
- **30 structures**: 24 identical to ones studied by Carpenter et al. (two with distribution-of-two were reclassified because they could be solved by figure addition/subtraction); 6 new ones (mostly pairwise or distribution-of-three, predicted moderate difficulty); plus 4 separate easy linking items (pairwise only), not counted among the 30.
- **5 items per structure** → 150 generated items. Each from a list of **22 objects and 7 attributes (each with several values)**. Drawing principles were constant within a structure.
- **Distractors:** seven per item, systematically built so that each has one or more inappropriate attributes or objects, in the element of the structure to which they belong (my reading of a terse passage). Key and distractor positions were randomised per item to avoid response sets.
- Only **10 of 150** items needed any manual change after generation (about half because of limits of the Turbo Pascal graphics routines). Table 1 of the paper lists "artificial intelligence?" for the item-generation stage, i.e., full automation is left as a future possibility.
- Forms: the five items of each structure were randomly spread over 5 forms (each form: 30 structure-matched items + the 4 linking items, 34 items), ordered by predicted easiness of structure; linking items at the same positions in every form.

## A3. Studies and results

### Study I — tryout (N = 728 Air Force recruits, ≈85% male; computer lab, 40 stations)
Each person got two random forms; only the first was analysed (fatigue on the second). Response choice and time were recorded per item. Reference battery: ASVAB scores from enlistment files (10 subtests + AFQT).

**Psychometrics**
- Items were somewhat easy for the sample: only 15% of items had p < .50. ~85% had biserials > .30; < 10% had biserials < .20; no negative biserials.
- Fit: Rasch model — 12.0% of item chi-squares significant at .01; 2PL — 0.7% (about one item). The discussion says "85% fit the Rasch model" (an inconsistent figure with 12.0% misfit; small).
- Variance components (accuracy, Table 2): between-examinee part: forms account for .005 of it. Of item variance (SS 1104.29, df 145), item structure SS = 801.56 (df 29, MS 27.64) = proportion .726; items-by-form (within-structure, i.e., same structure different content) SS = 302.73 (df 116, MS 2.61) = .274. Items×examinees MS = .16. Internal-consistency from variance components: **.76** (accuracy), **.90** (response time).
- Response time (Table 3): item structure SS 3,955,980.69 (df 29, MS 136,413.13) = .832 of item variance; items by form SS 795,962.26 (df 116, MS 6,861.74) = .168; forms .003 of between-examinee.

**How much does structure matter? (dummy-variable model of 30 structures + key position)**
- Rasch difficulty: structure F(29,113) = 12.81, p < .001; key position F(7,113) = 1.90, p = .076 (marginal). R² = .773, R = .879. This is the ceiling for any model that gives all items in a structure the same difficulty.
- 2PL difficulty: R² = .801, R = .895.
- Response time: structure F(29,113) = 12.90, p < .001; key position F = .92, p = .495 (the paper prints df "1,113" in one place; the 7 df is what makes sense (inference)); R² = .771, R = .878.

**Cognitive model (150 items)**
- Rasch difficulty on memory load alone: r = .71, F(1,148) = 151.96, p < .001. Adding overlay, distortion, fusion and key-position contrasts: ΔF(10,138) = 3.61, p < .01; R = .78, F(11,138) = 19.54, p < .001.
- 2PL difficulty: memory load alone r = .74; full model R = .805.
- Response time: memory load alone r = .63, F(1,148) = 97.27; full model R = .72 (ΔF(10,138) = 3.59, p < .01; F(11,138) = 13.64).
- Derived (inference): R² ≈ .50 for memory load alone (Rasch), ≈ .61 for the full model, against the .773 structure ceiling; for 2PL ≈ .55 / ≈ .65 vs .80. So memory load recovers roughly two-thirds of the structure-explainable variance, and perceptual features add ~10 points of R².
- Item quality fell with memory load: biserials decline as memory load rises (Figure 4; a downward trend line, from ≈.5 at low load to ≈.2–.3 at highest). The author reads this together with rising difficulty as possible guessing on the highest-load items.
- The memory-load operationalisation was chosen in a prior paper (Embretson, 1995b) as the best of several alternatives, reportedly a single memory-load variable beat richer alternatives (details not in this paper).

### Table 4 — LLTM parameter estimates (pooled across forms; checked against page image)
| Variable | Difficulty weight (η) | SE (σ) | Response-time weight | SE |
|---|---|---|---|---|
| Memory load | .25 | .02 | .06 | .01 |
| Overlay | .62 | .18 | .18 | .06 |
| Distortion | .55 | .26 | .07 | .08 |
| Fusion | −.42 | .22 | −.15 | .07 |

Notes: difficulty weights are in logits per unit; the unit of the RT weights is not given in the text (the RT axis in Figure 3 runs 0–50 and looks like seconds (inference)). Key-position contrasts omitted by the author. Approximate t (weight/SE, my arithmetic): memory load ≈ 12.5; overlay ≈ 3.4; distortion ≈ 2.1; fusion ≈ −1.9 (difficulty); RT: memory ≈ 6, overlay ≈ 3, distortion ≈ 0.9 (n.s.), fusion ≈ −2.1. LLTM was fitted form by form (algorithm limits), with forms linked by fixing linking-item difficulties to the Rasch estimates. LLTM could not be applied to the 2PL (no discrimination parameter) and no LLTM exists for RT, so fit tests are not comparable; no LLTM fit statistic is reported.
Practical size (inference): with weight .25 per level-point, going from load 4 to load 12 raises predicted logit difficulty by ≈ 2.0; one overlay ≈ +.6 logit ≈ 2.5 memory-load points; fusion ≈ −.4 logit ≈ −1.7 points (i.e., fusion makes items EASIER).

### Validity — Study I (nomothetic span)
- ART ability (2PL) correlated highest with arithmetic reasoning (.487), mathematical knowledge (.428) and AFQT (.464); also mechanical comp .362, general science .268, auto shop .125, coding speed .069, numerical operations .109, word knowledge .181, paragraph comp .118, electrical info .201.
- CFA on the ASVAB with the 4-factor Moreno et al. structure (verbal, quantitative reasoning, technical, speed): fit with ART on the quantitative factor only: CFI = .958, χ²(36, N=728) = 133.14, p < .001; after adding two residual-driven loadings CFI = .970, χ²(34) = 102.567. Letting ART also load on the other three factors did not help (Δχ²(3) = .448, ns). ART loading on Quant = **.635**. Same pattern with Rasch abilities.

### Study II — ART vs Raven APM (N = 217 recruits from the same population)
- Measures: ART Form 1 (paper-and-pencil version of a 34-item form: 30 structures one item each + 4 linking items; three candidate items per structure were screened to match within-structure difficulty/discrimination) and the full 48-item APM (Sets I and II both). No time limits; ~2 h total; order counterbalanced between two random groups.
- Cronbach's alpha: ART .878 (34 items), APM .881 (48 items). Means: ART 23.327 (SD 6.562) → accuracy .686; APM 29.447 (SD 7.043) → .613. ART–APM r = .784. ART–AFQT r = .545, APM–AFQT .542; ART–ArithRes .467 vs APM .459; MathKnow .484 vs .504.
- CFA: Model 2.1 (correlated errors for ART/APM) χ²(43) = 53.138, p > .05, CFI = .987. Model 2.3 (both tests free to load on all factors) not better than 2.2 (both load only on Quant): Δχ²(6) = 5.17, ns. Model 2.4 (loadings of ART and APM constrained equal): Δχ²(1) = 3.79, ns; χ²(44) = 56.93, p = .091; CFI = .987. Standardised loadings on Quant (Table 6): ART .656, APM .628.
- Interpretation: ART has "the same psychometric properties" as APM with ~70% of the items (34 vs 48) — the author attributes the efficiency to specifying item features more completely (inference: this is also confounded with form selection; see caution).
- The generated item bank's items (Study I) were harder than ART Form 1P but easier than APM; biserials a bit higher in the generated bank than in either APM or Form 1P (Fig. 5).

## A4. What the author concludes the items measure
Working-memory capacity: memory load predicts difficulty and RT, and ART loads only on a quantitative-reasoning reference factor that earlier work (Kyllonen & Christal, 1990) found to be strongly WM-saturated. The paper says the Carpenter et al. theory is adequate as the core construct of abstract reasoning, with drawing principles adding significantly but being much less important than memory load. WM itself was not measured in this study; the link is via the ASVAB factor (inference-level caution in section C).

## A5. Item families, on-line generation, adaptive testing, limitations
- "Item family" is not a term the paper uses; the closest idea is "structurally equivalent items" = same structure, different objects/attributes. Within-structure items differed little compared with between-structure: .274 (accuracy) and .168 (RT) of item variance sat in items-within-structure (which includes content effects and noise); R = .879 is the ceiling for a structure-level model. The author treats this as support for structure being "far more important" than content, not as proof of interchangeability item by item (no per-item SDs reported).
- Banking: items can be banked by memory-load scores; Table 1 lists assembling fixed or adaptive forms as the end of the process, but no CAT study is done.
- On-line generation: the author imagines tests built as sets of generating principles with known difficulty effects, generated as the person takes the test; says this demands "an extremely strong" cognitive model; the present model is strong but accuracy would have to improve, "perhaps" by adding perceptual features to the model.
- Limits stated: only 5 items per structure generated (bank could be much larger with more objects/attributes/structures); only one ART form used in Study II and its items were partly selected for quality, so the comparison with APM is not a pure test of un-selected generated items; samples are young military recruits (Air Force); items somewhat too easy; high-load items less discriminating/possible guessing; 2PL needed for item fit; abstraction not testable because it was not represented.

## A6. Quick extra facts
- Eight alternatives per item. No mean response time is reported; the RT plot's y-axis runs to 50 with no unit stated, so do not quote an RT in seconds from this paper.
- Items were ordered by predicted easiness within each form.
- The paper gives no per-structure table (which of the 30 structures is how hard) and no per-item SDs of difficulty within a structure; the only within-structure numbers are the variance shares above and the R² ceiling.

(Read-reliability: Embretson — all tables (2, 3, 4, 5, 6) cross-checked on page images or clean OCR; Figure 5 (cumulative p-value/biserial curves) described from text only; Figure 2 histograms not read numerically.)

---------------------------------------------------------------------------

# PART B — Primi (2001)

Reading level: every section read in full; Figures 1, 2, 3, 4 and Tables 1, 2, 3 checked on page images. Figure 5 (scatter of eliminations vs ability) not read beyond its caption and the text.

## B1. Theory section — complexity factors and the capacities they are tied to (author's framing, paraphrased)

Starting point: items in geometric 3×3 matrices become harder along four recognised dimensions: (a) number of elements, (b) number of rules, (c) type (complexity) of rules, (d) perceptual organisation. In real tests (e.g., Raven) these all rise together, so earlier work could not separate them.

1. **Amount of information (elements + rules).** Evidence cited: Mulholland, Pellegrino & Glaser (1980) built true/false four-term geometric analogies with 1–3 elements and 0–3 transformations; solving time grew more than additively when both grew, and the hardest items stacked several transformations on one element (serial operations on stored results). Also Sternberg (1977), Sternberg & Gardner (1983). Linked by Primi to working-memory load: both the storage buffer (structural capacity) and the central executive (operational capacity: strategies for coping with overload, e.g., goal management — breaking a problem into subgoals and tracking them — and flexible switching between constructive matching and response elimination, per Bethell-Fox et al., 1984; constructive matching is used more by high-ability people and on easy items). He holds the central executive is the part of WM that matters most for Gf (Engle et al., 1999; Kyllonen & Christal, 1990).
2. **Type of rule.** Carpenter et al. taxonomy (constant in a row < quantitative pairwise progression < figure addition/subtraction < distribution of three < distribution of two), Jacobs & Vandeventer's 12-category taxonomy, Whitely & Schneider (1981), Hornke & Habon (1986), Green & Kluever (1992), Embretson (1998). Complex rules require taking all elements into account at once and grouping by concept rather than looks. Under serial induction (simple rules tried first), harder rule types also imply more attempts, so rule type is confounded with number of rules. Primi links rule complexity to **abstraction**, which he treats as inseparable from **selective attention** (Sternberg's selective encoding: stimulus → WM; geometric analogies depend mainly on this, versus selective comparison for verbal analogies and selective combination for deduction).
3. **Perceptual organisation.** Gestalt grouping (proximity, similarity, common region, continuity) can make an item easier or harder (Primi, 1995; Primi & Rosado, 1995 — Portuguese-language sources, not read). Complexity here comes from ambiguity, conflict between perceptual and conceptual groupings and misleading cues. Linked to selective encoding/abstraction (ignore wrong groupings), to goal management (discard dead-end groups) and to the visual scratch pad (remember positions of a broken-up group).
4. Primi's two-group summary: (i) elements + rules → handling many simultaneous pieces in short-term memory (goal management); (ii) perceptual organisation + rule type → controlled selective encoding (abstraction) plus management of information.

Earlier regression evidence he reviews:
- Hornke & Habon (1986): 616 matrix items, all with 2 elements and 2 rules; predictors = rule type (8 levels), direction (row/column/both), and perceptual arrangement (separate / integrated / embedded). R² = .40; embedded or intersection/unique-addition items hardest; arrangement mattered more than rule type. Primi's criticism: amount of information was not varied; rule categories were too fine and overlapping.
- Embretson (1998), as Primi reads it: weighted-sum variable (levels 1–5) correlated .71 with difficulty; drawing variables added a little. His objection: collinearity — in the 36 APM items (the structures Embretson used) number of rules correlates .64 with presence of distribution-of-two (his own conference reference, Primi & Castilho, 1996, not read), so the composite cannot show whether goal management or abstraction is behind it. He also summarises Embretson (1995, a paper I did not read) as separating "working memory" (number/type of rules) from "general control processes" (perceptual ambiguity) and finding the latter more important for individual differences — second-hand information only.

## B2. Experimental design

**Participants:** 313 undergraduates (about 68% women; ages 17–52, mean 21.9, SD 5.8; ~75% aged 17–22). Form A n = 122, Form B n = 191 (independent groups; the forms are structurally identical, so B replicates A).

**Items:** 64 items = 2 forms × 32 items. Each is a 3×3 matrix with one empty cell (cells A–I, alternatives I1–I8) and **8 response alternatives**. Terms = whole figures in a cell; "elements" = sub-parts of a term. Figures drawn from a pool of 59 geometric figures.

**Factors and levels** (fully crossed → 2×2×4×2 = 32 items per form; basic 16-item set × 2 organisations):
1. Number of elements: 2 or 4.
2. Number of rules: 2 or 4. Normally one rule per element; the exception is 2 elements + 4 rules, where each element carries two transformations (so "rules per element" = 2 there). How the 4-element/2-rule items distribute 2 rules over 4 elements is not stated in the text (some elements presumably remain unchanged — inference).
3. Type of rule, four levels (Figure 2):
   - SI simple: pairwise quantitative progression by size, shading, number series, shape or an added element.
   - SP spatial: pairwise progression by a spatial move — shift/rotation on the plane, flip, or reversal.
   - CX complex: (3a) figure addition/subtraction, distribution of three, distribution of two, attribute addition (an element built from attributes of the other two).
   - CO conceptual: (3b) a subset of CX — distribution of three values only, on attributes shading, inclination, colour, size, outline or shape; added because it is easy to produce by program (the paper says this was for later automatic online item generation).
   Specific rules were drawn at random within a level.
4. Perceptual organisation, two levels: harmonic (H) vs non-harmonic (N).

Item codes in Figure 1: digit 1 = elements, digit 2 = rules, letters = rule level (SI/SP/CX/CO), last letter H or N. Four examples: 22SIH, 22SIN, 42COH, 42CON.

**Harmonic vs non-harmonic construction (Fig. 3, Fig. 1 page images):** the same logical content (same number of elements, rules, rule type) is redrawn; the principle is to engineer Gestalt cues.
- Harmonic: corresponding elements (those governed by the same rule) look alike on the attribute that is irrelevant to the rule, differ from non-corresponding elements, and sit in aligned positions in a row, so the natural perceptual groups are the rule-relevant ones. In the picture 22SIH, a nested design: a large outline shape contains a smaller inner element, each row visibly built from the same two parts; shape of one part and shading of the other progress across the row.
- Non-harmonic (Fig. 3 shows three successive manipulations of the first row of 22SIH): (1) change a non-corresponding element so it takes the same form as another (here make both circles) → grouping by similarity of shape; (2) add a "colour" (black / grey fills) that follows no rule → grouping by similarity of colour, a misleading cue; (3) pull apart / displace the elements so corresponding ones are no longer aligned along the row → breaks continuity, so relevant groups are harder to see (the author notes this may add load on visual memory). Result for 22SIN: instead of nested objects, pieces are separate or side by side, one black shape recurring in odd positions. In 42CON the shapes overlap and scatter with mixed line weights and dotted outlines; 42COH shows aligned, consistent outline shapes with their inner symbols.
- Effect on counting: element, rule and rule-type counts are identical in an H/N pair (the author states this).

**Distractors:** 7 per item: two with exactly one wrong transformation, two with two wrong, two with more than two wrong, and one that duplicates the term in cell H (the cell next to the gap). Key and distractors randomly placed in positions 1–8.

**Procedure:** computer labs (20 PCs), groups of students, ~60 min; hypertext instructions with an example and three practice items. At first only cells A–H were shown; the participant clicked "present the alternatives" to see the options, then clicked to drop an option into cell I (can undo). Right-click eliminated/restored an option (elimination response). Next-item button only active after an answer (no skipping). Everything logged with millisecond RT; RT is measured from item display (so it includes the time before the options appear (inference)). No time limit is mentioned (RTs up to 1,031 s occurred (inference: untimed)). Items ordered by expected difficulty. Each 16-item set appears once harmonic and once non-harmonic; half the people got H→N order, the other half N→H (the analyses reported do not show an order effect (inference: not tested or not reported)).

Design: repeated-measures within person; DVs = accuracy/Rasch difficulty, RT, number of eliminations.

## B3. Results

**Psychometrics (Table 1):** Form A: mean 17.45/32 (SD 6.04, range 2–30), KR-20 = .84; Form B: mean 18.94 (SD 5.90, range 1–30), KR-20 = .85. Item p: Form A mean .54 (SD .19; .05–.89), Form B mean .59 (SD .21; .06–.85). Item–total point-biserial: mean .41 (SD .10) in both; A range .20–.61, B .11–.62; 55 of 64 items > .30. Rasch (unconditional ML, RASCAL): 85.9% of items fit; 2PL not used since 1PL and 2PL difficulties correlated .98.

**Difficulty regression (Rasch b as DV; orthogonal contrasts; stepwise; Table 2 — checked on image):**
| Analysis | Predictor | B | SE | β | R² |
|---|---|---|---|---|---|
| All 64 items | Perceptual organisation (only significant one) | .675 | .103 | .639*** | .408; F(1,62) = 43.58, p < .0001 |
| 48 items (spatial-rule items dropped), step 1 | Organisation | .794 | .111 | .731*** | .534; F(1,45) = 51.60 |
| step 2 | Organisation | .785 | .098 | .723*** | .642; ΔR² = .108; F inc(1,44) = 13.29, p < .001 |
| step 2 | "Amount of information" = elements + rules + rules on the same element | .216 | .059 | .329*** | |
- In the first analysis neither number of elements, number of rules, type of rule nor form entered. Seeing that the info effect looked stronger for non-spatial rules, and that stacking several rules on one element looked hard, the author then (post hoc) dropped spatial items and replaced the separate elements/rules contrasts with one combined "amount of information" contrast. Nothing else, including form, was significant in step 2. The exact numeric coding of the contrasts is not given, so B (logit change per contrast unit) cannot be turned into "logits per element" or "logits per rule"; B for organisation is .79 logit only if the contrast is coded 0/1 (inference).
- Effect-size summary: perceptual organisation alone R² = .41 (all items) / .53 (non-spatial items); information adds ΔR² = .11. Perceptual organisation is therefore ~5× the information increment on the non-spatial subset. Type of rule did not enter the accuracy model. Note ~36% of difficulty variance stays unexplained even in the best model (1 − .642).
- The 53.4% figure quoted in the discussion is the 48-item, spatial-excluded figure.

**Response time (log RT; 313 persons × 32 items = 10,016 observations; mean 79.48 s, SD 64.86, range 4.62–1031.21):** 3 (information level: L1 = 2 el/2 rules, L2 = 4 el/2 rules, L3 = 4 rules with 2 or 4 elements) × 4 (rule type) × 2 (organisation) repeated-measures ANOVA, Greenhouse–Geisser corrected df (Table 3):
| Source | F | η² |
|---|---|---|
| Persons (between) | — | .367 |
| Organisation | F(1,312) = 366.71 | .169 |
| Rule type | F(2.73, 852.73) = 131.44 | .046 |
| Information | F(1.98, 616.70) = 82.22 | .011 |
| Rule × organisation | F(2.66, 831.33) = 106.19 | .035 |
| Information × organisation | F(1.91, 597.35) = 95.16 | .012 |
| Rule × information | F(5.06, 1578.3) = 16.57 | .007 |
| 3-way | F(5.35, 1669.35) = 7.47 | .003 |
All p < .001. Caution (my arithmetic): the η² for within-person effects equal SS / 1958.29 (the within-subject total), while the persons .367 is relative to the grand total (3096.3); on the same base organisation would be ≈ .11 of total RT variance, rule type ≈ .03, information ≈ .007 (inference). The ordering of effects is unchanged.
- Mean RT: harmonic 59.71 s, non-harmonic 91.65 s (ratio ≈ 1.5). Harmonic items by rule type: SI 47.12 s, CO 52.49 s, SP 68.33 s, CX 70.90 s. For non-harmonic items the differences between rule types shrink (no table of the N means; Figure 4, read approximately off the plot: non-harmonic 70–110 s everywhere; harmonic 40–75 s; CO lowest of the non-harmonic).
- Information effect (L1→L3) is systematic for harmonic items (roughly +4 to +16 s from L1 to L3, read off the plot) but irregular for non-harmonic ones (Figure 4).
- Author's reading: conceptual (distribution-of-three) rules were no slower than simple ones, so the "conceptual" level proved much easier than the other CX rules he had grouped with it; hence rule-type effects are blurred by heterogeneity inside each level.

**Eliminations (Table 4, Fig. 5):** at least one elimination happened in 2,318 of 10,016 item administrations (23.1%) and by 132 of 313 people (42.2%). Among administrations with ≥ 1: mean 4.87 alternatives (SD 1.60, 1–7). Per user: mean 82.47 eliminations across the 32 items (SD 55.23, 1–224). Internal consistency of the elimination score .97. Elimination count correlated r = .51 (N = 313, p < .001) with ability (Rasch/WIT score of the same test). Non-users showed wider spread of scores (so high ability is not tied to using it).

## B4. Author's interpretation for Gf
- Perceptual organisation (misleading groupings) is the most potent difficulty source; the author reads it as demand on **selective encoding / abstraction** (a controlled-attention function of the central executive), because the solver must ignore concrete, salient but irrelevant groupings and keep focus on the abstract relation.
- The amount of information is a smaller, but significant, second source, read as WM-capacity pressure on goal management.
- Contrary to Embretson (1995, 1998) the data do not support "goal management is the main thing"; he argues her composite blurred rule type (abstraction) and number of rules (goal management). He still concludes both capacities matter: Gf = selective encoding/abstraction + goal management, jointly "a specific aspect of the central executive".
- Elimination use is read as a behavioural analogue of attentional control (cut down what has to be held).
- Visual processing/visual scratch pad may be part of Gf (links Gf with broad visual processing, Carroll 1993; possible link to Flynn effect via visual stimulation; age-related decline in encoding).
- Relation to Carpenter, Just & Shell (1990): uses its rule taxonomy, serial low-to-high rule induction and goal-management idea; disagrees on the dominance of goal management. Relation to Embretson: adopts the levels and the design-system approach, but replaces her composite with orthogonal factors and criticises the collinearity.
- The author notes an apparent inconsistency in his own discussion: type of rule (not perceptual organisation) "did not have a significant effect" in the accuracy model even though it was supposed to index the same abstraction demand (the passage's wording is ambiguous; it appears to mean rule type (inference)).

## B5. Limitations (author's and mine)
Author: rule types within a level were heterogeneous, so rule type's null effect is not conclusive; further work needed to separate individual rules. The perceptual-organisation effect generalises across information levels and rule types, except spatial pairwise rules (those items were excluded from the second analysis).
Mine (inference): only two levels of elements and rules (2, 4), so no dose–response; "amount of information" combined variable defined after looking at the data and its coding is not given; subset analysis dropped 16 of 64 items; item-level regressions have n = 48–64 items, a single sample of undergraduates; Rasch difficulty is relative to this sample; harmonic/non-harmonic partner items share structure and appear in the same session; no external Gf criterion was collected, so the capacity interpretation (selective encoding vs WM) rests on the pattern of item features, not on person-level evidence; RT includes pre-options viewing; no analysis of distractor type, rows vs columns or ceiling; N items were hand-crafted (Corel Draw), not generated.

Pages/tables not read reliably in Primi: none material. Embretson: none material.

---------------------------------------------------------------------------

# Design consequences

## (a) Starting weights / ordinal ranking of difficulty features

Ordinal ranking (strongest first), with sources:
1. **Perceptual organisation / misleading grouping ("non-harmonic")** — Primi: R² .41 (64 items) / .53 (48 non-spatial items); RT +32 s (59.7 → 91.7); Rasch B = .675–.794 logit (coding unspecified). Embretson's perceptual features are different but the same family: overlay +.62 logit (SE .18), distortion +.55 (SE .26).
2. **Rule-level sum (Embretson "memory load")** — r = .71 (Rasch) / .74 (2PL) with difficulty, ≈ R² .50/.55; weight .25 logit per level-point (SE .02); RT weight .06 (SE .01).
3. **Amount of information (elements + rules + rules per element)** — Primi: ΔR² = .108 after perceptual organisation; B = .216 (SE .059) per contrast unit; RT η² .011.
4. **Rule type** — Embretson: levels carry it (inside the sum). Primi: no independent effect on accuracy, RT η² .046 but inconsistent ordering (CO as fast as SI; SP and CX slowest). Treat rule type as per-rule-family offset to be estimated from data, not as a fixed monotone scale.
5. Fusion: **negative** (−.42, SE .22) → do not use as a complexity dial without own calibration.
6. Key position: control only (F(7,113) = 1.90, p = .076) — randomise.

Implied starting prior for the generator (logit scale; (inference) from combining the papers — to be re-estimated on the trainer's own data):
- difficulty = base + .25 × Σ rule levels (identity 1, pairwise 2, add/sub 3, distribution-of-three 4, distribution-of-two 5) + .6 × overlay + .55 × distortion (low confidence) + ≈ .8 × non-harmonic (sign certain, size uncertain) + per-template offset.
- Implications of the .25 weight: one more pairwise rule ≈ +.5; swapping a pairwise rule for a distribution-of-three ≈ +.5; adding a distribution-of-three rule ≈ +1.0; load 4 → 12 ≈ +2.0.
- The per-template offset is warranted: structure dummies explain R² .773 (Rasch)/.801 (2PL) vs .50/.55 for load alone and ≈ .61/.65 with all drawing features, so ≈ .16 of the variance is structure-specific beyond the features, and roughly .23 (Rasch) is left within structures (includes sampling error).
- Expect response time to rise with the same features (load .06/point; overlay .18; fusion −.15) and with non-harmonic organisation (+53%).

## (b) Dials a generator should expose
- Number of rules and, separately, the **level mix** of the rules (so the sum can be varied independently of the count; neither paper isolates count alone).
- Number of elements (2 vs 4 in Primi) and **rules-per-element** (stacking two transformations on one element looked harder in Primi and in Mulholland).
- Rule family/level, with one entry per concrete rule type (size, shading, number, shape, added element, move/flip/reverse, add/subtract, distribution of 3/2, attribute addition); each gets its own calibrated offset (Primi's "conceptual" level behaved unlike the other CX rules).
- **Perceptual organisation (ambiguity about which elements a rule governs):** recipe adapted from Primi — start from the harmonic version in which corresponding elements share the non-rule attributes and are aligned; then (i) make non-corresponding elements share form, (ii) add decoy attributes (e.g., fill/colour) that vary across elements under no rule so they invite grouping, (iii) displace corresponding elements so row alignment/continuity breaks. Expose these three as separate switches or a 0–3 level (the paper only manipulated them together, so their individual weights are unknown).
- Drawing flags from Embretson: overlay, distortion, fusion (fusion reduces difficulty).
- Distractors: two published recipes. Primi: 7 distractors with 2×(1 wrong transformation), 2×(2 wrong), 2×(>2 wrong), 1× copy of the neighbouring term (cell H). Embretson: 7 distractors each with one or more inappropriate attributes or objects on elements from the structure. Randomise key position among 8 slots. Neither paper tested distractor similarity as a difficulty dial.
- Item order by predicted difficulty; the same structure re-skinned with different objects/attributes (Embretson: 22 objects × 7 attributes).
- Optional UI feature: eliminate-an-option (Primi) — would change the task; keep it off during calibration (inference).

## (c) Cautions — what these papers do NOT show
- No clean "number of rules" weight exists; Embretson's variable is a sum of ordinal levels, Primi's combined variable was formed after looking at data and its coding is not reported.
- Abstract correspondence is described by Embretson but not scored in her models; no weight.
- Weights come from Rasch/LLTM fits in one military-recruit sample (N = 728) and one undergraduate sample (N = 313); logits are sample-relative, and the two papers' scales are not the same.
- Drawing features were scored at the structure level (30 structures), so overlay/distortion/fusion weights have limited independent support (SE of distortion .26, fusion .22; approximate t about 2).
- The 'working-memory' interpretation is a label for the rule-level sum; WM was never measured in either paper. The ASVAB factor on which ART loaded is called WM-saturated only through earlier literature.
- Primi's variance figures: .41 (all items) vs .53 (excluding spatial items); the latter is post hoc.
- Embretson's accuracy numbers: only 15% of items had p < .50 (items easy for recruits), high-load items discriminated less (guessing suspected), 12% of items misfit Rasch. A generator with extreme loads may produce poor items.
- Within-structure variability is not reported as an SD; 27% of accuracy item variance and 17% of RT item variance sat within structures (content × error), so templates are not interchangeable at the item level without calibration.
- Nothing about training, learning during the test, repeated exposure (items of the same structure re-skinned), or adaptive testing performance; Embretson only mentions the possibility.
- Nothing about distractor difficulty effects, or about ceiling/discrimination of the non-harmonic items.

## (d) What the papers imply should be practised (inference; no training study in either paper)
- Selective encoding: for each cell, list which attributes change and which are irrelevant, and consciously ignore groupings by looks that are tied to no rule — the main difficulty lever in Primi, so practise on non-harmonic items first.
- Work one attribute/rule at a time and eliminate options after each (Primi: more eliminators scored higher, r = .51; correlational only).
- Decompose multi-rule items and keep a running record of rules already solved (goal management); try simpler rules (identity, pairwise) before complex ones, as Carpenter et al. found people do.
- Learn the rule vocabulary (distribution of three/two, add/subtract) so that high-level rules are recognised, not discovered; keep some practice on rules in the heterogeneous "complex" family.
- Whether any of this improves Gf rather than item-specific skill is not addressed by these papers.
