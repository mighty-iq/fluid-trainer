# R4 — Landscape, gamification, UX (started 2026-12-18 UTC)

## Source log (append-only; read level in brackets)

### S1 Sailer & Homner 2020 — The gamification of learning: a meta-analysis
Educ Psychol Rev 32:77–112. https://link.springer.com/article/10.1007/s10648-019-09498-w (DOI 10.1007/s10648-019-09498-w). READ: FULL TEXT via fetch summary (page ~100k chars; summarised by fetch tool, so treat as near-full/SECONDARY-ish).
Numbers: cognitive g=.49 [.30,.69] k=19 N=1686; motivational g=.36 k=16 N=2246; behavioral g=.25 k=9 N=951. High-rigor subset: only cognitive held (g=.42, k=9); motivational (.22) and behavioural (.27) n.s. Moderators: game fiction no effect on cognitive/motivational; competition+collaboration beat competition alone (motivational) and beat no social interaction (behavioural); informal settings had smaller cognitive effects than school.
Design meaning: gamification helps learning modestly; motivational effects are fragile under rigorous designs → don't rely on points/badges to carry engagement. Cooperative framing > pure competition (inference for seeded-daily sharing).

### S2 Habgood & Ainsworth 2011 — Motivating children to learn effectively: intrinsic integration
J Learn Sci 20(2):169–206. https://nottingham-repository.worktribe.com/output/23577510 . READ: ABSTRACT ONLY (repository summary).
Numbers: Study 1 N=58 (2 h; intrinsic > extrinsic > control learning gain); Study 2 N=16 free-choice: ~7x longer playing intrinsic version.
Design meaning: the core verb of the game must BE the skill (rule induction / completing the matrix), not a wrapper (coins for correct answers). Small N; children 7–11 (extrapolation to adults = inference).

### S3 Brain Workshop (dual n-back, Python)
https://sourceforge.net/projects/brainworkshop/ ; GitHub fork https://www.github.com/ktec/brainworkshop . READ: product page via fetch.
Licence: GPL v2.0 (SourceForge). Last release 2015-07-10. Windows/Mac/Linux desktop; no web.
Design meaning: GPL ⇒ code cannot be copied into a non-GPL-compatible app; use only ideas (adaptive n level by accuracy thresholds). Note: n-back is working-memory, not Gf content; transfer claims contested (see R1). Abandoned since 2015 = no mobile/web equivalent.

### S4 Deci, Koestner & Ryan 1999 — extrinsic rewards & intrinsic motivation meta-analysis
Psychol Bull 125(6):627–668. DOI 10.1037/0033-2909.125.6.627. Fetched copy: https://depts.washington.edu/techdocs/papers/deciExtrinsicRewardsAndIntrinsicMotivation99.pdf . READ: FULL TEXT (first 100k of 248k chars via summariser; abstract+results covered).
Numbers: 128 studies. Overall free-choice d=-0.24 (101 studies); self-report interest d=0.04. Expected tangible rewards: free-choice d=-0.36 (92 st.). Unexpected tangible: ~0. Engagement-/completion-/performance-contingent: d=-0.40/-0.36/-0.28. Verbal praise (informational feedback): d=+0.33 free-choice, +0.31 interest. Tangible worse for children.
Design meaning: expected rewards tied to doing/completing the task cut later voluntary return to it. Rewards that are unexpected, or informational feedback (competence-affirming), do not. (inference) Therefore: no points/coins for completing items; give informative feedback + unexpected discovery instead.

### S5 Ryan, Rigby & Przybylski 2006 — Motivational pull of video games (SDT)
Motiv Emot 30:344–360. DOI 10.1007/s11031-006-9051-8. READ: ABSTRACT ONLY.
Findings: 4 studies; perceived in-game autonomy and competence predicted enjoyment, preference, wellbeing change, and intuitive controls/presence; Study 4 (online community) autonomy, competence, relatedness each independently predicted enjoyment and future play. N not retrieved.
Design meaning: (1) competence = clear feedback, fitting challenge; (2) autonomy = choose what/when/how hard, no forced path; (3) relatedness = shared daily seed/community without ranking pressure; (4) intuitive controls themselves count as a motivational feature (supports Part C).

