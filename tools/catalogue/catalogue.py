"""The catalogue as data. Everything the plan says about counts comes from here.
"Law" and "wrong door" are builders' words; players meet a law as a LINE with the name they gave it.

Run:  python3 tools/catalogue/catalogue.py          prints the counts and checks the tables
      python3 tools/catalogue/catalogue.py --write  also writes docs/dev/catalogue.json and docs/dev/CATALOGUE.md

A PLACE is what stands on the map. A TYPE is one place in one world (or a place with its own engine).
Seconds are (quick, middle, slow) for thinking and answering one item at about 75 % right, without feedback.
They are estimates until the first playtests: the ones marked * come from F04's table, which lists its sources; the others are ours.
"""
import json, sys, os

REGIONS = [
    ('next',   'What comes next?'),
    ('done',   'What was done to it?'),
    ('rule',   'What is the rule?'),
    ('true',   'What must be true?'),
    ('cause',  'What made it happen?'),
    ('much',   'How much, how sure?'),
    ('move',   'What is the best move?'),
    ('assume', 'What did I assume?'),
    ('life',   'Real life'),
]

KINDS = {
    1: 'What changes?', 2: 'What do they share?', 3: 'What was done?', 4: 'Which test decides?', 5: 'Same thing elsewhere',
    6: 'Is there another reading?', 7: 'One line from many links', 8: 'Cross out', 9: 'Suppose', 10: 'How much?', 11: 'Plan',
    12: 'Think for the rival', 13: 'How sure?', 14: 'Has the rule changed?', 15: 'What explains all of it?', 16: 'What never changes?',
    17: 'What kind of rule?', 18: 'Who knows what?', 19: 'Do I know enough?', 20: 'Do the same', 21: 'What would a learner think?',
    22: 'What would sink it?',
}

# law: name, what it tells you to do, what people do without it (the wrong door), the turned version (one puzzle in three), a puzzle, everyday life, written ideas counted so far (F: V4)
LAWS = {
    'never':   ('Something never changes', "Look for what the moves can't touch. The answer hangs on it.", "It is nearly finished, so it can be done.", 'It looks hopeless and can be done.',
                'five people swap seats, and the one who looks nearly home never gets there', 'an hour less on Friday, a quarter of an hour more on the other days', 12),
    'key':     ('One thing decides', 'When two examples say the opposite, find what decides which rule counts.', 'Do as the look-alike example does.', 'A striking difference that decides nothing.',
                'the wall with the lamp pulls everything towards it', 'website ticket or machine ticket: can it go back?', 14),
    'few':     ('A few can fool you', 'Ask how many tries there were.', 'Take the higher share, trust the longer run.', 'The big sample shows that it is the worse one.',
                'three wins in three tries, and still not the better wheel', 'five stars from three people', 8),
    'other':   ('Something else did it', 'Look at what happens without it.', 'It was there, so it did it.', 'The suspect really does something.',
                'a lamp that lights without its switch', 'the planner app and the better grades', 10),
    'order':   ('Order matters', 'Same steps, other order: try both.', 'The steps are right, so it is right.', 'The order makes no difference.',
                'the same two steps, once with holes and once without', 'the voucher before or after the discount', 9),
    'back':    ('Start at the end', 'Begin where only one way is left.', 'Take the first step that looks good.', 'One way forward, many ways back.',
                'a dead end that only helps your rival', 'be there at eight: when do you leave?', 11),
    'if':      ('"If" runs one way', '"All A are B" says nothing about every B.', 'It is B, so it is A.', 'A sign that does run both ways.',
                'every liar wears a hat, and one hat tells the truth', 'every beach bus stops here: is this one a beach bus?', 9),
    'round':   ("Full laps don't count", 'Take away whole laps. Only the rest matters.', 'Count one by one, or count the start as part of the lap.', 'A start that never comes back.',
                'a picture that never comes back', 'four days on, two off: free in thirty days?', 10),
    'silence': ('Silence is an answer too', 'Ask what you would have seen or heard if it were so.', '"Nothing happened", so nothing was learned.', 'A silence that says nothing.',
                'two people who say "I don\'t know" and give the card away', 'the damage that is never on the list', 9),
    'narrow':  ('The narrowest place sets the pace', 'Find the one place that limits everything. More anywhere else changes nothing.', 'More of what you see most, or the smallest number.', 'Side by side the amounts add up.',
                'a dial you can turn as far as you like', 'a second mixer, a second iron or a second till?', 9),
    'two':     ('Two stories at once', 'Take it apart and solve each alone.', 'One rule for all of it.', 'It looks mixed and is one long story.',
                'one light, two lighthouses', 'a film with three stars that nobody gave three', 9),
    'many':    ('Out of how many?', 'Shares, not counts: how many could it have been?', 'Take the bigger number.', 'The bigger group also has the bigger share.',
                'the nine plain bags and the golden one', 'more of the injured wore a helmet', 8),
}
LAW_WAVE = {'never': 'M1', 'key': 'M1', 'few': 'M1', 'other': 'M1', 'order': 'M1', 'back': 'M2', 'if': 'M2', 'round': 'M2', 'silence': 'M2', 'narrow': 'M2', 'two': 'M3', 'many': 'M3'}

