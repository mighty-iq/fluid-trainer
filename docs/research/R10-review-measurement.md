# R10 — Independent review of the measurement design (far transfer)

Written 2026-12-18 (UTC) by an independent reviewer who did not write the plan. Reviewed: `docs/dev/PLAN.md` (§4.7, 5, 7, 8; skimmed the rest), `docs/research/R6-measurement-sim.md`, `tools/sims/measure_sim_v2.py`, parts of R1 and R3, and `docs/research/ACCESS.md`. My simulation scripts and outputs: `scratch/review-sim/` (`sim_var.py`, `rct_power.py`, `tier.py`, `out_*.txt`). `tools/sims` was not touched. All numbers marked SIM come from those scripts (idealised Rasch-type model; not engine rows).

## 0. Verdict
- The design can show **within-player change on the app's own probe content** (near and mid tiers clearly, "far" tier only for large effects). It **cannot show far transfer**: it has no counterfactual (no control arm, no randomisation by default), its "far" probes share format, interface, generator and (partly) rule vocabulary with training, probes are exposed to players repeatedly with feedback, and the retest correction is an imported constant. A sceptic would class any gain it reports as "familiarity + strategy + expectancy on in-house tests".
- False positives are low **only under the idealised sim**. With plausible violations the "~5 % false up" becomes 10–18 % per readout at week 8, and a mean spurious "gain" of 0.15–0.45 SD appears with no true effect (§4).
- Causal evidence is feasible inside the app only through an opt-in randomised study with an active control, a fixed and rarely-touched far battery, and an external battery. Sizes in §5. At the effect sizes the literature allows (0–0.1 SD far), this needs hundreds of completers per arm.

## 1. Are the far probes far?
What is "far" in the plan (§7.1): two probe-only worlds (Mosaics, Weaves), three probe-only families (circular seating, recipe scaling, delayed switches), a fixed 15 % of world × form pairs (mid).

Problems:
1. **Same surface and response demands.** Probes are "like any other puzzle" (§7.3) by design: same SVG plate, pick-of-6/build answers, same buttons, same pacing, same device. Mosaics/Weaves are matrix/series-style figural puzzles built by the same team, probably with the same rule vocabulary (progression, XOR, mirror, rotation). That is new *content* with the same *procedure* — "mid-near" to a sceptic. Barnett & Ceci's taxonomy (read: **title only; PubMed page returned no abstract**; the rest is from memory, unverified) separates content distance (knowledge domain, modality) from context distance (physical, temporal, functional, social). The plan varies only the first dimension, and weakly.
2. **Strategy teaching points straight at the probes.** The Toolkit teaches constructive matching, compare-attributes, check-the-opposite — exactly the strategies that explain about a third of matrix gains (Hayes et al. 2015, R1 S12) and rule-teaching effects (Krautter 2021). Gains from these on Mosaics are *intended* transfer by the plan, but the field calls it strategy/format learning unless it appears on tests of a different kind.
3. **Rules overlap.** Probe worlds reuse the trained rule library (the "world contract": rule library × render × builder). Tag every probe item by whether its rule *type* appears in the trained library; report "novel-rule" items separately. Without that tag nobody can tell relational-rule transfer from rule-knowledge reuse.
4. **No external anchor.** Every probe is written by the app's authors. A sceptic accepts far transfer on (a) an independently constructed, validated test, (b) taken in a different context (not inside the trainer's UI), (c) vs an active control, (d) preferably delayed. The self-contained app can get (a)–(c) only by sending the player to an external test. Candidate: ICAR (60-item public-domain-style pool: 9 letter/number series, 11 matrix, 16 verbal, 24 3-D rotation). **Read: abstract/data-paper page via fetch (core.ac.uk summary), not the instrument paper; licence terms for bundling items need checking** — the dataset is CC0, the page says "public-domain tools", but item-level licence and the ICAR project's current terms must be confirmed before shipping. Only 11 matrices/9 series exist, so they can be used once or twice per player, never in training.
5. **"Real-life reasoning"** (bridge probes at 7 and 28 days): scenarios authored by the same people/LLM as the Field cases used in training — near in words and structure. Objective keys are hard. No ready instrument verified in this review (Adult Decision-Making Competence, Cognitive Reflection Test etc. are candidates from memory only; CRT is heavily contaminated). Treat real-life transfer as *not measurable in the app* beyond a labelled exploratory scenario set; do not claim it.