### S6 Koivisto & Hamari 2019 — Rise of motivational information systems (gamification review)
Int J Inf Manage 45:191–210. DOI 10.1016/j.ijinfomgt.2018.10.013. https://webpages.tuni.fi/gamification/2019/06/24/the-rise-of-motivational-information-systems-a-review-of-gamification-research/ . READ: SECONDARY (project-page summary; full PDF blocked by bot-protection).
Numbers: 819 studies screened/categorised, 273 empirical analysed. Results lean positive but "remarkable" share mixed. Points, badges, leaderboards are the dominant implementations. Theory incoherent.
Design meaning: evidence base is weak on *which* element works; PBL trio is the most common but least theoretically supported (inference) — prefer mechanics with clear SDT/learning rationale.

### S7 "When Gamification Spoils Your Learning" — Duolingo case study (arXiv 2203.16175)
https://arxiv.org/pdf/2203.16175 (Nov 2022 CSCW-type paper; authors not recorded). READ: FULL TEXT (≈100k chars, via summariser).
Method: content analysis of 357 posts + 30,618 forum comments (2012–2021) + 15 interviews. Findings: "gamification misuse" — users chase points/leaderboard rank over learning; anxiety over leagues; XP farming, cheating, "herding"; one 110-day-streak loss → abandoned account (anecdote). Recs: optional game features, rewards that don't pay equally for easy repeats, personalised leaderboards, explain why.
Design meaning: ranked leagues are the harm vector; streak anxiety evidence here is qualitative/anecdotal only (no RCT found in my searches — state this honestly). (inference) No ranking, nothing that rewards volume.

### S8 Wardle GDC 2022 talk write-up (Game Developer)
https://www.gamedeveloper.com/marketing/josh-wardle-reflects-on-the-the-unconventional-road-to-wordle-s-success . READ: SECONDARY (trade-press write-up of talk).
Mechanics: one puzzle/day (borrowed from NYT crosswords); target ~3 minutes; player-invented emoji grid (colour squares, no answer spoiler) built in; no share URL on purpose; word list curated so answer is usually familiar → avoid "cheated" feeling; he valued limited play over engagement-maximising; spread via family/group chat first. No streak/ads discussed in article (the NYT version later added streak stats — inference/known, not sourced here).
Design meaning: seeded daily puzzle + spoiler-free result grid is the cheapest social loop; limiting play is a feature. For us: "daily seed" optional, not a chain; share card shows pattern of attempts, not a streak.

### S9 FTC v. Lumos Labs (Lumosity), Jan 2016
https://ftc.gov/news-events/press-releases/2016/01/lumosity-pay-2-million-settle-ftc-deceptive-advertising-charges . READ: FULL TEXT of press release.
Facts: $2M redress, $50M judgment suspended; deceptive claims of improved work/school performance and delayed decline; testimonials from prize contests undisclosed; auto-renew notification; must hold competent scientific evidence for future claims.
Design meaning: never claim real-world transfer; state plainly what the trainer is (practice with rule-finding puzzles) and the transfer evidence is contested (see R1).

## PART A — Landscape sources

### A1 Simon Tatham's Portable Puzzle Collection
https://www.chiark.greenend.org.uk/~sgtatham/puzzles/doc/intro.html (v20261129 shown) ; generator write-up https://www.chiark.greenend.org.uk/~sgtatham/quasiblog/mines-solver/ . READ: FULL (intro page + Mines-solver blog).
Licence: MIT (code may be reused with attribution/notice) — most permissive in this landscape. ~40 small puzzles, few-minute sessions, desktop/web ports; many re-implementations of known puzzles.
Generator method (Mines write-up): generate-and-test with a human-like solver; accept grid only if solver can finish it from the start; "perturb" when stuck, then re-verify; discard if not converging. Uniqueness for other puzzles (e.g. Unruly/Solo) is by the same solver-in-the-loop idea — NOT confirmed by me from source; (inference) check sgtatham source `unruly.c` before relying on it. Difficulty = which deduction rules the solver needs (inference/known from game presets, not read).
Design meaning: for Gf items, generate-and-verify with an independent solver (unique answer + rule-count as difficulty), and ship a known-good answer-checker. Reusable MIT code/ideas, but puzzles are logic-grid, not matrix reasoning.