ATTR = ['Figures', 'Numbers']                       # attribute worlds: a state is a set of features with ranges
PROG = ['Grids', 'Strings', 'Machines', 'Networks']  # program worlds: a state is data, a rule is run(program, state)

# place: region, kind, role, what the player does, how the answer is given, depth beyond rule count, what checks it, nearest look-alike and the difference
P = {}
def place(pid, name, region, kind, role, does, answer, depth, check, near=''):
    P[pid] = dict(id=pid, name=name, region=region, kind=kind, role=role, does=does, answer=answer, depth=depth, check=check, near=near)

place('sequence', 'Keep it going', 'next', 1, 'solver', 'Continue a change that runs from step to step.', 'build', 'interleaved threads; one feature steers another; a first reading that breaks late', 'shortest-rule solver; at least two full cycles shown')
place('missing', 'Missing piece', 'next', 1, 'solver', 'Fill the gap in a small table whose rows and columns both follow rules.', 'build in the gap; one in four is pick-one', 'the key feature that switches a rule; misleading looks; rules that depend on each other', 'shortest-rule solver over rows and columns', 'matrix tests: own shapes, no fixed layout with an option row, no published item')
place('flaw', 'One is wrong', 'next', 1, 'solver', 'One look of one piece breaks the pattern. Tap the piece and put it right with the keys.', 'tap + build', 'the flaw is plausible on its own; counting does not find it', 'unique odd item and unique repair')
place('hidden', 'Hidden order', 'next', 1, 'solver', 'A row is already sorted by a rule nobody tells you. Put the new piece in its place.', 'place', 'two orders that agree on what is shown', 'every order in the library that fits agrees')

place('transform', 'Draw the after', 'done', 3, 'solver', 'See before and after. Draw what the new one turns into; at higher levels the after is given and the before is drawn.', 'draw a marked frame of 3 x 3 cells', 'steps that interact; the rule must be read off the example (a key, a role); false scents', 'solver without shared code; rival list; shortest rule wins', 'grid puzzles of the open research benchmark: own generator, no tasks copied')
place('order', 'Do the same', 'done', 20, 'programmer', 'Tell the Plotter what was done, in order cards from a tray of at least eight. It does exactly what it is told. At first every card acts on the new picture at once; deeper down the whole order is written before anything moves, and then runs on three new pictures.', 'place cards', 'cards with a blank (which side, which colour, what decides); repeats; conditions; the shortest order that does it', 'the cards are run on every picture; any order with the right results counts')
place('carry', 'Same rule, new things', 'done', 5, 'solver', 'Read a rule off one kind of material and use it on another.', 'build', 'the surface pulls the wrong way', 'one structure, two renderings, same solver')
place('roles', 'Same roles', 'done', 5, 'solver', 'Two networks that look different. Tap the point that plays the same part as the marked one.', 'tap', 'counting links is not enough', 'search over all matchings')

place('sort', 'In or out', 'rule', 2, 'solver', 'Some are in, some are out. Sort new ones, then build one that just fits and one that just fails.', 'tap in/out + build', 'relations inside a card instead of features; conditions', 'cheapest concept that fits; no equally cheap rival')
place('guess', 'Guess my rule', 'rule', 4, 'tester', 'Propose examples, hear yes or no, and stop when you could write the rule down.', 'build + pick the rule', 'the rule is wider than it looks; an early yes misleads', 'live set of rules after each test')
place('probe', 'Probe the box', 'rule', 4, 'tester', 'Feed a machine and watch what comes out. Then say what it will do with something you could not feed it.', 'choose + build', 'narrow answers (yes/no; small, right, big); memory; a hidden condition', 'live set of machines after each probe; a fixed list of probes must not decide it')
place('teach', 'Teach the sorter', 'rule', 21, 'teacher', 'You know the rule, the Sorter does not. You may show it a few cards, just enough to get it right.', 'choose cards', 'a Sorter with a habit; rules about relations; trays where the standard recipe fails', 'the Sorter is the cheapest-rule solver; par by trying every set of cards', 'card-sorting tests: here the player knows the rule and chooses the cards; no deck of four colours, shapes and numbers')
place('kinds', 'Every jar its rule', 'rule', 17, 'solver', 'Every jar has its own rule, and all the rules are of one kind. One card lies in the new jar: which of six belong with it?', 'tap which of six', 'kinds of kinds', 'ambiguous without the kind, unique with it')
place('moving', 'Three cups', 'rule', 14, 'solver', 'Where will the Rival hide the stone next? Every call is answered at once. What worked stops working; nothing says so beforehand.', 'a tap for each call', 'changes at random points; the old rule keeps winning sometimes', 'change-point streams', 'card-sorting tests with hidden rule changes: never cards sorted by colour, shape or number; runs on strings, networks and the Rival')

