# Measurement-design simulation: can one person's real gain on untrained probe tasks show within weeks?
# Rasch-type responses with guessing floor; item difficulties known only up to template error;
# retest gain that saturates by the 3rd burst; estimate per look with a grid posterior; detection rules compared.
import numpy as np, sys
rng = np.random.default_rng(7)
GRID = np.linspace(-5, 5, 401)
POP_SD = 1.2            # logits per 1 SD of ability between people
def retest(n):          # SD units after n-th exposure (n=1 first); ~0.3 SD saturating by n=3 (Scharfen 2018 range)
    return 0.30 * (1 - np.exp(-(n - 1) / 0.9))

def simulate(n_players, gain_sd, weeks=8, burst_items=16, embed_per_week=8, guess=0.0, tmpl_err=0.45,
             n_baseline=3, retest_known_err=0.05, rule="two_looks", target_p=0.65):
    detect_week = np.full(n_players, np.inf)
    for p in range(n_players):
        theta0 = rng.normal(0, POP_SD)
        rt_bias = rng.normal(0, retest_known_err)          # pooled retest estimate is slightly off
        # schedule: baseline bursts on days 1,3,6 (week 0); training starts day 1; weekly bursts after
        # burst k at time t_k (weeks); embedded probes spread weekly from week 1
        looks = []
        post = np.exp(-0.5 * (GRID / 3.0) ** 2); post /= post.sum()
        logpost = np.log(post)
        est = 0.0
        n_exposure = 0
        times = [0.0, 0.3, 0.8] + [float(w) for w in range(1, weeks + 1)]
        base_vals = []
        for k, t in enumerate(times):
            n_exposure += 1
            true_gain = gain_sd * POP_SD * min(t / weeks, 1.0)
            # practice effect applies to burst-taking; embedded probes share it after week 1
            theta = theta0 + true_gain + retest(n_exposure) * POP_SD
            n_items = burst_items + (embed_per_week if t >= 1 else 0)
            # adaptive item difficulty around current estimate, aimed at target_p
            lp = np.zeros_like(GRID)
            cur = est
            for i in range(n_items):
                b_nominal = cur - np.log(target_p / (1 - target_p)) + rng.normal(0, 0.3)
                b_true = b_nominal + rng.normal(0, tmpl_err)
                pc = guess + (1 - guess) / (1 + np.exp(-(theta - b_true)))
                y = rng.random() < pc
                pg = guess + (1 - guess) / (1 + np.exp(-(GRID - b_nominal)))
                # inflate for template error: approximate by shrinking discrimination
                a = 1 / np.sqrt(1 + (np.pi ** 2 / 3) ** -1 * tmpl_err ** 2 * 3 / np.pi ** 2 * 3)
                pg = guess + (1 - guess) / (1 + np.exp(-a * (GRID - b_nominal)))
                lp += np.log(pg if y else 1 - pg)
                w = np.exp(lp - lp.max()) * np.exp(-0.5 * ((GRID - est) / 2.0) ** 2)
                w /= w.sum(); cur = (GRID * w).sum()
            # per-look posterior (flat-ish prior), corrected for expected retest gain
            w = np.exp(lp - lp.max()); w /= w.sum()
            m = (GRID * w).sum(); sd = np.sqrt(((GRID - m) ** 2 * w).sum())
            m_corr = m - (retest(n_exposure) + rt_bias) * POP_SD
            est = m
            looks.append((t, m_corr, sd))
            if k < n_baseline:
                base_vals.append((m_corr, sd))
                if k == n_baseline - 1:
                    bw = np.array([1 / s ** 2 for _, s in base_vals]); bm = np.array([v for v, _ in base_vals])
                    base_m = (bw * bm).sum() / bw.sum(); base_sd = np.sqrt(1 / bw.sum())
                continue
            # detection: difference from baseline, z>1.645 one-sided on two consecutive looks
            z = (m_corr - base_m) / np.sqrt(sd ** 2 + base_sd ** 2)
            looks[-1] = (t, m_corr, sd, z)
            if rule == "two_looks":
                if len(looks) >= n_baseline + 2 and looks[-1][3] > 1.645 and looks[-2][3] > 1.645:
                    detect_week[p] = t; break
            elif rule == "slope":
                pts = looks[n_baseline:]
                if len(pts) >= 3:
                    ts = np.array([x[0] for x in pts]); ms = np.array([x[1] for x in pts]); ws = 1 / np.array([x[2] for x in pts]) ** 2
                    # weighted regression of corrected estimate on time, intercept anchored by baseline
                    ts2 = np.concatenate([[0.4], ts]); ms2 = np.concatenate([[base_m], ms]); ws2 = np.concatenate([[1 / base_sd ** 2], ws])
                    X = np.vstack([np.ones_like(ts2), ts2]).T; W = np.diag(ws2)
                    cov = np.linalg.inv(X.T @ W @ X); beta = cov @ X.T @ W @ ms2
                    zz = beta[1] / np.sqrt(cov[1, 1] * 1.3)   # 1.3: widen for autocorrelation / misfit
                    if zz > 2.0 and t >= 3:
                        detect_week[p] = t; break
    return detect_week

def report(label, **kw):
    out = []
    for g in (0.0, 0.2, 0.4, 0.6):
        d = simulate(kw.pop('n', 300) if False else 300, g, **kw)
        out.append((g, [np.mean(d <= w) for w in (3, 4, 6, 8)]))
    print(label)
    for g, r in out:
        print(f"  gain {g:.1f} SD by wk8: detected by wk3 {r[0]:.2f} wk4 {r[1]:.2f} wk6 {r[2]:.2f} wk8 {r[3]:.2f}")
    sys.stdout.flush()

if __name__ == "__main__":
    report("A: 16-item weekly burst, MC6 (guess 1/6), no embedded", burst_items=16, embed_per_week=0, guess=1/6)
    report("B: 16-item burst + 8 embedded/wk, built answers (no guessing)", burst_items=16, embed_per_week=8, guess=0.0)
    report("C: 16-item burst + 16 embedded/wk, built answers", burst_items=16, embed_per_week=16, guess=0.0)
    report("D: as C, slope rule", burst_items=16, embed_per_week=16, guess=0.0, rule="slope")