How close can a self-contained app get? Honestly: "mid-far in content, near in context". Anything stronger needs the external battery and the randomised design (§5).

## 2. Contamination routes
| Route | Severity | Why | Fix |
|---|---|---|---|
| Sealed puzzles (1 in 5, ~40/week) with right/wrong feedback in the summary | **High** | After 8 weeks ≈ 320 sealed items; if about half are far/mid, ≈ 150 exposures to 5 small content areas (≈ 30 per area): that *is* training on the probe worlds. The sim's retest curve saturates by the third *look*, so this continuing learning is not corrected (§4). | Do not feed the far tier continuously. Far content in two counterbalanced parallel halves (A/B), shown only at week 0 and the final check (and optional follow-up); never in sealed puzzles. Sealed stream = near/mid only. Show aggregate feedback only. |
| Probe worlds drawn from a *finite* rule library | Medium | Even without repeated items, the rule space is learnable | Large rule library per probe world; cap total probe exposures per world (e.g. ≤ 12 items by week 8); log exposure count and model it |
| Open source: held-out list, generators and guide are public | Medium | Curious players can read or run the probe generators; the guide describes Mosaics/Weaves | Say so in the study consent; export a flag "viewed source/guide" is infeasible, so accept and rely on randomisation (affects arms equally); keep far item pools in a separately built, hashed bank |
| AI "Wild worlds" | Medium | The LLM writes rule families "in our language"; if the language contains the arcs/crossings primitives of Mosaics/Weaves, the AI can build probe-like worlds | Language-level firewall: probe primitives not exposed to the AI grammar; test by asking for the nearest AI world to each probe and measuring structural overlap |
| Build-time LLM authoring of trained and probe libraries together | Medium | Shared rule structure and wording | Different authors/sessions, recorded; probe libraries written first and frozen |
| Daily Signal / Weekly Expedition (seeded identically, shareable, past days replayable) | Low–medium | Solutions can be shared in the community; but stated to draw only from trained pool | Build-time test asserting no held-out seed or tier appears in dailies/weeklies; also keep dailies out of the study arm's exposure counts |
| Test-taking familiarity (UI, option layout, builder, timing) | High for pre/post | Baseline burst 1 is the player's first contact with the interface; UI learning inflates change | A short non-scored familiarisation block with trained-type items before baseline burst 1 (the three guided puzzles may serve); use burst 1 as exposure, not baseline |
| Learning-speed readout (first-contact accuracy on newly met types) | Medium | The scheduler picks new types when predicted success ≥ 60 % and the player chooses order, so accuracy rises mechanically (selection + model learning) and with type difficulty ordering | Randomise the order of a fixed subset of "cold-start" types for all players; adjust for type difficulty; keep as exploratory |
| Check-in framed as a test, sealed items embedded | Medium | Effort differs by framing; shifts look like change | Same framing for all probe delivery, or model channel |
| RT-weighted scoring (info ×1.6 assumed, from Math Garden abstract only) | Medium | Speed–accuracy shifts and getting faster at the interface are read as ability | Primary outcome accuracy-only; RT scoring secondary; the ×1.6 is an unvalidated assumption — estimate from pilot rows |