place('lineup', 'The queue', 'true', 7, 'solver', 'Put people in one line from what each of them says.', 'place', 'spare clues; a clue about a clue', 'one line fits')
place('who', 'Who has what', 'true', 8, 'solver', 'Give everybody their things until every sentence is true. Some of it can not be known.', 'tap cells', 'spare clues; "cannot be known"', 'model count')
place('constraint', 'Constraint grids', 'true', 8, 'solver', 'Fill a small board so that every line obeys its clues.', 'tap cells', 'clues that act together', 'solution count is one', 'branded number puzzles: own clue types and names')
place('truth', 'Truth-tellers', 'true', 9, 'solver', 'Some always lie, some never. Suppose, follow, look for the contradiction. Mostly pictures, few words.', 'tap', 'speakers who speak about what others would say', 'all cases tried')
place('switch', 'Switchboard', 'true', 9, 'solver', 'Follow if-then wires. What must be on, what may be on?', 'tap', 'the converse trap; blockers', 'truth table')
place('knows', 'Who knows?', 'true', 18, 'solver', 'A knows the shape, B knows the colour. "I don\'t know." "Now I do." Which card is it?', 'tap', 'more rounds of not knowing', 'elimination; talks that can be solved without the first sentence are dropped')
place('enough', 'Enough?', 'true', 19, 'solver', 'Is it settled yet? Tap the answer or "Can\'t be known yet". Later also: which fact, scale or leaf would settle it?', 'tap', 'a clue that looks useful and is not', 'every world that fits is listed; one answer in all of them = settled')

place('spark', 'What lights it?', 'cause', 4, 'tester', 'Which things set the machine off, alone or together? Test, then decide.', 'choose + tap', 'needs two; blockers; chance', 'live set of causes after each test')
place('fault', 'What broke?', 'cause', 15, 'solver', 'A wiring map and a list of symptoms. Find the smallest cause that explains all of them, then the check that settles it.', 'tap', 'a lit lamp that proves nothing; two faults', 'all fault sets tried; one smallest')
place('setseen', 'Set or seen', 'cause', 4, 'tester', 'Animals in pots that copy each other. Some runs were only watched, in others a hand held one of them. What will the next run do?', 'choose + tap', 'things that move together without causing each other', 'all networks that fit agree')

place('barter', 'Swap your way', 'much', 10, 'solver', 'Stalls that swap one way only. Plan the way that brings most home before anything moves.', 'build', 'a trade that looks good and is not', 'exact search', 'figure-weight tests: no pictured scales, no equations with a missing amount')
place('mix', 'Mixtures', 'much', 10, 'solver', 'Which mix is stronger, faster, cheaper? Compare without calculating.', 'tap', 'ratios against amounts; combined mixes that turn the answer round', 'exact fractions')
place('evidence', 'How sure?', 'much', 13, 'solver', 'Four of a kind side by side, each with clues of its own. Which one is most likely what is asked for?', 'tap', 'clues of different worth, unequal starts, clues that say nothing', 'exact probabilities')
place('works', 'Does it work?', 'much', 13, 'solver', 'A crowd of little figures, full and hollow, sorted into rows by buttons. Which two rows tell whether it helped, and what do they say?', 'tap', 'a hidden group that turns the answer round', 'exact table')

place('routes', 'The cheapest way', 'move', 11, 'planner', 'Cheapest way with keys, one-way doors and covered prices.', 'draw', 'detours that pay later', 'search')
place('crates', 'Moving day', 'move', 11, 'planner', 'Push boxes to their places without shutting yourself in. Every push is for good.', 'act', 'dead ends far ahead', 'search; first push after which it cannot be solved')
place('hands', 'Two hands', 'move', 11, 'planner', 'Several jobs, some of which run alone once they have been started, and one pair of hands. Put the jobs in order, then start the clock: the fewest minutes win.', 'place jobs in order', 'a machine that two loads share; jobs that wait for jobs; one thing that has to be fresh at the end', 'every order is tried; at most one in four is the best')
place('last', 'Last move', 'move', 12, 'rival', 'A small game against the Rival. Find the move that wins, or say that none does.', 'act', 'new boards and winning rules; a solved structure retires', 'every position labelled by full search')
place('rival', 'Read the rival', 'move', 12, 'rival', 'Study how the Rival has played, predict the next move and beat it.', 'tap', 'a habit that depends on you', 'one habit of the library fits')
place('code', 'Crack the lock', 'move', 4, 'tester', 'Find a hidden row from the answers to your guesses.', 'build', 'answers that say less', 'live set of codes after each guess', 'branded code games: own look and answer rule')

place('impossible', 'Impossible?', 'assume', 16, 'solver', 'Four starts under the same moves. Which can reach the goal? Then show the way, or tap why it can\'t be done.', 'sort + act', 'at least 12 move systems, each retired after three first-time solutions', 'full search; every offered quantity tested on every state')
place('twoways', 'Two ways', 'assume', 6, 'solver', 'The examples fit more than one rule, and the Voice is sure of one. Build another that fits as well; deeper down, find the picture that would decide.', 'build + tap', 'the second reading is far from the first', 'rival rules listed by the solver')
place('unspoken', 'Unspoken rules', 'assume', 6, 'solver', 'It looks impossible until you drop something nobody said. Comes unannounced among ordinary puzzles.', 'act', 'at least 16 hidden assumptions, each met a few times', 'one solution class in the wider move space; written by hand')
place('objection', 'Sink the claim', 'assume', 22, 'critic', 'The Voice claims something about cards. Which card, pair, row or table shows that it is wrong, or does none of these?', 'tap', 'spare facts; claims that nearly hold', 'every case tried; verdicts balanced within each sentence pattern')

