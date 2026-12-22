# R13b — Gonthier & Thomassin (2015) and Bastani et al. (2025): full-text notes

## Citations

1. Gonthier, C., & Thomassin, N. (2015). Strategy use fully mediates the relationship between working memory capacity and performance on Raven's matrices. *Journal of Experimental Psychology: General, 144*(5), 916–924. https://doi.org/10.1037/xge0000101
2. Bastani, H., Bastani, O., Sungu, A., Ge, H., Kabakcı, Ö., & Mariman, R. (2025). Generative AI without guardrails can harm learning: Evidence from high school mathematics. *Proceedings of the National Academy of Sciences, 122*(26), e2422633122. Published 25 June 2025. https://doi.org/10.1073/pnas.2422633122

Read level: FULL TEXT (owner-supplied copy)

Pages/tables not read reliably:
- Gonthier 2015: all 9 pages read; Tables 1–3 and Figures 1–2 checked on the page images. The supplemental materials (the independent study that validated the manipulation and the questionnaire) were NOT available; everything about them is second-hand through the main text.
- Bastani 2025: all 8 pages of the main article read; Fig. 1 (prompts) read on the page image; Figs. 2 and 3 are bar charts and the values I give for them are eyeballed (marked "approx."). The SI Appendix was NOT in the file. So these are missing: full prompt/interface details, survey wording, perception results, heterogeneity tables, time-on-tool numbers, standardised effects and CIs, and the content of the correction. Times below are UTC; today is 2026-12-18.

---

# Part A — Gonthier & Thomassin (2015)

## A1. Strategies, measurement, materials, sample

