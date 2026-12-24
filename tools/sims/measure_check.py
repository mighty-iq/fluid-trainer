"""What the measurement in PLAN section 9 can and can't see. Reads docs/dev/params.json and data/sealed.js; prints the numbers the plan quotes and fails if they move.

Like the app (js/engine/measure.js): the real sealed puzzles, three bands of sixteen for each of six kinds. A player gets one band for good, the nearest to the level minus logit(0.55).
Every order is drawn as M.order does it: two sixes with three puzzles of few and three of many steps, at most three of one idea, nearly equally hard. On the same days (rounds 85 to about 121,
every kind once before any comes twice) the opened kinds are in their second six and the closed ones in their first.
Assumed until files exist: 1 standard deviation (SD) between people = 1.2 logits; a person with a kind 0.7, a person with an idea 0.4; a kind 0.5, an idea 0.5, a single puzzle 0.62 logits
harder or easier than thought. The level is 0.3 logits too high (SD 0.55) when the band is chosen: from made-up players on the app's own engine (tests/sealed.test.mjs). The effects put in are examples, not expectations.
Usage: python3 tools/sims/measure_check.py [runs, default 600]      compare() is the calculation that will be done with real files (docs/dev/WHAT-WE-WILL-SAY.md)
"""
import json, os, re, sys
os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np
from scipy.stats import t as tdist
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); A = json.load(open(os.path.join(ROOT, 'docs', 'dev', 'params.json')))
D, V, UP, LV = A['draw'], A['visitors'], A['up'], A['level']; K, E, Q = D['kinds'], D['early'], D['after']; START = np.log(D['right_at_start'] / (1 - D['right_at_start'])); AT = np.array(D['at'])
rng = np.random.default_rng(2026); LS = 1.2; L = lambda x: 1 / (1 + np.exp(-x)); RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 600
FAILS = []
def want(name, value, lo, hi):
    ok = lo <= value <= hi; print(f"      {'ok  ' if ok else 'FAIL'} {name}: {value:.2f} (the plan needs {lo:.2f} to {hi:.2f})"); FAILS.extend([] if ok else [name])

# ---------- the sealed puzzles as they are in the app ----------
text = open(os.path.join(ROOT, 'data', 'sealed.js'), encoding='utf-8').read(); SEALED = json.loads(text[text.index('TR.sealed = ') + 12:text.rindex(';')])['kinds']; B = D['bands']; N16 = D['per_band']
HARD = np.zeros((B, K, N16)); FEW = np.zeros((B, K, N16), bool); IDEA = np.zeros((B, K, N16), int)
for k, kind in enumerate(D['list']):
    for b, band in enumerate(SEALED[str(kind)]['bands']):
        names = sorted({x['idea'] for x in band})
        for n, x in enumerate(band): HARD[b, k, n] = LV['zero'] + (x['part']['level'] - 1 + x['part'].get('d', 0)) * LV['logits_per_level']; FEW[b, k, n] = x['few']; IDEA[b, k, n] = names.index(x['idea'])
