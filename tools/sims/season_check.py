"""Season check: plays docs/dev/params.json and the catalogue for 300 rounds and says what a player gets.
It FAILS (exit code 1) when a rule of the plan can't hold, can't fire, or fires without cause, and when a number in params.json is neither played nor listed as text-only.

This is the sketch that comes before the app. From M0 on the same checks run on the app's own composer (CONTRACTS section 8).
Players are simulated; solving times are the catalogue's estimates; what people learn is an assumption (LEARN below). Read minutes as minutes to be replaced by playtests.

Usage: python3 tools/sims/season_check.py [players per cell, default 60] [seed, default 0: other players; the limits have to hold for them too]
"""
import json, math, os, random, subprocess, sys
from collections import Counter, defaultdict, deque

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'docs', 'dev')
CAT = json.load(open(os.path.join(ROOT, 'catalogue.json')))
RAW = json.load(open(os.path.join(ROOT, 'params.json')))

# ---------- parameters that remember who read them ----------
READ = set()
class Node:
    def __init__(s, d, path=''): s.d, s.path = d, path
    def __getitem__(s, k):
        p = f'{s.path}.{k}' if s.path else str(k); v = s.d[k]
        if isinstance(v, dict): return Node(v, p)
        READ.add(p); return v
    def get(s, k, default=None): return s[k] if k in s.d else default
A = Node(RAW)
def leaves(d, path=''):
    for k, v in d.items():
        p = f'{path}.{k}' if path else k
        if isinstance(v, dict): yield from leaves(v, p)
        elif not k.startswith('_'): yield p
# numbers the app needs and this sketch can't play, with the place where they get tested instead
TEXT_ONLY = {
    'hide.': 'tests/hide.test.mjs', 'world.': 'tests/world.test.mjs, not played before the World maker is built',
    'level.away_most': 'tests/level.test.mjs', 'round.visit_ends_after_minutes': 'screen test', 'round.suggest_stop_after': 'screen test', 'round.puzzles_min': 'reported, not steered',
    'round.harder.': 'played by check "harder"', 'round.easier.': 'screen test', 'goal_rounds_per_week': 'the three cells',
    'recovery.skips_of_a_kind_before_asking': 'tests/flow.test.mjs', 'recovery.asks_again_after_rounds': 'tests/flow.test.mjs', 'recovery.shelf': 'tests/loop.test.mjs', 'recovery.rematch_from': 'tests/loop.test.mjs', 'recovery.not_now.': 'tests/level.test.mjs', 'recovery.objections.': 'tests/level.test.mjs', 'level.stands_at': 'tests/level.test.mjs', 'recovery.help_counts': 'tools/sims/start_check.mjs', 'recovery.skip_counts': 'tests/level.test.mjs', 'recovery.offer_harder.': 'tools/sims/start_check.mjs', 'start.beside_counts': 'tests/level.test.mjs', 'start.beside_for_a_try': 'tests/level.test.mjs', 'start.slip': 'the usual rate of slipping, tests/season.test.mjs', 'novelty.own_tries_before_told': 'coin, pool file',
    'case.words_max': 'text test', 'case.bets_where_the_first_impulse_is_right': 'bank test', 'case.claims_that_stand': 'bank test', 'case.bank_per_month': 'bank test',
    'ideas.in_': 'bank test', 'ideas.per_place_with_own_engine': 'bank test', 'ideas.held_back': 'register test',
    'puzzle.': 'generator tests', 'questions.per_puzzle': 'screen test',
    'moves.order': 'text', 'moves.recheck_days': 'tests/loop.test.mjs', 'moves.counts_if_untaught_fail': 'pool file',
    'lines.turned_share': 'bank test', 'lines.none_of_them_share': 'screen test', 'depth.down_after_misses': 'screen test', 'level.gauge_at': 'screen test',
    'stuck.change_for_rounds': 'tests/loop.test.mjs', 'stuck.word_from_puzzles': 'tests/loop.test.mjs', 'stuck.keeps_when_below': 'tests/loop.test.mjs', 'stuck.whole.': 'tests/loop.test.mjs', 'ideas.rests_puzzles': 'tests/loop.test.mjs', 'ideas.low_heights': 'tests/loop.test.mjs', 'novelty.fewer.': 'tests/flow.test.mjs', 'visitors.offer_to_stop_after_misses': 'screen test',
    'held_pieces.known_rests_puzzles': 'tests/kept.test.mjs', 'case.held_settings': 'names, tests/kept.test.mjs', 'held_pieces.read.': 'tools/sims/pieces_check.mjs', 'draw.list': 'catalogue, tests/loop.test.mjs', 'draw.at': 'register test', 'draw.band_': 'tests/loop.test.mjs', 'case.again_after_rounds': 'tests/loop.test.mjs', 'visitors.counts_as': 'tests/loop.test.mjs, the pool file', 'loop.': 'tests/loop.test.mjs and the screens', 'draw.bands': 'register test', 'draw.per_band': 'register test', 'draw.kinds': 'catalogue', 'up.': 'tools/sims/measure_check.py', 'wall.': 'screen test', 'climb.': 'bank test', 'install.': 'screen test',
}

TYPES = [t for t in CAT['types'] if t['wave'] != 'dated']; BY = {t['id']: t for t in CAT['types']}
KINDS = sorted({t['kind'] for t in TYPES}); DRAW = CAT['draw_kinds']; LAWS = list(CAT['laws'])
SEALED = {k: next(t['id'] for t in TYPES if t['kind'] == k) for k in DRAW}      # the type of a kind that has the sealed puzzles; other worlds and places of the kind come and go like everything else
PLACES = {p['id']: p for p in CAT['places'].values()}
SETTINGS = ['life:' + x for x in CAT['held_out']['domains_trained']]
region = lambda place: 'life' if place.startswith('life:') else PLACES[place]['region']
BUILT = {p for p, v in PLACES.items() if any(x in v['answer'] for x in ('build', 'act', 'place', 'draw', 'choose'))}
GROUP = {'tests_teaches_orders_objects': lambda t: t['role'] in ('tester', 'teacher', 'programmer', 'critic'),
         'plans_or_plays_the_rival': lambda t: t['role'] in ('planner', 'rival'),
         'second_reading_or_not_enough': lambda t: t['place'] in ('twoways', 'unspoken', 'enough', 'knows', 'moving')}
S = A['answer_seconds']
sig = lambda x: 1 / (1 + math.exp(-x)); logit = lambda p: math.log(p / (1 - p))
DAYS = {6: ([0, 2, 4], 2), 12: ([0, 1, 3, 5], 3), 24: ([0, 1, 2, 3, 4, 5], 4), 'one': ([0, 1, 2, 3, 4, 5], 1)}      # days of the week, rounds per visit
SPEED = (.75, 1, 1.4)
KEPT = json.loads(subprocess.run(['node', os.path.join(ROOT, '..', '..', 'tools', 'sims', 'pieces_check.mjs'), '--list'], capture_output=True, text=True, check=True).stdout)      # the ideas that are kept back outside the kinds of the draw, from the places themselves: { type: [[idea, lowest height, highest height], …] }

