# Vectorised measurement simulation (v2). Per player: 3 baseline bursts in week 0, then weekly looks.
# Each look pools a burst plus probe items embedded in that week's sessions. Responses: Rasch with optional
# guessing, true item difficulty = nominal + template error. Readout compares the latest looks with the baseline,
# corrected for an expected retest curve (estimated with error). Detection = two consecutive looks with z > 1.645.
import numpy as np
rng = np.random.default_rng(11)
GRID = np.linspace(-6, 6, 241)
POP_SD = 1.2
def retest(n): return 0.30 * (1 - np.exp(-(n - 1) / 0.9))   # SD units

def run(n_players=1000, gain_sd=0.4, gain_week=4.0, weeks=8, burst=12, embed=40, guess=0.0,
        tmpl=0.45, info_mult=1.0, retest_err=0.05):
    N_burst = int(round(burst * info_mult)); N_embed = int(round(embed * info_mult))
    theta0 = rng.normal(0, POP_SD, n_players)
    rbias = rng.normal(0, retest_err, n_players)
    times = [0.0, 0.3, 0.8] + list(range(1, weeks + 1))
    est_m = np.zeros((n_players, len(times))); est_s = np.zeros_like(est_m)
    cur = np.zeros(n_players)
    for k, t in enumerate(times):
        n_exp = k + 1
        theta = theta0 + gain_sd * POP_SD * min(t / gain_week, 1.0) + retest(n_exp) * POP_SD
        n = N_burst + (N_embed if t >= 1 else 0)
        # nominal difficulties targeted at p=.65 around the previous estimate (adaptive)
        b_nom = cur[:, None] - np.log(0.65 / 0.35) + rng.normal(0, 0.5, (n_players, n))
        b_true = b_nom + rng.normal(0, tmpl, (n_players, n))
        p = guess + (1 - guess) / (1 + np.exp(-(theta[:, None] - b_true)))
        y = rng.random((n_players, n)) < p
        # grid log-likelihood using nominal difficulties, attenuated slope for template error
        a = 1 / np.sqrt(1 + 0.35 * tmpl ** 2)
        lg = np.zeros((n_players, GRID.size))
        for j in range(n):
            pg = guess + (1 - guess) / (1 + np.exp(-a * (GRID[None, :] - b_nom[:, j:j+1])))
            lg += np.where(y[:, j:j+1], np.log(pg), np.log1p(-pg))
        lg += -0.5 * (GRID[None, :] / 4.0) ** 2
        w = np.exp(lg - lg.max(1, keepdims=True)); w /= w.sum(1, keepdims=True)
        m = (w * GRID).sum(1); s = np.sqrt((w * (GRID - m[:, None]) ** 2).sum(1))
        cur = m
        est_m[:, k] = m / a - (retest(n_exp) + rbias) * POP_SD   # back to theta scale, retest-corrected
        est_s[:, k] = s / a
    bw = 1 / est_s[:, :3] ** 2
    base_m = (bw * est_m[:, :3]).sum(1) / bw.sum(1); base_s = np.sqrt(1 / bw.sum(1))
    z = (est_m[:, 3:] - base_m[:, None]) / np.sqrt(est_s[:, 3:] ** 2 + base_s[:, None] ** 2)
    hit = (z[:, 1:] > 1.645) & (z[:, :-1] > 1.645)          # two consecutive looks
    first = np.where(hit.any(1), hit.argmax(1) + 2, 99)      # week index (looks start at week 1)
    return {w: float(np.mean(first <= w)) for w in (2, 3, 4, 6, 8)}, float(np.median(est_s[:, 4]))

def show(label, **kw):
    print(label)
    for g in (0.0, 0.4, 0.6, 1.0):
        r, sd = run(gain_sd=g, **kw)
        print(f"  gain {g:.1f} SD: " + "  ".join(f"wk{w} {v:.2f}" for w, v in r.items()) + f"   (look SD {sd:.2f} logits)")

show("E1 mid: 12 burst + 40 embedded/wk, built answers, gain reached by wk4", burst=12, embed=40)
show("E2 mid: as E1 with response-time scoring (info x1.6)", burst=12, embed=40, info_mult=1.6)
show("E3 far: as E2, gain reached by wk8", burst=12, embed=40, info_mult=1.6, gain_week=8.0)
show("E4 light player: 12 burst + 16 embedded/wk, x1.6, gain by wk4", burst=12, embed=16, info_mult=1.6)
show("E5 MC6 guessing: as E2 but 1-of-6 choice", burst=12, embed=40, info_mult=1.6, guess=1/6)