### A2 ARC-AGI-3 human testing (ARC Prize)
https://arcprize.org/blog/arc-agi-3-human-dataset ; paper https://arxiv.org/abs/2603.24621 . READ: blog FULL via summariser; paper NOT read.
Numbers: 458 public participants, 90-min in-person sessions (~$130 + $5/environment solved), first-run single attempt each environment, no instructions beyond one modal; 145/342 plays solved on 25 public demos; solve rates 10/10 to 2/12; every environment solved by ≥2 humans; "luck" effects (one early choice locks out optimum) led to baseline = median human per level, cap 115%.
Design meaning: (1) interactive discovery with NO text instructions is testable at human scale; (2) item pool must be play-tested and bad/lock-out items dropped; (3) a lock-out ("soft-lock") must not exist in our items — always allow undo/reset. Licence of the interface not checked; do not copy.

### A3 Baba Is You (Hempuli)
https://www.gamedeveloper.com/design/designing-i-baba-is-you-i-s-delightfully-innovative-rule-writing-system . READ: SECONDARY (article summarised; text-free teaching not directly addressed).
Mechanics: starts as lenient Sokoban; areas organised by the word introduced; harder levels using the same word are tagged "Extra" so players can skip and return; "Variant" levels replay a puzzle with the obvious trick disabled; early levels very forgiving; world map made part of the rule system; undo/restart central. Cut levels that couldn't isolate one interaction.
Teaching: one new word per area, safe sandbox first, rule is *visible and manipulable*. Difficulty: opt-in side branches rather than a forced ramp. Complaints (colour only): late "Extra"/Special levels very hard; people stuck without hint ladder (community knowledge, unsourced → colour).
Design meaning: introduce one rule-type at a time; keep an optional "Extra" lane; "variant" = same structure with the habitual rule inverted (good Gf item family: rule-switch).

### A4 The Witness (Blow)
https://gamedeveloper.com/design/gaming-moments-01-how-the-witness-breaks-the-rules-of-puzzle-design-and-gets-away-with-it . READ: SECONDARY (one article).
Mechanic: a locked door shows unexplained symbols; player fails, finds nearby panels that introduce each symbol with gradually harder examples, returns and solves = "Aha". Rules are never stated; each panel is a minimal experiment (one new idea, solution unique).
Design meaning: "failure first, lesson nearby, return" is a text-free onboarding loop; a Gf item family can be sequenced as a mini-curriculum of examples where the rule is *inferable from earlier solved items*. Complaints (not sourced here): some late panels need hidden-environment knowledge; no hint system.

### A5 Outer Wilds (Mobius)
https://www.gamedeveloper.com/design/live-die-repeat-how-i-outer-wilds-i-piques-curiosity-in-an-ambivalent-solar-system . READ: SECONDARY.
Mechanic: compact world, time loop in which only knowledge persists, deliberately NO collectibles/upgrades so curiosity is the only reward; information gated by "readiness to care"; thousands of hours of playtest to tune small discoveries.
Design meaning: knowledge-as-progression ("what I now understand") is the harm-free meta-progression; for a trainer: persistent record of *rules you have discovered* rather than points. Complaint colour: lacking hints, players stuck/feel aimless (unsourced).

### A6 Return of the Obra Dinn (Pope) — via Emily Short
https://emshort.blog/2019/06/06/return-of-the-obra-dinn-lucas-pope/ . READ: SECONDARY (review/discussion).
Mechanic: deduce identity/cause/killer from scenes; review evidence in a book; hints are external. Complaints: identification "laborious and fiddly," some precision needed (Short). Known-from-memory (UNSOURCED, inference): fates are only confirmed in batches of three correct, which gives feedback without letting brute-force.
Design meaning: batch-confirmation = feedback that rewards reasoning over guess-and-check; avoid fiddly UI cost for the deduction itself.