T = []
def typ(pid, world, wave, secs, laws, note=''):
    p = P[pid]
    T.append(dict(id=pid + ('.' + world.lower().replace(' ', '') if world else ''), place=pid, world=world, region=p['region'], kind=p['kind'],
                  role=p['role'], wave=wave, secs=list(secs), laws=laws.split() if laws else [], note=note))

typ('sequence', 'Numbers', 'M2', (14, 24, 38), 'round two', '*')
typ('sequence', 'Strings', 'M3', (14, 27, 41), 'round key two', '*')
typ('sequence', 'Networks', 'M3', (18, 32, 50), 'narrow round', 'a network that grows by its own rule')
typ('sequence', 'Grids', 'M3', (18, 34, 52), 'round', 'pieces that move, bounce or grow')
typ('missing', 'Figures', 'M1', (20, 55, 90), 'key', '*')
typ('missing', 'Grids', 'M3', (24, 50, 85), 'two', 'repair the picture')
typ('flaw', 'Figures', 'M2', (22, 42, 70), 'key', '*')
typ('flaw', 'Numbers', 'M3', (20, 38, 62), 'two')
typ('hidden', 'Figures', 'dated', (20, 38, 62), '')
typ('transform', 'Grids', 'M2', (35, 62, 100), 'never key order', 'framed answer: a third less than *')
typ('transform', 'Networks', 'dated', (32, 58, 95), 'never')
typ('order', 'Grids', 'M1', (40, 70, 115), 'key order round')
typ('order', 'Machines', 'M3', (36, 64, 105), 'order back key')
typ('order', 'Drawing', 'M3', (55, 100, 165), 'round', 'the shortest order that draws the picture')
typ('carry', 'Figures', 'M2', (25, 48, 80), 'key', 'from Figures to Numbers; *')
typ('carry', 'Strings', 'M3', (25, 48, 80), 'order key', 'from Strings to Figures')
typ('carry', 'Networks', 'dated', (28, 54, 90), 'never', 'from Networks to Grids')
typ('roles', 'Networks', 'M3', (20, 42, 72), '')
typ('sort', 'Figures', 'M2', (28, 50, 85), 'if', '*')
typ('sort', 'Grids', 'M3', (32, 58, 95), '')
typ('sort', 'Strings', 'M3', (28, 50, 85), '')
typ('sort', 'Networks', 'dated', (32, 58, 95), '')
typ('guess', 'Figures', 'M2', (45, 80, 130), '', '*')
typ('guess', 'Numbers', 'M3', (40, 74, 120), '')
typ('guess', 'Networks', 'dated', (48, 86, 140), '')
typ('probe', 'Machines', 'M1', (40, 72, 120), 'never key order other few round narrow two', 'numbers in, numbers or lamps out')
typ('probe', 'Strings', 'M3', (42, 76, 125), 'never order', 'rows in, rows out')
typ('probe', 'Networks', 'dated', (45, 82, 135), 'narrow')
typ('teach', 'Figures', 'M1', (25, 45, 75), '')
typ('teach', 'Numbers', 'M3', (25, 45, 75), '')
typ('teach', 'Strings', 'M3', (28, 48, 80), '')
typ('kinds', '', 'M2', (35, 65, 115), '', '*')
typ('moving', '', 'M2', (40, 75, 120), 'few other', '*')
typ('lineup', '', 'M2', (20, 40, 70), '', '*')
typ('who', '', 'M2', (45, 85, 150), '', '4 x 3 at most on phones')
typ('constraint', '', 'M3', (45, 90, 160), '')
typ('truth', '', 'M1', (25, 55, 100), 'if', '*')
typ('switch', '', 'M3', (22, 45, 80), 'if back key', '*')
typ('knows', '', 'M2', (25, 48, 85), 'silence')
typ('enough', '', 'M2', (20, 42, 72), 'if')
typ('spark', '', 'M2', (35, 65, 110), 'other silence many', 'many: only from M3 on, it needs chance; *')
typ('fault', '', 'M2', (40, 80, 140), 'other two silence', '*')
typ('setseen', '', 'M3', (35, 66, 115), 'other')
typ('barter', '', 'M2', (28, 55, 95), 'never back narrow', '*')
typ('mix', '', 'M3', (14, 28, 50), 'many narrow', '*')
typ('evidence', '', 'M2', (25, 48, 85), 'few many', '*')
typ('works', '', 'M3', (20, 38, 65), 'other many', '*')
typ('routes', '', 'M2', (25, 55, 110), 'back order narrow', '*')
typ('crates', '', 'M2', (40, 90, 180), 'back', '*')
typ('hands', '', 'M3', (30, 60, 110), 'narrow back')
typ('last', '', 'M1', (35, 65, 110), 'back round never', '*')
typ('rival', '', 'M3', (40, 70, 120), 'key few many', '*')
typ('code', '', 'M2', (35, 78, 140), 'silence', '*')
typ('impossible', '', 'M1', (35, 68, 120), 'never', '*')
typ('twoways', 'Grids', 'M2', (50, 92, 150), '', '*')
typ('twoways', 'Numbers', 'M3', (45, 82, 135), '')
typ('twoways', 'Strings', 'dated', (45, 84, 140), '')
typ('twoways', 'Machines', 'M3', (48, 88, 145), '')
typ('unspoken', '', 'M3', (35, 80, 170), '', '*')
typ('objection', 'Box', 'M2', (20, 36, 60), 'if', 'facts about cards and a claim')

