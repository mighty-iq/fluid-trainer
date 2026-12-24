"""What the measurement in PLAN section 9 can and can't see. Reads docs/dev/params.json and data/sealed.js; prints the numbers the plan quotes and fails if they move.

Like the app (js/engine/measure.js): the real sealed puzzles, three bands of sixteen for each of six kinds, four ideas with four puzzles each in a band. A player gets one band for good, the nearest to the level minus logit(0.55).
Every order is drawn as M.order does it: two of the ideas make the first six, the other two the second six, three puzzles of each, three with few and three with many steps in every six, both sixes nearly equally hard. So nobody meets an idea twice.
On the same days (rounds 85 to about 121, every kind once before any comes twice) the opened kinds are in their second six and the closed ones in their first; the guided puzzles come right before both.
Assumed until files exist: 1 standard deviation (SD) between people = 1.2 logits; a person with a kind 0.7, a person with an idea 0.4; a kind 0.5, an idea 0.5, a single puzzle 0.62 logits harder or easier than thought.
The level is BIAS logits too high (SD 0.6) when the band is chosen: from made-up players on the app's own engine (tests/sealed.test.mjs, tests/loop.test.mjs). The effects put in are examples, not expectations.
Usage: python3 tools/sims/measure_check.py [runs, default 600]
The calculations that will be done with real files (docs/dev/WHAT-WE-WILL-SAY.md): compare() for the draw and change() for the visitors, each read twice, says() for one reading, verdict() for both. Twice: a sealed puzzle left open as wrong and left out; the unplayed puzzles of a visitor that was broken off as wrong, and that visitor left out as a whole.
"""
import json, os, re, sys
os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np
from scipy.stats import t as tdist
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); A = json.load(open(os.path.join(ROOT, 'docs', 'dev', 'params.json')))
D, V, UP, LV = A['draw'], A['visitors'], A['up'], A['level']; K, E, Q = D['kinds'], D['early'], D['after']; START = np.log(D['right_at_start'] / (1 - D['right_at_start'])); AT = np.array(D['at'])
rng = np.random.default_rng(2026); LS = 1.2; BIAS = .25; L = lambda x: 1 / (1 + np.exp(-x)); RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 600
FAILS = []
def want(name, value, lo, hi):
    ok = lo <= value <= hi; print(f"      {'ok  ' if ok else 'FAIL'} {name}: {value:.2f} (the plan needs {lo:.2f} to {hi:.2f})"); FAILS.extend([] if ok else [name])

# ---------- the sealed puzzles as they are in the app ----------
text = open(os.path.join(ROOT, 'data', 'sealed.js'), encoding='utf-8').read(); SEALED = json.loads(text[text.index('TR.sealed = ') + 12:text.rindex(';')])['kinds']; B = D['bands']; N16 = D['per_band']; HALF = Q // 2
HARD = np.zeros((B, K, N16)); FEW = np.zeros((B, K, N16), bool); IDEA = np.zeros((B, K, N16), int)
for k, kind in enumerate(D['list']):
    for b, band in enumerate(SEALED[str(kind)]['bands']):
        names = sorted({x['idea'] for x in band}); assert len(names) == 4 and all(sum(x['idea'] == n for x in band) == 4 for n in names), f'kind {kind}, band {b + 1}: four ideas with four puzzles each are needed, there are {names}'
        for n, x in enumerate(band): HARD[b, k, n] = LV['zero'] + (x['part']['level'] - 1 + x['part'].get('d', 0)) * LV['logits_per_level']; FEW[b, k, n] = x['few']; IDEA[b, k, n] = names.index(x['idea'])
def order(b, k):
    """M.order: the first six and the second six, as one of all the ways that keep the two within 0.1 logits."""
    ideas = rng.permutation(4); sixes = []
    for pair in (ideas[:2], ideas[2:]):
        three = [[np.delete(np.flatnonzero(IDEA[b, k] == i), out) for out in range(4)] for i in pair]; sixes.append([np.concatenate([x, y]) for x in three[0] for y in three[1] if FEW[b, k, np.concatenate([x, y])].sum() == HALF])
    ways = [(abs(HARD[b, k, x].mean() - HARD[b, k, y].mean()), x, y) for x in sixes[0] for y in sixes[1]]; near = [w for w in ways if w[0] < .0999]; _, x, y = near[rng.integers(len(near))] if near else min(ways, key=lambda w: w[0])
    return np.concatenate([rng.permutation(x), rng.permutation(y)])
