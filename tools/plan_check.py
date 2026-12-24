"""Compares the numbers PLAN.md quotes with catalogue.json, params.json and the receipts. A number that moved fails.
Usage: python3 tools/plan_check.py"""
import json, os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'dev'); rd = lambda f: open(os.path.join(R, f), encoding='utf-8').read()
P, C, A, S, M = rd('PLAN.md'), json.loads(rd('catalogue.json')), json.loads(rd('params.json')), rd('receipts/season_check.txt'), rd('receipts/measure_check.txt'); k = C['counts']; bad = []
def says(text, why):
    if text not in P: bad.append(f'{why}: the plan does not say "{text}"')
n = lambda x: f'{x:,}'
says(f"{k['types']} puzzle types in {k['kinds']} kinds of thinking and {len(k['roles'])} roles", 'counts'); says(f"**place** ({k['places']})", 'places'); says(f"{k['open_at_release']} types are open at release, {k['waves']['dated']} open month by month", 'open')
says(f"{k['built']} of {k['types']} types are answered by building or acting", 'built'); says(f"+{k['waves']['M2']} types", 'M2'); says(f"+{k['waves']['M3']} types ({k['open_at_release']} open)", 'M3'); says(f"{sum(v['ideas'] for v in C['laws'].values())} ideas for law puzzles", 'law ideas')
m1 = [C['places'][t['place']]['name'] for t in C['types'] if t['wave'] == 'M1']
for x in m1:
    if x not in P[P.index('| **M1 First playable**'):P.index('| **M2 Second build**')]: bad.append('first playable: ' + x + ' is missing')