# THE RUN: what plays after a wrong answer, and what the second try starts from ('' = there is only one other answer left: the right rule plays at once, no second try)
RUN = {
    'sequence':   ("The row goes on by the rule your piece would need and stops at the first item that doesn't follow it.", 'your piece'),
    'missing':    ('The row or column your piece would need lights up cell by cell and stops at the first that differs. If no rule gives this piece, it shakes: "One thing about it doesn\'t fit."', 'your piece'),
    'flaw':       ('The pattern plays up to the item you tapped. It fits there, so nothing stops.', 'the row, your item grey'),
    'hidden':     ('The lightest order that puts the piece there sorts the row again; two old neighbours change places, stop.', 'the row'),
    'transform':  ('The rule that makes your picture plays on the examples and stops where it breaks. If no rule makes it, the frame shakes: "2 cells don\'t fit."', 'your picture'),
    'order':      ('The Plotter does exactly what your cards say, on the first example where it goes wrong.', 'your cards'),
    'carry':      ("Your piece's rule plays on the first material and stops there.", 'your piece'),
    'roles':      ('The links of both points light up in step and stop at the first without a partner.', 'your point grey'),
    'sort':       ('The rule that sorts your cards this way goes over the shown ones and stops at the first it gets wrong.', 'your sorting'),
    'guess':      ('The rule you picked goes over your own examples. If it fits them all, one more example is shown that it gets wrong.', 'your examples, one more'),
    'probe':      ("Your machine gets your own tests again and stops where its answer differs. If it fits them all, one more test is run on which the two machines differ, never the asked one.", 'your tests, one more allowed'),
    'teach':      ('The Sorter says what it believes and sorts the other cards by it: "Small ones go in. I\'m sure." It stops at the first it gets wrong.', 'your cards'),
    'kinds':      ('The kind of rule your set would need goes over the small sets and stops at the first that breaks it.', 'your set'),
    'moving':     ('The old rule goes over the last answers and stops where it stopped working.', 'the last three answers'),
    'lineup':     ('The clues are read out along your line and stop at the first that isn\'t true.', 'your line'),
    'who':        ('The clues light up in turn and stop at the first your table breaks.', 'your table'),
    'constraint': ('The lines light up in turn and stop at the first that breaks its clue.', 'your board'),
    'truth':      ("The sentences light up in turn and stop at the first that this person can't have said. If your marks work but others do too: \"This works. So does another.\"", 'your marks'),
    'switch':     ('The current runs from your switches and stops at the first wire that says otherwise.', 'your switches'),
    'knows':      ('The talk is played again with your card and stops at the first sentence nobody could have said.', 'the other cards'),
    'enough':     ('"Known", but it isn\'t: two different answers that both fit appear side by side. "Not known", but it is: the clues cross out everything but one.', ''),
    'spark':      ('The machine runs the one test your answer gets wrong.', 'your tests, one more allowed'),
    'fault':      ("Your fault is switched on in the map and stops at the first lamp that doesn't match.", 'the map, your fault grey'),
    'setseen':    ('The hand turns the switch as you said, and the next run does something else.', 'your tests'),
    'barter':     ('Your chain of trades plays and stops at the one you can\'t pay, or ends short.', 'your chain'),
    'mix':        ('Both mixes are poured into equal glasses.', ''),
    'evidence':   ('A hundred that began just like this one are opened.', ''),
    'works':      ('Both groups are stretched to the same length.', ''),
    'routes':     ('Your way is walked and the price counts up: "14. One way costs less."', 'your way'),
    'crates':     ('The push after which it can\'t be solved any more lights up.', 'the board before that push'),
    'hands':      ('The clock runs your order and stops at the first place where it loses time: you stand still, or a machine starts later than it could.', 'your order'),
    'last':       ('The Rival answers, and both play their best until it has won, six moves at most.', 'the first position'),
    'rival':      ("The Rival moves. The habit you must have seen goes over its last moves and stops at the first that doesn't fit.", 'its last moves'),
    'code':       ('Before a guess is spent, nothing is said. Afterwards it is held against the answers you already had and stops at the first it broke.', 'the next guess'),
    'impossible': ('Marked "can\'t" but it can: the shortest way plays. Marked "can" but it can\'t: the way to the closest position plays. "This is as close as it gets."', 'your marks, that start settled'),
    'twoways':    ("Both of your rules play on the examples; the one that breaks stops.", 'the answer that held'),
    'unspoken':   ('Your move plays and stops where the goal is still open. Nothing says what you took for granted.', 'the start'),
    'objection':  ('The fact slides onto the claim. It falls, or nothing happens: "True or not, the claim stands."', 'the fact you tried is grey'),
}
for _p, (_w, _s) in RUN.items(): P[_p].update(run=_w, second=_s)