ORDERS = np.array([[[order(b, k) for _ in range(200)] for k in range(K)] for b in range(B)])

# ---------- people ----------
def bank():
    """How hard the 288 puzzles really are: the same for everybody."""
    return HARD + rng.normal(0, .5, K)[None, :, None] + np.take_along_axis(rng.normal(0, .5, (B, K, 4)), IDEA, 2) + rng.normal(0, .62, HARD.shape)
def people(N, mean=0.):
    """ability in each kind and with each idea, the band, the twelve puzzles of each kind"""
    g = rng.normal(mean, LS, N); band = np.abs(AT[None] - (g + rng.normal(BIAS, .6, N) - START)[:, None]).argmin(1); k = np.arange(K)[None]; o = ORDERS[band[:, None], k, rng.integers(0, ORDERS.shape[2], (N, K))]
    idea = IDEA[band[:, None, None], k[..., None], o]; return band, (g[:, None] + rng.normal(0, .7, (N, K)))[..., None] + np.take_along_axis(rng.normal(0, .4, (N, K, 4)), idea, 2), o
right = lambda th: rng.random(th.shape) < L(th)

def compare(y, opened, band):
    """Share right in the opened kinds against the closed ones, within each person. y, opened: people x kinds. A kind is as hard in one band as its mean over the people of that band. Returns the difference, its standard error and p."""
    N = len(y); y = y - y.mean(1, keepdims=True); x = opened - opened.mean(1, keepdims=True)
    for b in np.unique(band): s = band == b; y[s] -= y[s].mean(0); x[s] -= x[s].mean(0)
    each = (x * y).sum(1) / (x ** 2).sum() * N; d = each.mean(); se = each.std(ddof=1) / np.sqrt(N); return d, se, 2 * tdist.sf(abs(d / se), N - 1)
def both(ok, left, opened, band):
    """compare() twice: a puzzle left open ("I can't tell") counts as wrong, and it is left out. ok, left: people x kinds x six. A kind with nothing but open ones counts as wrong both times."""
    n = (~left).sum(2); return compare(ok.mean(2), opened, band), compare(np.where(n, ok.sum(2) / np.maximum(1, n), 0.), opened, band)

def season(N, effect=0., general=0., everybody_same=False, follows=False, again=0., spread=.25, mean=0., leaves=(0., 0.), byhand=0.):
    """N files: what was right and what was left open in the six puzzles of each kind that count in the window, which kinds were opened, the band. effect: what practice of a kind is worth for its sealed puzzles, in SD.
    again: if the second six had the ideas of the first six, what meeting an idea a second time would be worth. leaves: share of puzzles left open in closed and in opened kinds. byhand: share of people who have opened a closed kind themselves and practised it."""
    hard = bank(); band, th, o = people(N, mean); op = np.argsort(rng.random((N, K)), 1) < E; hand = (rng.random((N, 1)) < byhand) & (np.cumsum(~op, 1) <= 1) & ~op
    if everybody_same: o = ORDERS[band[:, None], np.arange(K)[None], 0]
    up = (rng.normal(effect, spread, (N, 1)) if effect else np.zeros((N, 1))) * (op | hand) + again * op + general - (general * ~op if follows else 0)      # follows: the difficulty would rise with the player in the closed kinds
    ok = right(th - hard[band[:, None, None], np.arange(K)[None, :, None], o] + up[..., None] * LS); ok = np.where(op[..., None], ok[..., Q:], ok[..., :Q]); left = rng.random(ok.shape) < np.where(op, leaves[1], leaves[0])[..., None]; return ok & ~left, left, op * 1., band
def draw(N, effect=0., runs=RUNS, **how):
    """Many times N files: difference, standard error, p; open puzzles counted as wrong, then left out."""
    return np.array([np.concatenate(both(*season(N, effect, **how))) for _ in range(runs)])
