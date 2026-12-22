"""Checks the puzzles of the opening script that are not in the reviewed set: every order of one or two cards from the tray, and the rival readings of the box and the table.
Usage: python3 tools/workshop/opening_check.py"""
import itertools, sys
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
b1, a1 = '.#.../#..#./...../.#.#./#....', '....#/...##/...../...##/....#'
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
# the table: full ones grow, empty ones shrink; last row starts with 2 full boxes, its middle is covered
rows = [('full', 'triangle', (1, 2, 3)), ('empty', 'circle', (4, 3, 2))]; D = {'fill': lambda r, i: r[0], 'row odd or even': lambda r, i: i % 2, 'start above 2': lambda r, i: r[2][0] > 2, 'always': lambda r, i: 0}
last = ('full', 'box', (2,)); out = {}
for q, f in D.items():
    st = {}
    if all(st.setdefault(f(r, i), r[2][1] - r[2][0]) == r[2][1] - r[2][0] for i, r in enumerate(rows)): k = f(last, 2); out[q] = last[2][0] + 2 * st[k] if k in st else None
print('the table: deciders that fit and their answer:', out); ok &= set(out.values()) == {4}
print('All ok.' if ok else 'Something is wrong.'); sys.exit(0 if ok else 1)