class Level:
    """The level as in js/engine/level.js: five rates of slipping, each with its share, its level and how unsure that is (in the start five levels for each rate); a kind or a world is [pull, weight], read against what is usual."""
    flat = staticmethod(lambda v: 1 / math.sqrt(1 + math.pi / 8 * v))
    def __init__(s):
        S, N = A['start'], A['level']; s.slips = N['slips']; s.S, s.N = S.d, N.d; [S[k] for k in ('luck', 'puzzles', 'a_try', 'above_hardest_solved')]; [N[k] for k in ('a_try', 'puzzles_differ', 'slips_change', 'law_counts', 'miss_takes_back', 'care_gone_after')]      # read once here, so that the check for unread numbers knows them
        s.guess = [[share * w, N['start'] + x, S['each'] ** 2, i] for i, (share, _) in enumerate(s.slips) for w, x in S['guesses']]
        s.K, s.W = {}, {}; s.kinds, s.worlds = N['kinds'], N['worlds']; s.moves = (N['kind_moves'], N['world_moves']); s.tries, s.wait, s.mild, s.run, s.top = S['puzzles'], S['doors_wait'], N['care_ends_after'], 0, N['zero']; s.settle()
    @staticmethod
    def read(x, sorts):
        pull, weight = x or (0, 0); every = m = q = 0
        for share, far in sorts: v = 1 / (weight + 1 / far ** 2); z = share * math.sqrt(v) / far * math.exp(pull * pull * v / 2); every += z; m += z * pull * v; q += z * (v + (pull * v) ** 2)
        return m / every, q / every - (m / every) ** 2
    def apart(s, k, w): a, b = s.read(s.K.get(k), s.kinds), s.read(s.W.get(w), s.worlds); return a, b, a[0] + b[0], a[1] + b[1]
    def own(s, k, w): return s.apart(k, w)[2]
    def settle(s):
        g = s.guess; every = sum(x[0] for x in g); mean = sum(x[0] * x[1] for x in g) / every; a, b = -12, 12
        for _ in range(12):
            c = (a + b) / 2; a, b = (c, b) if sum(x[0] * sig(max(-60, min(60, 1.7 * (c - x[1]) / math.sqrt(x[2])))) for x in g) < every / 2 else (a, c)
        s.G = (a + b) / 2; s.v = sum(x[0] * (x[2] + (x[1] - mean) ** 2) for x in g) / every; s.slip = sum(x[0] * s.slips[x[3]][1] for x in g) / every
    def careful(s): return s.G - A['level']['care'] * s.v / (1 + s.run) * (1 if s.tries else s.mild / s.N['care_ends_after'])      # after the start it fades, whatever is missed
    def expected(s, k, w, b): _, _, o, v = s.apart(k, w); luck = s.S['luck']; return luck + (1 - s.slip - luck) * sig(s.flat(s.v + v + s.N['puzzles_differ'] ** 2) * (s.G + o - b))
    def tried(s, k, w, b, ok, part, hides, quick):
        N, S = s.N, s.S; (mk, vk), (mw, vw), o, v = s.apart(k, w); luck = S['luck']; x = part * (N['law_counts'] if hides else 1); most = A['lines']['right_first_time_expected']['before_the_name'] if hides else 1
        moved = N['a_try'] ** 2 + (S['a_try'] * s.tries / S['puzzles']) ** 2; by = [0] * len(s.slips); every = pull = bend = 0
        for g in s.guess:
            f = s.flat(g[2] + v + N['puzzles_differ'] ** 2); top = min(most, 1 - s.slips[g[3]][1]) - luck; z = sig(f * (g[1] + o - b)); p = luck + top * z; q, sign = (p, 1) if ok else (1 - p, -1)
            d = sign * top * f * z * (1 - z) / q; dd = sign * top * f * f * z * (1 - z) * (1 - 2 * z) / q - d * d; e = q ** x; t = g[0] * e; every += t; pull += t * x * d; bend += t * (x * dd + (x * d) ** 2)
            g[0] *= e; g[1] += x * g[2] * d; g[2] = max(.02, g[2] * (1 + x * g[2] * dd)) + moved; by[g[3]] += g[0]
        sure = sum(by)
        for g in s.guess: j = g[3]; g[0] = g[0] / by[j] * ((1 - N['slips_change']) * by[j] / sure + N['slips_change'] * s.slips[j][0])
        pull /= every; bend = bend / every - pull * pull
        for d, key, m, v0, mv in ((s.K, k, mk, vk, s.moves[0]), (s.W, w, mw, vw, s.moves[1])): now = v0 * max(.05, 1 + v0 * bend); p0, w0 = d.get(key, (0, 0)); w1 = max(.001, w0 + 1 / now - 1 / v0); less = 1 / (1 + mv * mv * w1); d[key] = ((p0 + (m + v0 * pull) / now - m / v0) * less, w1 * less)
        s.run = min(N['care_gone_after'], s.run + 1) if ok else s.run if hides else max(0, s.run - N['miss_takes_back'] * (part if quick else 1))
        if s.tries:
            if ok: s.top = max(s.top, b - o)
            s.tries -= 1
            if not s.tries:
                n = []
                for j in range(len(s.slips)): c = [g for g in s.guess if g[3] == j]; t = sum(g[0] for g in c); m = sum(g[0] * g[1] for g in c) / t; n.append([t, m, sum(g[0] * (g[2] + (g[1] - m) ** 2) for g in c) / t, j])
                s.guess = n
        else: s.wait, s.mild = max(0, s.wait - 1), max(0, s.mild - 1)
        s.settle()
    def rest(s, days):
        for g in s.guess: g[2] = min(max(g[2], A['level']['away_most']), g[2] + A['level']['a_day'] ** 2 * days)
        s.settle()

class Far:
    """How far a kind or a world stands from the general level: s.K[kind], s.W[world]."""
    def __init__(s, d, sorts): s.d, s.sorts = d, sorts
    def __getitem__(s, k): return Level.read(s.d.get(k), s.sorts)[0]

# What people learn and how often they slip is assumed, not known. 1 SD between people = 1.2 logits. slips: the share of known puzzles that go wrong all the same, different from player to player.
# habit: how often a chance for one of the three questions is answered with the quick answer, by players who keep that habit and by the others when the lesson has just been. quick: how many of all wrong answers are the quick one.
LEARN = dict(overall=.0010, kind=.018, kind_max=1.2, law_known_before=.30, law_after_naming=.55, notice_with_law=.80, habit=(.30, .08), quick=.25, slips=(0, .12))

def so_few(due, right):
    """How often luck gives this many right or fewer, when each try goes right with the chance that was expected (TR.stuck.luck)."""
    d = [1.0]
    for p in due: d = [(d[i] * (1 - p) if i < len(d) else 0) + (d[i - 1] * p if i else 0) for i in range(len(d) + 1)]
    return sum(d[:int(right) + 1])
def new_move(): Y = A['loop']['yours']; return dict(step=0, n=0, cue=None, last=deque(maxlen=Y['chances']), miss=deque(maxlen=Y['misses']), silent=0, yours=None)
def asked(v, day, r, haste, habit):
    """One puzzle that shows whether somebody asked themselves the question v. Cued and asked after it only counts. Silent: the quick answer, another miss (one in seven), or right; looked at after every fifth chance."""
    M, Y = A['moves'], A['loop']['yours']; v['n'] += 1
    if v['step'] < 3: v['cue'] = day
    if v['step'] == 1 and v['n'] >= M['cued']: v.update(step=2, n=0)
    elif v['step'] == 2 and v['n'] >= M['asked_after']: v.update(step=3, n=0)
    elif v['step'] == 3:
        quick = r.random() < (LEARN['habit'][0] if habit else max(.04, LEARN['habit'][1] - .004 * v['n'])); v['silent'] += 1; v['last'].append(quick)
        if quick or haste.random() < 1 / 7: v['miss'].append(quick)
        if v['yours'] is None and v['silent'] % Y['look_every'] == 0 and len(v['last']) == Y['chances'] and sum(v['last']) <= Y['quick_share'] * Y['chances'] and len(v['miss']) == Y['misses'] and sum(v['miss']) <= Y['quick_misses'] and day - v['cue'] >= M['days_after_cue']: v['yours'] = day