# which transfer bets a place serves (codes: PLAN section 5). Every place also serves V (variety) and M (moves).
BETS = {
    'S': ('build before you look', 'sequence missing flaw transform carry sort'),
    'T': ('choose the test that settles it', 'guess probe spark setseen code fault evidence twoways'),
    'R': ('change sides: teach, order, object', 'teach order objection'),
    'C': ('one structure in unlike places', 'carry roles kinds twoways'),
    'G': ('many links and steps at once', 'lineup who constraint truth switch knows enough barter routes crates hands last rival'),
    'X': ('drop what you took for granted', 'impossible twoways unspoken moving hidden'),
    'E': ('everyday laws', 'mix works evidence objection'),
}
def bets_of(pid): return [k for k, (_, ps) in BETS.items() if pid in ps.split()]

# VISITORS: never trained, met once: name, what the player does, nearest trained place, first distance guess, how it is scored
VISITORS = [
    ('Unknown games', 'Eight tiny games without instructions and with a move budget. Find out what lights the lamps and light them all.', 'Moving day, Probe the box', 'far', 'all lamps lit or not'),
    ('Small decisions', 'Small stories on four ideas the trainer never teaches: money already spent, what else the time could buy, amounts that add up, growth. Choose, then tap the reason that settles it.', 'Real life', 'middle', 'choice and reason both right'),
    ('Control room', 'Three levers change the speed of an arrow that keeps moving. Make it stop in the box in time.', 'Moving day, Last move', 'far', 'stopped in the box or not'),
    ('Strange languages', 'Four sentences of an invented language with their pictures. Build the fifth.', 'Same rule, new things (Strings)', 'middle', 'sentence right or not'),
    ('Family words', "A family and an invented word for a relative. Who is whose 'toma'?", 'In or out (Networks), The queue', 'middle', 'right or wrong'),
    ('Copycats', 'Rows of signs with mistakes in them. Who copied whose row, who worked alone, whose row do two go back to?', 'One is wrong, The queue', 'far', 'right or wrong'),
    ('One grain', 'Heaps on a slope and one grain. Where must it fall so that the slide brings the flag down?', 'Switchboard, Draw the after', 'far', 'right or wrong'),
    ('The bang', 'Listening posts show how much later each heard it. Where was the bang?', 'Crack the lock, Who has what', 'middle', 'right or wrong'),
    ('Puppet', 'Handles on strings that each move several parts. Which ones make the puppet stand like its shadow?', 'Switchboard, Constraint grids', 'middle', 'right or wrong'),
]
HELD = dict(
    world='Glyphs (invented strokes, a light skin on the attribute engine): never trained, used for never-practised puzzles only',
    draw='For each of the six kinds in the draw, 48 puzzles built from rules, clue types or wirings that no training puzzle uses: three bands of difficulty with 16 each, 12 to be dealt and 4 in reserve. A player gets one band for good; which six come first is drawn per player',
    ideas='40 written ideas next to at least 360 that train',
    assumptions='4 of 20 hidden assumptions in Unspoken rules, 4 of 16 move systems in Impossible?',
    never_taught=['money already spent', 'what else the time or money could buy', 'chances times stakes', 'growth that piles up'],
    domains_trained=['food', 'shopping', 'sport', 'school', 'money', 'travel', 'work shifts', 'games', 'repairs', 'online posts', 'pets', 'weather'],
    domains_held=['gardening', 'music groups', 'libraries and museums', 'volunteering'])

STARTERS = ['teach.figures', 'order.grids', 'missing.figures', 'probe.machines', 'last', 'impossible', 'truth']   # in the order in which the first rounds show them
DRAW_KINDS = [2, 7, 8, 10, 13, 15]                 # six kinds carry the measurement; three open early, three late, by lot
DATED_FREE = 5                                     # twelve types open after the release, one a month: seven stand in the table, the other five are chosen when people have played
# Laws for which an everyday case may have to be the third place of the line (at most one of the first three is a case): whichever kinds stay closed, two puzzle places are open.
THIRD_IS_A_CASE = {'many': 'Mixtures, How sure? and Does it work? belong to two kinds of the draw. Where both stay closed until round 120, What lights it? and Read the rival are left'}
CASES = dict(formats=dict(bet=.4, objection=.4, settle=.2), secs=[32, 55, 92], M1=20, M2=80, M3=240, dated=96)

