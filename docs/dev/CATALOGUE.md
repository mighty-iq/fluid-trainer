# CATALOGUE — every puzzle type, generated from `tools/catalogue/catalogue.py`

Do not edit by hand: change the data and run `python3 tools/catalogue/catalogue.py --write`.

**Counts.** 38 places in 8 puzzle regions, 60 puzzle types (53 open at release, 7 open later; with 5 that are still to be chosen that makes one a month for a year), 22 kinds of thinking, 7 roles, 45 types answered by building or acting and not by choosing from options, 6 worlds plus everyday situations and one world that is never trained. By build step: first playable 7, second build +21, release +25, dated 7 named and 5 still free.

Two types are of the same **kind** when one method card solves both without changing a step, once the picture has been read (test and first count: F06). A **role** is what the player does: solver 39, tester 9, programmer 3, teacher 3, planner 3, rival 2, critic 1 (types per role).

## 1. The twelve laws

A **law** is one thought that is the key to puzzles in unlike places. Players never see the word: for them a law is a *line*, with the name they gave it. A puzzle carries a law only if it has a **wrong door**: an answer people give without the law, that is wrong, and that something on the screen refutes. By luck it is avoided at most one time in four. One law puzzle in three is **turned**: there the cheap version of the law fails.

| Law | What it tells you to do | The wrong door | Turned | A puzzle | Everyday life | From | Puzzle places | Ideas |
|---|---|---|---|---|---|---|---|---|
| **Something never changes** | Look for what the moves can't touch. The answer hangs on it. | It is nearly finished, so it can be done. | It looks hopeless and can be done. | five people swap seats, and the one who looks nearly home never gets there | an hour less on Friday, a quarter of an hour more on the other days | M1 | Draw the after, Same rule, new things, Probe the box, Swap your way, Last move, Impossible? | 12 |
| **One thing decides** | When two examples say the opposite, find what decides which rule counts. | Do as the look-alike example does. | A striking difference that decides nothing. | the wall with the lamp pulls everything towards it | website ticket or machine ticket: can it go back? | M1 | Keep it going, Missing piece, One is wrong, Draw the after, Do the same, Same rule, new things, Probe the box, Switchboard, Read the rival | 14 |
| **A few can fool you** | Ask how many tries there were. | Take the higher share, trust the longer run. | The big sample shows that it is the worse one. | three wins in three tries, and still not the better wheel | five stars from three people | M1 | Probe the box, Three cups, How sure?, Read the rival | 8 |
| **Something else did it** | Look at what happens without it. | It was there, so it did it. | The suspect really does something. | a lamp that lights without its switch | the planner app and the better grades | M1 | Probe the box, Three cups, What lights it?, What broke?, Set or seen, Does it work? | 10 |
| **Order matters** | Same steps, other order: try both. | The steps are right, so it is right. | The order makes no difference. | the same two steps, once with holes and once without | the voucher before or after the discount | M1 | Draw the after, Do the same, Same rule, new things, Probe the box, The cheapest way | 9 |
| **Start at the end** | Begin where only one way is left. | Take the first step that looks good. | One way forward, many ways back. | a dead end that only helps your rival | be there at eight: when do you leave? | M2 | Do the same, Switchboard, Swap your way, The cheapest way, Moving day, Two hands, Last move | 11 |
| **"If" runs one way** | "All A are B" says nothing about every B. | It is B, so it is A. | A sign that does run both ways. | every liar wears a hat, and one hat tells the truth | every beach bus stops here: is this one a beach bus? | M2 | In or out, Truth-tellers, Switchboard, Enough?, Sink the claim | 9 |
| **Full laps don't count** | Take away whole laps. Only the rest matters. | Count one by one, or count the start as part of the lap. | A start that never comes back. | a picture that never comes back | four days on, two off: free in thirty days? | M2 | Keep it going, Do the same, Probe the box, Last move | 10 |
| **Silence is an answer too** | Ask what you would have seen or heard if it were so. | "Nothing happened", so nothing was learned. | A silence that says nothing. | two people who say "I don't know" and give the card away | the damage that is never on the list | M2 | Who knows?, What lights it?, What broke?, Crack the lock | 9 |
| **The narrowest place sets the pace** | Find the one place that limits everything. More anywhere else changes nothing. | More of what you see most, or the smallest number. | Side by side the amounts add up. | a dial you can turn as far as you like | a second mixer, a second iron or a second till? | M2 | Keep it going, Probe the box, Swap your way, Mixtures, The cheapest way, Two hands | 9 |
| **Two stories at once** | Take it apart and solve each alone. | One rule for all of it. | It looks mixed and is one long story. | one light, two lighthouses | a film with three stars that nobody gave three | M3 | Keep it going, Missing piece, One is wrong, Probe the box, What broke? | 9 |
| **Out of how many?** | Shares, not counts: how many could it have been? | Take the bigger number. | The bigger group also has the bigger share. | the nine plain bags and the golden one | more of the injured wore a helmet | M3 | What lights it?, Mixtures, How sure?, Does it work?, Read the rival | 8 |