CHANCES = {'fits': 16, 'settle': 8.6}                       # puzzles with a chance in twelve rounds, as the app's own composer deals them (tests/loop.test.mjs prints both)
def own_after(goal, n=400):
    """The weeks until the first and the second question are the player's own, for the middle one of n who drop the habit in the lesson, with the chances the app deals."""
    out = []
    for i in range(n):
        r, haste, mv = random.Random(9100 + i), random.Random(9100 + i + .25), {m: new_move() for m in CHANCES}
        for rd in range(4, 600):
            day = (rd - 1) * 7 // goal
            for k, m in enumerate(CHANCES):
                if rd == A['moves']['lesson_after_round'][k] + 1: mv[m].update(step=1, cue=day)
                elif mv[m]['step']:
                    for _ in range(4):
                        if r.random() < CHANCES[m] / 48: asked(mv[m], day, r, haste, False)
        out.append(sorted(v['yours'] if v['yours'] is not None else 9999 for v in mv.values()))
    return [round(sorted(o[k] for o in out)[n // 2] / 7) for k in (0, 1)]

class Player:
    def __init__(s, goal, speed, seed, ability=None, learn=1.0, laws='learns', moves='learns', harder=False, faint=None):
        seed += 1000003 * SEED; r = s.r = random.Random(seed); s.goal, s.sp, s.learn = goal, speed, learn; s.pace = r.lognormvariate(0, .22); s.faint = faint
        s.g0 = s.g = r.gauss(0, 1.2) if ability is None else ability; s.kd = {k: r.gauss(0, .5) for k in KINDS}; s.gain = defaultdict(float); s.slips = random.Random(seed + .5).uniform(*LEARN['slips'])
        s.L = Level(); s.harder = harder; s.T = A['round']['harder' if harder else 'targets']; s.found_at = 0
        s.open, s.active, s.un, s.kn = [], [], Counter(), Counter(); s.kindmet, s.typemet = {}, {}; s.sincenew = 0; s.woke = Counter(); s.newat = []; s.born = {}; s.begun = Counter(); s.first6 = []
        s.rd = 0; s.puz = 0; s.cases = 0; s.t = Counter(); s.secs_round = []; s.log = []; s.case_day = Counter(); s.day = 0; s.visit = 0
        k = DRAW[:]; r.shuffle(k); n = A['draw']['early']; s.early, s.late = k[:n], k[n:]; s.seal = deque(); s.sealed = Counter(); s.lastseal = -9; s.band = None; s.sealdone = Counter(); s.lateopen = {}
        s.visitors = []; s.visit_lessons = {}; s.lessons = []; s.waited = 0; s.visits = [];
        s.kr = random.Random(seed + .75); s.kept = dict(met={}, pair=None, start=-99, last=-99, done={}); s.story = dict(met=Counter(), pair=None, at=-99, told=0, done=[]); s.lawshere = []; s.early_practice = 0; s.weekmeas = defaultdict(lambda: [0, 0]); s.named_at = []
        s.has = {x: (laws == 'has') or (laws == 'learns' and r.random() < LEARN['law_known_before']) for x in LAWS}; s.lawmode = laws; s.movemode = moves
        s.found = defaultdict(dict); s.pairs, s.dotted, s.third_at, s.named, s.stops, s.yours = set(), {}, {}, {}, defaultdict(dict), {}; s.lawmet = Counter(); s.chances = defaultdict(list); s.lastq = -99
        s.mv = {m: new_move() for m in A['moves']['order']}; s.mvi = 0; s.haste = random.Random(seed + .25)
        s.miss = 0; s.last5 = deque(maxlen=5); s.lastn = defaultdict(lambda: deque(maxlen=A['stuck']['of_last'])); s.stuck = []; s.stuckat = {}; s.held = Counter(); s.hist = defaultdict(list); s.ups = []
        s.hit = defaultdict(list); s.snap = {}; s.maxrun = 0

    # ---------- one answer ----------
    def add(s, cat, x): s.t[cat] += x; s.cur += x
    def secs(s, t): return t['secs'][s.sp] * s.pace * s.r.lognormvariate(-.08, .4)
    def truth(s, t, b): return s.g + s.kd[t['kind']] + s.gain[t['kind']] - b + s.r.gauss(0, .6)

    def puzzle(s, t, p, slot, law=None, scored=True, level=None):
        r, k, w = s.r, t['kind'], t['world'] or t['place']; L = A['level']
        if level is None: level = min(L['levels'], max(1, math.floor((s.aim(p) + s.L.own(k, w) - L['zero']) / L['logits_per_level']) + 1))      # whole levels, as the app deals them; a puzzle of the opening script has its own and is the same for everybody
        b = L['zero'] + (level - .5) * L['logits_per_level']
        exp = s.L.expected(k, w, b)
        q = sig(s.truth(t, b)); real = sig(s.g + s.kd[k] + s.gain[k] - b); door = law and (slot != 'script' or law not in PREPARED)                 # the puzzles of the two lines that the script prepares show the law openly: no wrong door
        if slot == 'script': door = False      # and so does every other puzzle of the script
        if door: exp = A['lines']['right_first_time_expected']['after' if law in s.named else 'before_the_name']
        if s.faint and k == s.faint[0] and s.rd >= s.faint[1]: q = min(q, .4)                        # a kind that really breaks down, for the stuck rule
        if door: q = max(q, .85) if s.has[law] else min(q, A['lines']['wrong_door_avoided_by_luck_max']); real = min(real, q)
        q *= 1 - s.slips
        x = s.secs(t); s.add('practice', x); ok = r.random() < q; solved = ok
        if ok: s.add('feedback', S['right'])
        else:
            s.add('feedback', S['run_wrong']); s.add('practice', x * S['second_try_share']); solved = r.random() < .6
            if not solved: s.add('feedback', S['explain'])
            if law and not s.has[law] and s.lawmode == 'learns' and r.random() < .10: s.has[law] = True      # the run showed where the wrong door breaks
        if s.asked < A['questions']['per_round'] - 1 and r.random() < .3: s.add('questions', S['question']); s.asked += 1
        s.puz += 1; s.sincenew += 1; s.kindmet.setdefault(k, s.rd); s.typemet.setdefault(t['id'], s.rd); s.today.add(t['id'])
        s.rk.append(k); s.rr.append(t['role']); s.rt.append(t['id'])
        if scored:
            Z = A['recovery']; quick = not ok and s.haste.random() < LEARN['quick']; part = 1 - (1 - Z['quick_counts']) * Z['quick_by_luck'] if ok else Z['quick_counts'] if quick else 1      # a wrong answer that was the quick one weighs a part of a miss for the level, and a right one as much less as keeps the level of careful players where it belongs
            start = s.L.tries; s.L.tried(k, w, b, ok, part, door, quick)
            if start and not s.L.tries: s.found_at = s.L.G - s.g      # the start is over; from here the level goes on from where it stands
            if k in s.late and (s.rd < D_WINDOW or any(z[0] == k and z[2] == 'late before' for z in s.seal)): s.early_practice += 1
            s.un[t['id']] += 1; s.begun[t['id']] += s.rd < s.born.get(t['id'], 0) + A['novelty']['first_rounds']; s.kn[k] += 1; s.g += LEARN['overall'] * s.learn; s.gain[k] += LEARN['kind'] * s.learn * (1 - s.gain[k] / LEARN['kind_max'])
            s.hit[slot].append((s.rd, real, exp, ok)); lv = level; h = s.hist[t['id']]; h.append((lv, ok, s.day)); need, of = A['depth']['held']      # each world of a hill has a record of its own
            for c in range(s.held[t['id']] + 1, lv + 1):
                w5 = [z for z in h if z[0] >= c][-of:]
                if len(w5) == of and sum(z[1] for z in w5) >= need and len({z[2] for z in w5}) >= A['depth']['days']: s.held[t['id']] = c; s.ups.append((s.day, t['id'], c))
            d = s.lastn[k]; X = A['stuck']
            if not door: d.append((ok, exp))      # as the app does it (js/engine/stuck.js): a puzzle that hides a law isn't counted, and what was expected of this player at that moment is what counts
            if not door and len(d) == X['of_last'] and so_few([z[1] for z in d], sum(z[0] for z in d)) <= X['luck_at_most'] and s.rd - s.stuckat.get(k, -99) > 12:      # so few right that luck alone hardly ever does it
                s.stuck.append((s.rd, k)); s.stuckat[k] = s.rd; d.clear()
            s.move_step()
        s.last5.append(ok); s.miss = 0 if ok else s.miss + 1; s.maxrun = max(s.maxrun, s.miss)
        if law: s.law_result(law, t['place'], ok, solved)
        return ok

    # ---------- the level ----------
    G = property(lambda s: s.L.G); K = property(lambda s: Far(s.L.K, s.L.kinds)); W = property(lambda s: Far(s.L.W, s.L.worlds))
    def expected(s, x):
        """Right first time, x logits above the puzzle: what is known can go wrong by a slip, what isn't can be right by luck, and the level isn't sure."""
        luck = A['start']['luck']; return luck + (1 - s.L.slip - luck) * sig(Level.flat(s.L.v + A['level']['puzzles_differ'] ** 2) * x)
    def aim(s, p):
        """The difficulty with chance p, before the distance of kind and world, seen from the careful level. During the start no puzzle comes far above the hardest one solved so far. Harder lifts both."""
        if s.harder: return s.L.G - logit(p)
        b = s.L.careful() - logit(p); return min(b, s.L.top + A['start']['above_hardest_solved'] * A['level']['logits_per_level']) if s.L.tries else b

    # ---------- laws: found in three places, named, then stops ----------
    def pick_law(s, laws, place):
        """At most one law puzzle a round; the law this player has met least comes first; a place counts once."""
        if s.lawdone >= A['lines']['law_puzzles_per_round'] and not place.startswith('life:'): return None
        c = [x for x in laws if place not in s.found[x] and place not in s.stops[x] and not (x in s.named and s.named[x][1] == s.day)]
        return min(c, key=lambda x: (s.lawmet[x], s.r.random())) if c else None

    def law_result(s, x, place, ok, solved, items=4):
        s.lawdone += not place.startswith('life:'); s.lawmet[x] += 1; s.lawshere.append(x); N = A['lines']                         # an everyday case doesn't use up the round's law puzzle
        if x not in s.named:                                                                             # to find a line it is enough to have met the law: solved, or its solution watched
            life = [p for p in s.found[x] if p.startswith('life:')]
            if place.startswith('life:') and life: return                                              # at most one of the first three places is in Real life
            s.found[x][place] = s.rd; pl = list(s.found[x])
            if len(pl) >= 2 and len({region(p) for p in pl}) >= N['regions_min']: s.pairs.add(x)
        elif not s.where or s.where[1].startswith('life:'): s.where = (x, place, ok, solved)               # one question a round: a puzzle goes before a case

    def dots(s):
        """The card joins two places only when a third place with this law is open: a puzzle place, or a case if neither of the two is in Real life."""
        for x in sorted(s.pairs):
            if len(s.found[x]) >= 3: s.dotted.setdefault(x, s.rd); s.third_at.setdefault(x, s.rd)
            elif x not in s.dotted and (s.puzzle_place(x) or not s.in_life(x)): s.dotted[x] = s.rd

    def in_life(s, x): return any(p.startswith('life:') for p in s.found[x])
    def puzzle_place(s, x): return any(x in BY[i]['laws'] and BY[i]['place'] not in s.found[x] and i not in s.lateopen for i in s.open)

    def notice(s):
        """The card: 'One of your lines ran through this round. Where?' Never after a hard round, and it counts as a question."""
        if not s.where or s.asked >= A['questions']['per_round'] or s.hard(): return
        x, place, ok, solved = s.where; s.asked += 1; s.add('questions', S['where']); n = len(s.rk) + (s.case_now is not None); N = A['lines']
        seen = solved and s.r.random() < (LEARN['notice_with_law'] if s.has[x] else 1 / (n + 1))
        if seen: s.stops[x][place] = (s.day, ok)
        c = s.chances[x]; c.append((seen, seen and ok)); (a, of), (b, _) = N['noticed_of_last'], N['first_time_of_last']; w = c[-of:]
        if x not in s.yours and len(w) == of and sum(z[0] for z in w) >= a and sum(z[1] for z in w) >= b and 3 + len(s.stops[x]) >= N['stops_for_yours'] \
                and sum(p.startswith('life:') for p in s.stops[x]) >= N['in_real_life'] and s.day - s.named[x][1] >= N['days_after_naming']: s.yours[x] = s.rd

    # ---------- moves: shown, cued, asked after, silent ----------
    def move_step(s):
        M = A['moves']; act = [m for m in M['order'] if s.mv[m]['step'] > 0]
        if not act or s.r.random() > len(act) / A['loop']['chance_every_puzzles']['fits']: return
        m = act[s.mvi % len(act)]; s.mvi += 1; asked(s.mv[m], s.day, s.r, s.haste, s.movemode == 'habit')

    # ---------- the composer ----------
    def hard(s): n, of = A['recovery']['hard_run']; return len(s.last5) == of and sum(1 for z in s.last5 if not z) >= n
    def protected(s):
        """No wrong doors: in the start until the careful level has climbed far enough, after it for half of the time in which the care goes away, then in every second place."""
        Q = A['start']
        if s.harder or not (s.L.tries or s.L.wait) or s.L.careful() >= A['level']['start'] + Q['doors_above_start']: return False
        return s.L.tries > 0 or s.L.wait > Q['doors_wait'] / 2 or s.L.wait % 2 == 1
    def target(s, slot, p):
        if s.miss >= A['recovery']['after_misses_in_a_row']: return max(p, s.T['first'] if s.harder else A['recovery']['next_target'])
        return max(p, s.T['last']) if s.hard() else p
    def window(s, n): return s.log[-n:]
    def need(s, pool=None):
        """The floor this player is furthest behind on, seen over the last eleven rounds and this one."""
        w = [BY[i] for z in s.window(11) for i in z['types']] + [BY[i] for i in s.rt]; best = None; n = min(12, s.rd)
        for g, f in GROUP.items():
            fl = A['floors_per_12_rounds'][g] * 1.4 * n / 12; have = sum(map(f, w))
            if have < fl and any(map(f, pool if pool is not None else [BY[i] for i in s.active])): d = (fl - have) / fl; best = max(best or (0, None), (d, g), key=lambda z: z[0])
        return best[1] if best else None
    def pick(s, slot):
        cnt = Counter(k for z in s.window(3) for k in z['kinds']) + Counter(s.rk); ok = [i for i in s.active if cnt[BY[i]['kind']] < A['mix']['same_kind_max_in_4_rounds'] and BY[i]['kind'] not in s.rk]
        young = [(s.rounds_left(i), i) for i in s.active if s.young(i)]; due = sorted((left, i) for left, i in young if s.rd >= s.born[i] + s.un[i] * A['novelty']['first_rounds'] // A['novelty']['first_puzzles'] and BY[i]['kind'] not in s.rk)
        if due: return due[0][1]                                                                      # the first puzzles of a new type come before everything else, whatever its kind; the others of its kind make room for it
        ok = [i for i in ok if s.young(i) or BY[i]['kind'] not in {BY[j]['kind'] for _, j in young}] or ok
        ok = ok or [i for i in s.active if BY[i]['kind'] not in s.rk] or s.active; g = s.need()
        if g: c = [i for i in ok if GROUP[g](BY[i])]; ok = c or ok
        w = [BY[i]['role'] == 'solver' for z in s.window(11) for i in z['types']] + [BY[i]['role'] == 'solver' for i in s.rt]
        if len(w) >= 6 and sum(w) / len(w) > A['mix']['solver_share_max_in_12_rounds'] - .06: c = [i for i in ok if BY[i]['role'] != 'solver']; ok = c or ok
        return s.r.choices(ok, [1 / (1 + s.un[i]) ** .7 / (1 + 2 * (i in s.today)) for i in ok])[0]
    def practice(s, slot, p, tid=None, law='auto'):
        i = tid or s.pick(slot); t = BY[i]; x = s.pick_law(t['laws'], t['place']) if law == 'auto' and slot in ('second', 'peak') and not s.protected() and s.miss < 2 and not s.hard() else None
        return s.puzzle(t, s.target(slot, p), slot, x)
    def open_type(s, tid):
        s.open.append(tid); s.active.append(tid); s.newat.append(s.rd); s.sincenew = 0; s.add('controls', S['controls'] * SPEED[s.sp])
        if tid not in SCRIPTED: s.born[tid] = s.rd
        s.trim()
    def rounds_left(s, i): return s.born[i] + A['novelty']['first_rounds'] - s.rd
    def young(s, i):
        """Met a few rounds ago, and its first puzzles aren't through yet."""
        return i in s.born and s.un[i] < A['novelty']['first_puzzles'] and s.rounds_left(i) > 0
    def trim(s):
        N = A['novelty']; cap = {True: N['active_solver_max'], False: N['active_max'] - N['active_solver_max']}; D = A['draw']
        keep = lambda i: s.rd <= D['early_until_round'] and BY[i]['kind'] in s.early and i == SEALED[BY[i]['kind']]
        k = BY[s.active[-1]]['kind']; same = [i for i in s.active[:-1] if BY[i]['kind'] == k and not keep(i)]
        while len(same) >= N['active_of_one_kind_max']: i = max(same, key=lambda q: (not s.young(q), s.un[q])); s.active.remove(i); same.remove(i)
        for solver in (True, False):
            g = [i for i in s.active if (BY[i]['role'] == 'solver') == solver]
            while len(g) > cap[solver]:
                c = [i for i in g[:-1] if not keep(i) and not s.young(i) and not s.scarce(i)] or [i for i in g[:-1] if not keep(i) and not s.young(i)] or [i for i in g[:-1] if not keep(i)] or g[:-1]; i = max(c, key=lambda q: s.un[q]); s.active.remove(i); g.remove(i)
    def scarce(s, i):
        """True if this type is one of the last active ones of a group that must not dry up."""
        N = A['novelty']; return any(GROUP[g](BY[i]) and sum(GROUP[g](BY[j]) for j in s.active) <= N[m] for g, m in (('plans_or_plays_the_rival', 'active_planning_min'), ('second_reading_or_not_enough', 'active_second_reading_min')))
    def next_type(s):
        locked = set(s.late) if s.rd < A['draw']['late_open_from_round'] else {k for k in s.late if A['draw']['late_open_needs_first_six_done'] and any(z[0] == k and z[2] == 'late before' for z in s.seal)}
        if s.rd < A['draw']['early_from_round']: locked |= set(s.early)
        pool = [t for t in TYPES if t['id'] not in s.open and t['kind'] not in locked and t['id'] not in SCRIPTED]
        if not pool: return None
        e = [t for t in pool if t['kind'] in s.early and t['kind'] not in s.kindmet] or ([t for t in pool if t['kind'] in s.late and t['kind'] not in s.kindmet] if s.rd >= A['draw']['late_open_from_round'] else [])
        if e: return s.r.choice([t for t in e if t['id'] == SEALED[t['kind']]] or e)
        unmet = [t for t in pool if t['kind'] not in s.kindmet]
        if unmet: g = s.need(unmet); return s.r.choice([t for t in unmet if g and GROUP[g](t)] or ([t for t in unmet if t['role'] != 'solver'] if s.solver_share() > .5 else []) or unmet)
        load = lambda k: (lambda l: sum(s.un[i] for i in l) / len(l) if l else 0)([i for i in s.open if BY[i]['kind'] == k]); N = A['novelty']      # by lot; up to three lots where the open types of the kind have had many puzzles each
        return s.r.choices(pool, [1 + min(N['relief_most'], load(t['kind']) / N['relief_puzzles']) for t in pool])[0]
    def solver_share(s): w = [BY[i]['role'] == 'solver' for z in s.window(11) for i in z['types']]; return sum(w) / max(1, len(w))
    def sealed_pair(s):
        k, when, tag = s.seal.popleft(); s.lastseal = s.rd; D = A['draw']
        if s.band is None: s.band = s.L.G - logit(D['right_at_start'])                                   # one difficulty for all six kinds, before and after
        for _ in range(D['per_round']):
            t = BY[SEALED[k]]; s.add('measured', t['secs'][s.sp] * s.pace + 4); s.sealed[tag] += 1; s.puz += 1
        s.sealkinds.append(k)

    def case(s, law=None):
        """The three cases of the script always come; the composer adds none before round 9 and never more than two a day."""
        if law is None and (s.rd < A['first_session']['own_cases_from_round'] or s.case_day[s.day] >= A['case']['per_day'] or (s.case_now is not None) >= A['case']['per_round']): return
        s.case_day[s.day] += 1; s.cases += 1; place = s.r.choice(SETTINGS); s.case_now = place
        mine = [y for y in s.named if s.named[y][1] != s.day and place not in s.stops[y] and place not in s.found[y]]
        wait = [y for y in s.dotted if y not in s.named and len(s.found[y]) == 2 and not s.in_life(y) and not s.puzzle_place(y)]      # only a case can complete this line
        s.story['told'] += s.rd >= A['case']['held_settings_from_round']; kept = None if law or wait else s.kept_story(); s.add('measured' if kept == 'new' else 'case', CAT['cases']['secs'][s.sp] * s.pace + S['case_feedback'])
        if kept == 'new': return                                                                         # a story in a setting that is kept back: no line, no question
        x = law or (wait[0] if wait else None) or kept or (s.pick_law(mine, place) if mine and s.r.random() < A['lines']['cases_for_named_lines'] else s.pick_law(LAWS, place))
        if x:
            ok = s.r.random() < (.75 if s.has[x] else A['lines']['wrong_door_avoided_by_luck_max'] + .1); s.law_result(x, place, ok, ok)

    # ---------- what is kept back: each once, with a partner, by the rules of js/engine/composer.js ----------
    def kept_piece(s):
        """The second place of a round: a half of a pair, or False. The kept-back idea moves nothing; its partner is an ordinary puzzle of the same type and height with an idea this player knows."""
        H, K = A['held_pieces'], s.kept
        if s.rd < H['from_round'] or s.rd - K['last'] < H['apart'] or s.miss >= A['recovery']['after_misses_in_a_row'] or s.hard(): return False
        here = Counter(k for z in s.window(3) for k in z['kinds']) + Counter(s.rk); room = lambda i: BY[i]['kind'] not in s.rk and here[BY[i]['kind']] < A['mix']['same_kind_max_in_4_rounds']
        if K['pair'] and s.rd - K['pair']['from'] > H['half_waits_rounds']: K['pair'] = None
        if not K['pair']:
            if s.rd - K['start'] < H['every']: return False
            L, c = A['level'], []
            for i in s.open:
                if i not in KEPT or BY[i]['kind'] in DRAW or i in s.lateopen or s.un[i] < H['after_own_tries'] or not room(i): continue
                t = BY[i]; lv = min(L['levels'], max(1, math.floor((s.aim(s.target('second', s.T['second'])) + s.L.own(t['kind'], t['world'] or t['place']) - L['zero']) / L['logits_per_level']) + 1))
                c += [(i, x, min(b, max(a, lv))) for x, a, b in KEPT[i] if (i, x) not in K['met'] and a - H['heights_beside'] <= lv <= b + H['heights_beside'] and sum(abs(h[0] - min(b, max(a, lv))) <= 1 for h in s.hist[i][:-1]) >= 2 * H['known_met']]      # the last one stands for: some idea of this height was met `known_met` times (this program doesn't know which idea a puzzle had)
            if not c: return False
            i, x, lv = s.kr.choice(c); K['pair'] = {'type': i, 'idea': x, 'level': lv, 'next': s.kr.choice(('new', 'known')), 'from': s.rd, 'half': 0}; K['start'] = s.rd
        p = K['pair']; t = BY[p['type']]
        if not room(p['type']): return False
        if p['next'] == 'new':
            b = A['level']['zero'] + (p['level'] - .5) * A['level']['logits_per_level']; ok = s.kr.random() < sig(s.truth(t, b)) * (1 - s.slips); x = s.secs(t); K['met'][p['type'], p['idea']] = s.rd
            s.add('measured', x + (S['right'] if ok else S['run_wrong'] + x * S['second_try_share'] + .4 * S['explain'])); s.puz += 1; s.today.add(t['id']); s.rk.append(t['kind']); s.rr.append(t['role']); s.rt.append(t['id'])
        else: s.puzzle(t, None, 'second', level=p['level'])
        K['last'] = s.rd; p['next'] = 'known' if p['next'] == 'new' else 'new'; p['half'] += 1
        if p['half'] == 2: K['done'][p['type'], p['idea']] = s.rd; K['pair'] = None
        return True
    def kept_story(s):
        """Every sixth case is one in a setting that is kept back, with a thought met at least three times elsewhere; another one is its partner, with the same thought. 'new', the thought of the partner, or None."""
        C, H, K = A['case'], A['held_pieces'], s.story
        if s.rd < C['held_settings_from_round']: return None
        if K['pair'] and s.rd - K['pair']['from'] > H['half_waits_rounds']: K['pair'] = None
        if s.rd - K['at'] < H['apart']: return None
        if not K['pair']:
            c = [x for x in LAWS if K['met'][x] < C['held_settings_cases'] // len(LAWS) and s.lawmet[x] >= C['held_settings_after_meetings'] and x not in s.lawshere]
            if K['told'] < C['held_settings_every'] or not c: return None
            K['pair'] = {'law': s.kr.choice(c), 'next': s.kr.choice(('new', 'known')), 'from': s.rd, 'half': 0}; K['told'] = 0
        p = K['pair']
        if p['law'] in s.lawshere: return None
        was = p['next']; K['at'] = s.rd; p['next'] = 'known' if was == 'new' else 'new'; p['half'] += 1
        if was == 'new': K['met'][p['law']] += 1
        if p['half'] == 2: K['done'].append(s.rd); K['pair'] = None
        return 'new' if was == 'new' else p['law']

    def one_round(s, first_in_visit):
        s.rd += 1; s.cur = 0.0; s.asked = 0; s.lawdone = 0; s.where = None; s.case_now = None; s.lawshere = []; s.rk, s.rr, s.rt, s.sealkinds = [], [], [], []
        V, M, D = A['visitors'], A['moves'], A['draw']; week = s.day / 7; budget = A['round']['seconds']; lesson_due = len(s.lessons) < 3 and s.rd > M['lesson_after_round'][len(s.lessons)]
        # a visitor takes the place of a round: never first in a visit, never soon after a lesson
        n = len(s.visitors); due = (n < 3 and s.rd >= V['first_set'][n]) or (3 <= n < 6 and s.rd >= V['second_set']['round'] and week >= V['second_set']['week']) or (6 <= n < 9 and s.rd >= V['third_set']['round'] and week >= V['third_set']['week'])
        single = len(s.visits) > V['unless_the_last_visits_had_one_round'] and all(n == 1 for n in s.visits[-1 - V['unless_the_last_visits_had_one_round']:-1])
        if due and not (first_in_visit and V['never_first_in_a_visit'] and not single) and not (s.lessons and s.rd - s.lessons[-1] < V['rounds_from_a_lesson']) and (not s.visitors or s.rd - s.visitors[-1][0] >= V['rounds_apart']):
            s.visitors.append((s.rd, first_in_visit, s.visit)); s.add('measured', V['items'] * (28, 36, 50)[s.sp] * s.pace + 25); return s.close('visitor')
        script = A['first_session']['rounds'].get(str(s.rd)); T = s.T
        # a lesson: not soon after a visitor, not after two misses in a row, not after a hard round unless it has waited for some rounds. Round 4 is the only free one before round 9; who missed it gets it in a round of the script without a new kind
        lesson = lesson_due and not (s.visitors and s.rd - s.visitors[-1][0] < V['rounds_from_a_lesson']) and s.miss < A['recovery']['after_misses_in_a_row'] and (not s.hard() or s.waited >= M['lesson_waits_rounds']) and not any('new' in e for e in (script.d if isinstance(script, Node) else script or []))
        s.waited = 0 if lesson else s.waited + lesson_due
        # the shape of the round is planned by middle times: with no time for a hard puzzle later, the second place gives it whenever nothing else is due there
        middle = (lambda l: sum(l) / len(l) * (.75, 1, 1.4)[s.sp] * s.pace + 12)([BY[i]['secs'][1] for i in s.active]) if s.active else 70; life = s.rd >= A['first_session']['own_cases_from_round'] and s.case_day[s.day] < A['case']['per_day']
        wide = 2 * middle + life * (CAT['cases']['secs'][s.sp] * s.pace + 12) + A['round']['peak_seconds'] * (.75, 1, 1.4)[s.sp] * s.pace < budget
        def give(): s.lessons.append(s.rd); s.visit_lessons[s.visit] = True; s.add('lesson', M['lesson_seconds'] * SPEED[s.sp]); s.mv[M['order'][len(s.lessons) - 1]].update(step=1, n=0, cue=s.day)
        if script is not None:
            if lesson: give()
            sc = script.d if isinstance(script, Node) else script
            for e in sc:
                if e[0] == 'case': s.case(e[1])
                elif e[0] == 'line': s.line_question(e[1])
                else:
                    if 'new' in e: s.open_type(e[0])
                    x = next((x for x in e[1:] if x in LAWS), None); new = 'new' in e
                    if s.harder and x not in PREPARED: s.puzzle(BY[e[0]], s.target('last' if new else 'second', T['last' if new else 'second']), 'script', x)      # who asks for harder puzzles gets them here too, except where the script prepares a line
                    else: s.puzzle(BY[e[0]], None, 'script', x, level=e[-1])
        else:
            ready = [x for x in LAWS if x not in s.named and len(s.found[x]) >= A['lines']['places_to_find'] and len({region(p) for p in s.found[x]}) >= A['lines']['regions_min']]
            every = A['novelty']['new_type_every_puzzles_until_all_kinds_met'] if len(s.kindmet) < len(KINDS) - (3 if s.rd < D['late_open_from_round'] else 0) else A['novelty']['then_every']
            sealed = s.seal and s.seal[0][1] <= s.rd and s.rd - s.lastseal >= (D['window_every'] if D['window'][0] <= s.rd < D['late_again_from_round'] else D['early_every'])
            claimed = lesson or (ready and s.rd - s.lastq >= A['lines']['rounds_between_questions']) or s.third() or sealed
            new = s.next_type() if s.sincenew >= every and s.miss < A['recovery']['after_misses_in_a_row'] and (not s.hard() or s.sincenew >= 2 * every) else None      # what a hard run puts off doesn't wait for ever
            if lesson: new = None                                                                         # one explanation a round: the new kind waits
            if claimed and new: s.first_look(new, T); new = None                                          # a new kind may open the round when the second place is taken
            else: s.practice('first', T['first'])
            if lesson: give()
            elif ready and s.rd - s.lastq >= A['lines']['rounds_between_questions']: s.line_question(min(ready, key=lambda x: max(s.found[x].values())))
            elif s.third(): s.practice('second', T['second'], s.third())
            elif sealed and s.miss < 2: s.sealed_pair()
            elif new: s.first_look(new, T)
            elif not s.kept_piece(): s.practice('second', T['second']) if wide or s.hard() else s.practice('peak', T['peak'])
        if script is None or not any(e[0] == 'case' for e in (script.d if isinstance(script, Node) else script)): s.case()
        room = lambda x: s.cur + x * (.6, 1, 1.5)[s.sp] * s.pace < budget
        while (wide if script is None else room(A['round']['peak_seconds'])) and len(s.rk) < A['round']['puzzles_max'] - 1 and s.rd > 2: s.practice('peak', T['peak'] if not s.hard() else T['last'])
        for i in [i for i in s.lateopen if i not in s.active and i in s.open and not any(z[0] == BY[i]['kind'] for z in s.seal)]: s.active.append(i); s.trim(); del s.lateopen[i]
        num, of = D['early_ends_a_round']; cnt = Counter(k for z in s.window(3) for k in z['kinds']); mine = [i for i in s.active if i in SEALED.values() and BY[i]['kind'] in s.early and BY[i]['kind'] not in s.rk and cnt[BY[i]['kind']] < A['mix']['same_kind_max_in_4_rounds']]
        if s.rd not in (1, 2) or len(s.rk) < 3:
            if s.rd <= D['early_until_round'] and mine and s.rd % of < num: s.practice('last', T['last'], min(mine, key=lambda i: s.kn[BY[i]['kind']]))
            else: s.practice('last', T['last'])
        s.dots(); s.notice(); s.add('card', S['card']); s.rest(); s.close('round')

    def first_look(s, t, T):
        """A type is met for the first time. An early kind of the draw: controls on one easy puzzle, then six sealed ones, then practice."""
        s.open_type(t['id']); s.puzzle(t, s.target('second', T['last']), 'new'); k = t['kind']; D = A['draw']
        if k in s.early and not s.sealdone[k]:
            s.sealdone[k] = 1; s.active.remove(t['id']); s.seal.extend((k, s.rd + 1, 'early before') for _ in range(D['before'] // D['per_round'])); s.lateopen[t['id']] = s.rd

    def third(s):
        """A dotted line is waiting: its third place comes within a few rounds."""
        if s.protected() or s.hard() or s.miss >= 2: return None
        for x, rd in sorted(s.dotted.items(), key=lambda z: z[1]):
            if x not in s.named and len(s.found[x]) == 2 and s.rd > rd:
                c = [i for i in s.active if x in BY[i]['laws'] and BY[i]['place'] not in s.found[x] and BY[i]['kind'] not in s.rk] or [i for i in s.open if x in BY[i]['laws'] and BY[i]['place'] not in s.found[x] and i not in s.lateopen and BY[i]['kind'] not in s.rk]
                if c: return min(c, key=lambda i: s.un[i])
        return None

    def line_question(s, x):
        if x in s.named or len(s.found[x]) < A['lines']['places_to_find']: return
        s.named[x] = (s.rd, s.day); s.lastq = s.rd; s.asked += 1; s.add('lesson', A['lines']['question_seconds'] * SPEED[s.sp]); s.named_at.append(sum(s.t.values()) / 60)
        if s.lawmode == 'learns' and s.r.random() < LEARN['law_after_naming']: s.has[x] = True

    def rest(s):
        N = A['novelty']; D = A['draw']
        for i in list(s.active):
            if s.un[i] >= N['rest_after_unaided'] * (1 + s.woke[i]) and not (BY[i]['kind'] in s.early and s.rd <= D['early_until_round']):
                full = Counter(BY[j]['kind'] for j in s.active if j != i); same = [j for j in s.open if j not in s.active and j not in s.lateopen and (BY[j]['role'] == 'solver') == (BY[i]['role'] == 'solver') and full[BY[j]['kind']] < N['active_of_one_kind_max']]
                if s.scarce(i): same = [j for j in same if any(f(BY[i]) and f(BY[j]) for g, f in GROUP.items() if g != 'tests_teaches_orders_objects')]
                if same: s.active.remove(i); j = min(same, key=lambda q: s.un[q]); s.active.append(j); s.woke[j] = max(s.woke[j] + 1, s.un[j] // N['rest_after_unaided']) if s.un[j] >= N['rest_after_unaided'] else s.woke[j]
                else: s.woke[i] += 1
        if s.rd == D['window'][0] - 1:
            q = [(k, 'early after') for k in s.early for _ in range(D['after'] // D['per_round'])] + [(k, 'late before') for k in s.late for _ in range(D['before'] // D['per_round'])]; s.r.shuffle(q)
            s.seal.extend((k, D['window'][0], tag) for k, tag in q)
        if s.rd == D['late_again_from_round'] - 1: s.seal.extend((k, D['late_again_from_round'], 'late after') for _ in range(D['after'] // D['per_round']) for k in s.late)

    def marks(s): return len({BY[i]['place'] for i, v in s.held.items() if v > 0})                       # places with a mark in one of their worlds
    def close(s, what):
        s.secs_round.append(s.cur); s.log.append(dict(kinds=list(s.rk), roles=list(s.rr), types=list(s.rt), what=what, case=s.case_now is not None, day=s.day, sealed=len(s.sealkinds)))

    def intro(s):
        s.cur = 0.0; s.asked = 0; s.lawdone = 0; s.where = None; s.case_now = None; s.rk, s.rr, s.rt, s.sealkinds = [], [], [], []; s.today = set()
        for e in A['first_session']['before_the_map']:
            t = BY[e[0]]
            if 'shown' in e: s.open_type(e[0]); s.add('controls', t['secs'][s.sp] * .5)
            else: s.puzzle(t, None, 'script', next((x for x in e[1:] if x in LAWS), None), level=e[-1])
        s.intro_seconds = s.cur

    def play(s, rounds=300, pause_after_week=None):
        days, per = DAYS[s.goal]; week = 0; s.intro()
        while s.rd < rounds:
            for d in days:
                gap = (1 if len(days) > 4 else 2) + (14 if pause_after_week == week and d == days[0] else 0); s.day = week * 7 + d + (14 if pause_after_week is not None and week >= pause_after_week else 0); s.visit += 1; s.visits.append(0); s.today = set(); L = A['level']
                s.L.rest(gap)
                for j in range(per):
                    if s.rd < rounds:
                        m0, t0 = s.t['measured'], sum(s.t.values()); s.visits[-1] += 1; s.one_round(j == 0); wk = s.weekmeas[week + 1]; wk[0] += s.t['measured'] - m0; wk[1] += sum(s.t.values()) - t0
            week += 1
            s.snap[week] = dict(rounds=s.rd, hours=sum(s.t.values()) / 3600, puzzles=s.puz, cases=s.cases, types=len(s.typemet), kinds=len(s.kindmet), named=len(s.named), stops=sum(len(v) for v in s.stops.values()), yours=len(s.yours),
                                measured=s.t['measured'] / sum(s.t.values()), held=s.marks(), stuck=len(s.stuck), g=s.g)
        return s

PREPARED = {x for x, n in Counter(e[i] for v in [RAW['first_session']['before_the_map'], *RAW['first_session']['rounds'].values()] for e in v for i in (1, 2) if len(e) > i and e[i] in LAWS).items() if n >= 3}      # the lines whose three places come by script
SCRIPTED = {e[0] for v in RAW['first_session']['rounds'].values() for e in v if e[0] in BY} | {e[0] for e in RAW['first_session']['before_the_map']}
def med(x): x = sorted(x); return x[len(x) // 2] if x else float('nan')
def q(x, p): x = sorted(x); return x[min(len(x) - 1, int(p * len(x)))] if x else float('nan')
FAILS = []; SEED = int(sys.argv[2]) if len(sys.argv) > 2 else 0
def check(name, value, ok, want):
    print(f"   {'ok  ' if ok else 'FAIL'}  {name}: {value}  (wanted {want})")
    if not ok: FAILS.append(name)
pc = lambda x: f'{100 * x:.0f} %'

def main():
    N = int(sys.argv[1]) if len(sys.argv) > 1 else 60; C = CAT['counts']
    print(f"{N} players per cell; {C['types']} types, {C['open_at_release']} open at release, {len(KINDS)} kinds, {len(LAWS)} laws\n\nWhat a player gets (medians; middle solving times)")
    print('rounds a week | hours | puzzles | cases | types met | kinds met | lines named | stops after naming | lines yours | time spent measuring   (after twelve weeks)')
    mid = {}
    for goal in (6, 12, 24):
        ps = mid[goal] = [Player(goal, 1, 1000 * goal + 10 * i + 1).play(max(300, goal * 12)) for i in range(N)]; f = lambda k, w=12: med([p.snap[w][k] for p in ps])
        print(f"{goal:2d} | {f('hours'):.1f} | {f('puzzles')} | {f('cases')} | {f('types')} | {f('kinds')} | {f('named')} | {f('stops')} | {sum(p.snap[12]['yours'] for p in ps) / N:.1f} | {pc(f('measured'))}")
        for w in (1, 2, 4, 6): print(f"      week {w}: rounds {f('rounds', w)}, hours {f('hours', w):.1f}, puzzles {f('puzzles', w)}, types {f('types', w)}, kinds {f('kinds', w)}, lines named {f('named', w)}, stops {f('stops', w)}, places with a held level {f('held', w)}, measured {pc(f('measured', w))}")
    side = {sp: [Player(12, sp, 7000 + 10 * i + sp).play(144) for i in range(N)] for sp in (0, 2)}
    dur = {0: med([x for p in side[0] for x in p.secs_round]), 1: med([x for p in mid[12] for x in p.secs_round[:144]]), 2: med([x for p in side[2] for x in p.secs_round])}
    print('\nA round takes ' + ', '.join(f"{dur[i] / 60:.1f} min ({n})" for i, n in ((0, 'quick'), (1, 'middle'), (2, 'slow'))) + f"; the introduction before the map {med([p.intro_seconds for p in mid[12]]) / 60:.1f} min (middle), {med([p.intro_seconds for p in side[2]]) / 60:.1f} (slow)")
    t = Counter()
    for p in mid[12]: t.update(p.t)
    print('Time at 12 rounds a week: ' + ', '.join(f'{k} {pc(v / sum(t.values()))}' for k, v in t.most_common()))

    print('\nChecks'); al = mid[6] + mid[12] + mid[24]
    check('length of a round, middle speed', f'{dur[1] / 60:.1f} min', 240 <= dur[1] <= 390, '4 to 6.5'); check('length of a round, slow', f'{dur[2] / 60:.1f} min', dur[2] <= 540, 'at most 9')
    # laws
    for goal, least in ((24, .10), (12, .03)):
        n = {x: sum(x in p.named and p.named[x][1] < 84 for p in mid[goal]) / N for x in LAWS}; w = min(n, key=n.get); check(f'every line can be found within twelve weeks at {goal} rounds a week', f'rarest: {CAT["laws"][w]["name"]}, {pc(n[w])}', n[w] >= least, f'at least {pc(least)}')
    first = [min(p.dotted.values()) if p.dotted else 99 for p in mid[6]]; name1 = [min(v[0] for v in p.named.values()) if p.named else 99 for p in mid[6]]
    check('first dotted line', f'round {med(first)} (nine in ten by round {q(first, .9)})', med(first) <= 2 and q(first, .9) <= 6, 'half by round 2, nine in ten by round 6'); check('first line with a name', f'round {med(name1)} (nine in ten by round {q(name1, .9)})', med(name1) <= 4 and q(name1, .9) <= 14, 'half by round 4, nine in ten by round 14')
    nm2 = {g: med([sorted(v[0] for v in p.named.values())[1] if len(p.named) > 1 else 999 for p in mid[g]]) for g in mid}; check('second line with a name', ', '.join(f'round {v} at {k} a week' for k, v in nm2.items()), max(nm2.values()) <= 12, 'half by round 12')
    print(f"         the first dotted line comes after {med([(p.intro_seconds + p.secs_round[0]) / 60 for p in mid[12]]):.0f} minutes of play, the first name after {med([p.named_at[0] for p in mid[12] if p.named_at]):.0f}, its question included (middle speed)")
    w3 = [p.third_at[x] - p.dotted[x] for g in mid for p in mid[g] for x in p.third_at if x in p.dotted]; W = A['lines']['third_place_within_rounds']; check('rounds from a dotted line to its third place', f'median {med(w3)}, nine in ten within {q(w3, .9)}', med(w3) <= W and q(w3, .9) <= 10, f'half within {W}, nine in ten within 10')
    st = {goal: med([min([v[0] for d in p.stops.values() for v in d.values()] or [999]) for p in mid[goal]]) for goal in mid}; print(f'         first stop after naming, median day: ' + ', '.join(f'{v} at {k}' for k, v in st.items()))
    hab = {goal: [Player(goal, 1, 1000 * goal + 10 * i + 1, laws='habit').play(goal * 12) for i in range(N)] for goal in (12, 24)}; has = {goal: [Player(goal, 1, 1000 * goal + 10 * i + 1, laws='has').play(goal * 12) for i in range(N)] for goal in (12, 24)}
    y = lambda ps: sum(len(p.yours) for p in ps) / N; sp = lambda ps: sum(len(v) for p in ps for v in p.stops.values()) / N
    print(f'         stops in twelve weeks, players who never see a law / who have them all: {sp(hab[12]):.1f} / {sp(has[12]):.1f} at 12 rounds a week, {sp(hab[24]):.1f} / {sp(has[24]):.1f} at 24')
    check('lines "yours" for players who never see a law', f'{y(hab[12]):.2f} and {y(hab[24]):.2f}', y(hab[24]) <= .3, 'at most 0.3 at 24 rounds a week'); check('lines "yours" for players who have them all', f'{y(has[12]):.1f} and {y(has[24]):.1f}', y(has[24]) >= 3, 'at least 3 at 24 rounds a week')
    # moves
    ym = lambda ps, d=84: sum(sum(p.mv[m]['yours'] is not None and p.mv[m]['yours'] < d for m in A['moves']['order'][:2]) for p in ps) / N; mh = [Player(12, 1, 12000 + 10 * i + 1, moves='habit').play(144) for i in range(N)]
    # the third question gets counts only. Here every question has one chance in six puzzles, the fewest the app promises; the app itself gives two to three times as many (tests/loop.test.mjs has the limits for that)
    check('moves "yours" after twelve weeks (12 rounds a week), habit dropped', f'{ym(mid[12]):.1f} of 2', ym(mid[12]) >= .6, 'at least 0.6, with the fewest chances the app promises'); check('the same, habit kept', f'{ym(mh):.1f} of 2', ym(mh) <= .3, 'at most 0.3')
    def weeks(ps, n):
        """The week in which the n-th question becomes a player's own, for the middle player; people who dropped the habit in the lesson."""
        d = sorted(sorted([p.mv[m]['yours'] if p.mv[m]['yours'] is not None else 9999 for m in A['moves']['order'][:2]])[n] for p in ps); w = d[len(d) // 2]; return '-' if w > 9000 else str(round(w / 7))
    own = {g: own_after(g) for g in (24, 12, 6)}
    print('         a question is the player’s own, habit dropped, middle player, with the chances the app deals: ' + '; '.join(f'at {g} rounds a week the first after {own[g][0]} weeks, the second after {own[g][1]}' for g in own))
    print('         the same with the fewest chances it promises: ' + '; '.join(f'at {g} after {weeks(mid[g], 0)} and {weeks(mid[g], 1)}' for g in (24, 12, 6)))
    # success against targets
    for goal in (12, 24):
        for slot, tol in (('first', .04), ('second', .04), ('peak', .06), ('last', .04)):
            z = [(e, o) for p in mid[goal] for rd, tg, e, o in p.hit[slot] if rd > 8]; ex = sum(a for a, _ in z) / len(z); got = sum(b for _, b in z) / len(z); check(f'right first time against expected, {slot} place, {goal} rounds a week', f'{pc(got)} against {pc(ex)}', abs(got - ex) <= tol + (.03 if goal == 24 else 0), f'within {100 * (tol + (.03 if goal == 24 else 0)):.0f} points')
    for nm, f, least in (('weak', lambda g: g < -1.2, .62), ('middle', lambda g: -1.2 <= g <= 1.2, .72), ('strong', lambda g: g > 1.2, .75)):
        z = [o for p in al if f(p.g0) for v in p.hit.values() for rd, _, _, o in v if rd <= 8]; check(f'right first time in the first eight rounds, {nm} players', pc(sum(z) / max(1, len(z))), sum(z) / max(1, len(z)) >= least, f'at least {pc(least)}')
    tot = [real for p in al if p.g0 > 1.2 for v in p.hit.values() for rd, real, _, _ in v if 3 <= rd <= 8]; work = sum(x <= .9 for x in tot) / max(1, len(tot)); check('strong players get real work in rounds 3 to 8', pc(work) + ' of their puzzles go wrong more than one time in ten, slips aside', work >= .35, 'at least 35 %')
    off = [abs(p.found_at) for p in al]; check('level when the start is over, against the truth', f'middle {med(off):.2f} logits off, nine in ten within {q(off, .9):.2f}', med(off) <= .7 and q(off, .9) <= 1.7, 'half within 0.7, nine in ten within 1.7')
    # floors and mix, blocks after round 12
    for goal in (12, 24):
        bl = [p.log[i:i + 12] for p in mid[goal] for i in range(12, min(288, len(p.log)) - 11, 12)]; T = lambda b: [BY[i] for z in b for i in z['types']]
        for g, f in GROUP.items():
            sh = sum(sum(map(f, T(b))) < A['floors_per_12_rounds'][g] for b in bl) / len(bl); check(f'blocks of twelve rounds below the floor "{g}", {goal} a week', pc(sh), sh <= .12, 'at most 12 %')
        sh = sum(sum(z['case'] for z in b) < A['floors_per_12_rounds']['everyday_cases'] for b in bl) / len(bl); check(f'the same for everyday cases, {goal} a week', pc(sh), sh <= .12, 'at most 12 %')
        sh = sum(sum(t['place'] in BUILT for t in T(b)) / max(1, len(T(b))) < A['floors_per_12_rounds']['share_built_or_acted'] for b in bl) / len(bl); av = sum(t['place'] in BUILT for b in bl for t in T(b)) / sum(len(T(b)) for b in bl); check(f'the same for answers built or acted, {goal} a week', f'{pc(sh)} (average {pc(av)})', sh <= .15, 'at most 15 %')
        sh = sum(sum(t['role'] == 'solver' for t in T(b)) / max(1, len(T(b))) > A['mix']['solver_share_max_in_12_rounds'] for b in bl) / len(bl); av = sum(t['role'] == 'solver' for b in bl for t in T(b)) / sum(len(T(b)) for b in bl); check(f'blocks with too much plain solving, {goal} a week', f'{pc(sh)} (average {pc(av)})', sh <= .15, 'at most 15 %')
        w4 = [p.log[i:i + 4] for p in mid[goal] for i in range(12, min(288, len(p.log)) - 3)]; k3 = sum(max(Counter(k for z in w for k in z['kinds']).values() or [0]) > A['mix']['same_kind_max_in_4_rounds'] for w in w4) / len(w4); r3 = sum(len({r for z in w for r in z['roles']}) < A['mix']['roles_min_in_4_rounds'] for w in w4) / len(w4)
        check(f'four rounds with more than three of one kind, {goal} a week', pc(k3), k3 <= .05, 'at most 5 %'); check(f'four rounds with fewer than three roles, {goal} a week', pc(r3), r3 <= .10, 'at most 10 %')
    # stuck
    for goal, most in ((12, .05), (24, .10)): sh = sum(p.snap[12]['stuck'] > 0 for p in mid[goal]) / N; check(f'players with a "stuck" note though nothing is wrong, {goal} a week', pc(sh), sh <= most, f'at most {pc(most)} in twelve weeks')
    br = [Player(12, 1, 9000 + i, faint=(1, 60)).play(144) for i in range(N)]; c = sum(any(k == 1 for _, k in p.stuck) for p in br) / N; check('a kind that really breaks down is noticed', pc(c), c >= .15, 'at least 15 % within 84 rounds; the app itself notices more, because its levels are whole ones: tests/loop.test.mjs')
    # novelty, draw, visitors, cases
    met = [max(v for k, v in p.kindmet.items() if k not in p.late) for p in mid[12]]; check('all 19 open kinds met', f'by round {med(met)}', med(met) <= 50, 'by round 50')
    gap = [max([b - a for a, b in zip([12] + [x for x in p.newat if x > 12], [x for x in p.newat if x > 12]) if a < 200] or [0]) for p in mid[12]]; check('longest stretch without a new type (rounds 12 to 200)', f'{med(gap)} rounds, one player in ten {q(gap, .9)}', q(gap, .9) <= 20, 'at most 20 for nine in ten')
    N1 = A['novelty']; z = [p.begun[i] for p in mid[12] + mid[24] for i, b in p.born.items() if b + N1['first_rounds'] - 1 <= p.rd and i not in {j for j in p.open if BY[j]['kind'] in p.early and j in SEALED.values()}]; check(f"puzzles of a new type in its first {N1['first_rounds']} rounds", f"{pc(sum(x >= N1['first_puzzles'] for x in z) / len(z))} of the types get {N1['first_puzzles']} or more", sum(x >= N1['first_puzzles'] for x in z) / len(z) >= .97, 'at least 97 %')
    new = [t['id'] for t in TYPES if t['wave'] == 'M3']; count = lambda i: sum(1 for p in mid[12] for z in p.log[:144] for x in z['types'] if x == i) / N; never = {i: sum(p.typemet.get(i, 999) > 144 for p in mid[12]) / N for i in new}; w = max(never, key=never.get); by = Counter()
    for t in TYPES: by[t['role']] += count(t['id'])
    print(f"         a type of the third build at 12 rounds a week, twelve weeks: {sum(map(count, new)) / len(new):.1f} puzzles a player, a type of the first two {sum(count(t['id']) for t in TYPES if t['wave'] != 'M3') / (len(TYPES) - len(new)):.1f}; {pc(sum(never.values()) / len(new))} of the players never meet it, at most {pc(never[w])} ({w}); by role: {', '.join(f'{r} {n:.0f}' for r, n in by.most_common())}")
    late = {t['id']: sum(p.typemet.get(t['id'], 999) <= 288 for p in mid[24]) / N for t in TYPES}; w = min(late, key=late.get); check('every type is met within twelve weeks at 24 rounds a week', f'by {pc(late[w])} of the players or more', late[w] >= .9, 'by nine in ten')
    last = [max(p.newat) for p in mid[24]]; print(f'         last new type at 24 rounds a week: round {med(last)}, week {med(last) / 24:.0f}')
    dose = [sum(1 for z in p.log[:D_UNTIL] for k in z['kinds'] if k == e) for p in mid[12] + mid[24] for e in p.early]; check('practice puzzles per early kind before it is measured again', f'{med(dose)} (one in ten below {q(dose, .1)})', q(dose, .1) >= 14, 'at least 14 for nine in ten')
    sl = [p.sealed for p in mid[24]]; D = A['draw']; check('sealed puzzles dealt', f"early {med([x['early before'] for x in sl])} + {med([x['early after'] for x in sl])}, late {med([x['late before'] for x in sl])} + {med([x['late after'] for x in sl])}", all(min(x[t] for x in sl) >= 16 for t in ('early before', 'early after', 'late before', 'late after')), '18 each, nobody below 16')
    check('a closed kind practised before its first six sealed puzzles are done', pc(sum(p.early_practice > 0 for p in al) / len(al)), not any(p.early_practice for p in al), 'never')
    one = [Player('one', 1, 31000 + i).play(300) for i in range(max(10, N // 3))]; check('visitors for people who play one round at a time', f'{med([len(p.visitors) for p in one])} of 9 in 300 rounds', med([len(p.visitors) for p in one]) >= 6, 'at least 6')
    nl = [Player(12, 1, 12000 + 10 * i + 1, learn=0).play(144) for i in range(N)]; print(f"         places with a mark held after twelve weeks: {med([p.marks() for p in nl])} for players who learn nothing, {med([p.snap[12]['held'] for p in mid[12]])} for the others")
    H, C = A['held_pieces'], A['case']; many = sum(map(len, KEPT.values())); check('ideas that are kept back outside the kinds of the draw', f"{many} in {len(KEPT)} types", many == H['count'] and not any(BY[i]['kind'] in DRAW for i in KEPT), f"{H['count']}, as params.json says")
    pairs = lambda g, r: med([sum(x <= r for x in p.kept['done'].values()) for p in mid[g]]); told = lambda g, r: med([sum(x <= r for x in p.story['done']) for p in mid[g]])
    check('kept-back ideas met with their partner by rounds 160, 200 and 300', '; '.join(f"{', '.join(str(pairs(g, r)) for r in (160, 200, 300))} at {g} a week" for g in (12, 24)), pairs(24, 200) >= 8 and pairs(24, 300) >= 12, 'at least 8 by round 200 and 12 by round 300')
    check('the same for stories in kept-back settings', '; '.join(f"{', '.join(str(told(g, r)) for r in (160, 200, 300))} at {g} a week" for g in (12, 24)), told(24, 200) >= 6 and told(24, 300) >= 10, f"at least 6 and 10 of {C['held_settings_cases']}")
    first = min([r for p in al for r in p.kept['met'].values()] or [999]); check('no kept-back idea before its round', f'the first in round {first}', first >= H['from_round'], f"round {H['from_round']}")
    ok = all(not f for p in al for _, f, _ in p.visitors) and all(b[0] - a[0] >= 5 for p in al for a, b in zip(p.visitors, p.visitors[1:])); check('visitors: never first in a visit, five rounds apart', f'rounds {[med([p.visitors[i][0] for p in mid[6]]) for i in range(3)]} at 6 a week, {[med([p.visitors[i][0] for p in mid[24] if len(p.visitors) > i]) for i in range(9)]} at 24', ok, 'always')
    check('cases on one day', max(max(p.case_day.values()) for p in al), max(max(p.case_day.values()) for p in al) <= A['case']['per_day'], 'at most 2'); cs = med([p.snap[12]['cases'] for p in mid[24]]); check('the case bank lasts', f"{cs} of {A['case']['bank_at_release']} used in twelve weeks at 24 a week", cs <= A['case']['bank_at_release'], 'at least twelve weeks')
    I = A['ideas']; use = [sum(max(sum(ok for _, ok, d in h if d < 84) / I['retire_after_first_time'], sum(d < 84 for _, _, d in h) / I['retire_after_meetings']) for h in p.hist.values()) for p in mid[24]]      # an idea is used up after three first-time solutions, and after five meetings however they went
    have = I['trained_at_release'] + 2 * I['per_month']; check('written ideas last', f"{med(use):.0f} of {have} used up in twelve weeks at 24 a week (two monthly openings included)", med(use) <= have, 'at least twelve weeks')
    ws = {g: med([sum(p.weekmeas[w][0] for w in (2, 3, 4)) / sum(p.weekmeas[w][1] for w in (2, 3, 4)) for p in mid[g]]) for g in mid}; check('measuring in weeks 2 to 4', ', '.join(f'{pc(v)} at {k} a week' for k, v in ws.items()), max(ws.values()) <= .22, 'at most 22 %')
    check('early weeks are not a test', f"measured in week 1: {pc(med([p.snap[1]['measured'] for p in mid[6]]))} at 6 a week, {pc(med([p.snap[1]['measured'] for p in mid[12]]))} at 12, {pc(med([p.snap[1]['measured'] for p in mid[24]]))} at 24", med([p.snap[1]['measured'] for p in mid[6]]) <= .02, 'nothing in the first week at 6 a week')
    br = [Player(12, 1, 1000 * 12 + 10 * i + 1).play(200, pause_after_week=6) for i in range(N)]; z = [o for p in br for v in p.hit.values() for rd, _, _, o in v if 73 <= rd <= 84]; check('right first time in the twelve rounds after a break of two weeks', pc(sum(z) / len(z)), sum(z) / len(z) >= .68, 'at least 68 %')
    hd = [Player(12, 1, 5000 + i, harder=True).play(100) for i in range(N)]; z = [o for p in hd for v in p.hit.values() for rd, _, _, o in v if rd > 8]; check('Harder: right first time', pc(sum(z) / len(z)), .5 <= sum(z) / len(z) <= .74, '50 to 74 %')
    runs = [p.maxrun for p in al]; check('longest run of misses in 300 rounds', f'median {med(runs)}, one player in ten {q(runs, .9)}', q(runs, .9) <= 7, 'at most 7 for nine in ten')
    unread = [p for p in leaves(RAW) if p not in READ and not any(p == k or (k.endswith(('.', '_')) and p.startswith(k)) for k in TEXT_ONLY)]; check('numbers in params.json that nobody plays', unread or 'none', not unread, 'none, or a line in TEXT_ONLY')
    ghost = [k for k in TEXT_ONLY if not any(p == k or (k.endswith(('.', '_')) and p.startswith(k)) for p in leaves(RAW))]; check('lines in TEXT_ONLY without a number', ghost or 'none', not ghost, 'none')
    print(f"\n{'All checks hold.' if not FAILS else str(len(FAILS)) + ' checks fail: ' + '; '.join(FAILS)}"); return 1 if FAILS else 0

D_UNTIL = RAW['draw']['early_until_round']; D_WINDOW = RAW['draw']['window'][0]
if __name__ == '__main__': sys.exit(main())