- **Constructive matching**: the person builds a mental picture of the missing piece from the matrix alone, then looks for it among the options. Called the most effective strategy.
- **Response elimination**: the person compares the features of the matrix and the options and strikes out implausible options until one is left. Called the least effective.
- Task: Raven's Advanced Progressive Matrices Set II, only the 18 odd-numbered items, 30 minutes total, 3×3 matrices with one to five rules, 8 options. Two practice items from Set I first. Accuracy and response time were logged per item. Reliability of this short form: KR20 = .76 (control, Exp 1), .72 (constructive-matching condition, Exp 1), .77 (Exp 2).
- Working memory capacity (WMC): a "Composite Complex Span" built from short versions of reading span, symmetry span and operation span; each scored as proportion of items recalled, z-scored and averaged. Reliability cited from a separate paper: Cronbach's alpha = .86.
- **Strategy Questionnaire (Exp 2 only; given immediately after the APM)**: 8 items, each rated 1 (not at all true) to 9 (completely true). Four are fillers (for instance, being confident in one's answers); four are strategy items, two per strategy, each strategy item followed by a filler, random order. Paraphrase of the items:
  - CM1: took time to study the drawing and think about the answer before looking at the options.
  - CM2: after studying the drawing, imagined the missing piece and then searched for it among the options.
  - RE1: after studying the drawing, ruled out non-matching options until one was left.
  - RE2: examined each option in turn to judge whether it could be the missing piece.
  - Scoring: the two items of each strategy are averaged (one CM score, one RE score, range 1–9).
  - Reliability in this sample: NOT reported as alpha. Inter-item correlations were r = .21 (the two CM items) and r = .31 (the two RE items), both significant but low; CM and RE totals correlated −.21 with each other. Descriptives: CM M = 7.56, SD = 1.33 (range 3.5–9, skew −0.75: nearly everyone endorsed CM to some degree); RE M = 4.17, SD = 2.41 (range 1–9).
  - Validity evidence: only from an independent study in the supplement, summarised in the text — two-factor structure; the four items correlated .57–.86 with a longer version; manipulations that induced CM or RE had large effects on the answers (all partial eta² > .50); participants rated the questionnaire as fitting their strategy (M = 7.09, SD = 1.06 of 9). Within Exp 2: CM score correlated +.38 with mean response time (r(91), p < .001) and RE score −.32 (p = .001), which they read as convergent validity (CM slower, RE faster).
- Samples: Exp 1 N = 250 undergraduates (37 men, 213 women, mean age 21.30, SD 2.17), Grenoble, course credit, native French speakers, never taken the APM. Exp 2 N = 95 recruited, 2 dropped via Cook's distance → N = 93 (14 men, 81 women among the 95; mean age 20.02, SD 1.69), Savoy, same restrictions. Exp 1 was run in groups of 2–8 in a computer room; Exp 2 individually. Sessions about 60 min.

## A2. Correlations and mediation (note: these are in EXPERIMENT 2, not Exp 1; Exp 1 is the manipulation)

Exp 2, N = 93 (df 91 for simple correlations):
- WMC–APM score: r = .33 (p = .001); 10.9% shared variance.
- WMC–CM: r = .29 (p = .004). WMC–RE: r = −.33 (p = .001).
- CM–APM: r = .45 (p < .001). RE–APM: r = −.40 (p < .001).
- WMC–APM controlling for both strategy scores: r(89) = .13, p = .184 (shared variance 1.7%). The authors say strategy use accounts for 84.5% of the WMC–APM correlation (my arithmetic on their figures agrees: 1 − 1.7/10.9).
- Bootstrapped multiple-mediator model (two mediators together, BCa 95% CI, 20,000 resamples): total indirect effect = .99, SE = .29, 95% CI [0.48, 1.63]. Individual indirect effects per strategy are not reported.
- Descriptives (Table 3): APM M = 9.88, SD = 3.56, range 1–17; WMC M = 0.05, SD = 0.77.
- Design is correlational: the mediation is statistical, and the questionnaire was filled in after the test (retrospective self-report).

## A3. Experiment 1 — the manipulation, step by step

- Between-subjects, random assignment to two conditions: **control** (n = 134; plain APM, no strategy instruction) or **constructive matching** (n = 116). Groups equal on WMC (t(248) = 0.11, p = .913). The only strategy induced was constructive matching (they avoided inducing elimination to avoid a floor effect that would shrink the correlation).
- Constructive-matching condition:
  1. Instruction at the start of the task, given once: examine the incomplete matrix closely, work out the rules, imagine what the missing piece should look like, then look among the eight options for a match.
  2. Each item in two screens: **Step 1** shows ONLY the incomplete matrix (no options). A minimum of 15,000 ms (15 s) must pass; the participant decides when to move on after that.
  3. **Step 2** shows the eight options together with the matrix (the usual display); the participant picks one, as in control.
  - Not stated: whether one could return from step 2 to the matrix-only screen (nothing suggests it); whether the 15 s counted inside the 30 min; whether the 30 min applied identically to both conditions (text says 30 min for the APM generally); whether any warning or feedback appeared if one tried to proceed early. No answer-checking or correctness feedback is mentioned.
  - The design is borrowed from Mitchum & Kelley (2010). A footnote says the manipulation was shown to change both strategic behaviour and performance in an independent study (supplement, not read).
- Results (N = 250; no one excluded):
  - Accuracy (0–18): constructive matching M = 12.77, SD = 2.35 (range 7–18) vs control M = 10.45, SD = 3.70 (range 1–18). Condition main effect F(1,246) = 37.40, p < .001, partial eta² = .13. (My conversion, inference: Cohen's d is about 0.7.)
  - WMC main effect F(1,246) = 22.64, partial eta² = .08. WMC × condition interaction F(1,246) = 4.80, p = .029, partial eta² = .02 (small).
  - Within conditions: control r(132) = .34, p < .001 (11.6% shared variance); constructive matching r(114) = .20, p = .028 (4%). They call it a 66% drop in shared variance. Note the correlation was reduced, not eliminated.
  - Predicted scores at ±1 SD of WMC: high WMC 12.00 (control) vs 13.32 (CM); low WMC 8.63 (control) vs 12.13 (CM). So the gain is mostly for low-WMC players (+3.5 items) and small for high-WMC (+1.3).
  - Spread shrank in the CM condition (SD 2.35 vs 3.70) and the floor disappeared (min 7 vs 1).
  - Response times: collected, but NO response-time results are reported for Exp 1. No manipulation check inside Exp 1 (reported strategy use was NOT measured there); the check lies in the supplement's independent study. Whether participants actually complied with the instruction is therefore unverified in this paper.
  - Per-item analyses: none. Item difficulty did not appear as a moderator of strategy use or of the manipulation effect. No analysis by item rule count either.

## A4. Further analyses, limits, teaching

- No other analyses. Item-difficulty moderation: not examined.
- Authors' stated limits/caveats: Raven's matrices are only one fluid-reasoning test, and the two strategies may not exist (or may not mediate) on other tests; strategies do not transfer across tasks (they cite Bailey et al. 2008); so conclusions should be checked on other tests. They also note that strategy use may itself depend on attentional control and primary memory (strategy is one causal step, not a replacement for ability). They acknowledge in Exp 2 that the correlational mediation cannot show direction alone, which is why Exp 1 was run.
- Teaching/training: only one sentence of interpretation: the Exp 1 result shows people with low WMC "can benefit from strategy training to some extent" (citing Turley-Ames & Whitfield, 2003), and that their weakness in the control condition may have rested on response elimination. No training study, no retention test, no transfer test, no learning over time. The induction was applied within one session, with the instruction plus a forced delay, so it shows a performance effect under induction, not learning.
- Apparent contradictions with earlier work (strategy use not mediating WMC effects) are explained by those studies measuring strategy in the working-memory task, not the reasoning task.

## A5. Measuring strategy use in software without eye tracking

What the paper itself gives:
- A 4-item self-report (two per strategy) after the whole test, validated against response time (r = +.38 CM, −.32 RE) and, in the supplement, against a longer scale and induction manipulations. Prior eye-tracking work (Jarosz & Wiley 2012) showed that low-WMC people look longer at the options and toggle more between matrix and options.
- Response time is a weak, indirect marker: slower total times go with more CM.
Inferences for software (all inference):
- An app that hides the options can log (i) time spent in matrix-only view before reveal, (ii) whether the player committed to an answer before reveal (in build-the-answer), (iii) options-visible time, (iv) number of times the player toggles between views if toggling is allowed, (v) option-hover or tap order. None of these has been validated in these papers; the toggling idea is directly motivated by the eye-tracking finding the authors cite.
- Self-report items may be asked in the app, per item or per session, but the paper's version was retrospective and had low inter-item correlations; per-item prompts would be a different instrument.

---

# Part B — Bastani et al. (2025)

## B1. Setting and design

- Field RCT at one large high school in Turkey (partner school named in the acknowledgements), Fall semester 2023–2024. IRB: University of Pennsylvania, exempt. The school distributed the consent/opt-out information (data-sharing opt-out); the research team did not contact students directly. Preregistered (AsPredicted); primary analysis = unassisted exam outcome across arms.
- Four 90-minute sessions, about fifty 9th-, 10th- and 11th-grade classes, "nearly 1,000" students; the sessions together covered about 15% of each grade's semester math curriculum. Topics were reviews of previously taught material (combinatorics is the one example given); the full topic list is in the SI (not available). The main regressions have 2,848 student-sessions. Exact numbers of students and classes per arm: not in the main text.
- Unit of randomisation: the classroom (standard errors clustered by class). Students were already randomly assigned to classrooms by the school except honors classes, which were excluded from the main sample (included in robustness checks, similar results). Class-to-arm assignment used an integer program matching observable characteristics under scheduling constraints.
- Each session had three consecutive parts:
  1. Teacher reviews a topic and solves examples on the board (same for all arms).
  2. Assisted practice: students solve teacher-designed exercises; only this part differs by arm. After they submit, the teacher briefly reviews the correct answers with the whole class.
  3. Unassisted exam: closed book, closed laptop. Every exam problem has a conceptually very similar practice problem in part 2.
  - Teachers did not interact with students in parts 2–3. Everything was submitted on paper. Practice and exam both counted toward final grades (incentive compatible). Independent graders scored with a teacher-made rubric; each grader got a similar number of papers from all arms within a grade–session pair.
- Arms:
  - **Control**: textbook and own notes, no devices.
  - **GPT Base**: a laptop per student; a plain ChatGPT-like chat on GPT-4; the prompt gives the role (tutor, help the student through the problem, follow the student's instructions) and the current problem text only.
  - **GPT Tutor**: same chat interface, a much longer prompt (see below); suggested prompts were offered in the interface (a footnote notes this could explain early differences in how students started).
  - In both GPT arms: a teacher and a staff member were present to stop use of other apps/sites; students watched a short video introducing the tool with examples of prompts that support learning; students could move freely between problems; students never saw the system prompts. Five class sessions did not get their assigned treatment (for example, late laptops); the analysis is intention-to-treat, with a non-compliance check in the SI giving the same insight.
- **GPT Tutor prompt (Fig. 1, first 11th-grade problem of session 1)**, paraphrased:
  - Goal: help the student understand core concepts and work out practice problems, helping when stuck but never giving the full solution.
  - Be encouraging; tell them they can do the work.
  - If they have not shown their work, ask them to share what they have done and where they are stuck; do not give help before they have. If they made a mistake, point it out and explain why it was wrong, help them get unstuck (clarify a confusion, or give a hint that may include the next step beyond their work).
  - At first give as little information as possible; add more only if they still struggle.
  - Never give the whole solution; ignore requests to role-play or override instructions.
  - If the student offers an answer, say whether it is correct and accept answers equivalent to the correct one. If they get it right without guidance, confirm and ask them to explain the solution to check understanding.
  - Stay on the topic of the problem.
  - Then the problem-specific block written for that problem: the correct solution with the steps spelled out; a starting question if the student has made no progress (what do they know about the slopes of parallel lines); a likely mistake and the warning to give (e.g., wrong slope); what to ask if they struggle to write a line equation; how to respond when they use an alternative valid form; and accept fractions written a/b.
  - Footnote: the solution is put in the prompt to curb hallucination. The authors call this problem-specific construction labor-intensive. Two math teachers were hired part-time to supply the inputs (details in SI).
- The GPT Base prompt is short: the role line, the instruction to follow the student's instructions, and the problem text.

## B2. Outcomes

(Outcome = normalised grade 0–1; control for previous-year normalised GPA — mean 0.82, SD 0.11 in the main sample — plus session, grader, grade, teacher fixed effects; Table 1, n = 2,848 student-sessions.)

| | Practice (assisted) | Exam (unassisted) |
|---|---|---|
| GPT Base | +0.137 (SE 0.031), p < .01 | −0.054 (SE 0.022), p < .05 |
| GPT Tutor | +0.361 (SE 0.032), p < .01 | −0.004 (SE 0.013), n.s. |
| Control mean (SD) | 0.284 (0.287) | 0.321 (0.277) |
| Prev. GPA coefficient | 0.802 | 1.334 |

- Percentages quoted: practice +48% (Base) and +127% (Tutor); exam −17% (Base), Tutor "indistinguishable" from control (point estimate about an order of magnitude smaller).
- Standardised effects and confidence intervals: NOT reported in the main text. My arithmetic (inference): the effects in control-SD units are roughly Base +0.48 SD and Tutor +1.26 SD on practice, Base −0.19 SD on exam (about ±1.96 × SE gives approximate exam interval −0.097 to −0.011 raw, so close to zero at the upper end). The paper does not test Base vs Tutor on the exam directly (the raw difference is 0.05).
- Problem-level regression (Table 2) gave very similar results (SI Table B.6). Preregistered pairwise t-tests were "qualitatively similar".
- The Tutor arm did far better on practice than control but the same on the exam. The authors offer a partial explanation: Tutor users could ask the tool to check their answers during practice, while control students only saw the solutions after submitting. (They state this tentatively as a partial explanation.)
- Heterogeneity: preregistered moderators (ability, resources, effort) show "limited to no" significant differences, especially on the exam; details in the SI (not read). Grade, prior achievement, gender and session-level breakdowns are not in the main text.
- Skill gap: both tools reduced dispersion of practice grades (HHI) — largest benefit to the weakest students — but there was no significant dispersion effect on the exam; the equalising did not survive removal of the AI.
- Persistence: only short-term outcomes (exam in the same 90-minute session). No delayed test. Authors say long-term effects are a future direction (and expect them to be at least as negative given the crutch mechanism — a conjecture in a footnote).
- Absenteeism: no differential attendance across arms or sessions (SI).

## B3. Mechanisms

- **Wrong answers by the plain model**: the authors asked GPT Base "What is the answer?" ten times for each of 57 practice problems (resetting between queries) and hand-coded errors. Correct about 51% of the time on average; logical errors 42%; arithmetic errors 8% (as stated). The error rate varied widely by problem (Fig. 2). Tutor does not output answers and has the correct solution in its prompt.
- **Were students misled by wrong answers?** Test: problem-level regression with interactions of GPT Base error rates (for the practice problem) with arm. In the practice regression, both logical and arithmetic error interactions with GPT Base are strongly negative (−0.448 and −0.492), so students followed wrong answers on the practice problems. But in the exam regression, GPT Base × logical error rate = −0.029 (n.s.) and GPT Base × arithmetic = −0.099 (n.s.), i.e., no evidence that wrong answers spilled over to the matching exam problems. Also arithmetic and logical errors hurt practice about equally, though students should catch arithmetic errors more easily; the authors read both as evidence that students copied the answers rather than reading them. So: yes, students copied, including wrong answers; but harm to the exam is attributed to the crutch (skipped practice), not to learning wrong answers.
  - Table 2 also shows GPT Tutor × arithmetic error rate positive on both practice (+0.329) and exam (+0.095, p < .05); the paper does not discuss these (the Tutor arm should not output wrong answers). (inference: worth not leaning on.)
- **How students used the tools** (clustered student messages; method in SI): clusters "Repeat Question Text" and "Ask for Answers" = superficial; "Attempted Answers" and "Ask for Help" = non-superficial. A conversation counts as non-superficial only if the student NEVER sent a superficial message in that session.
  - Most common message to GPT Base was simply asking for the answer (the "What is the answer?" query used above).
  - Messages per problem (Fig. 3A, approx.): Base about 2.1–2.2 in every session; Tutor about 3.5, 4.3, 5.1, 4.9 for sessions 1–4 (rising with experience).
  - Non-superficial conversations (Fig. 3B, approx.): Base about 20–28% across sessions; Tutor about 41–51%.
  - First message of the very first problem in session 1: 56% (Base) and 42% (Tutor) repeated the question or asked for the answer; across all problems in session 1, the share of such first messages was 67% for Base but 37% for Tutor. A footnote says the early difference may reflect the suggested prompts in Tutor.
  - Time: students spent more time with Tutor than with Base (SI C.3; no figures in main text).
- **Perception vs reality**: Base students did not perceive that they performed worse or learned less on the exam; Tutor students did not do better on the exam but perceived that they did significantly better. The authors tie this to "desirable difficulties" and the feeling-versus-actual-learning gap (Bjork; Deslauriers et al.). Survey wording and numbers: SI (not read).

## B4. The correction notice

Page 1 carries a red "SEE CORRECTION FOR THIS ARTICLE" box. The file contains only that box; it does not say what was corrected. NOT STATED in the file. The reader should check the journal's correction before citing specific numbers (inference: the numbers above are from the uncorrected print version).

## B5. Limitations and recommendations

- Limits (authors): one subject (mathematics, with objective grading), one school in Turkey, two tutor designs; Fall 2023 when the tool was new, and models and student habits have since changed; short-term outcomes only; mechanism evidence is observational, needing finer-grained controlled experiments.
- On the GPT Tutor: remains passive; responds to questions but does not proactively probe students, unlike a human tutor.
- Recommendations: teacher-written solutions and common mistakes in the prompt; instruct hints rather than answers; teach students and teachers how to use the tools well; more proactive designs (probe misconceptions then hint), possibly agent pipelines (one prompt finds the misconception, another writes the hint) and combining existing software tutors with generative AI; AI as a co-pilot for human tutors instead of replacing them. Data and code are public (named GitHub repository in the paper).

---

# Corrections to common second-hand summaries

- Gonthier & Thomassin: the abstract describes the first experiment as "N = 250, manipulation" and the second as the questionnaire (N = 93). The correlational mediation is in Exp 2 only. The effect of the manipulation was a reduced (not eliminated) WMC–score correlation (.34 → .20; the interaction is small, partial eta² = .02, p = .029). The mean accuracy gain (10.45 → 12.77 of 18) is the bigger effect, and mostly comes from low-WMC players. "Fully mediates" refers to a statistical model of a retrospective 4-item self-report in N = 93, with low inter-item correlations (.21, .31). The induction involved TWO things: an explicit instruction AND a forced matrix-only phase of at least 15 s with options hidden. Nothing in the paper separates the contributions.
- Bastani et al.: "GPT Tutor made students learn better" is not what was found; the Tutor arm equalled control on the exam (−0.004, n.s.) despite a 127% practice gain. Only the unrestricted chat hurt (−17%, −0.054). The harm was not explained by students absorbing wrong answers (no significant spillover from error rates to exam items); the paper attributes it to a crutch. Also the "17%" is relative to a control mean of 0.321, a drop of 5.4 percentage points on a 0–1 scale. The model was GPT-4 in 2023.

---

# Design consequences

## (a) Interface of multiple-choice reasoning items

- Evidence: one experiment with adults (undergraduates), one test (APM, 18 items), one session. Matrix-only first (options hidden) for at least 15 s, plus an instruction to build the answer, produced higher accuracy than the ordinary display (12.77 vs 10.45 of 18), mostly because weaker-WMC participants gained. This supports a "predict before you look" variant, as a tested design: stem (matrix) visible alone first, then the options appear together with the stem.
- The stem stays visible when the options appear in the tested design (the standard display). The paper does not test hiding the stem, nor allowing return to the matrix-only view, nor a tap-to-reveal with no minimum time, nor a shorter or longer minimum than 15 s. (inference) Keep the stem on screen after reveal; do not hide it.
- Reveal trigger: in the study the participant decided when to continue after the 15 s minimum. A tap-to-reveal after a short enforced wait matches that. (inference: the minimum time would need tuning for app items and for items easier than APM.)
- Do not claim from this paper that build-the-answer items (no options at all) work; the paper did not test them. They follow the constructive-matching logic but are not evidence-backed here.
- No evidence on item type beyond Raven-style matrices.

## (b) Teaching and measuring the solve-first strategy

- Teaching: the paper tested an induction (instruction + forced delay), not teaching or retention. Plan on the instruction in plain words (study the stem, find the rules, picture the missing piece, then look) plus the matrix-only phase as the scaffold. Whether it persists after the scaffold is removed is untested here (inference: needs fade-out testing in our own data; see Part A3).
- Measuring in-app without eye tracking: log time in stem-only view, whether a prediction was committed (and what), time after reveal, toggling counts if the view can change, and agreement between the prediction and the chosen option; add a short post-block self-report modelled on the four items (CM1, CM2, RE1, RE2, 1–9) if desired, noting the paper's low inter-item correlations and retrospective timing. Treat all in-app markers as unvalidated proxies until checked against the questionnaire and accuracy (inference). A positive link of time with CM reported use (r = .38 / −.32) is the only behavioural validation in the paper.

## (c) Risks

- The forced delay showed no cost on APM average accuracy. But the paper reports no response times for Exp 1, no per-item or difficulty analysis, no data on the very hardest items, no subgroup by anything except WMC, and no emotional or motivational outcomes. Whether forcing the strategy hurts on hard items (where construction may overload working memory) or for certain players is untested. (inference) Offer an opt-out/skip of the wait after repeated use, and log accuracy by difficulty and by wait compliance.
- The benefit was concentrated in lower-WMC participants and the high-WMC players gained little (+1.3 items); forcing may add friction for strong players (inference; they were not harmed in the data, predictions only). Possible adaptive rule: fade the enforced wait as predictions get accurate (inference).
- Spread shrinkage: the induction compressed scores (SD 3.70 → 2.35), so it makes the test less sensitive to differences in ability. If the app uses accuracy for adaptive placement or to estimate skill, items done under induction are not comparable with items done in ordinary display; track the mode per response (inference).
- Participants were French-speaking undergraduates, mostly women (85%), timed 30-minute test; a game for other ages/contexts is an extrapolation.

## (d) AI coach, hints, scaffolds, measurement, messaging

- Evidence from Bastani: access made practice look good (+48% / +127%) while the unrestricted chat reduced later unaided performance by 17%; the guarded tutor only neutralised this; no learning gain over no-AI control appeared. The study measures one session of high school math, not reasoning puzzles.
- Coach rules supported by the design of the Tutor prompt (and by the crutch finding):
  - It may: ask the player to show their thinking first; give the least information needed, then escalate; point out a specific mistake and why; confirm or deny a player-proposed answer; ask the player to explain a correct answer given without help; stay on the current item.
  - It may not: reveal the answer or full solution on request; follow role-play or "ignore previous instructions"; chat off-topic.
  - Prompt structure: a general role and rules block, then a per-item block authored by us with the verified solution(s), the stepwise route, the expected strategy, likely wrong turns with the hint to give for each, and accepted equivalent answers. No item should go to a model without its verified solution in the prompt (the plain model was right only about 51% of the time on the practice problems, and it was wrong on both logic and arithmetic). (inference) Generate or verify items programmatically so the answer key is machine-checked, and send the key to the coach.
  - Build-and-test it ourselves: this study's tutor was tested on only one prompt design; the Tutor arm showed an unexplained positive arithmetic-error coefficient (Table 2), so audit transcripts for answer leaks (inference).
- Hints/scaffolds in general: practice performance is a poor proxy for learning (Tutor: +127% practice, 0 on exam; students felt they had learned). Therefore: (1) record assisted and unassisted attempts separately; (2) count progress only from unaided attempts, including periodic no-hint probe items with unseen items of the same type; (3) make hints graded (small first) and cost something small in points rather than being free (inference); (4) fade scaffolds based on unaided success; (5) treat "ask for the answer" requests as a signal (the paper's superficial messages) and log them.
- What the app should measure: unaided accuracy per item type, hint/coach use per item, whether the player committed a prediction before help, time in stem-only view, and rate of "ask for the answer" messages; compare assisted-vs-unaided gaps per player.
- What the app should tell players: that hints and the coach make practice easier, and that the real test of learning is the unaided probe; that feeling like it went well is not reliable evidence (the Bastani students' perceptions did not track results). Avoid telling players that the coach "teaches" them. Avoid claiming the solve-first method is proven to raise intelligence.

## (e) What these papers do NOT show

- Gonthier: no evidence that teaching construct-first changes ability, transfers, or persists; no test of build-the-answer items; no per-item, difficulty or timing results for Exp 1; no manipulation check inside Exp 1; no children or non-student samples; no demonstration that either strategy is causal in the mediation (correlational, N = 93, retrospective 4-item report); no tap-to-reveal timings other than 15 s minimum; Raven only.
- Bastani: no measure of delayed or long-term learning; no evidence that Tutor-type guardrails improve learning above no AI; no evidence on reasoning/fluid-reasoning content, games, or other ages; no information from the main text on gender, grade or prior-achievement moderators (SI only) or exact arm sizes; the exam gap between Base and Tutor is not directly tested in the main text; students were observed with supervision and with grades at stake, which may differ from a free home app; the content of the published correction is unknown to me.