118 written ideas for laws exist so far, 20 of 60 types carry no law. That is wanted: not every puzzle is part of something bigger.

## 2. Places, region by region

### What comes next?

| Place | Kind of thinking | Role | What you do | Answer | After a wrong answer (the run) | Second try starts from | What makes it deeper | What checks it | Bets | In |
|---|---|---|---|---|---|---|---|---|---|---|
| **Keep it going** | 1 What changes? | solver | Continue a change that runs from step to step. | build | The row goes on by the rule your piece would need and stops at the first item that doesn't follow it. | your piece | interleaved threads; one feature steers another; a first reading that breaks late | shortest-rule solver; at least two full cycles shown | S | Numbers (M2), Strings (M3), Networks (M3), Grids (M3) |
| **Missing piece** | 1 What changes? | solver | Fill the gap in a small table whose rows and columns both follow rules. | build in the gap; one in four is pick-one | The row or column your piece would need lights up cell by cell and stops at the first that differs. If no rule gives this piece, it shakes: "One thing about it doesn't fit." | your piece | the key feature that switches a rule; misleading looks; rules that depend on each other | shortest-rule solver over rows and columns | S | Figures (M1), Grids (M3) |
| **One is wrong** | 1 What changes? | solver | One look of one piece breaks the pattern. Tap the piece and put it right with the keys. | tap + build | The pattern plays up to the item you tapped. It fits there, so nothing stops. | the row, your item grey | the flaw is plausible on its own; counting does not find it | unique odd item and unique repair | S | Figures (M2), Numbers (M3) |
| **Hidden order** | 1 What changes? | solver | A row is already sorted by a rule nobody tells you. Put the new piece in its place. | place | The lightest order that puts the piece there sorts the row again; two old neighbours change places, stop. | the row | two orders that agree on what is shown | every order in the library that fits agrees | X | Figures (dated) |

### What was done to it?

| Place | Kind of thinking | Role | What you do | Answer | After a wrong answer (the run) | Second try starts from | What makes it deeper | What checks it | Bets | In |
|---|---|---|---|---|---|---|---|---|---|---|
| **Draw the after** | 3 What was done? | solver | See before and after. Draw what the new one turns into; at higher levels the after is given and the before is drawn. | draw a marked frame of 3 x 3 cells | The rule that makes your picture plays on the examples and stops where it breaks. If no rule makes it, the frame shakes: "2 cells don't fit." | your picture | steps that interact; the rule must be read off the example (a key, a role); false scents | solver without shared code; rival list; shortest rule wins | S | Grids (M2), Networks (dated) |
| **Do the same** | 20 Do the same | programmer | Tell the Plotter what was done, in order cards from a tray of at least eight. It does exactly what it is told. At first every card acts on the new picture at once; deeper down the whole order is written before anything moves, and then runs on three new pictures. | place cards | The Plotter does exactly what your cards say, on the first example where it goes wrong. | your cards | cards with a blank (which side, which colour, what decides); repeats; conditions; the shortest order that does it | the cards are run on every picture; any order with the right results counts | R | Grids (M1), Machines (M3), Drawing (M3) |
| **Same rule, new things** | 5 Same thing elsewhere | solver | Read a rule off one kind of material and use it on another. | build | Your piece's rule plays on the first material and stops there. | your piece | the surface pulls the wrong way | one structure, two renderings, same solver | S C | Figures (M2), Strings (M3), Networks (dated) |
| **Same roles** | 5 Same thing elsewhere | solver | Two networks that look different. Tap the point that plays the same part as the marked one. | tap | The links of both points light up in step and stop at the first without a partner. | your point grey | counting links is not enough | search over all matchings | C | Networks (M3) |

### What is the rule?