def counts():
    w = {}
    for t in T: w[t['wave']] = w.get(t['wave'], 0) + 1
    roles = {}
    for t in T: roles[t['role']] = roles.get(t['role'], 0) + 1
    return dict(places=len(P), types=len(T), kinds=len({t['kind'] for t in T}), roles=roles, waves=w, dated_free=DATED_FREE,
                open_at_release=len(T) - w['dated'], worlds=len(ATTR) + len(PROG),
                built=sum(1 for t in T if any(x in P[t['place']]['answer'] for x in ('build', 'act', 'place', 'draw', 'choose'))))

def check():
    ids = [t['id'] for t in T]; assert len(set(ids)) == len(ids)
    assert sum(t['wave'] == 'dated' for t in T) + DATED_FREE == 12, 'one dated type a month, for a year'
    assert {t['place'] for t in T} == set(P)
    assert {t['kind'] for t in T} == set(KINDS)
    order = {'M1': 1, 'M2': 2, 'M3': 3, 'dated': 4}
    open_kinds = {t['kind'] for t in T if order[t['wave']] <= 2}
    assert open_kinds == set(KINDS), 'every kind has one type by M2'
    import itertools
    rel = [t for t in T if t['wave'] != 'dated']
    homes = lambda law, ts: ({t['place'] for t in ts if law in t['laws']}, {t['region'] for t in ts if law in t['laws']})
    assert set(LAW_WAVE) == set(LAWS) and len(LAWS) == 12
    for law in LAWS:
        pl, rg = homes(law, rel); assert len(pl) >= 4 and len(rg) >= 3, ('too few places for a line of six stops', law, pl)
        for late in itertools.combinations(DRAW_KINDS, 3):        # whichever three kinds stay closed, a player can find every law
            pl, rg = homes(law, [t for t in rel if t['kind'] not in late]); assert len(pl) >= (2 if law in THIRD_IS_A_CASE else 3) and len(rg) >= 2, (law, late, pl)
        if LAW_WAVE[law] in ('M1', 'M2'):
            pl, rg = homes(law, [t for t in T if order[t['wave']] <= 2]); assert len(pl) >= 2, ('second build', law, pl)
    for law, need in (('key', 3), ('never', 3), ('order', 2)):      # the three lines that can be named in the first playable; one of the three places may be an everyday case
        pl, rg = homes(law, [t for t in T if t['wave'] == 'M1']); assert len(pl) >= need and len(rg) >= need, (law, pl)
    assert set(RUN) == set(P), set(RUN) ^ set(P)
    assert all(s in ids for s in STARTERS)
    m1 = {t['id'] for t in T if t['wave'] == 'M1'}; assert m1 == set(STARTERS)
    for p in P: assert bets_of(p), p
    for _, ps in BETS.values():
        for p in ps.split(): assert p in P, p

def data():
    return dict(regions=[dict(id=a, name=b) for a, b in REGIONS], kinds=KINDS, laws={k: dict(name=v[0], tells=v[1], door=v[2], turned=v[3], puzzle=v[4], life=v[5], ideas=v[6], wave=LAW_WAVE[k]) for k, v in LAWS.items()},
                worlds=dict(attribute=ATTR, program=PROG, text=['Situations'], unseen=['Glyphs']), places=P, types=T, starters=STARTERS,
                draw_kinds=DRAW_KINDS, cases=CASES, bets={k: v[0] for k, v in BETS.items()},
                visitors=[dict(zip(('name', 'does', 'nearest', 'distance', 'scoring'), x)) for x in VISITORS], held_out=HELD, counts=counts())