## 3. Retest, expectancy, motivation, regression, dropout — are they handled?
- **Retest:** partly. Three baseline bursts and "never repeat items" are right. But the correction is a constant (0.30 SD, saturating by look 3) borrowed from published tests (Scharfen 2018; Hausknecht 2007; read per R3), applied to novel in-house content, with the plan's pooled estimate drawn from *trained* players — so it cannot separate retest from training. Only a no-training or active-control arm estimates it.
- **Expectancy:** a one-tap rating at first Survey, exported. That records, it does not control. Boot et al. 2013 (read: **abstract page only**) argue that active controls rule out placebo only if they create equal expectation, and recommend measuring expectation and using alternative designs. Foroughi 2016 (R1) is the cautionary case. The app's own copy ("test the bets", "change on puzzle types you never trained") raises expectancy and effort at the check-ins. Needs a control arm told the same things.
- **Motivation/effort:** results shown to the player (progress lines, "up") change effort on later probes. Not modelled, not controlled.
- **Regression to the mean:** baseline reliability from three bursts is high in the idealised sim (≈ 0.94), so it matters mainly for selected subgroups: retention depends on baseline, the plateau breaker triggers on stalls, "started after a bad day". SIM: if only the lowest-baseline fifth were retained, spurious gain ≈ 0.09 SD. Avoid subgroup before/after claims; use ANCOVA in randomised comparisons.
- **Selective dropout:** not handled. The pooled export contains only those who export. The plan has no denominator and no intention-to-treat. Reference rate: Hardy et al. 2015 (read: **full text via PMC fetch, first 100k of ~102k characters**) lost 49.1 % of 9,919 randomised before the post-test, ~50.9 % completed. SIM: if retention in the trained arm rises with own gain (strengths 0.5/1/2 on a z-scale; true mean 0; between-person SD of gain 0.15), completers-only mean change is biased +0.03/+0.06/+0.09 SD — as large as the plausible true far effect.
- **Time trends/maturation/novelty** and **concurrent real-life learning** (players also read, study, work): no control for them without a comparison group.
- **Multiplicity:** four readout lines, each with two-look rule at 6 % (SIM) → ≈ 17 % chance at least one of the three untrained lines says "up" for a player with no change if lines were independent (22 % for four). Lines are correlated, so less, but the "5 %" is per line, not per player.
- **Lab experiments (§7.9):** randomised within person by week or session; "wins" at ≥ 20 outcomes per arm and Fisher p < .05. With ~6 experiments × 3 contrasts, P(at least one false win) ≈ 60 % (1 − .95^18). Carry-over between weeks is not handled (learning persists). Label as exploratory; confirm in a preregistered study.

## 4. Time-to-signal simulation (R6 / measure_sim_v2.py)
### Reasonable
Rasch model with template error, adaptive item choice, two-look rule, three baseline bursts, estimate vs retest-corrected baseline. I reproduced E2 with n = 1,000 (SIM, `out_base.txt`): gain 0 → false up .03/.04/.05/.06 at weeks 3/4/6/8; gain 0.4 → .08/.15/.25/.31; gain 1.0 → .29/.57/.83/.89. Matches R6 within noise.

### Missing or optimistic (each tested, SIM, E2 design, n = 1,000 per row, "up" share by week 3/4/6/8)
1. **Effect sizes.** Rows for 0.4–1.0 SD far gain are not what the literature supports (active-control far transfer g ≈ 0.05; second-order meta-analysis ≈ 0.00 after bias correction; R1). At 0.1 / 0.2 SD true gain: .04/.06/.08/.09 and .05/.08/.12/.14 vs false .03/.04/.05/.06 — no usable individual signal. The weeks-to-signal table should be read as detection of *near/trained* or strategy-driven changes, not far transfer.
2. **Retest keyed to looks, not items.** Add continued familiarity with probe families of f SD per doubling of cumulative probe items (uncorrected), true gain 0: f = .03 → false up .05/.07/.09/.10, mean spurious change +0.15 SD; f = .06 → .06/.09/.13/.16, +0.27; f = .10 → .12/.18/.25/.33, +0.44. With a true 0.2 SD gain and f = .06 the pooled estimate reads +0.46.
3. **State fluctuation** (weekly person-level, AR(1) .5): SD 0.1 → false .03/.05/.06/.07; SD 0.2 → .04/.06/.09/.10. Ignored autocorrelation inflates false alarms and the plan's "two agreeing looks" does not remove it (looks share state).
4. **Irregular training** (30 % of weeks with no embedded items, lognormal dose, gain tied to cumulative dose): 1 SD detection falls to .25/.40/.68/.83 (from .29/.57/.83/.89); 0.4 SD to .30 at wk 8. Plausible; sim v2 had only the "light player" row.
5. **Model misfit** (slope SD .35, template SD .7, player × template shift .25): false .04/.06/.09/.10. Misfit costs more than R6's template SD .45.
6. **Combined stress** (f .03, state .15, irregular, misfit, template .6): false .06/.09/.14/.18; mean spurious change +0.19 SD; a true 0.2 SD gain reads +0.40.
7. **Tier-level readouts.** The sim pools all items into one scale. If the far tier gets ⅓ of the items (4 burst + 13 embedded), 1 SD detection falls to .10/.21/.36/.43 and 0.4 SD to .14 at week 8 (ideal conditions). Under stress the far line would show +0.14 SD spurious mean change while the "up" rate stays low (≈ 6 %) — it would not alarm, it would silently bias.
8. **No-RT scoring** (info ×1.0): 1 SD → .21/.40/.65/.74 at weeks 3/4/6/8; 0.4 SD → .23 at wk 8. The ×1.6 matters and is unvalidated.
Not simulated: heterogeneous start dates and gap days, device changes, dropout within the 8 weeks (completers only), ceiling effects at the top of generator difficulty, and probe-model refits on real data.