| Place | Kind of thinking | Role | What you do | Answer | After a wrong answer (the run) | Second try starts from | What makes it deeper | What checks it | Bets | In |
|---|---|---|---|---|---|---|---|---|---|---|
| **In or out** | 2 What do they share? | solver | Some are in, some are out. Sort new ones, then build one that just fits and one that just fails. | tap in/out + build | The rule that sorts your cards this way goes over the shown ones and stops at the first it gets wrong. | your sorting | relations inside a card instead of features; conditions | cheapest concept that fits; no equally cheap rival | S | Figures (M2), Grids (M3), Strings (M3), Networks (dated) |
| **Guess my rule** | 4 Which test decides? | tester | Propose examples, hear yes or no, and stop when you could write the rule down. | build + pick the rule | The rule you picked goes over your own examples. If it fits them all, one more example is shown that it gets wrong. | your examples, one more | the rule is wider than it looks; an early yes misleads | live set of rules after each test | T | Figures (M2), Numbers (M3), Networks (dated) |
| **Probe the box** | 4 Which test decides? | tester | Feed a machine and watch what comes out. Then say what it will do with something you could not feed it. | choose + build | Your machine gets your own tests again and stops where its answer differs. If it fits them all, one more test is run on which the two machines differ, never the asked one. | your tests, one more allowed | narrow answers (yes/no; small, right, big); memory; a hidden condition | live set of machines after each probe; a fixed list of probes must not decide it | T | Machines (M1), Strings (M3), Networks (dated) |
| **Teach the sorter** | 21 What would a learner think? | teacher | You know the rule, the Sorter does not. You may show it a few cards, just enough to get it right. | choose cards | The Sorter says what it believes and sorts the other cards by it: "Small ones go in. I'm sure." It stops at the first it gets wrong. | your cards | a Sorter with a habit; rules about relations; trays where the standard recipe fails | the Sorter is the cheapest-rule solver; par by trying every set of cards | R | Figures (M1), Numbers (M3), Strings (M3) |
| **Every jar its rule** | 17 What kind of rule? | solver | Every jar has its own rule, and all the rules are of one kind. One card lies in the new jar: which of six belong with it? | tap which of six | The kind of rule your set would need goes over the small sets and stops at the first that breaks it. | your set | kinds of kinds | ambiguous without the kind, unique with it | C | own engine (M2) |
| **Three cups** | 14 Has the rule changed? | solver | Where will the Rival hide the stone next? Every call is answered at once. What worked stops working; nothing says so beforehand. | a tap for each call | The old rule goes over the last answers and stops where it stopped working. | the last three answers | changes at random points; the old rule keeps winning sometimes | change-point streams | X | own engine (M2) |

### What must be true?

| Place | Kind of thinking | Role | What you do | Answer | After a wrong answer (the run) | Second try starts from | What makes it deeper | What checks it | Bets | In |
|---|---|---|---|---|---|---|---|---|---|---|
| **The queue** | 7 One line from many links | solver | Put people in one line from what each of them says. | place | The clues are read out along your line and stop at the first that isn't true. | your line | spare clues; a clue about a clue | one line fits | G | own engine (M2) |
| **Who has what** | 8 Cross out | solver | Give everybody their things until every sentence is true. Some of it can not be known. | tap cells | The clues light up in turn and stop at the first your table breaks. | your table | spare clues; "cannot be known" | model count | G | own engine (M2) |
| **Constraint grids** | 8 Cross out | solver | Fill a small board so that every line obeys its clues. | tap cells | The lines light up in turn and stop at the first that breaks its clue. | your board | clues that act together | solution count is one | G | own engine (M3) |
| **Truth-tellers** | 9 Suppose | solver | Some always lie, some never. Suppose, follow, look for the contradiction. Mostly pictures, few words. | tap | The sentences light up in turn and stop at the first that this person can't have said. If your marks work but others do too: "This works. So does another." | your marks | speakers who speak about what others would say | all cases tried | G | own engine (M1) |
| **Switchboard** | 9 Suppose | solver | Follow if-then wires. What must be on, what may be on? | tap | The current runs from your switches and stops at the first wire that says otherwise. | your switches | the converse trap; blockers | truth table | G | own engine (M3) |
| **Who knows?** | 18 Who knows what? | solver | A knows the shape, B knows the colour. "I don't know." "Now I do." Which card is it? | tap | The talk is played again with your card and stops at the first sentence nobody could have said. | the other cards | more rounds of not knowing | elimination; talks that can be solved without the first sentence are dropped | G | own engine (M2) |
| **Enough?** | 19 Do I know enough? | solver | Is it settled yet? Tap the answer or "Can't be known yet". Later also: which fact, scale or leaf would settle it? | tap | "Known", but it isn't: two different answers that both fit appear side by side. "Not known", but it is: the clues cross out everything but one. | no second try | a clue that looks useful and is not | every world that fits is listed; one answer in all of them = settled | G | own engine (M2) |