own = {t['place'] for t in C['types'] if not t['world'] and t['wave'] != 'dated'}; says(f"{A['ideas']['per_place_with_own_engine']} in each of the {len(own)} places with their own engine", 'own engines')
says(f"At least {A['ideas']['trained_at_release']} trained ideas at release and {A['ideas']['held_back']} held back: {A['ideas']['in_grids']} in Grids", 'ideas')
rows = re.findall(r'^ ?(\d+) \| ([\d.]+) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \| ([\d.]+) \| (\d+ %)', S, re.M); assert len(rows) == 3
for r in rows: says('| ' + ' | '.join([r[0], r[1], n(int(r[2]))] + list(r[3:])) + ' |', 'table, ' + r[0] + ' rounds')
q, mi, sl = re.search(r'A round takes ([\d.]+) min \(quick\), ([\d.]+) min \(middle\), ([\d.]+) min \(slow\)', S).groups(); says(f'A round takes {mi} minutes at middle speed, {q} for quick and {sl} for slow solvers', 'length of a round')
if 'All checks hold.' not in S: bad.append('the season check has failed lines')
if 'All as the plan says.' not in M: bad.append('the measurement check has failed lines')
g = lambda pat, t: re.search(pat, t).group(1)
says(f"60 files see 0.3 SD in {g(r' 60 files: .*?0.3 SD is seen in (\d+) %', M)} % of cases, 100 files in {g(r'100 files: .*?0.3 SD is seen in (\d+) %', M)} %; 30 files see 0.5 SD in {g(r' 30 files: .*?0.5 SD is seen in (\d+) %', M)} %", 'files')
says(f"60 files: ±{g(r' 60 files: plus or minus ([\d.]+)', M)} SD, 100 files: ±{g(r'100 files: plus or minus ([\d.]+)', M)} SD", 'visitors')
a, b = re.search(r'no gain: "up" at ten hours \d+ %, by twenty hours (\d+) %.*?by twenty hours (\d+) %', M, re.S).groups(); says(f'False alarms: {a} %, up to {b} %', 'false alarms')
hab, has = re.search(r'never see a law: [\d.]+ and ([\d.]+).*?have them all: [\d.]+ and ([\d.]+)', S, re.S).groups(); says(f'get {float(hab):.1f} lines of their own in twelve weeks at 24 rounds a week, players who have them all get {float(has):.0f}', 'lines')
D, V, L, X = A['draw'], A['visitors'], A['lines'], A['stuck']
says(f"At most {X['right_at_most']} of the last {X['of_last']} first tries", 'stuck'); says(f"open from round {D['early_from_round']} on, three stay closed until round {D['late_open_from_round']}", 'draw'); says(f"Until round {D['early_until_round']} the three early kinds", 'draw'); says(f"Rounds {D['window'][0]} to {D['window'][1]}, every second round", 'window'); says(f"six more from round {D['late_again_from_round']} on", 'late again')
says('Three from rounds ' + '{}, {} and {}'.format(*V['first_set']) + ' on', 'visitors'); says('after rounds ' + '{}, {} and {}'.format(*A['moves']['lesson_after_round']), 'lessons'); says(f"about {g(r'measured again: (\d+)', S)} practice puzzles each", 'dose'); says(f"(about round {g(r'open kinds met: by round (\d+)', S)})", 'all kinds')
c24 = rows[2][3]; c12 = rows[1][3]; says(f'At 24 rounds a week a player meets {c24} in twelve weeks, at 12 rounds {c12}', 'cases'); says(f"{A['case']['bank_at_release']} at release, {A['case']['bank_per_month']} more every month", 'case bank')
W = dict(zip(range(1, 13), 'one two three four five six seven eight nine ten eleven twelve'.split()))
dot, name = map(int, re.search(r'first dotted line comes after (\d+) minutes of play, the first name after (\d+)', S).groups()); says(f'{W[dot]} to the first dotted line, {W[name]} to the first name', 'first minutes')
says(f"mostly within {W[L['third_place_within_rounds']]} rounds, nine times in ten within {W[int(g(r'third place: median [0-9.]+, nine in ten within ([0-9]+)', S))]}", 'third place')
quoted, seen = int(g(r'really breaks down is noticed in ([0-9]+) % of cases', P)), int(g(r'really breaks down is noticed: ([0-9]+) %', S))      # the plan quotes 400 players, the receipt has 100: one standard error is 5 points
if abs(quoted - seen) > 12: bad.append(f'slump: the plan says {quoted} %, the receipt {seen} %')
told = int(g(r'simulated players, about (\d+) % of those who improve steadily', P)); wrong = [int(x) for x in re.findall(r'"stuck" note though nothing is wrong, \d+ a week: (\d+) %', S)]; assert len(wrong) == 2
if max(abs(x - told) for x in wrong) > 5: bad.append(f'false notes: the plan says {told} %, the receipt {wrong}')
says(f"{A['ideas']['in_grids']} in Grids, {A['ideas']['in_figures']} in Figures, {A['ideas']['in_each_other_world']} in each of the four other worlds", 'ideas per world')
says(f"({A['ideas']['in_impossible']} in *Impossible?*, {A['ideas']['in_unspoken_rules']} in *Unspoken rules*)", 'ideas in two places')
no, yes = map(int, re.search(r'mark held after twelve weeks: (\d+) for players who learn nothing, (\d+) for the others', S).groups())
if abs(no - yes) <= 1: says('players who learn nothing hold as many marks after twelve weeks as the others', 'marks')
else: bad.append(f'marks: {no} against {yes}, the plan says as many')
B, F, H, K = A['start'], A['level'], A['recovery'], rd('receipts/start_level.txt'); pct = lambda x: f'{100 * x:.0f} %'; many = round(10 * B['slippery']['share']); half = B['careful_after'] // 2
says(f"The first {B['puzzles']} counted tries", 'start'); says(f"at first only {pct(B['careful'])} of the levels that fit the answers lie below that one. Every right answer adds {100 * B['bolder_per_right']:.0f} points to this share, a miss takes {W[B['miss_takes_back']]} such steps back, {pct(B['careful_at_most'])} is the most, and who reads as weak is spared up to {W[B['weak']['spared']]} logit more", 'careful level')
says(f"the hardest puzzle solved so far a {pct(B['hardest_solved_counts_as'])} one, and no puzzle comes more than {W[B['above_hardest_solved']]} heights above that one. After the {B['puzzles']} tries the care fades over the next {B['careful_after']}", 'limits of the start'); says(f"has climbed {W[B['doors_above_start']]} logit above the start value. For everybody else they wait until {half} tries after the start and then take every second turn for {half} more", 'wrong doors')
says(f"stands at −{-F['start']}, give or take {B['spread']:g} logits. For the first {B['puzzles']} counted tries", 'level at the start'); says(f"right by luck ({pct(B['luck'])})", 'luck'); says(f"{W[10 - many]} players in ten are taken to slip in {pct(B['slip'])} of the puzzles they know, {W[many]} in ten in {pct(B['slippery']['slip'])}", 'slips'); says(f"An answer counts {pct(1 - B['fades'])} less with every later one", 'older answers'); says(f"counts {pct(B['beside_counts'])} and doesn't use up the {B['puzzles']}", 'beside the round')
says('level is {} logits off on average; with the rule of the first two builds it was {}'.format(*re.search(r'level after 25 puzzles, share of what it was off before: .*?\(([\d.]+) instead of ([\d.]+)\)', K).groups()), 'start check')
says('with {} points fewer right first time in rounds 1 to 8 and {} fewer in rounds 9 to 14'.format(*re.search(r'rounds 1 to 8, points below before: (\d+) %.*\n.*the same in rounds 9 to 14: (\d+) %', K).groups()), 'weak players'); says('still find {} to {} % of the puzzles in rounds 3 to 8 too easy'.format(*re.search(r'slips of 20 to 25 %: (\d+) % and (\d+) % of the puzzles', K).groups()), 'careless players')
says('at ability 2 has {1} instead of {0} % too easy ones in rounds 4 to 8'.format(*re.search(r'ability 2: offered after round \d+; too easy in rounds 4-8 (\d+) % without, (\d+) % with it', K).groups()), 'the offer'); says(f"weighs {pct(H['help_counts'])} of a miss, a skipped puzzle a {({.25: 'quarter', .5: 'half', .33: 'third'}).get(H['skip_counts'], H['skip_counts'])} of one", 'help and skipping'); says(f"ends up at most {g(r'level after the start, at most off by: ([0-9.]+)', K)} logits off, less than one level", 'help on every miss')
says(f"at {A['recovery']['next_target']:.0%} or more (in *Harder* at {A['round']['harder']['first']:.0%})".replace('%', ' %'), 'after two misses'); says(f"at least {100 * A['floors_per_12_rounds']['share_built_or_acted']:.0f} % of all answers built or acted ({g(r'answers built or acted, 12 a week: .*?average (\d+)', S)} % on average)", 'built floor')
if 'All limits hold.' not in K: bad.append('the start check has failed lines')
if float(g(r'level after the start, at most off by: ([0-9.]+)', K)) >= F['logits_per_level']: bad.append('help: more than one level off, the plan says less')
print('\n'.join(bad) if bad else 'Every number checked in PLAN.md agrees with the data.'); sys.exit(1 if bad else 0)
