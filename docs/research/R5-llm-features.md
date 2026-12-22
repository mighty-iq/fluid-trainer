# R5 — LLM features for an offline-first Gf trainer

Started 2026-12-18 UTC. Sections appended as research proceeds.

## 1. AI tutors: harm and benefit

Note: fetched pages are tool-summarised extracts (WebFetch returns a small-model answer), so "FULL TEXT" below means the page was opened, not that every paragraph was read by me. Marked accordingly.

### 1.1 Bastani et al. 2025, PNAS
- Bastani, H., et al. (2025). Generative AI without guardrails can harm learning: Evidence from high school mathematics. PNAS 122, e2422633122. DOI 10.1073/pnas.2422633122. URL https://ideas.repec.org/a/nas/journl/v122y2025pe2422633122.html
- Read: ABSTRACT ONLY (RePEc record) + search-result snippets.
- Numbers: ~1,000 high-school students, GPT-4 tutors. Unguarded "GPT Base": +48% practice grades; guarded "GPT Tutor": +127%. With access removed, GPT Base students scored 17% worse than never-had-access controls; GPT Tutor's safeguards largely mitigated that harm.
- Design meaning: any model feature that answers for the learner is a crutch risk; the guarded version (hints, no direct solution) is the only defensible pattern. Practice gains are NOT evidence of learning (inference: the trainer should measure unaided performance, not in-session success).