### What made it happen?

| Place | Kind of thinking | Role | What you do | Answer | After a wrong answer (the run) | Second try starts from | What makes it deeper | What checks it | Bets | In |
|---|---|---|---|---|---|---|---|---|---|---|
| **What lights it?** | 4 Which test decides? | tester | Which things set the machine off, alone or together? Test, then decide. | choose + tap | The machine runs the one test your answer gets wrong. | your tests, one more allowed | needs two; blockers; chance | live set of causes after each test | T | own engine (M2) |
| **What broke?** | 15 What explains all of it? | solver | A wiring map and a list of symptoms. Find the smallest cause that explains all of them, then the check that settles it. | tap | Your fault is switched on in the map and stops at the first lamp that doesn't match. | the map, your fault grey | a lit lamp that proves nothing; two faults | all fault sets tried; one smallest | T | own engine (M2) |
| **Set or seen** | 4 Which test decides? | tester | Animals in pots that copy each other. Some runs were only watched, in others a hand held one of them. What will the next run do? | choose + tap | The hand turns the switch as you said, and the next run does something else. | your tests | things that move together without causing each other | all networks that fit agree | T | own engine (M3) |

### How much, how sure?

| Place | Kind of thinking | Role | What you do | Answer | After a wrong answer (the run) | Second try starts from | What makes it deeper | What checks it | Bets | In |
|---|---|---|---|---|---|---|---|---|---|---|
| **Swap your way** | 10 How much? | solver | Stalls that swap one way only. Plan the way that brings most home before anything moves. | build | Your chain of trades plays and stops at the one you can't pay, or ends short. | your chain | a trade that looks good and is not | exact search | G | own engine (M2) |
| **Mixtures** | 10 How much? | solver | Which mix is stronger, faster, cheaper? Compare without calculating. | tap | Both mixes are poured into equal glasses. | no second try | ratios against amounts; combined mixes that turn the answer round | exact fractions | E | own engine (M3) |
| **How sure?** | 13 How sure? | solver | Four of a kind side by side, each with clues of its own. Which one is most likely what is asked for? | tap | A hundred that began just like this one are opened. | no second try | clues of different worth, unequal starts, clues that say nothing | exact probabilities | T E | own engine (M2) |
| **Does it work?** | 13 How sure? | solver | A crowd of little figures, full and hollow, sorted into rows by buttons. Which two rows tell whether it helped, and what do they say? | tap | Both groups are stretched to the same length. | no second try | a hidden group that turns the answer round | exact table | E | own engine (M3) |

### What is the best move?

| Place | Kind of thinking | Role | What you do | Answer | After a wrong answer (the run) | Second try starts from | What makes it deeper | What checks it | Bets | In |
|---|---|---|---|---|---|---|---|---|---|---|
| **The cheapest way** | 11 Plan | planner | Cheapest way with keys, one-way doors and covered prices. | draw | Your way is walked and the price counts up: "14. One way costs less." | your way | detours that pay later | search | G | own engine (M2) |
| **Moving day** | 11 Plan | planner | Push boxes to their places without shutting yourself in. Every push is for good. | act | The push after which it can't be solved any more lights up. | the board before that push | dead ends far ahead | search; first push after which it cannot be solved | G | own engine (M2) |
| **Two hands** | 11 Plan | planner | Several jobs, some of which run alone once they have been started, and one pair of hands. Put the jobs in order, then start the clock: the fewest minutes win. | place jobs in order | The clock runs your order and stops at the first place where it loses time: you stand still, or a machine starts later than it could. | your order | a machine that two loads share; jobs that wait for jobs; one thing that has to be fresh at the end | every order is tried; at most one in four is the best | G | own engine (M3) |
| **Last move** | 12 Think for the rival | rival | A small game against the Rival. Find the move that wins, or say that none does. | act | The Rival answers, and both play their best until it has won, six moves at most. | the first position | new boards and winning rules; a solved structure retires | every position labelled by full search | G | own engine (M1) |
| **Read the rival** | 12 Think for the rival | rival | Study how the Rival has played, predict the next move and beat it. | tap | The Rival moves. The habit you must have seen goes over its last moves and stops at the first that doesn't fit. | its last moves | a habit that depends on you | one habit of the library fits | G | own engine (M3) |
| **Crack the lock** | 4 Which test decides? | tester | Find a hidden row from the answers to your guesses. | build | Before a guess is spent, nothing is said. Afterwards it is held against the answers you already had and stops at the first it broke. | the next guess | answers that say less | live set of codes after each guess | T | own engine (M2) |

