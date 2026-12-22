"""Checks the puzzles of the opening script that are not in the reviewed set, and T5 and T9 in the form they got in the last round of the review:
every order of cards from the tray, the rival readings of the box, and every simple reading of the two tables.
Usage: python3 tools/workshop/opening_check.py"""
import itertools, random, sys
P = lambda s: [list(r) for r in s.split('/')]
S = lambda g: '/'.join(''.join(r) for r in g)
def slide(g, d):
    h, w = len(g), len(g[0]); o = [['.'] * w for _ in range(h)]
    if d in 'LR':
        for r in range(h):
            k = [c for c in g[r] if c != '.']; o[r] = (k + ['.'] * (w - len(k))) if d == 'L' else (['.'] * (w - len(k)) + k)
    else:
        for c in range(w):
            k = [g[r][c] for r in range(h) if g[r][c] != '.']; k = k + ['.'] * (h - len(k)) if d == 'U' else ['.'] * (h - len(k)) + k
            for r in range(h): o[r][c] = k[r]
    return o
CARDS = {f'slides to {n}': (lambda g, lamp, d=d: slide(g, d)) for n, d in (('the right', 'R'), ('the left', 'L'), ('the top', 'U'), ('the bottom', 'D'))}
CARDS['slides to the lamp'] = lambda g, lamp: slide(g, lamp)
CARDS['left and right swap'] = lambda g, lamp: [r[::-1] for r in g]
CARDS['top and bottom swap'] = lambda g, lamp: g[::-1]
CARDS['quarter turn right'] = lambda g, lamp: [list(r) for r in zip(*g[::-1])]
CARDS['half turn'] = lambda g, lamp: [r[::-1] for r in g[::-1]]
CARDS['the top row goes away'] = lambda g, lamp: [['.'] * len(g[0])] + g[1:]
CARDS['the left column goes away'] = lambda g, lamp: [['.'] + r[1:] for r in g]
CARDS['full becomes empty, empty full'] = lambda g, lamp: [['#' if c == '.' else '.' for c in r] for r in g]
def solve(name, examples, new, answer, want):
    res = {}
    for n in (1, 2):
        for order in itertools.product([c for c in CARDS if new[1] or 'lamp' not in c], repeat=n):
            def run(g, lamp):
                g = P(g)
                for c in order: g = CARDS[c](g, lamp)
                return S(g)
            if all(run(b, l) == a for b, l, a in examples): res[order] = run(*new)
    one = [o for o in res if len(o) == 1]; print(f'{name}: {len(one)} single card(s) fit: {one}; {len(res) - len(one)} pairs fit, results on the new picture: {sorted(set(res.values()))}')
    ok = one == [(want,)] and set(res[o] for o in one) == {answer}; print('   ', 'ok' if ok else 'FAIL', '| pairs that fit and give something else:', [o for o in res if res[o] != answer]); return ok
ok = True
# the wall with the lamp (law: one thing decides): boards of the reviewed puzzle T4
b1, a1 = '.#.#./#..#./...../.#.#./#....', '...##/...##/...../...##/....#'      # one piece more than in the first version of T4: with it only the lamp card fits, also with one card in front
b2, a2 = '...#./#.#../.#.../...../..#.#', '...../...../...../..#../#####'
new, ans = '..#.#/.#.../...#./#...#/..#..', '##.../#..../#..../##.../#....'
ok &= solve('the wall with the lamp', [(b1, 'R', a1), (b2, 'D', a2)], (new, 'L'), ans, 'slides to the lamp')
# everything falls, shown first (no lamp in the picture, so the lamp card isn't in the tray)
f1, f2, fn = '.#../#.#./...#/.#..', '##../..#./..../#..#', '#..#/.#../...#/..#.'; down = lambda g: S(slide(P(g), 'D'))
ok &= solve('everything falls (shown)', [(f1, None, down(f1)), (f2, None, down(f2))], (fn, None), down(fn), 'slides to the bottom')
# mirrored, the good end of round 1
m1, m2 = '#.../##../.#../...#', '..#./#.../##../#...'
sw = lambda g: S([r[::-1] for r in P(g)])
ok &= solve('mirrored', [(m1, None, sw(m1)), (m2, None, sw(m2))], ('#.#./.#../##../...#', None), sw('#.#./.#../##../...#'), 'left and right swap')
# the box with a lamp: (number, lamp) -> number; every rule 'when Q add a, otherwise add b' with a and b from -9 to 9
runs = [((3, 1), 5), ((5, 0), 4), ((6, 1), 8)]; Q = {'lamp on': lambda n, l: l, 'odd': lambda n, l: n % 2, 'even': lambda n, l: n % 2 == 0, 'above 4': lambda n, l: n > 4, 'above 5': lambda n, l: n > 5, 'below 4': lambda n, l: n < 4, 'always': lambda n, l: True}
fit = [(q, a, b) for q, f in Q.items() for a in range(-9, 10) for b in range(-9, 10) if all((n + (a if f(n, l) else b)) == o for (n, l), o in runs)]
print('the box with a lamp: rules that fit the three runs:', fit, '-> 9 with the lamp off gives', sorted({9 + (a if Q[q](9, 0) else b) for q, a, b in fit})); ok &= fit == [('lamp on', 2, -1)]
# tables: every simple reading 'rows with X go one way, the others the other way'
SHAPES = ('circle', 'square', 'triangle', 'diamond')
def deciders(n):
    D = {'fill': lambda i, r: r[0], 'always the same': lambda i, r: 0, 'each shape its own way': lambda i, r: r[1], 'each start its own way': lambda i, r: r[2], 'start odd or even': lambda i, r: r[2] % 2, 'every second row': lambda i, r: i % 2}
    for s in SHAPES: D['shape is ' + s] = lambda i, r, s=s: r[1] == s
    for k in (1, 2, 3): D[f'starts above {k}'] = lambda i, r, k=k: r[2] > k
    for o in range(3): D[f'every third row, from {o + 1}'] = lambda i, r, o=o: i % 3 == o
    for a, b in itertools.combinations(range(n + 1), 2): D[f'rows {a + 1} to {b}'] = lambda i, r, a=a, b=b: a <= i < b
    return D