### A7 Zachtronics open-ended puzzle design (GDC 2019)
https://gamedeveloper.com/design/video-zachtronics-approach-to-open-ended-puzzle-design . READ: ABSTRACT ONLY (talk blurb). Only usable fact: designers ship puzzles they haven't fully solved; players find own solutions. Histogram/score-distribution mechanic is from my memory (UNSOURCED, inference): after solving you see where your cost sits relative to others.
Design meaning: after-solve comparison to a *distribution* (not rank) offers mastery pull without ladders; but Gf items have one answer, so apply only to "build" tasks where multiple solutions exist (e.g. fewest moves/pieces).

### A8 NYT Connections — Raph Koster critique
https://www.raphkoster.com/2023/09/02/why-nyts-connections-makes-you-feel-bad/ . READ: FULL (blog).
Points: 16 words/4 hidden groups; 4 mistakes allowed; wrong guess "prunes the trivia space, not the logic space" (little learning); red herrings should be fewer than allowed mistakes; difficulty feels arbitrary/knowledge-elitist; praised Word Dad (any valid solution accepted, no penalty for invalid, rarity scoring); suggests solver to check puzzle quality.
Design meaning: make failure informative (each wrong try must narrow the *rule* space); avoid trivia/culture-loaded items (also a fairness issue for Gf); accept any valid solution where several exist; use a solver to certify items have no ambiguous answers. NYT Games' daily-share/streak-stat loops (Wordle, Connections, Strands): SECONDARY only via Wardle talk above; NYT help-centre page for Connections appeared in search but was not fetched.

### A9 Commercial brain trainers (Lumosity, Elevate, Peak, CogniFit, NeuroNation; BrainHQ)
https://unstar.app/blog/lumosity-elevate-peak-cognifit-neuronation-brain-training-apps-ranked-2026 . READ: SECONDARY, and a weak one (review-analysis firm selling sponsored placements; complaint patterns from its own review sampling). Plus S9 (FTC, full). Treat as COLOUR only.
Mechanics recorded (no branding): 20–50+ short minigames across memory/attention/speed/problem-solving/language; free tier capped at ~3 games a day; subscription ~US$9–12/month or ~US$35–120/year; daily "workout" sessions; per-domain scores; streak pressure noted for Lumosity; Elevate = reading/maths/writing/speech; Peak adds sleep/mood tracker and a coaching upsell; CogniFit = assessments → personalised programme.
Complaints (colour): library goes stale in weeks to months; renewal price jump / web-only cancellation; paywall prompt before score screen; scores with no interpretation; thin variety; speech recognition errors; streak pressure.
NOT found / not stated: which of them has matrix-style reasoning items; how each adapts difficulty. BrainHQ: not fetched (no source read) — state as gap.
Design meaning: (1) the real market failure is *content exhaustion + opaque scoring + monetised friction*; a free trainer with a seeded generator never runs out; (2) show what a score means (item type, rule count) not an unexplained "brain index"; (3) no daily caps/paywall prompts; (4) no transfer claims (S9).

### A10 Brilliant
https://thinkableletters.substack.com/p/brilliant-is-brilliant-but-should . READ: SECONDARY (opinion piece, n=125 survey of unknown sampling).
Mechanics: interactive problems that reward thought process; no timer; learn-by-doing. Survey colour: learners rated progress bars, achievements, feedback and concept maps highest; avatars and virtual currency negative. Product help/store pages appeared in search but were not read.
Design meaning: concept-map-style "what I've mastered" display and progress bars are liked; virtual currency is not (low confidence).

## PART B — Mechanics research sources

### B1 Wilson, Shenhav, Straccia & Cohen 2019 — The Eighty Five Percent Rule for optimal learning
Nat Commun 10:4646. DOI 10.1038/s41467-019-12552-4. https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579 . READ: FULL (first 100k of 135k chars via summariser).
Numbers: for gradient-descent learners on binary classification, fastest learning at ≈85% training accuracy (error ≈15.87%); ≈82% under Laplacian noise, ≈75% Cauchy; Bayesian perfect-memory learners show no sweet spot. Link to flow/engagement is proposed, untested.
Design meaning: target ~80–85% success is a defensible *starting* difficulty target for DDA, not a law for humans (inference); Gf items are not binary classification and humans aren't SGD learners. Use as prior, validate with our own pilot data. For harm-free DDA: adjust silently within a visible "level" the player can override (autonomy).