### What did I assume?

| Place | Kind of thinking | Role | What you do | Answer | After a wrong answer (the run) | Second try starts from | What makes it deeper | What checks it | Bets | In |
|---|---|---|---|---|---|---|---|---|---|---|
| **Impossible?** | 16 What never changes? | solver | Four starts under the same moves. Which can reach the goal? Then show the way, or tap why it can't be done. | sort + act | Marked "can't" but it can: the shortest way plays. Marked "can" but it can't: the way to the closest position plays. "This is as close as it gets." | your marks, that start settled | at least 12 move systems, each retired after three first-time solutions | full search; every offered quantity tested on every state | X | own engine (M1) |
| **Two ways** | 6 Is there another reading? | solver | The examples fit more than one rule, and the Voice is sure of one. Build another that fits as well; deeper down, find the picture that would decide. | build + tap | Both of your rules play on the examples; the one that breaks stops. | the answer that held | the second reading is far from the first | rival rules listed by the solver | T C X | Grids (M2), Numbers (M3), Strings (dated), Machines (M3) |
| **Unspoken rules** | 6 Is there another reading? | solver | It looks impossible until you drop something nobody said. Comes unannounced among ordinary puzzles. | act | Your move plays and stops where the goal is still open. Nothing says what you took for granted. | the start | at least 16 hidden assumptions, each met a few times | one solution class in the wider move space; written by hand | X | own engine (M3) |
| **Sink the claim** | 22 What would sink it? | critic | The Voice claims something about cards. Which card, pair, row or table shows that it is wrong, or does none of these? | tap | The fact slides onto the claim. It falls, or nothing happens: "True or not, the claim stands." | the fact you tried is grey | spare facts; claims that nearly hold | every case tried; verdicts balanced within each sentence pattern | R E | Box (M2) |

### Real life

Three forms of everyday case, not counted as puzzle types: **Bet** (decide, then watch the made-up world play out a hundred times), **Objection** (a confident claim and four facts: tap the one that would sink it, or let it stand), **Settle it** (two explanations: pick the check that tells them apart). Each everyday setting (food, sport, travel …) is its own small place on the map.

## 3. Every type with its time and laws

Seconds: quick / middle / slow for thinking and answering, without feedback. * = from F04's table with its sources; the rest are our estimates. All are replaced by playtest times.