### Implication
The sim supports "the readout can flag large changes in near/mid probes within weeks for engaged players". It does not support any wording that interprets an individual's "up" on the far line as transfer.

## 5. Community-level causal design (opt-in randomised study)
### Arms (assigned client-side after baseline; blinded to hypothesis wording)
1. **Full trainer** (default).
2. **Narrow control** (same app and time, one world × one form with adaptive difficulty; tests the variety/structure claim directly, holds engagement and expectancy close).
3. **Non-reasoning active control** ("word and knowledge" or memory-of-facts puzzles; time-matched; same sealed-probe machinery and the same framing). Hardy 2015 used crosswords for this role.
4. **Delayed-start** (probes at weeks 0, 4, 8 only; trainer opens after week 8): estimates retest/time trend and lets the study compare arms 3 and 4 for placebo-type effects. Passive, so not used as the headline control.
Cheaper version: arms 1 and 3 only (headline contrast), arm 2 when the player count allows.

### Measures
- **Primary:** change in accuracy on the far battery, parallel forms A/B counterbalanced, baseline vs week 8 (and week 16 follow-up). Accuracy-only; RT secondary.
- **Co-primary (external):** a short independent battery taken once before and once after, outside the trainer's look (ICAR-type items, subject to licence check). Self-admin is noisy: with test–retest ≈ .7 the change SD ≈ 0.77 SD (back-of-envelope), so ~4× the sample of the in-app far battery.
- **Secondary:** near and mid tiers, learning speed on cold-start types, a real-life scenario set (exploratory).
- **Covariates:** baseline score, expectancy (pre and post, one tap, same wording all arms), dose, device class, age band.

### Sample size (SIM + analytic, `rct_power.py`)
Change-score noise SD ≈ 0.35 SD (E2 design: ~58 baseline and ~100 final items with RT bonus). With a pure far battery of ~30 items per time point and no RT bonus the SD is nearer 0.46; I give both.
| True far effect (SD) | Completers/arm (SD .35) | Randomised/arm at 50 % retention | Completers/arm (SD .46) |
|---|---|---|---|
| 0.20 | 48 | 96 | ~85 |
| 0.10 | 192 | 384 | ~330 |
| 0.05 | 768 | ~1,540 | ~1,330 |
Power at δ = .10: 51 % with 100 per arm, 83 % with 200, 98 % with 400. At 30 % retention multiply the randomised numbers by 1.7. Pairwise tests of two contrasts need alpha adjustment (Holm) → about +20 %. Near/mid effects (likely ≥ 0.3) are detectable with 20–50 per arm, so the community can answer near-transfer quickly while far transfer needs ~400+ per arm randomised for 0.1.
Realistic expectation: if the true far effect is 0–0.05, the study ends with an equivalence statement ("no effect larger than ~0.15 SD") rather than a positive result. State that in advance.

### What must be exported (per response row, pseudonymous)
random install id (128-bit, not derived from anything), arm and assignment time, consent version, app version, item seed/template/world/form/tier/distance, "rule type in trained library" flag, answer style, response, time, option chosen, session id, day index, cumulative exposure counts per world/family (probe and training), mode, hints, device class (touch/pointer, screen class), expectancy ratings, enrolment and last-active dates, parallel-form assignment. No IP, user agent, locale, timezone (as the plan already says).

### Infrastructure conflict to decide
"No accounts, everything on the device, export by file" means the analyst gets only people who send a file. That produces self-selected completers with no denominator (dropouts invisible). Options: (a) an anonymous two-ping design (enrolment ping with arm, final ping with data) to a minimal endpoint; (b) copy-paste codes posted to the Discord/issue form with an enrolment code shown at randomisation. Either needs the owner's privacy decision; without it the analysis is per-protocol and biased by +0.03–0.09 SD (§3).