def twice(first, last, runs=RUNS):
    """No effect at all: how often one of two looks, at so many files and at so many, says yes or harm."""
    n = 0
    for _ in range(runs): s = season(last); n += any(str(verdict(np.array([np.concatenate(both(*(x[:k].copy() for x in s)))]), k)[0]) in ('yes', 'harm') for k in (first, last))
    return n / runs
seen = lambda x: ((x[:, 2] < .05) & (x[:, 5] < .05) & (x[:, 0] * x[:, 3] > 0)).mean()

def person(gain, by_ten=.7, general=False, people_=1500, draws=max(20, RUNS // 8), mean=0., leaves=0.):
    """One player's "never practised" count: 18 before and after for the early kinds, then 36 and 36 with the late ones. Up: the limits of params.up, also without the puzzles left open. leaves: share left open in the first eighteen only."""
    out = np.zeros(6)
    for _ in range(draws):
        hard = bank(); band, th, o = people(people_, mean); t = th - hard[band[:, None, None], np.arange(K)[None, :, None], o]; before, after = t[..., :Q].copy(), t[..., Q:].copy(); early = np.arange(K) < E
        after[:, early] += by_ten * gain * LS; after[:, ~early] += gain * LS
        if general: before[:, ~early] += by_ten * gain * LS
        x, y = right(before), right(after); left = np.zeros(x.shape, bool); left[:, early] = rng.random(left[:, early].shape) < leaves; x &= ~left
        def up(kinds, limit):
            a, b, n, gone = x[:, kinds].sum((1, 2)), y[:, kinds].sum((1, 2)), 6 * kinds.sum(), left[:, kinds].sum((1, 2)); return (b - a >= limit), (b - a >= limit) & (b / n - a / np.maximum(1, n - gone) >= limit / n - 1e-9), a
        w18, u18, a18 = up(early, UP['of_18']); _, u36, a36 = up(early | True, UP['of_36']); out += [u18.mean(), (u18 | u36).mean(), (u18 & ~u36).mean(), w18.mean(), (a18 + UP['of_18'] > 18).mean(), (a36 + UP['of_36'] > 36).mean()]
    return out / draws

AT_START, AT_END = 0, 2
def when(rounds):
    """The time a visitor counts for, by its round (params.visitors.counts_as): 0 the start, 1 about ten hours, 2 about twenty; -1: none of them."""
    out = np.full(np.shape(rounds), -1)
    for i, (a, b) in enumerate(V['counts_as']): out[(np.asarray(rounds) >= a) & (np.asarray(rounds) <= b)] = i
    return out
def change(y, time, least=2):
    """Visitors: share right after about twenty hours against the start, within each person. y: people x visitors, nan where one is missing or was known before; time: when(round) of each. A visitor's difficulty and what changed for everybody from time to time are fitted together, on what is there.
    Only people with at least `least` visitors at both times are in it. Returns the change, its standard error and how many people it rests on."""
    y = np.where(time >= 0, y, np.nan); full = [((time == k) & ~np.isnan(y)).sum(1) >= least for k in (AT_START, AT_END)]; use = full[0] & full[1]; y, time = y[use], time[use]
    if len(y) < 3: return float('nan'), float('nan'), len(y)
    there = ~np.isnan(y); z = np.where(there, y, 0.); hard = np.zeros(y.shape[1]); t = np.zeros(3); mean = lambda v, w, axis=None: (v * w).sum(axis) / np.maximum(1, w.sum(axis))
    for _ in range(60):
        hard = mean(z - t[time], there, 0); t = np.array([mean(z - hard, there & (time == k)) for k in range(3)])
    rest = z - hard; part = [mean(rest, there & (time == k), 1) for k in (AT_START, AT_END)]; d = part[1] - part[0]; return d.mean(), d.std(ddof=1) / np.sqrt(len(d)), len(d)
def visitors(N, gain=0., runs=RUNS // 2, missing=0., stops=(0., 0., 0.)):
    """Three kinds never met before at the start, after 10 h, after 20 h, in an order drawn per player: change, its standard error, how many people; first with the unplayed puzzles of a visitor that was broken off as wrong ones, then without that visitor. (Only without its unplayed puzzles wouldn't do: people stop right after misses, so what they played looks worse than they are.)
    missing: so many visitors were known before or met at another time. stops: how many people end a visitor when the app offers it after four misses in a row, at each of the three times."""
    F, n, m = 9, V['items'], V['offer_to_stop_after_misses']; out = np.zeros((runs, 6))
    for r in range(runs):
        fd = rng.normal(0, .8, F); g = rng.normal(0, LS, N); time = np.argsort(np.argsort(rng.random((N, F)), 1), 1) // 3; th = g[:, None] + gain * time / 2 * LS + np.take_along_axis(np.concatenate([np.zeros((N, 1)), rng.normal(0, .3, (N, 2))], 1), time, 1) - fd + rng.normal(0, .8, (N, F))
        ok = right(th[..., None] - rng.normal(0, .8, (N, F, n))); four = np.stack([~ok[..., i:i + m].any(2) for i in range(n - m + 1)], 2); played = np.where(four.any(2) & (rng.random((N, F)) < np.array(stops)[time]), four.argmax(2) + m, n)
        got = (ok & (np.arange(n) < played[..., None])).sum(2); gone = rng.random((N, F)) < missing; out[r] = np.concatenate([change(np.where(x, np.nan, got / n), time) for x in (gone, gone | (played < n))])
    return out

LITTLE = .04      # less than this many puzzles in a hundred isn't worth the time
def says(d, se, N):
    """The rule of docs/dev/WHAT-WE-WILL-SAY.md for one difference."""
    c = tdist.ppf(.975, np.asarray(N) - 1); lo, hi = d - c * se, d + c * se; return np.where(lo > 0, 'yes', np.where(hi < 0, 'harm', np.where((hi < LITTLE) & (lo > -LITTLE), 'no', 'can’t tell')))
def verdict(x, N=None):
    """Only what comes out both ways is said: with what wasn't answered as wrong, and without it. N: number of files; for visitors it stands in x."""
    a, b = (says(x[:, i], x[:, i + 1], x[:, i + 2] if N is None else N) for i in (0, 3)); return np.where(a == b, a, 'can’t tell')

if __name__ == '__main__':
    # ---------- 1 ----------
    ref = (draw(200, .5)[:, 0].mean() - draw(200)[:, 0].mean()) / .5      # share right per SD
    print(f'1. The draw: {E} opened against {K - E} still-closed kinds, {Q} sealed puzzles each, same days, no idea met before. 0.1 SD is {10 * ref:.1f} of 100 puzzles')
    for N in (30, 60, 100, 200): print(f'   {N:3d} files: ' + ', '.join(f'{e} SD is seen in {100 * seen(draw(N, e)):.0f} %' for e in (.2, .3, .5)))
    want('60 files see 0.3 SD', seen(draw(60, .3)), .60, 1); want('nothing there: called an effect', seen(draw(60)), 0, .08)
    print('   Why the rules are as they are (no carry-over at all, 60 files):')
    for lab, kw in (('everything rises by 0.3 SD, difficulty fixed once per player', dict(general=.3)), ('the same, but difficulty follows the player', dict(general=.3, follows=True)), ('everybody in a band gets the same six puzzles', dict(everybody_same=True)), ('knowing how a kind works is worth 0.25 SD', dict(effect=.25, spread=0)), ('the second six would have the ideas of the first, and meeting one again is worth 0.25 SD', dict(again=.25))):
        x = draw(60, **kw); print(f'      {lab}: looks like {x[:, 0].mean() / ref:+.2f} SD, called an effect in {100 * seen(x):.0f} %')
    print('   “I can’t tell” on 5 of 100 puzzles in closed kinds and on none in the others, nothing else differs:')
    for N in (100, 300): x = draw(N, leaves=(.05, 0.)); print(f'      {N} files: counted as wrong only, yes in {100 * (says(x[:, 0], x[:, 1], N) == "yes").mean():.0f} %; read both ways, yes in {100 * (verdict(x, N) == "yes").mean():.0f} %')
    x = draw(100, .3, byhand=.3); print(f'   Three people in ten have opened one of their closed kinds by hand and practised it: 0.3 SD looks like {x[:, 0].mean() / ref:.2f}, seen with 100 files in {100 * seen(x):.0f} %')
    print(f'   A community that starts one SD higher: 60 files see 0.3 SD in {100 * seen(draw(60, .3, mean=LS)):.0f} %, 100 files in {100 * seen(draw(100, .3, mean=LS)):.0f} %')
    # ---------- 2 ----------
    print('2. One player, "never practised": "up" from ' + f"+{UP['of_18']} of 18 and from +{UP['of_36']} of 36")
    res = {}
    for lab, kw in (('no gain', dict(gain=0)), ('no gain, 15 of 100 of the first eighteen left open', dict(gain=0, leaves=.15)), ('0.5 SD by twenty hours', dict(gain=.5)), ('1 SD by twenty hours, 70 % of it by ten', dict(gain=1.)), ('the same, in everything at once', dict(gain=1., general=True)), ('1.5 SD', dict(gain=1.5))):
        a, b, lost, w, h18, h36 = res[lab] = person(**kw); print(f'      {lab}: "up" at ten hours {100 * a:.0f} %, by twenty hours {100 * b:.0f} %; gone again by then {100 * lost:.1f} %' + (f'; with open ones as wrong only {100 * w:.0f} % at ten hours' if kw.get('leaves') else ''))
    print(f'      so many right at the start that the limit is out of reach: {100 * res["no gain"][4]:.0f} % at ten hours, {100 * res["no gain"][5]:.0f} % at twenty')
    want('false "up" for one player', res['no gain'][1], 0, .09)
    # ---------- 3 ----------
    print('3. Visitors: change from the start to twenty hours, 90 % interval of the average')
    slope = visitors(100, 1.)[:, 0].mean()
    for N in (30, 60, 100, 200): s = visitors(N)[:, 0].std(); print(f'      {N:3d} files: plus or minus {1.645 * s / slope:.2f} SD, {164.5 * s:.1f} of 100 puzzles')
    loud = lambda w: np.isin(w, ('yes', 'harm')).mean()
    x = visitors(100, missing=.15); print(f'      100 people, 15 of 100 visitors known before or met at another time: {x[:, 2].mean():.0f} of them are in it, plus or minus {164.5 * x[:, 0].std():.1f} of 100 puzzles, called a change in {100 * loud(verdict(x)):.0f} % of cases')
    want('the calculation holds when visitors are missing', float(np.isnan(x).any()), 0, 0); want('visitors missing, nothing there: called a change', loud(verdict(x)), 0, .09)
    for N in (100, 300): x = visitors(N, stops=(0, .2, .5)); print(f'      {N} people, nothing there, but later more and more end a visitor after four misses in a row (none, one in five, half): unplayed puzzles as wrong only: harm in {100 * (says(x[:, 0], x[:, 1], x[:, 2]) == "harm").mean():.0f} % of cases; read both ways: harm or yes in {100 * loud(verdict(x)):.0f} %')
    # ---------- 4 ----------
    print(f'4. What we will say (docs/dev/WHAT-WE-WILL-SAY.md). Yes: the 95 % interval lies above zero. Harm: below. No: all of it lies between -{100 * LITTLE:.0f} and +{100 * LITTLE:.0f} of 100 puzzles. Else: can’t tell. Both times only what comes out with unanswered puzzles as wrong ones, and without them (visitors: without those that were broken off)')
    SIZES = (60, 100, 200, 300)
    for what, run, per in (('practice carries to never-practised puzzles of the kind', lambda N, e: verdict(draw(N, e), N), ref), ('completely new kinds get better', lambda N, e: verdict(visitors(N, e, RUNS)), slope)):
        print(f'   {what} (0.3 SD is {30 * per:.0f} of 100)')
        for e in (0, .2, .3, .5, -.3):
            row = []
            for N in SIZES: w = run(N, e); row.append(f'{N}: ' + ', '.join(f'{k} {100 * (w == k).mean():.0f}' for k in ('yes', 'no', 'can’t tell', 'harm') if (w == k).mean() >= .005))
            print(f'      if it is {e:+.1f} SD, in % of cases with so many files  ' + ' | '.join(row))
    print(f'   if there is nothing, one of the two looks, at 100 and at 300 files, says yes or harm in {100 * twice(100, 300, 2 * RUNS):.0f} % of cases')
    print('\nAll as the plan says.' if not FAILS else '\nThe plan is wrong about: ' + '; '.join(FAILS)); sys.exit(1 if FAILS else 0)
