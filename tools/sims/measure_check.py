"""What the measurement in PLAN section 9 can and can't see. Reads docs/dev/params.json; prints the numbers the plan quotes and fails if they move.

Model: 1 standard deviation (SD) between people = 1.2 logits; person x kind 0.7, kind 0.5, single puzzle 0.8 logits; sealed puzzles start at about 55 % right.
All of it is assumed until files exist. The effects put in are examples, not expectations.
Usage: python3 tools/sims/measure_check.py [runs, default 600]
"""
import json, os, sys
os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np
from scipy.stats import t as tdist
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'docs', 'dev'); A = json.load(open(os.path.join(ROOT, 'params.json')))
D, V, UP = A['draw'], A['visitors'], A['up']; K, E, Q = D['kinds'], D['early'], D['after']; START = np.log(D['right_at_start'] / (1 - D['right_at_start']))
rng = np.random.default_rng(2026); LS = 1.2; L = lambda x: 1 / (1 + np.exp(-x)); RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 600
FAILS = []
def want(name, value, lo, hi):
    ok = lo <= value <= hi; print(f"      {'ok  ' if ok else 'FAIL'} {name}: {value:.2f} (the plan needs {lo:.2f} to {hi:.2f})"); FAILS.extend([] if ok else [name])

def draw(N, effect, general=0., fixed_order=False, follows=False, knowing=0., runs=RUNS):
    """Opened against still-closed kinds, same people, same days. Difficulty fixed once per player, puzzle order drawn per player, analysed as drawn."""
    est, sig = np.zeros(runs), np.zeros(runs)
    for r in range(runs):
        kd = rng.normal(0, .5, K); err = rng.normal(0, .5, (N, 1)); u = rng.normal(0, .7, (N, K)); op = np.argsort(rng.random((N, K)), 1) < E
        sp = (effect + knowing + rng.normal(0, .25, (N, 1)) * (effect > 0)) * LS
        th = START + err + u - kd + (.1 + general) * LS + sp * op - (general * LS * ~op if follows else 0)
        it = lambda: rng.normal(0, .8, (1 if fixed_order else N, K, Q))
        a, b = it(), it(); ya = (rng.random((N, K, Q)) < L(th[..., None] - a)).mean(2); yb = (rng.random((N, K, Q)) < L(th[..., None] - b)).mean(2)
        y = np.where(op, ya, yb); y = y - y.mean(1, keepdims=True); x = op - .5; yk = y - y.mean(0); xk = x - x.mean(0); w = (xk * yk).sum(1) / (xk ** 2).sum() * N
        est[r] = w.mean(); sig[r] = 2 * tdist.sf(abs(w.mean() / (w.std(ddof=1) / np.sqrt(N))), N - 1) < .05
    return est.mean(), sig.mean()

def person(gain, retest=.10, by_ten=.7, general=False, people=1500, draws=RUNS // 4):
    """One player's 'never practised' count: 18 before and after for the early kinds, then 36 and 36 with the late ones."""
    a = b = c = 0.
    for _ in range(draws):
        band = rng.normal(START, .5, (people, 1, 1)); u = rng.normal(0, .7, (people, K, 1)) - rng.normal(0, .5, (1, K, 1))
        z = lambda s: (rng.random((people, K, Q)) < L(band + u + s - rng.normal(0, .8, (people, K, Q)) + rng.normal(0, .2, (people, K, 1)))).sum(2)
        b0 = z(0.); a1 = z((by_ten * gain + retest) * LS); a2 = z((gain + retest) * LS)
        if general: b0[:, E:] = z(by_ten * gain * LS)[:, E:]
        d1 = a1[:, :E].sum(1) - b0[:, :E].sum(1); d2 = d1 + a2[:, E:].sum(1) - b0[:, E:].sum(1)
        a += (d1 >= UP['of_18']).mean(); b += ((d1 >= UP['of_18']) | (d2 >= UP['of_36'])).mean(); c += (d1 >= 4).mean()
    return a / draws, b / draws, c / draws

def visitors(N, gain=0., runs=RUNS // 2):
    """Three kinds never met before at the start, after 10 h, after 20 h, in an order drawn per player. Spread of the mean change, in SD."""
    F, n = 9, V['items']; est = np.zeros(runs)
    for r in range(runs):
        fd = rng.normal(0, .8, F); g = rng.normal(0, LS, N); o = np.argsort(rng.random((N, F)), 1); y = np.zeros((N, F)); occ = np.zeros((N, F), int)
        for k in range(3):
            f = o[:, 3 * k:3 * k + 3]; th = (g + gain * k / 2 * LS + (rng.normal(0, .3, N) if k else 0))[:, None] - fd[f] + rng.normal(0, .8, (N, 3))
            np.put_along_axis(y, f, (rng.random((N, 3, n)) < L(th[..., None] - rng.normal(0, .8, (N, 3, n)))).mean(2), 1); np.put_along_axis(occ, f, k, 1)
        adj = y - np.array([np.mean([y[occ[:, f] == k, f].mean() if (occ[:, f] == k).any() else y[:, f].mean() for k in range(3)]) for f in range(F)])
        s = [np.where(occ == k, adj, 0).sum(1) / 3 for k in range(3)]; est[r] = (s[2] - s[0]).mean()
    return est.mean(), est.std()

ref = draw(100, .5)[0] / .5
print(f'1. The draw: {E} opened against {K - E} still-closed kinds, {Q} sealed puzzles each, same days')
for N in (30, 60, 100, 200): print(f'   {N:3d} files: ' + ', '.join(f'{e} SD is seen in {100 * draw(N, e)[1]:.0f} %' for e in (.2, .3, .5)))
want('60 files see 0.3 SD', draw(60, .3)[1], .60, 1); want('nothing there: called an effect', draw(60, 0)[1], 0, .08)
print('   Why the rules are as they are (no carry-over at all, 60 files):')
for lab, kw in (('everything rises by 0.3 SD, difficulty fixed once per player', dict(general=.3)), ('the same, but difficulty follows the player', dict(general=.3, follows=True)), ('everybody gets the same six puzzles', dict(fixed_order=True)), ('knowing how a kind works is worth 0.25 SD', dict(knowing=.25))):
    m, p = draw(60, 0, **kw); print(f'      {lab}: looks like {m / ref:+.2f} SD, called an effect in {100 * p:.0f} %')
print('2. One player, "never practised": "up" from ' + f"+{UP['of_18']} of 18 and from +{UP['of_36']} of 36")
res = {}
for lab, kw in (('no gain', dict(gain=0)), ('no gain, second meeting worth 0.25 SD', dict(gain=0, retest=.25)), ('0.5 SD by twenty hours', dict(gain=.5)), ('1 SD by twenty hours, 70 % of it by ten', dict(gain=1.)), ('the same, in everything at once', dict(gain=1., general=True)), ('1.5 SD', dict(gain=1.5))):
    a, b, c = res[lab] = person(**kw); print(f'      {lab}: "up" at ten hours {100 * a:.0f} %, by twenty hours {100 * b:.0f} %; +4 or more of 18: {100 * c:.0f} %')
want('false "up" for one player', res['no gain'][1], 0, .09)
print('3. Visitors: change from the start to twenty hours, 90 % interval of the average')
slope = visitors(100, 1.)[0]
for N in (30, 60, 100, 200): m, s = visitors(N); print(f'      {N:3d} files: plus or minus {1.645 * s / slope:.2f} SD')
print('\nAll as the plan says.' if not FAILS else '\nThe plan is wrong about: ' + '; '.join(FAILS)); sys.exit(1 if FAILS else 0)