| Type | Build step | Seconds | Laws it can carry | Note |
|---|---|---|---|---|
| Keep it going · Numbers | M2 | 14 / 24 / 38 | Full laps don't count, Two stories at once | * |
| Keep it going · Strings | M3 | 14 / 27 / 41 | Full laps don't count, One thing decides, Two stories at once | * |
| Keep it going · Networks | M3 | 18 / 32 / 50 | The narrowest place sets the pace, Full laps don't count | a network that grows by its own rule |
| Keep it going · Grids | M3 | 18 / 34 / 52 | Full laps don't count | pieces that move, bounce or grow |
| Missing piece · Figures | M1 | 20 / 55 / 90 | One thing decides | * |
| Missing piece · Grids | M3 | 24 / 50 / 85 | Two stories at once | repair the picture |
| One is wrong · Figures | M2 | 22 / 42 / 70 | One thing decides | * |
| One is wrong · Numbers | M3 | 20 / 38 / 62 | Two stories at once |  |
| Hidden order · Figures | dated | 20 / 38 / 62 | — |  |
| Draw the after · Grids | M2 | 35 / 62 / 100 | Something never changes, One thing decides, Order matters | framed answer: a third less than * |
| Draw the after · Networks | dated | 32 / 58 / 95 | Something never changes |  |
| Do the same · Grids | M1 | 40 / 70 / 115 | One thing decides, Order matters, Full laps don't count |  |
| Do the same · Machines | M3 | 36 / 64 / 105 | Order matters, Start at the end, One thing decides |  |
| Do the same · Drawing | M3 | 55 / 100 / 165 | Full laps don't count | the shortest order that draws the picture |
| Same rule, new things · Figures | M2 | 25 / 48 / 80 | One thing decides | from Figures to Numbers; * |
| Same rule, new things · Strings | M3 | 25 / 48 / 80 | Order matters, One thing decides | from Strings to Figures |
| Same rule, new things · Networks | dated | 28 / 54 / 90 | Something never changes | from Networks to Grids |
| Same roles · Networks | M3 | 20 / 42 / 72 | — |  |
| In or out · Figures | M2 | 28 / 50 / 85 | "If" runs one way | * |
| In or out · Grids | M3 | 32 / 58 / 95 | — |  |
| In or out · Strings | M3 | 28 / 50 / 85 | — |  |
| In or out · Networks | dated | 32 / 58 / 95 | — |  |
| Guess my rule · Figures | M2 | 45 / 80 / 130 | — | * |
| Guess my rule · Numbers | M3 | 40 / 74 / 120 | — |  |
| Guess my rule · Networks | dated | 48 / 86 / 140 | — |  |
| Probe the box · Machines | M1 | 40 / 72 / 120 | Something never changes, One thing decides, Order matters, Something else did it, A few can fool you, Full laps don't count, The narrowest place sets the pace, Two stories at once | numbers in, numbers or lamps out |
| Probe the box · Strings | M3 | 42 / 76 / 125 | Something never changes, Order matters | rows in, rows out |
| Probe the box · Networks | dated | 45 / 82 / 135 | The narrowest place sets the pace |  |
| Teach the sorter · Figures | M1 | 25 / 45 / 75 | — |  |
| Teach the sorter · Numbers | M3 | 25 / 45 / 75 | — |  |
| Teach the sorter · Strings | M3 | 28 / 48 / 80 | — |  |
| Every jar its rule | M2 | 35 / 65 / 115 | — | * |
| Three cups | M2 | 40 / 75 / 120 | A few can fool you, Something else did it | * |
| The queue | M2 | 20 / 40 / 70 | — | * |
| Who has what | M2 | 45 / 85 / 150 | — | 4 x 3 at most on phones |
| Constraint grids | M3 | 45 / 90 / 160 | — |  |
| Truth-tellers | M1 | 25 / 55 / 100 | "If" runs one way | * |
| Switchboard | M3 | 22 / 45 / 80 | "If" runs one way, Start at the end, One thing decides | * |
| Who knows? | M2 | 25 / 48 / 85 | Silence is an answer too |  |
| Enough? | M2 | 20 / 42 / 72 | "If" runs one way |  |
| What lights it? | M2 | 35 / 65 / 110 | Something else did it, Silence is an answer too, Out of how many? | many: only from M3 on, it needs chance; * |
| What broke? | M2 | 40 / 80 / 140 | Something else did it, Two stories at once, Silence is an answer too | * |
| Set or seen | M3 | 35 / 66 / 115 | Something else did it |  |
| Swap your way | M2 | 28 / 55 / 95 | Something never changes, Start at the end, The narrowest place sets the pace | * |
| Mixtures | M3 | 14 / 28 / 50 | Out of how many?, The narrowest place sets the pace | * |
| How sure? | M2 | 25 / 48 / 85 | A few can fool you, Out of how many? | * |
| Does it work? | M3 | 20 / 38 / 65 | Something else did it, Out of how many? | * |
| The cheapest way | M2 | 25 / 55 / 110 | Start at the end, Order matters, The narrowest place sets the pace | * |
| Moving day | M2 | 40 / 90 / 180 | Start at the end | * |
| Two hands | M3 | 30 / 60 / 110 | The narrowest place sets the pace, Start at the end |  |
| Last move | M1 | 35 / 65 / 110 | Start at the end, Full laps don't count, Something never changes | * |
| Read the rival | M3 | 40 / 70 / 120 | One thing decides, A few can fool you, Out of how many? | * |
| Crack the lock | M2 | 35 / 78 / 140 | Silence is an answer too | * |
| Impossible? | M1 | 35 / 68 / 120 | Something never changes | * |
| Two ways · Grids | M2 | 50 / 92 / 150 | — | * |
| Two ways · Numbers | M3 | 45 / 82 / 135 | — |  |
| Two ways · Strings | dated | 45 / 84 / 140 | — |  |
| Two ways · Machines | M3 | 48 / 88 / 145 | — |  |
| Unspoken rules | M3 | 35 / 80 / 170 | — | * |
| Sink the claim · Box | M2 | 20 / 36 / 60 | "If" runs one way | facts about cards and a claim |