### 1.2 Kestin et al. 2025, Scientific Reports
- Kestin, G., Miller, K., Klales, A., Milbourne, T., Ponti, G. (2025). AI tutoring outperforms in-class active learning: an RCT introducing a novel research-based design in an authentic educational setting. Sci Rep. PMC12179260 (https://pmc.ncbi.nlm.nih.gov/articles/PMC12179260/)
- Read: FULL TEXT (via extraction of PMC page).
- Numbers: Harvard intro physics, crossover RCT, 194 eligible; median post-test 4.5 (AI) vs 3.5 (in-class); effect size 0.63 (regression; authors say underestimate due to ceiling), 0.73–1.3 SD quantile. Median 49 min on task. Engagement 4.1 vs 3.6.
- Key design: system prompt alone could NOT reliably scaffold; the platform walked students through problem parts, and solutions were PRE-WRITTEN by experts so the model did not have to be correct. Limits: one course, GPT-4, authors co-developed the comparison condition, tutor accuracy rested on pre-written answers.
- Meaning: model = delivery of pre-authored, verified content; correctness lives in the data, not the model. Matches our static-bank architecture. Evidence is for content learning, not fluid reasoning (inference).

### 1.3 Tutoring RCT in UK classrooms (LearnLM)
- Arxiv 2512.23633 (Dec 2025), "AI tutoring can safely and effectively support students: An exploratory RCT in UK classrooms". https://arxiv.org/html/2512.23633v1
- Read: FULL TEXT of first ~100k of 157k characters (extraction). Preprint, exploratory, Bayesian.
- Numbers: 165 students Y9–10, 5 schools. Second-attempt remediation: static hint 65.4%, human 91.2%, LearnLM 93.0%. Transfer to next unit: LearnLM 66.2, human 60.7, static 56.2 (difference vs human 5.5 pts, CI includes 0). Expert supervisors approved drafts (74–76% unedited); audit of 3,617 drafts: 0 harmful, 5 factual errors (0.1%). Prompt: short Socratic reply, "do not give the answer".
- Meaning: Socratic non-revealing chat can work, but expert human supervision was in the loop — a static offline app has no supervisor, so the 0.1% error rate does not transfer unguarded (inference).

### 1.4 Code in Place GPT-4 RCT (Stanford)
- Nie, A., et al. (2024). The GPT Surprise: Offering LLM chat in a massive coding class reduced engagement but increased adopters' exam performances. arXiv 2407.09975. https://arxiv.org/pdf/2407.09975
- Read: extracted page (preprint).
- Numbers: 5,831 students; 14.2% used it; exam participation 48.5% → 44.1% (sig.); overall exam effect ~0.7 pts n.s.; adopters +6.8 (n.s. after correction; selection).
- Meaning: offering a model reduces engagement for some, and uptake is low. Optional LLM features will reach a minority; measure with intention-to-treat, not adopters only (inference).

### 1.5 LLM feedback on self-explanation
- "Practice Less, Explain More: LLM-Supported Self-Explanation Improves Explanation Quality on Transfer Problems in Calculus." arXiv 2604.00142 (2026). https://arxiv.org/pdf/2604.00142
- Read: extracted page (preprint, Prolific).
- Numbers: 3 conditions, analysed N=92 of 301. Post-test gains: no difference (open-ended β=+0.8%, p=.84). Transfer *explanation* quality +11.9 pp (d=0.44, p=.030) for open-ended LLM feedback. Fewer problems practised (16.9 vs 58.9). GPT-5.1 grader agreed with human consensus κ=0.78 (humans κ=0.70). Feedback intensity confounded.
- Meaning: LLM judgement of *verbal explanations against a rubric + reference* is feasible, and explanation prompts shift practice volume downward; explanation quality is a different outcome from test performance (inference: do not claim Gf gain).

### 1.6 Other found (SNIPPET ONLY, not opened)
- Pardos & Bhandari, ChatGPT-generated help vs human-authored hints on math (PMC11125466): headline per search listing is that gains were equivalent for hints that were human-vetted. Not read beyond title.
- Stanford SCALE "Research Notes: two emerging strategies for using AI in tutoring" (scale.stanford.edu) — not opened.

## 2. LLM-generated items and verification

### 2.1 ReSyn (LLM-written environments with verifiers)
- ReSyn: Autonomously Scaling Synthetic Environments (arXiv 2602.20117, 2026). https://arxiv.org/html/2602.20117
- Read: extraction of first ~100k of 124k chars; preprint.
- Pipeline: Claude 3.5 Sonnet v2 writes Python (instance generator + question renderer + verifier) per topic, 8 tries each; an LLM judge checks verifiability/completeness/difficulty scaling; second judge pass on rendered questions; calibration requires solve rate to drop significantly with difficulty. 418 environments survived. No human review of individual environments; no measured verifier error rate reported ("negligible" asserted).
- Meaning: the generate-code + verify-by-execution pattern works at scale for *text-verifiable* tasks. For our trainer the key is that a *deterministic* verifier (our solver) judges items, not another LLM judge. The paper's lack of measured error rate means we must measure our own (inference).

### 2.2 TransCoder (neurosymbolic ARC program synthesis)
- Learning to Solve Abstract Reasoning Problems with Neurosymbolic Program Synthesis and Task Generation (arXiv 2410.04480). https://arxiv.org/html/2410.04480v1
- Read: extraction. NOT LLM-written (custom neural generator over a 40-op typed DSL); included because of its validity filter: synthetic tasks are kept only if outputs are non-empty and vary with input; programs valid by construction (AST generation). 183,282-task synthetic eval set.
- Meaning: cheap structural filters (non-degenerate, input-dependent output) are worth building into our build-time verifier (inference).

### 2.3 Rule-based AIG for figural analogies
- Review "Automatic Item Generation of Figural Analogy Problems" (arXiv 2201.08450, 2022). https://ar5iv.labs.arxiv.org/html/2201.08450
- Read: extraction. Hornke & Habon rules explained ~40% of item difficulty; Sandia 840 generated items matched SPM difficulty; CSP generator matched Advanced Raven's; IMak study N=307 for 23 items: reliability/validity supported but rule count/type only partly predicted difficulty. Context-blind answer-set shortcut: models reached 70–90% on RAVEN without seeing the matrix; fixed versions dropped below 20%.
- Meaning: (a) procedural generation with rule parameters is established and defensible; (b) difficulty must be CALIBRATED on real players, not assumed from rule count; (c) check distractor construction to avoid answer-set shortcuts that also hit humans (inference).

### 2.4 Not found / gap
- I did not find an open peer-reviewed study of LLMs generating *novel figural matrix items* with human psychometric validation (see ACCESS.md). The closest listed items (IEA/Muszyński AIG-LLM report, Springer s13428-026-03082-1, AIME-CON 2026 sessions) were seen as search snippets only.

### 2.5 LLM-generated exam items, field evidence
- "Assessing the Quality of AI-Generated Exams: A Large-Scale Field Study" (arXiv 2508.08314, 2025). https://arxiv.org/html/2508.08314v1 — Read: extraction of first ~100k of 119k chars; preprint; non-random assignment.
- Numbers: 91 classes, 1,686 students; o3-mini generate→AI-judge→refine loop; AI items easier (β −0.45 vs 0.35; 60% vs 39% correct), discrimination 1.3 vs 1.2, test information 3.85 vs 2.61. NO item-error rate reported and no measure of what the judge filter missed.
- Meaning: LLM items can discriminate fine but come out EASIER and error rates are unmeasured; text MCQ on course material, not figural reasoning (inference: cannot generalise to Gf items). Always re-calibrate difficulty with player data.

## 3. Where LLMs are unreliable judges

### 3.1 ARC Prize 2025 Technical Report
- ARC Prize 2025: Technical Report (arXiv 2601.10904). https://arxiv.org/html/2601.10904v1 — Read: extraction (first part).
- Numbers: Kaggle ARC-AGI-2 private top 24.03% (NVARC, ~$0.20/task); TRM 7M params 45% ARC-AGI-1 / 8% ARC-AGI-2; Poetiq refinement harness on Gemini 3 Pro 31% @ $0.81/task → 54% @ $31/task. ARC-AGI-1 human testers 97–98%. Authors flag leakage/overfit risk (semi-private exposed to APIs).
- Meaning: even the best LLM systems are at roughly 50% on ARC-AGI-2 only at high compute; a cheap model should not be trusted to say whether a novel puzzle has a unique rule.

### 3.2 ARC-AGI-2 paper
- ARC-AGI-2: A New Challenge for Frontier AI Reasoning Systems (arXiv 2505.11831). https://arxiv.org/html/2505.11831v1 — Read: extraction.
- Numbers: 407 humans, 1,848 test pairs, 13,405 attempts; final tasks solved by 75% of attempters on average; every task solved by ≥2 people within 2 attempts. May-2025 frontier scores: o3 3.0%, Claude 3.7 0.9%. Design: multi-rule, multi-step, contextual rules, in-context symbols.
- Meaning: stale (May 2025) scores; use only as proof that humans were far ahead then. Human testing across hundreds of people was needed to certify tasks — our analogue is player telemetry.

### 3.3 ARC-AGI-3
- ARC-AGI-3 (arXiv 2603.24621, Mar 2026). https://arxiv.org/html/2603.24621 — Read: extraction (nearly all).
- Numbers: interactive game environments; humans solve 100%; frontier models <1% at release (Opus 4.6 0.50%, Gemini 3.1 Pro 0.40%, GPT 5.4 0.20%). 486 humans, 2,893 attempts.
- Meaning: novel-rule exploration remains LLM-hard. By Dec 2026 scores may have changed (inference; I did not open the live leaderboard https://arcprize.org/leaderboard).

### 3.4 Abstract visual reasoning in MLLMs
- VisuRiddles (arXiv 2506.02537v2). https://arxiv.org/html/2506.02537v2 — Read: extraction. Best off-the-shelf models ~34–35% vs humans ~59–68% by category; chance 25%; handing the model a structured perceptual description lifted Sudoku 0%→65%: perception, not reasoning, is the bottleneck.
- VRIQ (arXiv 2602.05382, 2026). https://arxiv.org/html/2602.05382 — Read: extraction. Abstract-puzzle accuracy: humans 90.3%; Claude Opus 5 47.0%; Gemini 3.1 Pro 41.3%; one GPT variant 70.9%; 17 non-frontier models ~26.8%. Even given a correct description the strongest models miss ~9–12%. Possible contamination of items.
- Meaning (inference): NEVER let an LLM (a) decide the correct answer of a figural item, (b) judge whether two rules are equivalent, (c) rate difficulty, (d) tell a player their answer is wrong on a figural item. Correctness must come from the generator's ground truth / a deterministic solver. LLMs may only talk about items AFTER the correct answer and rule are supplied as text.

### 1.6 (replaces earlier snippet-only note) LLM-written hints vs human hints, and over-reliance
- Pardos, Z. A., & Bhandari, S. (2024). ChatGPT-generated help produces learning gains equivalent to human tutor-authored help on mathematics skills. PLoS ONE. PMC11125466 https://pmc.ncbi.nlm.nih.gov/articles/PMC11125466/ — Read: extraction of first ~100k of 154k chars.
- Numbers: 274 MTurk participants; learning gain ChatGPT hints 17%, human hints 11.62%, no-hint 1.85%; ChatGPT vs human not separable (p=.416). 32% of ChatGPT-generated help FAILED quality checks (wrong work and wrong answer); self-consistency over 10 samples cut that to 0–2% in algebra but 13% in statistics. Every hint was human-reviewed before use.
- Meaning: LLM hints are as good as human hints ONLY after review; raw error rate for a 2023-era model was a third. => generate and verify at build time, never serve unreviewed generations to learners (inference). Short-term gain on 3 items, MTurk; weak generalisation.
- Impact of AI Tools on Learning Outcomes: Decreasing Knowledge and Over-Reliance (arXiv 2510.16019, 2025). https://arxiv.org/html/2510.16019 — Read: extraction; preprint, N≈100, design disrupted mid-term. Results MIXED: AI group scored higher on two midterms and a paper true/false test, no difference on final; authors nonetheless interpret as less knowledge/offloading. I treat it as weak, ambiguous evidence; do not cite as proof of harm.
- Others in search results, SNIPPET ONLY: Lehmann et al. "AI Meets the Classroom" (arXiv 2409.09047), NBER conference paper f236743, Stanford SCALE research notes.

## 4. Personalised / "bridging" examples

- Lin, L., Lin, X., Zhang, X., & Ginns, P. (2024). The personalized learning by interest effect on interest, cognitive load, retention, and transfer: a meta-analysis. Educ Psychol Rev 36(3). DOI 10.1007/s10648-024-09933-7. https://ouci.dntb.gov.ua/works/4OoNwAN4 — Read: CITATION ONLY (page had no abstract; X-MOL page was a bot gate). I could not retrieve effect sizes. Logged in ACCESS.md.
- Walkington (2013) — SECONDARY only: the Contextualizing-Problems paper below cites Walkington 2013 for benefits of interest-matched contexts; I did not open Walkington.
- Contextualizing Problems to Student Interests at Scale in an ITS Using LLMs (arXiv 2306.00190, 2023). https://arxiv.org/pdf/2306.00190 — Read: extraction. GPT-4 rewrote algebra cover stories with rules (don't change values; deeper not surface; same question). No formal evaluation; no learning data; poor at diagrams/graphs; teacher can preview/edit.
- Teachers-in-the-loop personalisation of math tasks (arXiv 2602.15876, 2026). https://arxiv.org/pdf/2602.15876 — Read: extraction. 143 personalised problems, 7 teachers; students rated interest only 2.46/5 and closeness 2.53/5 (about half gave 1–2); students disliked references that missed their taste, wanted specific pop-culture items. No learning measure, no control.
- Meaning (inference): evidence for personalised cover stories improving learning is indirect (meta-analysis exists, numbers not read); evidence that LLM-personalised text lands well is weak. A generic, well-crafted, human-written bridge probably equals a model-written one. Bridging must not replace the puzzle practice; show it AFTER the item, optional, and short. Risk: a wrongly-stated principle in a bridge teaches a false rule. For transfer, abstract principle + two or more varied examples is the safe pattern (inference from general transfer literature, not read here).

## 5. Feasibility in a static offline page

### 5.1 Anthropic direct browser access (BYOK)
- Simon Willison, "Claude's API now supports CORS requests" (23 Aug 2024). https://simonwillison.net/2024/Aug/23/anthropic-dangerous-direct-browser-access — Read: extraction (secondary, blog). Header `anthropic-dangerous-direct-browser-access: true` enables browser calls; author says OK for bring-your-own-key, bad pattern for shipping a developer key.
- DEV Community BYOK example https://dev.to/sendotltd/calling-the-anthropic-api-directly-from-the-browser-a-150-line-byok-comparison-tool-for-opus--nh — Read: extraction (SECONDARY, third-party). Headers: x-api-key, anthropic-version 2023-06-01, the dangerous header, content-type JSON. Key in localStorage; anyone with dev tools can read it.
- NOT read: Anthropic's own docs on this header (no search returned an official page; see ACCESS.md). Verify against Anthropic docs before building (inference).
- Mitigations (inference): key only user-supplied; stored in sessionStorage by default with opt-in localStorage; never in URL; strict CSP (`default-src 'self'`; `connect-src` limited to api.anthropic.com / openrouter.ai) set via meta tag since GitHub Pages cannot set headers; no third-party scripts (an XSS or a CDN script can exfiltrate the key); recommend users create a key with a low spend cap; send only the item text and the learner's typed words, never telemetry; show the user exactly what is sent.

### 5.2 OpenRouter
- OpenRouter OAuth PKCE docs. https://openrouter.ai/docs/use-cases/oauth-pkce — Read: extraction. Browser PKCE flow (S256 challenge; exchange code at /api/v1/auth/keys returns a user-scoped key); optional USD credit limit and expiry on the authorisation URL; default no limit/no expiry; docs advise not persisting the key in browser storage. Docs do not state whether the browser-side CORS call to the exchange or to inference works (NOT confirmed — test before relying).
- Meaning: PKCE removes copy-pasting keys and allows a credit cap and expiry; set a small cap and short expiry (inference). A reduced-trust option vs a pasted key.

### 5.3 WebGPU and on-device models
- web.dev, "WebGPU is now supported in major browsers" (25 Nov 2025). https://web.dev/blog/webgpu-supported-major-browsers — Read: extraction. Android Chrome since 121 only on Android 12+ with Qualcomm/ARM GPUs; iOS/iPadOS 26 Safari; Chrome/Edge desktop since 113; Firefox Windows 141, macOS ARM 145; Linux and Firefox Android in progress. Live status not checked (page points to gpuweb wiki).
- Llamas on the Web (arXiv 2605.20706, 2026). https://arxiv.org/html/2605.20706 — Read: extraction of first ~100k of 147k. Tested 0.23–3.11 GB models over 16 GPUs; low-power phone GPUs decode roughly 4–17 tok/s and only the four smallest models fit; iOS Safari tab memory <500 MB; some frameworks leaked memory to ~10 GB.
- WebLLM (arXiv 2412.15803). https://arxiv.org/html/2412.15803v2 — Read: extraction. Up to 80% of native speed; Phi-3.5-mini 71 tok/s and Llama-3.1-8B 41 tok/s on MacBook Pro M3 Max in Chrome Canary; OpenAI-style API. Offline caching not covered by the page I read.
- Chrome Prompt API (Gemini Nano). https://developer.chrome.com/docs/ai/prompt-api — Read: extraction (retrieved 2026-12-18). Web pages from Chrome 148; desktop only (no Android, no iOS); needs ≥22 GB free disk, >4 GB VRAM, 16 GB RAM, 4 cores; languages en/ja/es/de/fr.
- transformers.js: no source opened (search returned none). Not relied on.
- Meaning (inference): a ~0.3–1B model on a phone gives ~4–17 tok/s, a 100–300 MB+ first download, and weak instruction-following; fine for a one-sentence rephrase, not for judging a figural rule. On-device LLM must be a lazy opt-in extra, never in the single HTML file (the one-file offline constraint rules out bundling weights; weights must be fetched and cached by user choice). Desktop-only built-in Prompt API cannot serve a phone-first community.

### 5.4 Build-time generation with a verifier (the offline alternative)
- Evidence for the pattern: ReSyn (§2.1) = LLM writes generator + verifier in code, executable checks filter; Pardos & Bhandari (§1.6) = generate, then review, then self-consistency; Kestin (§1.2) = pre-written solutions; the AIG review (§2.3) = rule-based generators with calibrated difficulty.
- Recommended (inference): LLM at build time proposes (a) generator code in our DSL, (b) hint/explanation text, (c) bridge text. A deterministic solver + validators run all items: unique-answer check, distractor-not-also-correct check, non-degenerate check, difficulty features logged. Text is human-reviewed in a sample then spot-audited; ship the result as static JSON. This costs nothing at runtime, works offline, is cacheable, and keeps the app one file plus a data blob.

## 6. Recommended design (all (inference) unless cited)

Principle: the model is never the source of truth for correctness. Truth = generator/solver output stored with the item. Model touches only text that follows from that truth, and the app works fully without any model.

| # | Feature | Guardrail | Fallback with no model | Measure help/harm |
|---|---|---|---|---|
| A | Build-time item generation: LLM writes generator programs in our DSL; solver verifies | Unique solution under solver; distractors fail the rule; non-degenerate output; human playtest before an item enters scored pool; calibrate difficulty from player data not from rule counts (AIG review) | Hand-written/procedural generators already in app | Per-item stats from play: solve rate, time, item-total discrimination; drop items with negative discrimination or >X% flagged "unfair" |
| B | Build-time hints (3 levels: nudge → rule-class → worked), explanations, bridge texts, human-reviewed, shipped as JSON | Pre-written, never generated live; hint ladder never reveals the answer before an attempt (Bastani guarded tutor; Kestin pre-written solutions); reviewed sample + rule-consistency check against generator's rule label | Same JSON (it IS the baseline); a generic template | Randomise hint ladder on/off by session (local, player-visible opt-out); compare unaided accuracy on later same-rule items, not in-session correctness |
| C | Live "Explain it back" feedback on the learner's own words about the rule (BYOK or on-device) | Model gets the verified rule text + answer as ground truth and compares; may say "matches / misses X"; never grades the figural answer; never reveals the answer; can't alter the score; show it as advisory; rate-limited; user sees what is sent | Self-check: show the stored rule explanation and let the player tick "I had it / partly / no" | Local A/B: with vs without feedback, outcome = accuracy on transfer items of same rule in new surface form 24h later (and explanation-length trend). Evidence base is thin (one Prolific study, d=0.44 on explanations, no test gain, fewer problems done) |
| D | Optional live "Why this matters in your life" bridge | Shown only after the item is solved and the rule text is fixed; the model may only re-skin an approved bridge with the player's typed interest; constrained to ≤2 sentences; no new claims about the principle; the player can hide it | Static bridges from B | Compare later transfer and session length with/without; track "hide" rate and ratings (evidence of benefit is weak: students rated LLM-personalised items ~2.5/5) |
| E | On-device small model (opt-in download) | Same rules as C, but only rephrasing (tiny model); feature detect WebGPU; abort on low memory | Not offered | Same as C, plus completion rate/latency |

Do NOT build: LLM answer-checking of figural items; LLM difficulty rating; LLM free chat tutor (Bastani unguarded harm; Code in Place lowered engagement); live generation of new scored items; LLM judgement of whether two puzzles are "the same rule".

Measurement design (inference): keep everything on-device; randomise at session level with a stored seed; primary outcome = unaided performance on held-out items after a delay (≥24 h), secondary = time, hint use, quit rate. Because Bastani showed practice scores rise while later unaided scores fall, never use in-session accuracy as the success criterion. Small community N means underpowered per-person tests; report effects with intervals and let players export an anonymised CSV for pooling if they choose.