### Analysis rules to preregister (before opening)
ITT with baseline-adjusted ANCOVA; missing outcomes handled by multiple imputation plus a worst-case sensitivity analysis; dose effects only as secondary (instrumental variable using randomised arm); fixed N (or alpha-spending interim looks); equivalence bound stated; one primary outcome; Lab experiments labelled exploratory. Post the plan (OSF or GitHub tag) before the first participant. Simons et al. 2016 (**read only the publisher's summary page, not the paper**) list preregistration, adequate randomisation, sufficient sample, multiplicity correction and conflict disclosure as the main fixes in the field.

### Ethics and consent wording
- A hobby project run by an individual does not automatically need IRB review; publishing results in a journal usually does. Seek a university partner or ethics review before claims leave the Discord. Adults only (age gate ≥ 18 in study mode). Check GDPR if EU players: pseudonymous ID is still personal data if linkable; give a deletion route by install id.
- Draft consent text (plain words): "This is a research study. If you join, the app will randomly choose which kind of puzzle practice you do for about eight weeks, and will ask you to do a short set of puzzles at the start, the middle and the end. Nobody knows whether practice like this improves reasoning on puzzles you haven't practised; studies of similar programs found small or no effects on untrained tasks. You may get a type of practice that is not expected to help. We collect your answers, times and a random code, not your name or location. You can stop at any time without giving a reason and you can ask to have your data deleted using your code. Results will be shared publicly in summary form. Taking part is optional; the app works the same if you decline."
- Include honest uncertainty up front: it lowers and equalises expectancy across arms and matches the plan's honesty rule ("wording stays accurate").
- Debrief at the end: reveal the arm, offer the full trainer to everyone (control arms get it after week 8).

## 6. Changes ranked by impact (summary for the owner)
1. Add the opt-in randomised study (§5) with an active control and a counterbalanced, protected far battery; call nothing "transfer" until it reports.
2. Pull far content out of the continuous sealed stream; far tier only at weeks 0, 8 (and 16); aggregate feedback only.
3. Add an external battery and label real-life scenarios exploratory.
4. Rename readouts: "New worlds in this app" with a standing caveat; individual "up" on far/mid lines becomes "no more than / at least" intervals, no "up" language, unless the player is in the randomised study.
5. Primary scoring accuracy-only; RT secondary until the ×1.6 and the speed–accuracy behaviour are measured on pilot rows.
6. Estimate the retest/familiarity curve from the control arms and delayed-start arm, per probe family, as a function of items, not looks.
7. Add exposure counts and the novel-rule tag to every probe row; firewall AI-world primitives.
8. Plan attrition: enrolment ping or denominator, ITT, tell players that "up" lines are descriptive.
9. Rerun the sim with items-based familiarity, AR(1) state, irregular dose, misfit and tier-level item counts; report false-up per player across all lines.
10. Fix §7.9 experiment rules: exploratory label, multiplicity control, washout.

## 7. Sources used for this review (read level)
| Source | Level | Used for |
|---|---|---|
| Hardy et al. 2015 PLoS ONE (PMC4557999) | Full text via fetch (first 100,000 of 101,853 chars) | online RCT precedent, 49.1 % attrition, crossword active control, outcomes not trained |
| Boot, Simons, Stothart & Stutts 2013 (experts.illinois.edu abstract page) | Abstract only | active control ≠ expectancy match |
| Simons et al. 2016 PSPI (psychologicalscience.org summary page) | Secondary/summary page only | preregistration, randomisation, sample size, multiplicity |
| Barnett & Ceci 2002 (PubMed page) | Title only; abstract not shown | listed as the standard taxonomy; content from memory, unverified |
| ICAR SAPA data paper (core.ac.uk PDF via fetch summary) | Partial, summariser | 60-item pool composition, CC0 dataset, exposure; reliability not on page |
| R1, R3, ACCESS.md in this repo | Read (as written by the original team) | retest, active-control and attrition figures quoted from them |
Web searches used: 5 of 8 allowed. Not verified: Gobet & Sala figures (taken from R1), Scharfen 2018 numbers (from R1/R3), Math Garden RT scoring (abstract only per ACCESS.md).

## 8. Items from ACCESS.md most relevant to measurement (for the owner's retrieval)
Klinkenberg et al. 2011 Math Garden, 10.1016/j.compedu.2011.02.003 (RT scoring; abstract only so far). Pahor et al. 2022, 10.1038/s41562-022-01384-w. Klauer & Phye 2008, 10.3102/0034654307313402. Bayesian retest model, 10.3389/fnagi.2022.897343. Condon & Revelle 2014 ICAR, 10.1016/j.intell.2014.01.004 (unverified DOI). Scharfen et al. 2018 is available at the Gwern copy listed in R3 (first ~100k of 160k read). Stine-Morrow et al. 2024 via the ideas.repec page listed in R1. Full list with links: `docs/research/ACCESS.md`.