def order(b, k):
    """M.order: the first six and the second six."""
    best = None
    def six(pool):
        few = rng.permutation([n for n in pool if FEW[b, k, n]])[:Q // 2]; many = rng.permutation([n for n in pool if not FEW[b, k, n]])[:Q // 2]; x = rng.permutation(np.concatenate([few, many]))
        return x.astype(int) if len(x) == Q and np.bincount(IDEA[b, k, x.astype(int)]).max() <= Q // 2 else None
    for _ in range(300):
        x = six(range(N16)); y = None if x is None else six([n for n in range(N16) if n not in x])
        if y is None: continue
        off = abs(HARD[b, k, x].mean() - HARD[b, k, y].mean())
        if best is None or off < best[0]: best = (off, np.concatenate([x, y]))
        if off < .1: break
    return best[1]
ORDERS = np.array([[[order(b, k) for _ in range(200)] for k in range(K)] for b in range(B)])

# ---------- people ----------
def bank():
    """How hard the 288 puzzles really are: the same for everybody."""
    return HARD + rng.normal(0, .5, K)[None, :, None] + np.take_along_axis(rng.normal(0, .5, (B, K, 4)), IDEA, 2) + rng.normal(0, .62, HARD.shape)
def people(N, mean=0.):
    """ability in each kind and with each idea, the band, the twelve puzzles of each kind and whether their idea has been met before"""
    g = rng.normal(mean, LS, N); band = np.abs(AT[None] - (g + rng.normal(.3, .55, N) - START)[:, None]).argmin(1); k = np.arange(K)[None]; o = ORDERS[band[:, None], k, rng.integers(0, ORDERS.shape[2], (N, K))]
    idea = IDEA[band[:, None, None], k[..., None], o]; met = np.stack([(idea[..., :n] == idea[..., n:n + 1]).any(2) for n in range(2 * Q)], 2)
    return band, (g[:, None] + rng.normal(0, .7, (N, K)))[..., None] + np.take_along_axis(rng.normal(0, .4, (N, K, 4)), idea, 2), o, met
right = lambda th: rng.random(th.shape) < L(th)

def compare(y, opened, band):
    """Share right in the opened kinds against the closed ones, within each person. y, opened: people x kinds. A kind is as hard in one band as its mean over the people of that band. Returns the difference, its standard error and p."""
    N = len(y); y = y - y.mean(1, keepdims=True); x = opened - opened.mean(1, keepdims=True)
    for b in np.unique(band): s = band == b; y[s] -= y[s].mean(0); x[s] -= x[s].mean(0)
    each = (x * y).sum(1) / (x ** 2).sum() * N; d = each.mean(); se = each.std(ddof=1) / np.sqrt(N); return d, se, 2 * tdist.sf(abs(d / se), N - 1)

def season(N, effect, general=0., everybody_same=False, follows=False, again=0., spread=.25, mean=0.):
    """N files: share right in the six kinds, which of them were opened, the band. effect: what practice of a kind is worth for its sealed puzzles, in SD. again: what it is worth to have met an idea once before in a sealed puzzle."""
    hard = bank(); band, th, o, met = people(N, mean); op = np.argsort(rng.random((N, K)), 1) < E
    if everybody_same: o = ORDERS[band[:, None], np.arange(K)[None], 0]
    up = (rng.normal(effect, spread, (N, 1)) if effect else np.zeros((N, 1))) * op + general - (general * ~op if follows else 0)      # follows: the difficulty would rise with the player in the closed kinds
    ok = right(th - hard[band[:, None, None], np.arange(K)[None, :, None], o] + (up[..., None] + again * met) * LS); return np.where(op, ok[..., Q:].mean(2), ok[..., :Q].mean(2)), op * 1., band
def draw(N, effect, runs=RUNS, **how):
    """Many times N files: difference, standard error, p."""
    return np.array([compare(*season(N, effect, **how)) for _ in range(runs)])
def twice(first, last, runs=RUNS):
    """No effect at all: how often one of two readings, at so many files and at so many, says yes or harm."""
    n = 0
    for _ in range(runs): y, op, band = season(last, 0); n += any(compare(y[:k].copy(), op[:k].copy(), band[:k])[2] < .05 for k in (first, last))
    return n / runs
seen = lambda x: (x[:, 2] < .05).mean()

def person(gain, again=.10, by_ten=.7, general=False, people_=1500, draws=max(20, RUNS // 8), mean=0.):
    """One player's "never practised" count: 18 before and after for the early kinds, then 36 and 36 with the late ones."""
    a = b = c = 0.
    for _ in range(draws):
        hard = bank(); band, th, o, met = people(people_, mean); t = th - hard[band[:, None, None], np.arange(K)[None, :, None], o] + again * met * LS; before, after = t[..., :Q], t[..., Q:].copy(); early = np.arange(K) < E
        after[:, early] += by_ten * gain * LS; after[:, ~early] += gain * LS
        if general: before = before.copy(); before[:, ~early] += by_ten * gain * LS
        x, y = right(before).sum(2), right(after).sum(2); d1 = (y - x)[:, early].sum(1); d2 = (y - x).sum(1); a += (d1 >= UP['of_18']).mean(); b += ((d1 >= UP['of_18']) | (d2 >= UP['of_36'])).mean(); c += (d1 >= 4).mean()
    return a / draws, b / draws, c / draws

def change(y, when):
    """Visitors: share right in the last three against the first three, within each person. y: people x visitors, when: 0, 1 or 2. A visitor is as hard as the mean of its three times. Returns the change and its standard error."""
    F = y.shape[1]; at = lambda f, k: y[when[:, f] == k, f]; y = y - np.array([np.mean([at(f, k).mean() if len(at(f, k)) else y[:, f].mean() for k in range(3)]) for f in range(F)]); s = [np.where(when == k, y, 0).sum(1) / (F // 3) for k in range(3)]; d = s[2] - s[0]; return d.mean(), d.std(ddof=1) / np.sqrt(len(y))
def visitors(N, gain=0., runs=RUNS // 2):
    """Three kinds never met before at the start, after 10 h, after 20 h, in an order drawn per player."""
    F, n = 9, V['items']; out = np.zeros((runs, 2))
    for r in range(runs):
        fd = rng.normal(0, .8, F); g = rng.normal(0, LS, N); when = np.argsort(np.argsort(rng.random((N, F)), 1), 1) // 3; th = g[:, None] + gain * when / 2 * LS + np.take_along_axis(np.concatenate([np.zeros((N, 1)), rng.normal(0, .3, (N, 2))], 1), when, 1) - fd + rng.normal(0, .8, (N, F)); out[r] = change(right(th[..., None] - rng.normal(0, .8, (N, F, n))).mean(2), when)
    return out

def says(d, se, N):
    """The rule of docs/dev/WHAT-WE-WILL-SAY.md. LITTLE: less than this many puzzles in a hundred isn't worth the time."""
    lo, hi = d - tdist.ppf(.975, N - 1) * se, d + tdist.ppf(.975, N - 1) * se; return np.where(lo > 0, 'yes', np.where(hi < 0, 'harm', np.where((hi < LITTLE) & (lo > -LITTLE), 'no', 'can’t tell')))
LITTLE = .04

# ---------- 1 ----------
ref = (draw(200, .5)[:, 0].mean() - draw(200, 0.)[:, 0].mean()) / .5      # share right per SD
print(f'1. The draw: {E} opened against {K - E} still-closed kinds, {Q} sealed puzzles each, same days. 0.1 SD is {10 * ref:.1f} of 100 puzzles')
for N in (30, 60, 100, 200): print(f'   {N:3d} files: ' + ', '.join(f'{e} SD is seen in {100 * seen(draw(N, e)):.0f} %' for e in (.2, .3, .5)))
want('60 files see 0.3 SD', seen(draw(60, .3)), .60, 1); want('nothing there: called an effect', seen(draw(60, 0)), 0, .08)
print('   Why the rules are as they are (no carry-over at all, 60 files):')
for lab, kw in (('everything rises by 0.3 SD, difficulty fixed once per player', dict(general=.3)), ('the same, but difficulty follows the player', dict(general=.3, follows=True)), ('everybody in a band gets the same six puzzles', dict(everybody_same=True)), ('knowing how a kind works is worth 0.25 SD', dict(effect=.25, spread=0)), ('having met an idea in an earlier sealed puzzle is worth 0.1 SD', dict(again=.1)), ('having met an idea in an earlier sealed puzzle is worth 0.25 SD', dict(again=.25))):
    x = draw(60, **{'effect': 0, **kw}); print(f'      {lab}: looks like {x[:, 0].mean() / ref:+.2f} SD, called an effect in {100 * seen(x):.0f} %')
print(f'   A community that starts one SD higher: 60 files see 0.3 SD in {100 * seen(draw(60, .3, mean=LS)):.0f} %, 100 files in {100 * seen(draw(100, .3, mean=LS)):.0f} %')
# ---------- 2 ----------
print('2. One player, "never practised": "up" from ' + f"+{UP['of_18']} of 18 and from +{UP['of_36']} of 36")
res = {}
for lab, kw in (('no gain', dict(gain=0)), ('no gain, an idea met before is worth 0.25 SD', dict(gain=0, again=.25)), ('0.5 SD by twenty hours', dict(gain=.5)), ('1 SD by twenty hours, 70 % of it by ten', dict(gain=1.)), ('the same, in everything at once', dict(gain=1., general=True)), ('1.5 SD', dict(gain=1.5))):
    a, b, c = res[lab] = person(**kw); print(f'      {lab}: "up" at ten hours {100 * a:.0f} %, by twenty hours {100 * b:.0f} %; +4 or more of 18: {100 * c:.0f} %')
want('false "up" for one player', res['no gain'][1], 0, .09)
# ---------- 3 ----------
print('3. Visitors: change from the start to twenty hours, 90 % interval of the average')
slope = visitors(100, 1.)[:, 0].mean()
for N in (30, 60, 100, 200): s = visitors(N)[:, 0].std(); print(f'      {N:3d} files: plus or minus {1.645 * s / slope:.2f} SD, {164.5 * s:.1f} of 100 puzzles')
# ---------- 4 ----------
print(f'4. What we will say (docs/dev/WHAT-WE-WILL-SAY.md). Yes: the 95 % interval lies above zero. Harm: below. No: all of it lies between -{100 * LITTLE:.0f} and +{100 * LITTLE:.0f} of 100 puzzles. Else: can’t tell')
SIZES = (60, 100, 200, 300)
for what, run, per in (('practice carries to never-practised puzzles of the kind', lambda N, e: draw(N, e), ref), ('completely new kinds get better', lambda N, e: visitors(N, e, RUNS), slope)):
    print(f'   {what} (0.3 SD is {30 * per:.0f} of 100)')
    for e in (0, .2, .3, .5, -.3):
        row = []
        for N in SIZES: x = run(N, e); w = says(x[:, 0], x[:, 1], N); row.append(f'{N}: ' + ', '.join(f'{k} {100 * (w == k).mean():.0f}' for k in ('yes', 'no', 'can’t tell', 'harm') if (w == k).mean() >= .005))
        print(f'      if it is {e:+.1f} SD, in % of cases with so many files  ' + ' | '.join(row))
print(f'   if there is nothing, one of the two readings, at 100 and at 300 files, says yes or harm in {100 * twice(100, 300, 2 * RUNS):.0f} % of cases')
print('\nAll as the plan says.' if not FAILS else '\nThe plan is wrong about: ' + '; '.join(FAILS)); sys.exit(1 if FAILS else 0)