def readings(rows, last, steps=1):
    """rows and last are (fill, shape, start); a full row grows, an empty one shrinks. Every reading that fits all rows shown, with what it says about the last one."""
    out = {}
    for name, f in deciders(len(rows)).items():
        way = {}
        if all(way.setdefault(f(i, r), 1 if r[0] == 'full' else -1) == (1 if r[0] == 'full' else -1) for i, r in enumerate(rows)):
            k = f(len(rows), last); out[name] = last[2] + steps * way[k] if k in way else None
    return out
def table(name, rows, last, answer, steps=1, wrong=None):
    # an answer outside one to four figures can't be built, so that reading refutes itself
    r = {k: v if v is None or 1 <= v <= 4 else 'nothing to build' for k, v in readings(rows, last, steps).items()}
    print(f'{name}: {len(deciders(len(rows)))} simple readings tried; those that fit, and their answer: {r}'); good = r.get('fill') == answer and all(v in (None, answer, 'nothing to build') for v in r.values())
    if wrong is not None:  # a row that looks like the last one and goes the other way, and a row that proves it wrong
        like = [i + 1 for i, x in enumerate(rows) if x[1:] == last[1:] and x[0] != last[0]]; proof = [i + 1 for i, x in enumerate(rows) if x[2] == last[2] and x[0] == last[0]]
        print(f'    look-alike: row {like}, says {wrong}; refuted by row {proof}'); good &= bool(like) and bool(proof) and wrong == last[2] - (1 if last[0] == 'full' else -1) * steps
    print('   ', 'ok' if good else 'FAIL'); return good
# round 2 of the script: three fields a row, no row starts like the last one; its middle is covered
rows = [('full', 'triangle', 2), ('empty', 'circle', 4), ('empty', 'triangle', 3)]; last = ('full', 'square', 1)
ok &= table('the table of round 2', rows, last, 3, steps=2) and last[2] not in [r[2] for r in rows]
# T5, two fields a row, never more than four figures
T5 = [('full', 'triangle', 3), ('empty', 'circle', 3), ('empty', 'triangle', 4), ('full', 'square', 1), ('full', 'diamond', 2)]; L5 = ('full', 'circle', 3)
ok &= table('T5, same start, other way', T5, L5, 4, wrong=2)
ALL = [(f, s, k) for f in ('full', 'empty') for s in SHAPES for k in range(1, 5) if 1 <= k + (1 if f == 'full' else -1) <= 4]; random.seed(5); n = good = 0
for _ in range(40000):
    *r, l = random.sample(ALL, 6); n += 1; st = 1 if l[0] == 'full' else -1
    good += (any(x[1:] == l[1:] for x in r) and any(x[2] == l[2] and x[0] == l[0] for x in r) and not any(x[:2] == l[:2] for x in r) and 2 <= sum(x[0] == 'full' for x in r) <= 3
             and all(v in (None, l[2] + st) for v in readings(r, l).values()))
print(f'    sisters: {1000 * good / n:.0f} of 1,000 random tables pass the same conditions'); ok &= good > 100
# T9: a tray of eight cards, two of them with a blank; every order of one to three cards
COL = {'r': 'red', 'b': 'blue', 'g': 'green'}; gone = lambda c: (lambda g, lamp: [['.' if x == c else x for x in r] for r in g])
C9 = {k: f for k, f in CARDS.items() if 'lamp' not in k and 'full' not in k}; C9.update({f'{n} goes away': gone(c) for c, n in COL.items()})
b9, a9, n9 = 'b..r/r.b./.br./gr.b', '..../b.../.bb./g..b', '.b.g/r.r./.r.b/b.gr'
def run9(order, g):
    g = P(g)
    for c in order: g = C9[c](g, None)
    return S(g)
want = ('slides to the bottom', 'red goes away'); res = {n: [o for o in itertools.product(C9, repeat=n) if run9(o, b9) == a9] for n in (1, 2, 3)}; right = run9(want, n9); other = [o for o in res[3] if run9(o, n9) != right]
print(f'T9, eight cards: {len(res[1])} single cards, {len(res[2])} order of two and {len(res[3])} of three fit; {len(other)} of these three-card orders give another new picture: {other}')
good = not res[1] and res[2] == [want] and run9(want[::-1], b9) != a9 and run9(want[::-1], n9) != right; print('   ', 'ok' if good else 'FAIL', '| new picture after:', right, '| the other order gives', run9(want[::-1], n9)); ok &= good
print('All ok.' if ok else 'Something is wrong.'); sys.exit(0 if ok else 1)