### B2 Shin & Kim 2019 — Homo Curious: Curious or Interested? (curiosity review)
Educ Psychol Rev 31:853–874. DOI 10.1007/s10648-019-09497-x. https://link.springer.com/article/10.1007/s10648-019-09497-x . READ: ABSTRACT/summary only (narrative review; no effect sizes).
Findings: curiosity = aversive information-gap state vs interest = positive affect; recs: create an "optimal gap" (exception right after basics), withhold information, scaffold to reduce perceived effort, prompt informative feedback; immediate feedback raised curiosity in a cited study.
Design meaning: a near-miss ("your answer fits 2 of 3 relations") creates a gap and prompts retry; but too big a gap = frustration. Loewenstein 1994 itself (Psychol Bull 116:75–98) was NOT opened → ACCESS.md.

### B3 Balci, Secaur & Morris 2022 — badges and leaderboards RCT-like (2x2)
Educ Inf Technol (2022). https://pmc.ncbi.nlm.nih.gov/articles/PMC8916940 . READ: FULL (first 100k of 149k chars).
Numbers: Exp1 N=102, Exp2 N=88, random assignment to badges/leaderboard/both/none in online physics courses: NO effect on academic performance; students liked them (self-report, unvalidated scale); 44% (Exp1 leaderboard-only) and 10% (Exp2) found rank comparison discouraging; ceiling effect (≈70–77% got A). Limitations: single instructor, symbolic badges.
Design meaning: badges/leaderboards don't improve learning; leaderboards harm a minority → no leaderboard. If anything, private "personal best" records and rule-discovery marks.

### B4 Gamification in Duolingo (S7) and Koivisto & Hamari (S6) cover "streak/leaderboard misuse". 
Streak evidence status: I found NO peer-reviewed experimental study of streak-induced anxiety in my searches — only the qualitative S7 and practitioner blogs (a Mobbin "859 streak designs" post, Decision Lab "streak creep" post appeared in search; NOT opened). Treat streak harm as plausible and supported by loss-aversion theory + S7 anecdotes, not quantified (inference). Our rule (no streaks) therefore rests on the design brief plus S4 (expected contingent rewards undermine free-choice return) rather than on an RCT.

### B5 Rodrigues et al. 2022 — Gamification novelty effect, 14-week quasi-experiment
Int J Educ Technol High Educ 19:… (2022). DOI 10.1186/s41239-021-00314-6. https://link.springer.com/article/10.1186/s41239-021-00314-6 . READ: ABSTRACT/summary (authors beyond "Rodrigues" per search listing; verify).
Numbers: N=756 CS1 students (138 control, 659 gamified; non-random by cohort year); gamification effect declined from ~week 4 for 2–6 weeks (novelty), then partly recovered from weeks 6–10, not to the initial level; U-shape exploratory; gamified never worse than control.
Design meaning: expect any new-feature "pull" to fade in ~4 weeks; plan *content* novelty (new rule families, new generators) rather than new reward widgets. Quasi-experimental; one course.

### B6 Loot boxes / variable rewards (legal-analysis paper)
Springer Int J Ment Health Addict article, DOI 10.1007/s11469-020-00372-3 (title not captured). https://link.springer.com/article/10.1007/s11469-020-00372-3 . READ: ABSTRACT ONLY; legal analysis, no N/effect size. States research "consistently" links loot boxes with problem gambling; paid, transferable-reward boxes widely treated as gambling.
Design meaning: random *paid* rewards are off the table. Harm-free variable reward = variable *content* (a surprising new rule twist, an "oh!" insight, a rare item family) never tied to completion counts, time spent or money, and never obscured odds. Behavioral-psychology references (Skinner/Hopson) not opened — (inference) variable-ratio reinforcement is the stronger-than-fixed schedule for persistence.

