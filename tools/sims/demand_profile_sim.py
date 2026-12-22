"""Can a per-player demand profile be estimated from ordinary play, and would an overlap check see it?

Model (logit scale): success = target - sum_d u[p,d] * x[d], where x[d] in 0..3 is the level of demand d on the item and
u[p,d] ~ N(0, sigma^2) is how much steeper (or flatter) demand d is for player p than for the population. The scheduler is
assumed to hold the population-expected success at the target (0.75), so only the player's own deviations show.
Each task type varies two of the five demands. Estimation: per player, ridge-penalised logistic regression (prior SD 0.3).
Reported: (a) agreement of a player's estimated effects between two disjoint halves of the task types (the overlap check),
(b) how often the steepest estimated demand is the truly steepest one, and how often it is at least in the true top two.
Run: python3 tools/sims/demand_profile_sim.py
"""
import numpy as np

def simulate(P=600, T=40, n_items=300, sigma=0.2, seed=1, target=0.75, prior_sd=0.3, D=5):
    rng = np.random.default_rng(seed)
    pairs = [(a, b) for a in range(D) for b in range(a + 1, D)]
    type_dem = np.array([pairs[t % len(pairs)] for t in range(T)])            # which two demands each task type varies
    u = rng.normal(0, sigma, size=(P, D))
    off = np.log(target / (1 - target))
    est_all = np.zeros((P, D)); est_a = np.zeros((P, D)); est_b = np.zeros((P, D))
    for p in range(P):
        t = rng.integers(0, T, size=n_items)
        X = np.zeros((n_items, D))
        lv = rng.integers(0, 4, size=(n_items, 2))
        X[np.arange(n_items), type_dem[t, 0]] = lv[:, 0]
        X[np.arange(n_items), type_dem[t, 1]] = lv[:, 1]
        pr = 1 / (1 + np.exp(-(off - X @ u[p])))
        y = (rng.random(n_items) < pr).astype(float)
        def fit(mask):
            Xm, ym = X[mask], y[mask]
            w = np.zeros(D)
            for _ in range(25):
                eta = off - Xm @ w
                mu = 1 / (1 + np.exp(-eta))
                g = Xm.T @ (ym - mu) + w / prior_sd**2           # gradient of the penalised negative log-likelihood (eta = off - X w)
                H = (Xm * (mu * (1 - mu))[:, None]).T @ Xm + np.eye(D) / prior_sd**2
                step = np.linalg.solve(H, g)
                w = w - step
                if np.max(np.abs(step)) < 1e-6: break
            return w
        half_a = (t % 2 == 0)                                      # disjoint halves of the task types
        est_all[p] = fit(np.ones(n_items, bool)); est_a[p] = fit(half_a); est_b[p] = fit(~half_a)
    split = np.mean([np.corrcoef(est_a[:, d], est_b[:, d])[0, 1] for d in range(D)])
    truth = np.mean([np.corrcoef(est_all[:, d], u[:, d])[0, 1] for d in range(D)]) if sigma > 0 else float('nan')
    top_true = np.argmax(u, axis=1); top_est = np.argmax(est_all, axis=1)
    hit1 = np.mean(top_true == top_est)
    order = np.argsort(-u, axis=1)[:, :2]
    hit2 = np.mean([(top_est[p] in order[p]) for p in range(P)])
    return split, truth, hit1, hit2

if __name__ == '__main__':
    print('items/player  sigma  split-half r  r(est,true)  steepest hit  in true top two   (chance: 0.20 / 0.40)')
    for n in (150, 300, 600, 1200):
        for sg in (0.0, 0.1, 0.2, 0.3):
            s, t, h1, h2 = simulate(n_items=n, sigma=sg, seed=7 + n)
            tt = f'{t:11.2f}' if sg > 0 else '          –'
            print(f'{n:11d}  {sg:5.1f}  {s:12.2f}  {tt}  {h1:12.2f}  {h2:15.2f}')
