# R6 — Measurement simulation: can one player's real gain show within weeks?

Written by the lead, 2026-12-18 (UTC). Scripts: `tools/sims/measure_sim_v1.py`, `tools/sims/measure_sim_v2.py`. These are idealised simulations (Rasch-type responses), not yet rows from the real engine; the playbook asks for a rerun on engine rows before any meter ships.

## Model
- Ability spread between people: 1.2 logits per SD. Item difficulty known only up to a template error (SD 0.45 logits; R3 reports large template-level residuals).
- Retest gain on probe tasks: 0.30 SD saturating by the third exposure (R3/R1: Scharfen et al. 2018 report about +0.33 SD at the second test and most of the gain by the third; Hausknecht et al. 2007 d = .24).
- The pooled retest estimate is itself off by SD 0.05 SD per player.
- Three baseline bursts in week 0 (training may start on day 1), then one look per week. Adaptive item choice aimed at p = .65.
- Detection: a look's retest-corrected estimate exceeds the baseline at z > 1.645 on two consecutive looks.

## Results (share of simulated players flagged "up"; 1,000 players per row in v2)
| Design | gain | wk 3 | wk 4 | wk 6 | wk 8 |
|---|---|---|---|---|---|
| v1-A: 16-item weekly burst, pick 1 of 6, nothing embedded | 0.0 | .01 | .02 | .02 | .02 |
| | 0.4 SD by wk 8 | .01 | .02 | .07 | .09 |
| v2-E1: 12-item burst + 40 embedded/week, built answers | 0.0 | .03 | .04 | .05 | .06 |
| (gain reached by wk 4) | 0.4 | .07 | .10 | .18 | .22 |
| | 0.6 | .08 | .18 | .31 | .38 |
| | 1.0 | .20 | .43 | .68 | .75 |
| v2-E2: as E1 + response-time scoring (information ×1.6) | 0.0 | .02 | .03 | .04 | .05 |
| | 0.4 | .08 | .14 | .24 | .31 |
| | 0.6 | .13 | .28 | .47 | .56 |
| | 1.0 | .30 | .61 | .85 | .90 |
| v2-E3: as E2, gain reached only by wk 8 | 0.4 | .04 | .06 | .11 | .20 |
| | 1.0 | .10 | .19 | .50 | .80 |
| v2-E4: light player (16 embedded/week), ×1.6 | 1.0 | .22 | .48 | .77 | .84 |
| v2-E5: as E2 but pick 1 of 6 | 1.0 | .18 | .38 | .65 | .72 |

## What this means for the design (inference)
1. A weekly test alone cannot show an individual gain within weeks. Probe items must be spread through ordinary sessions ("sealed" puzzles), answered by building rather than picking where possible, and scored with response time as well as accuracy.
2. With that design a large gain (about 1 SD) becomes visible for most players within 4–6 weeks, at a false-alarm rate near 5 % over eight weekly looks. Gains of 0.4–0.6 SD are not reliably visible for one person in that time; the readout must then show an interval that tightens (an equivalence bound), and the community's pooled export is where such gains can be detected.
3. The readouts that move first are the trained task types (days) and first-contact learning on newly met task types; untrained combinations come next; new worlds last.
4. Rerun this on rows produced by the real engine (item pools, template errors estimated from simulated and later pooled play) before any meter wording is fixed.

## Addendum 2026-12-21 (lead): can a demand profile be read from ordinary play?
- Question: PLAN v3.3 tags every dial with a demand (hold, update, switch, resist, juggle goals), pushes a player's steepest demand (bet O) and checks the overlap premise by comparing a player's demand effects on two disjoint halves of the task types. How many items does that take?
- Simulation (`tools/sims/demand_profile_sim.py`): 600 players; 40 task types, each varying two of five demands at levels 0–3; the scheduler holds the population-expected success at 75 %; a player's own demand effects deviate from the population's with a standard deviation σ (logits per level); per-player ridge-penalised logistic regression (prior SD 0.3).
- Results:

| Items per player | σ | Agreement between halves (r) | Steepest demand picked correctly | In the true top two |
|---|---|---|---|---|
| 150 | 0 | .02 | 20 % | 39 % |
| 150 | 0.1 / 0.2 / 0.3 | .13 / .36 / .55 | 40 / 53 / 65 % | 67 / 80 / 89 % |
| 300 | 0 | −.03 | 18 % | 40 % |
| 300 | 0.1 / 0.2 / 0.3 | .22 / .53 / .69 | 46 / 66 / 75 % | 73 / 88 / 93 % |
| 600 | 0 | .01 | 17 % | 38 % |
| 600 | 0.1 / 0.2 / 0.3 | .38 / .68 / .81 | 58 / 77 / 85 % | 81 / 93 / 98 % |
| 1,200 | 0 | .01 | 20 % | 41 % |
| 1,200 | 0.1 / 0.2 / 0.3 | .53 / .80 / .89 | 63 / 77 / 82 % | 87 / 95 / 98 % |

- Reading: with no real differences between players the check reads zero and the pick is at chance (20 %), as it should. With differences, about 300 items per player give a usable pick; a small effect (σ = 0.1) needs a few hundred players to tell apart from none.
- Limits: the simulation assumes that the tags are right, that the effects are linear and stable, and that the scheduler holds its target. Real data will do worse. How large σ is in people is unknown; that is what the overlap check is for.