### B7 Roguelike persistence taxonomy (Game Maker's Toolkit transcript)
https://amara.org/subtitles/7doGHxwrhRpX/en/1/download/Roguelikes%20Persistency%20and%20Progression%20%20Game%20Makers%20Toolkit.en.txt . READ: SECONDARY (video transcript, YouTube commentary).
Types: knowledge-only (Spelunky), power unlocks (Rogue Legacy, Dead Cells), non-power unlocks (new guns/characters/cosmetics/story — Hades story), temporary carryover. Meta-progression makes each failed run feel meaningful; cost: pure knowledge games feel wasteful for low-skill players; power unlocks invert the difficulty curve and blur skill vs stats.
Design meaning: for a trainer, use *knowledge + non-power unlocks* (new puzzle families, cosmetic themes, a "rules I have met" codex). NEVER power unlocks that make items easier (would corrupt training signal — inference). Failed sessions should still add something visible (codex entry, "pattern seen") = no empty run.

## PART C — UX sources

### C1 O'Rourke et al. 2014 — Hint systems may negatively impact performance in educational games (Refraction)
https://grail.cs.washington.edu/wp-content/uploads/2015/08/orourke2014hsm.pdf (L@S 2014). READ: FULL/near-full via summariser.
Numbers: ~50,000 students on a fraction-puzzle game; all 4 hint designs slightly LOWERED performance vs no hints; earned hints slightly raised playtime; embedded hints opened more (2.67 vs 1.58 per player); concrete hints (name the pieces) beat abstract question hints (86.42% vs 81.96% level wins); hints not adapting to partial solution may explain negatives.
Design meaning: hints must be (1) earned or opt-in, (2) adapt to the current attempt, (3) laddered from "re-look at this relation" (conceptual) to concrete, (4) their use must never cost points/streaks. Measure hint effect in our own pilot (it can hurt).

### C2 WCAG 2.2 (W3C Recommendation)
https://w3.org/tr/wcag22/ . READ: PARTIAL (first 100k of 266k chars; summariser).
SC 1.4.1: colour not the only means of distinguishing (A). SC 1.4.11: ≥3:1 contrast for UI components/graphical objects (AA). SC 2.3.3: motion from interaction can be disabled (AAA). SC 2.5.8 Target Size (Minimum) AA and 2.5.7 Dragging Movements AA exist; pixel value NOT captured on page read — from my memory 24×24 CSS px min target and a non-drag single-pointer alternative (UNSOURCED here; verify). 
Design meaning: every attribute carrying meaning in a visual puzzle (colour, size, count, orientation) needs a second channel (shape/texture/label); for Gf matrices where colour IS a rule dimension, give each colour a distinct pattern fill + optional letter label; offer tap-to-place as an alternative to drag; honour `prefers-reduced-motion`.

### C3 Thumb zone (Smashing Magazine summarising Hoober & Clark)
https://www.smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users . READ: SECONDARY (blog; methods not given).
Numbers: 49% hold phone one-handed on thumb (Hoober); 75% of interactions thumb-driven (Clark); swipe targets ≥45 px. Put frequent actions in easy zone (bottom), rare ones top corners.
Design meaning: answer options, Undo, Hint, Submit in the bottom third; item stimulus above. Data is older (2013–16, pre-large-phone) → (inference) treat as heuristic.

### B8 Barasch & Silverman — On or Off Track: How (Broken) Streaks Affect Consumer Decisions (J Consumer Res)
Via INSEAD Knowledge write-up https://knowledge.insead.edu/marketing/consumer-streaks-are-motivating-key-keeping-them-alive . READ: SECONDARY (press summary; DOI/year not captured — look up before citing formally).
Numbers: 7 experiments, >4,000 participants; intact streak shown → 66.23% chose another exercise vs 57.86% when broken (same actual behaviour); language-app study (Portuguese/Hawaiian lessons): highlighting broken streak lowered persistence; effect stronger with self-blame, weaker if repairable; ~half willing to watch an ad to keep/repair a streak.
Design meaning: this is the best evidence found that a *visible broken streak* depresses subsequent effort (demotivation/"what-the-hell"), and streaks become goals in themselves. Supports "no streaks" (inference: the same data show intact streaks help persistence, so we need a substitute pull that cannot break — see harm-free versions). Hearing "streak about to break" also exploits loss aversion (inference).