def markdown():
    c = counts(); o = []
    a = o.append
    a('# CATALOGUE — every puzzle type, generated from `tools/catalogue/catalogue.py`\n')
    a('Do not edit by hand: change the data and run `python3 tools/catalogue/catalogue.py --write`.\n')
    a(f"**Counts.** {c['places']} places in {len(REGIONS) - 1} puzzle regions, {c['types']} puzzle types ({c['open_at_release']} open at release, {c['waves']['dated']} open later; with {c['dated_free']} that are still to be chosen that makes one a month for a year), "
      f"{c['kinds']} kinds of thinking, {len(c['roles'])} roles, {c['built']} types answered by building or acting and not by choosing from options, {c['worlds']} worlds plus everyday situations and one world that is never trained. By build step: first playable {c['waves']['M1']}, second build +{c['waves']['M2']}, release +{c['waves']['M3']}, dated {c['waves']['dated']} named and {c['dated_free']} still free.\n")
    a('Two types are of the same **kind** when one method card solves both without changing a step, once the picture has been read (test and first count: F06). A **role** is what the player does: ' + ', '.join(f'{k} {v}' for k, v in sorted(c['roles'].items(), key=lambda x: -x[1])) + ' (types per role).\n')
    a('## 1. The twelve laws\n')
    a('A **law** is one thought that is the key to puzzles in unlike places. Players never see the word: for them a law is a *line*, with the name they gave it. A puzzle carries a law only if it has a **wrong door**: an answer people give without the law, that is wrong, and that something on the screen refutes. By luck it is avoided at most one time in four. One law puzzle in three is **turned**: there the cheap version of the law fails.\n')
    a('| Law | What it tells you to do | The wrong door | Turned | A puzzle | Everyday life | From | Puzzle places | Ideas |'); a('|---|---|---|---|---|---|---|---|---|')
    for k, (n, tells, door, turned, puz, life, ideas) in LAWS.items():
        homes = []
        for t in T:
            if k in t['laws'] and P[t['place']]['name'] not in homes: homes.append(P[t['place']]['name'])
        a(f"| **{n}** | {tells} | {door} | {turned} | {puz} | {life} | {LAW_WAVE[k]} | {', '.join(homes)} | {ideas} |")
    a(f"\n{sum(v[6] for v in LAWS.values())} written ideas for laws exist so far, {sum(1 for t in T if not t['laws'])} of {len(T)} types carry no law. That is wanted: not every puzzle is part of something bigger.\n")
    a('## 2. Places, region by region\n')
    for rid, rn in REGIONS:
        ps = [p for p in P.values() if p['region'] == rid]
        if not ps: continue
        a(f'### {rn}\n'); a('| Place | Kind of thinking | Role | What you do | Answer | After a wrong answer (the run) | Second try starts from | What makes it deeper | What checks it | Bets | In |'); a('|---|---|---|---|---|---|---|---|---|---|---|')
        for p in ps:
            ws = ', '.join((t['world'] or 'own engine') + f" ({t['wave']})" for t in T if t['place'] == p['id'])
            a(f"| **{p['name']}** | {p['kind']} {KINDS[p['kind']]} | {p['role']} | {p['does']} | {p['answer']} | {p['run']} | {p['second'] or 'no second try'} | {p['depth']} | {p['check']} | {' '.join(bets_of(p['id']))} | {ws} |")
        a('')
    a('### Real life\n'); a('Three forms of everyday case, not counted as puzzle types: **Bet** (decide, then watch the made-up world play out a hundred times), **Objection** (a confident claim and four facts: tap the one that would sink it, or let it stand), **Settle it** (two explanations: pick the check that tells them apart). Each everyday setting (food, sport, travel …) is its own small place on the map.\n')
    a('## 3. Every type with its time and laws\n'); a('Seconds: quick / middle / slow for thinking and answering, without feedback. * = from F04\'s table with its sources; the rest are our estimates. All are replaced by playtest times.\n')
    a('| Type | Build step | Seconds | Laws it can carry | Note |'); a('|---|---|---|---|---|')
    for t in T:
        a(f"| {P[t['place']]['name']}{' · ' + t['world'] if t['world'] else ''} | {t['wave']} | {' / '.join(map(str, t['secs']))} | {', '.join(LAWS[x][0] for x in t['laws']) or '—'} | {t['note']} |")
    a('\n## 4. Look-alikes and how we stay away from them\n')
    for p in P.values():
        if p['near']: a(f"- **{p['name']}** — {p['near']}.")
    a('- **Left out on purpose:** pictured scales, rebuilding a pictured tower in the fewest moves, timed symbol keys, digit lists forwards or backwards, quizzes of nonsense syllables with same, opposite, more, less, hidden letter pairs in alphabet rows.')
    a('\n## 5. Visitors: never trained, met once\n'); a('Nine kinds, eight short puzzles each. Three per checkpoint, in an order drawn once per player. Right or wrong shows after each puzzle, all eight solutions can be watched at the end. Then one question: "Did you know this kind of puzzle?" The distance column is a first guess; people who did not build the trainer rate it before release.\n')
    a('| Visitor | What you do | Nearest trained place | Distance | Scored |'); a('|---|---|---|---|---|')
    for x in VISITORS: a('| **' + x[0] + '** | ' + ' | '.join(x[1:]) + ' |')
    a('\n## 6. Held-out register (first entries; fixed in M0, then only added to)\n')
    a(f"- **World:** {HELD['world']}.\n- **The draw:** {HELD['draw']}. Kinds in the draw: " + ', '.join(f'{k} {KINDS[k]}' for k in DRAW_KINDS) + f".\n- **Ideas:** {HELD['ideas']}.\n- **Hidden assumptions and move systems:** {HELD['assumptions']}.")
    a('- **Everyday ideas never taught:** ' + '; '.join(HELD['never_taught']) + '.\n- **Everyday settings used in training:** ' + ', '.join(HELD['domains_trained']) + '. **Kept back:** ' + ', '.join(HELD['domains_held']) + '.\n')
    a('A test fails the build when a training puzzle, case, daily machine, shared puzzle or made world touches a held-out entry.\n')
    return '\n'.join(o)

if __name__ == '__main__':
    check(); c = counts(); print(json.dumps(c, indent=1))
    mean = lambda ts, j: sum(t['secs'][j] for t in ts) / len(ts)
    print('mean seconds (quick, middle, slow): ' + ', '.join(f'{mean(T, j):.0f}' for j in range(3)))
    if '--write' in sys.argv:
        root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'docs', 'dev')
        json.dump(data(), open(os.path.join(root, 'catalogue.json'), 'w'), indent=1, ensure_ascii=False)
        open(os.path.join(root, 'CATALOGUE.md'), 'w').write(markdown())
        print('written')