## 4. Look-alikes and how we stay away from them

- **Missing piece** — matrix tests: own shapes, no fixed layout with an option row, no published item.
- **Draw the after** — grid puzzles of the open research benchmark: own generator, no tasks copied.
- **Teach the sorter** — card-sorting tests: here the player knows the rule and chooses the cards; no deck of four colours, shapes and numbers.
- **Three cups** — card-sorting tests with hidden rule changes: never cards sorted by colour, shape or number; runs on strings, networks and the Rival.
- **Constraint grids** — branded number puzzles: own clue types and names.
- **Swap your way** — figure-weight tests: no pictured scales, no equations with a missing amount.
- **Crack the lock** — branded code games: own look and answer rule.
- **Left out on purpose:** pictured scales, rebuilding a pictured tower in the fewest moves, timed symbol keys, digit lists forwards or backwards, quizzes of nonsense syllables with same, opposite, more, less, hidden letter pairs in alphabet rows.

## 5. Visitors: never trained, met once

Nine kinds, eight short puzzles each. Three per checkpoint, in an order drawn once per player. Right or wrong shows after each puzzle, all eight solutions can be watched at the end. Then one question: "Did you know this kind of puzzle?" The distance column is a first guess; people who did not build the trainer rate it before release.

| Visitor | What you do | Nearest trained place | Distance | Scored |
|---|---|---|---|---|
| **Unknown games** | Eight tiny games without instructions and with a move budget. Find out what lights the lamps and light them all. | Moving day, Probe the box | far | all lamps lit or not |
| **Small decisions** | Small stories on four ideas the trainer never teaches: money already spent, what else the time could buy, amounts that add up, growth. Choose, then tap the reason that settles it. | Real life | middle | choice and reason both right |
| **Control room** | Three levers change the speed of an arrow that keeps moving. Make it stop in the box in time. | Moving day, Last move | far | stopped in the box or not |
| **Strange languages** | Four sentences of an invented language with their pictures. Build the fifth. | Same rule, new things (Strings) | middle | sentence right or not |
| **Family words** | A family and an invented word for a relative. Who is whose 'toma'? | In or out (Networks), The queue | middle | right or wrong |
| **Copycats** | Rows of signs with mistakes in them. Who copied whose row, who worked alone, whose row do two go back to? | One is wrong, The queue | far | right or wrong |
| **One grain** | Heaps on a slope and one grain. Where must it fall so that the slide brings the flag down? | Switchboard, Draw the after | far | right or wrong |
| **The bang** | Listening posts show how much later each heard it. Where was the bang? | Crack the lock, Who has what | middle | right or wrong |
| **Puppet** | Handles on strings that each move several parts. Which ones make the puppet stand like its shadow? | Switchboard, Constraint grids | middle | right or wrong |

## 6. Held-out register (first entries; fixed in M0, then only added to)

- **World:** Glyphs (invented strokes, a light skin on the attribute engine): never trained, used for never-practised puzzles only.
- **The draw:** For each of the six kinds in the draw, 48 puzzles built from rules, clue types or wirings that no training puzzle uses: three bands of difficulty with 16 each, 12 to be dealt and 4 in reserve. A player gets one band for good; which six come first is drawn per player. Kinds in the draw: 2 What do they share?, 7 One line from many links, 8 Cross out, 10 How much?, 13 How sure?, 15 What explains all of it?.
- **Ideas:** 40 written ideas next to at least 360 that train.
- **Hidden assumptions and move systems:** 4 of 20 hidden assumptions in Unspoken rules, 4 of 16 move systems in Impossible?.
- **Everyday ideas never taught:** money already spent; what else the time or money could buy; chances times stakes; growth that piles up.
- **Everyday settings used in training:** food, shopping, sport, school, money, travel, work shifts, games, repairs, online posts, pets, weather. **Kept back:** gardening, music groups, libraries and museums, volunteering.

A test fails the build when a training puzzle, case, daily machine, shared puzzle or made world touches a held-out entry.