### A11 Patrick's Parabox (Hempuli's peer: Patrick Traynor)
https://siddarthrg.substack.com/p/tutorial-design-of-patricks-parabox . READ: SECONDARY (fan analysis).
Mechanics: levels grouped by mechanic; at most one new concept per level, reinforced by repetition; a level built so it is "impossible to mess up" the demonstration; undo/redo/reset shown from level 2; from World 2 players can try other levels when stuck and return (non-linear escape). No hint info.
Design meaning: undo/redo/reset from the first item; skip-and-return lane rather than hint wall; "can't-fail demonstration" items for each new rule. Stephen's Sausage Roll: only reviews surfaced in search (Destructoid, PC Gamer, Game Informer) and NOT opened — I record only the known colour (unsourced): extreme difficulty, no hints, praised by purists, widely reported as punishing; use as the cautionary pole.

### A12 Open matrix-reasoning code on GitHub
(a) https://github.com/ballance/logic-matrix-challenge — browser RPM-style test; MIT (©2025); 5 levels × 12 questions = 60 fixed items (hand-written data file, no generator); timing, scoring, answer review; assessment not trainer. READ: product page.
(b) https://pypi.org/project/raven-gen/0.1.0 — raven-gen, Python rewrite of RAVEN (CVPR 2019) generator; GPLv3; 7 layouts; rule types CONSTANT/PROGRESSION/DISTRIBUTE_THREE (+ others); attributes NUMBER/POSITION/CONFIGURATION/TYPE/SIZE/COLOR; distractors made by editing the correct panel (known to leak the answer — I-RAVEN fix not applied; the page says so). READ: product page.
Design meaning: (a) fixed pools run out → use generator; (b) GPLv3: cannot embed in a permissively-licensed web app; reimplement the *idea* (rule grammar) ourselves; avoid answer-leaking distractor construction (distractors made by modifying only the right answer let a solver pick the "odd-centroid" option — known RAVEN artefact; from the page: it doesn't implement balanced sampling).
Other found-but-unopened: https://github.com/Thimbleby/Corvus (not read).
Gap: no open, maintained, *trainer* (adaptive, feedback-bearing) matrix-reasoning web app found in my searches.

### C4 Andersen et al. 2012 — The Impact of Tutorials on Games of Varying Complexity (CHI 2012)
https://grail.cs.washington.edu/projects/game-abtesting/chi2012/ . READ: ABSTRACT/project page.
Numbers: >45,000 players, 8 tutorial designs across 3 games; tutorials raised play time up to 29% in the most complex game; no significant gain in the two simpler games. Suggests tutorials are not worth it where mechanics can be learned by experimentation.
Design meaning: keep onboarding minimal for the core "pick the missing piece" interaction; spend teaching effort on the *new rule families*, not on the UI.

### C5 "Show or Tell" — direct-instruction tutorial vs learning-by-doing (Baba Is You first 7 levels; Kao et al., CHI PLAY 2021 per search listing)
https://experts.umn.edu/en/publications/show-or-tell-a-comparison-of-direct-instruction-tutorial-and-lear/ . READ: ABSTRACT ONLY. Citation details (authors/DOI) not captured → verify.
Numbers: N=75, ≤20 min; three conditions (original, tutorialised, "increased impasse"). Tutorial group: fewer mistakes, lower perceived difficulty; all groups high on engagement and content knowledge. Conclusion: direct instruction ≈ same understanding, faster, fewer mistakes; no evidence tutorial players do better on harder content.
Design meaning: "onboarding by doing" is NOT shown to beat brief explicit instruction; pragmatic approach = tiny worked example (one solved item with the rule highlighted, optional) + doing; let the player skip. Engagement unaffected by tutorial → no need to withhold help for "purity".

### C6 Colour-blind design practice (Game Developer, practitioner)
https://gamedeveloper.com/design/colour-blind-colour-bind- . READ: SECONDARY.
Claims: ~10% of males colour-blind (mostly red–green); avoid red/green pairs when two colours must be told apart; overlay patterns but 3 patterns that stay distinct on small objects are hard → patterns alone insufficient; extra cues + user controls (channel intensity, invert).
Design meaning: for Gf matrices where "colour" is a rule dimension, use a ≤4-hue palette (inference: Okabe–Ito style, NOT sourced here) PLUS a distinct pattern and a text/letter option; test with a CVD simulator. Better: keep colour out of the rule set by default and use shape/count/size/orientation; colour-rule items offered only with pattern channel on.

## SYNTHESIS — what the landscape fails at (summary)
1. Content exhaustion & opaque scores in commercial trainers (A9); fixed pools in open matrix apps (A12a). → generator + solver verification (A1, A12b caution).
2. Rewards that pay for doing/completing reduce free-choice return (S4); badges/leaderboards don't help learning and demotivate a minority (B3); ranked leagues → misuse (S7).
3. Streaks: intact streaks lift persistence but broken ones depress it, and streaks become the goal (B8, S7). Banned by brief.
4. Hints can slightly hurt in games (C1); failure feedback must teach the rule not trivia (A8).
5. Best-loved puzzle games teach one idea at a time, make undo universal, give skip-and-return, use knowledge as the persistent reward (A3, A4, A5, A11).
6. Novelty of added game elements fades by ~4 weeks (B5); the durable pull is content and understanding.

## RANKED LIST — 10 mechanics/UX patterns (evidence → harm-free version)
1. Rule-is-the-game (intrinsic integration): the core action is inferring/applying the rule; no wrapper rewards. Evidence: S2 (abstract; kids, small N), S4. Harm-free: feedback is the reward — informative, verbal-style feedback after each item (S4 d≈+0.3).
2. Universal undo/redo/reset + skip-and-return; no soft-locks. Evidence: A3, A11, A2. Harm-free: nothing is ever lost; skipped items wait in a shelf with no penalty.
3. One new idea at a time, with a can't-fail demonstration then an optional "Extra" lane. Evidence: A3, A4, A11, C5 (direct instruction is as good, faster). Harm-free: optional 1-item worked example, skippable.
4. Seeded daily puzzle with spoiler-free pattern share card, no chain. Evidence: S8 (secondary), B2-agnostic; S1 (collaboration beats competition). Harm-free: "today's puzzle" is always still there to play late; share card shows attempt pattern, no streak count, no rank; archive open.
5. Knowledge codex ("rule families I've met / solved") as meta-progression; non-power unlocks only. Evidence: A5, B7, S4 (unexpected/informational ok). Harm-free: entries added even from failed sessions; no currency, no power-ups easing items.
6. Silent difficulty targeting ≈75–85% success with visible, overridable level. Evidence: B1 (full; machine-learner theory — human transfer is inference), S5 (autonomy). Harm-free: player can pin level; show "level" as description of rules not a rank.
7. Informative failure: wrong answer says which relation was violated (conceptual), not just "wrong". Evidence: A8, B2 (immediate feedback ↑ curiosity), C1. Harm-free: no lives/mistake caps; unlimited tries on practice items; first-try accuracy tracked privately.
8. Hint ladder: relation-level → region → concrete; opt-in, free, no score tax. Evidence: C1 (hints can slightly hurt; concrete > abstract; adapt to attempt). Harm-free: hint use is never displayed or penalised; measure effect in pilot and drop a rung if harmful.
9. Phone ergonomics + accessibility: answers/undo/hint in bottom third; tap-to-place alternative to drag; ≥24 px (verify)/ ideally 44–48 px targets; shape/pattern + label as second channel to colour; reduced-motion; session = 5–10 items with auto-resume. Evidence: C2 (partial), C3 (secondary), C6 (secondary). Harm-free: settings off-by-default animations when OS asks.
10. Private mastery view: personal-best and rule-by-rule accuracy as progress bars/concept map; sessions end on a natural stop. Evidence: B3 (leaderboards demotivate minority, no learning gain), A10 (colour: liked), S7. Harm-free: no ranks, no cross-user comparison; optional post-solve distribution for build tasks (A7, inference).
Not recommended (evidence-based): leaderboards, virtual currency, loot-style randomised rewards (B6), streak/“about to lose” prompts (B8, S7), ad-for-repair offers (B8).
