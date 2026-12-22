# LAW PUZZLES — 55 checked puzzles and 14 everyday cases for the twelve laws

Part of PLAN v4 (§4.2). Written on 21 December 2026, UTC, by one AI agent for the final review. Every answer was checked by a program or by listing all cases, and a second agent worked through all of them again on 22 December; T5, T9, 3a, 8e, 10d and 11b were changed after that. Six drafts were broken, looked fine to their author, and were repaired. **No person has tried any of these puzzles;** "same idea?", the wrong doors and all times are judgement. Numbers like 7c are the order in which they were written.

"Without" = what somebody with the usual habit but not the law answers: the wrong door. "Needed" = does one need the law to get there in time? Puzzles marked T are written out in full in section 4. All stories count at most 45 words, all puzzles are meant for under 90 seconds; the slowest should be 1e, 6d, 13b and 14a.

Fourteen puzzles can still be won by luck too often, because they have two or three answers: 2c, 2d, 5b, 6b, 7d, 8c, 9b, 9d, 12a, 12b, 12c, 12d, 14b, 14c. Deal them as a pair with a turned one, as T10 does, or ask for the reason as well. Until then they carry no law; 5b is used in the opening script, where it only makes a line.

## 1. The opening script: easy ones that show the law openly
These are easy on purpose; most have no wrong door. They only make the first two lines, never a stop. Checked by `tools/workshop/opening_check.py`.

**Everything falls** (*Give the order*, shown). `#` piece, `.` empty.
```
 before 1   . # . .   before 2   # # . .   new   # . . #
            # . # .              . . # .         . # . .
            . . . #              . . . .         . . . #
            . # . .              # . . #         . . # .
```
**The wall with the lamp** (*Give the order*, alone; *One thing decides*). Boards of T4. Tray: *everything slides to ▢* (right, left, top, bottom, **the lamp**), *left and right swap*, *top and bottom swap*, *quarter turn right*, *half turn*, *the top row goes away*, *the left column goes away*, *full becomes empty, empty full*. Of the single cards only "slides to the lamp" fits both examples. A few pairs of cards fit as well; they are heavier, two of them give another picture, and the app says so ("That fits too. A simpler rule gives something else.").

**Mirrored** (*Give the order*, end of round 1). One card fits.
```
 before 1   # . . .   before 2   . . # .   new   # . # .
            # # . .              . . . #         . # . .
            . # . .              # # . .         # # . .
            . . . #              # . . .         . . . #
```
**The box with a lamp** (*Probe the box*, round 1; *One thing decides*). Lamp on: 3 → 5. Lamp off: 5 → 4. Lamp on: 6 → 8. The player may feed two more, with the lamp as they like. Then: lamp off, 9 → ? Answer: 8. On, it adds two; off, it takes one away. No rule about odd, even, big or small numbers fits the three runs.

**The table with full and empty ones** (*Missing piece*, round 2; *One thing decides*).
```
 full triangles     2    3    4
 empty circles      4    3    2
 empty triangles    3    2    1
 full squares       1   ///   ?
```
Answer: 3 full squares. Full ones grow, empty ones shrink. No row starts like the last one, and every other simple reading that fits says 3 too or leaves nothing to build. Rows 2 and 3 both shrink: that is where "The rule changes every time" breaks.

**The four sentences of round 2:** *First find what decides. Then you know which rule counts.* (holds in all three) · *The rule changes every time.* (breaks on the table) · *Everything gets more or fewer.* (breaks on the wall) · *There is a lamp.* (breaks on the table).

**The four sentences for "Order matters"** (T9, 5b, the voucher): *Same steps, other order, other result.* (all three) · *First comes what touches everything.* (breaks on the box: +3 comes first, doubling second) · *Something goes away.* (breaks on the box) · *It is about numbers.* (breaks on the grid).

**Who can get home?** (*Impossible?*, round 3): rows 1 and 2 of T1. **Fall first, or clear first?** (*Give the order*, round 6; *Order matters*): T9. **Which card comes first?** (*Probe the box*, round 7): 5b. **The voucher** (case, round 8): below, under *Order matters*.

## 2. Law by law

### Something never changes
- **1a Leapfrog** (*Impossible?*) → T1. **1b The money changer** (*Probe the box*) → T2. **1c Nothing stays put** (*Transform*) → T3.
- **1d Keep it level** (*Last move*)
```
 row 1   o o o            Take any number of stones from ONE row.
 row 2   o o o o o        Who takes the last stone wins. You start.
```
  Answer: take 2 from the lower row. After each of your moves both rows are equal; the rival always breaks that, you always mend it. Without: take all five. Needed: with 3 and 5 stones patience also works; with 6 and 9 hardly. Checked: up to 9 a row the equal rows are exactly the lost ones.
- **1e Same friends, new drawing** (*Find the flaw*, Networks). Six points, seven links; three drawings show one network, one another.
```
 A 1-2 2-3 3-4 4-5 5-6 6-1 1-4      B 1-3 3-5 5-2 2-4 4-6 6-1 1-2
 C 2-1 1-5 5-3 3-6 6-4 4-2 2-5      D 4-1 1-6 6-3 3-2 2-5 5-4 4-3
```
  Answer: C. Everywhere two points have three links; but A, B, D fall into two rings of four, C into a ring of three and one of five. Without: C has the same counts, so any drawing that looks different. Needed: yes; counting links finds nothing.
- **Everyday, Shorter Friday.**
  > From May, work ends an hour earlier on Fridays. Monday to Thursday each get a quarter of an hour longer. The Voice: "So everybody works less now." Does that stand?

  Sinks it: four quarters make an hour. Idle: Friday was the quiet day; the canteen closes earlier too; some people leave early anyway.
- **Same idea?** Yes in 1a, 1b, 1c, 1e and the case: something is moved about, and you look for what the moving can't touch. Who has it from the seats asks the right question at the money changer; finding *what* stays is still work, and that is the puzzle. 1d is a cousin: here you make the thing that stays. Use it after the law has a name.

### One thing decides
- **7a The wall that pulls** (*Transform*) → T4. **7b Same start, other way** (*Missing piece*) → T5.
- **7c Two tempers** (*Probe the box*). 8 → 4, 3 → 4, 10 → 5, 5 → 6. (1) Which number do you feed next to settle it: 1, 2, 12 or 14? (2) The box answers 2 → 1. What does 9 give? Answers: 2, then 10. Even numbers are halved, odd ones get one more. Without: "big ones are halved, small ones get one more", which fits all four runs. 1, 12 and 14 tell nothing; for 2 the two ideas say 1 and 3. Needed: yes.
- **7d It keeps what won** (*Read the rival*). Rock, paper, scissors.
```
 you     P P P R S P P
 rival   R P P P P S S        What do you play next?
 won by  y = = r y r r        (y you, r rival, = draw)
```
  Answer: rock. After a win it plays the same again, otherwise what you just played; so scissors comes. Without: "it loves paper" (four in a row), play scissors. Needed: yes; none of the nine simple habits fits, and all that fit say scissors (126 habits tried).
- **Everyday, One question.**
  > Tickets from the website can go back at any time. Tickets from the machine can't. A friend asks: "Do I get my money back?" You may ask one question. Which?

  Where did you buy it? Idle: what did it cost, when is the trip.
- **Same idea?** Yes in all five: two examples say the opposite, so something decides which rule counts; find it first. The trigger is the contradiction. The other two meanings in the catalogue (one feature counts, the rest is noise; one single cause) don't share this and lose the tag: *Teach the sorter*, *Sort*, *Guess my rule*, *Hidden order*, *Sparkers*, *Kinds*, *Objection*.

### A few can fool you
- **8a Two wheels, and the pair turned round** (*Evidence*) → T10.
- **8b One slip** (*Moving rules*). Each machine slips one time in ten. Now and then somebody changes a machine's rule for good (one round in fifty). Which one has a new rule? ✓ right, x wrong by the old rule.
```
 1   ✓ ✓ ✓ ✓ ✓ ✓ ✓ ✓ x
 2   ✓ ✓ ✓ ✓ ✓ ✓ x x x
 3   ✓ x ✓ ✓ ✓ x ✓ ✓ ✓
```
  Answer: 2 (95 %; the others 17 % and 0 %). Without: 1 as well, because the last answer was wrong. Needed: yes. Seven rights and then two misses would still be open (68 %).
- **8c Against whom?** (*Read the rival*). Some rivals love rock (one time in two), some roll a die (one in three); as many of each. Rival A: rock 3 of 4. Rival B: rock 24 of 48. You may play paper against one. Whom? Answer: B (rock lover with 94 % against 72 %). Without: A, 75 against 50. Needed: yes.
- **8d Six heads in a row** (*Objection*). "Six heads in a row: this coin is loaded!" Four facts. Sinks it: it was thrown 200 times that day. A fair coin shows such a run on 80 % of such days, and in 2 % of cases when it is thrown only six times. Without: lets it stand.
- **8e The half that doesn't belong** (*Teach the sorter*). Rule: circles go in. After one full small circle the Sorter is torn between circle, full, small and "one on the card". After five more copies of that card: the same four. After a card with two empty large circles, or one full small square that stays out: circle. Here many equal cards don't help and one different card does.
- **Everyday, Two cafés.**
  > Two cafés for tonight. Lido has 5.0 stars from 3 people, Mira 4.7 from 380. Most cafés in this town end up near 4.1. Where is a good evening more likely?

  Mira: best guess 4.7 against 4.3 (made-up world; holds as long as cafés typically differ by less than about 0.8 stars; beyond that the case would be open).
- **Same idea?** 8a to 8d and the case: yes. With 8e: no, it is the third move.

### Something else did it
- **9a The lamp with a beat** (*Probe the box*) → T6.
- **9b The usual suspect** (*Sparkers*). Ring and cube on the machine: on. Ring, cube and star: on. Ring and star: off. The Voice: "The ring does it, it was there every time." Which test settles it: ring alone, star alone, cube alone? Answer: cube alone (left are "cube" and "ring and cube together"). Without: ring alone, to see it work; it tells nothing. Needed: yes. Turned: the cube alone does nothing; both are needed, so the ring does count.
- **9c Both went dark** (*Fault finder*).
```
 fuse 1 ─┬─ line ─┬─ A dark         fuse 2 ─── D lit
         │        └─ B dark
         └─ C lit
```
  The Voice: "A broke and took B with it." Smallest cause? Answer: the line both hang on. Without: A; or fuse 1, which C refutes. Needed: yes.
- **9d The tea** (*Does it work?*). With tea 30 of 40 are well after a week, without tea 15 of 20. Did it help? Answer: no, three in four either way. Without: yes, "30 of 40 is a lot". Needed: yes. Turned: 32 of 40 against 12 of 20; it helps, though most would have got well anyway. Deeper: strong cases 8 of 40 with, 1 of 10 without; light ones 9 of 10 with, 32 of 40 without. It helps in both groups and looks harmful in the sum (17 of 50 against 33 of 50).
- **9e Lamp and bell** (*Set or seen*). They always go together. Now somebody turns the lamp on by hand and the bell stays silent. What is ruled out? Answer: that the lamp makes the bell ring. Watching alone never told the three stories apart.
- **Everyday, The planner app.**
  > Pupils who use the planner app have better grades than the others. The Voice: "The app does it." Which fact would sink that?

  They had the better grades before the app came out. Idle: it costs nothing; most use it on the phone; it has a dark mode.
- **Same idea?** Yes, everywhere the same act: look at the case without the suspect. The best law of the twelve for a first line question.

### Order matters
- **5a Fall first, or clear first?** (*Give the order*) → T9.
- **5b Which card comes first?** (*Probe the box*). On the box: "+3" and "double", order unknown. 2 goes in, 10 comes out. What does 7 give? Answer: 20 (first +3). Without: 17. Needed: yes; one run is enough.
- **5c Three stops** (*Routes*). You start with 6 coins at the hub and visit each stop once.
```
        gift +3
          │
 toll −4 ─┼─ doubles your coins        In which order do you leave with most?
         hub
```
  Answer: gift, doubler, toll: 14. The six orders give 14, 11, 11, 10, 10, 7. Without: "same three stops, same result", or the toll first "to get it over with" (7 or 10). Needed: yes; luck 1 in 6.
- **Everyday, The voucher.**
  > Shoes cost 100. You have a voucher for 20 off, and today everything is a quarter off. The till lets you choose which comes first. What do you say?

  The quarter first: 55 instead of 60. Turned: 20 % off and 25 % off give 60 either way.
- **Same idea?** Yes: A then B is not B then A. Who knows it from the falling pieces tries both orders at the till. Pushing crates in the right order is planning, not this law. With two cards only, luck is one half: always lay out four cards or three stops.

### Start at the end
- **6a The dead end is not for you** (*Last move*) → T8.
- **6b Which gate?** (*Routes*). One-way streets. Three gates; one leads to Z.
```
 a → f g      d → h i      g → i j
 b → d f      e → i j      h → Z
 c → e f      f → j k      i, j, k: dead ends
```
  Answer: b. From Z there is one way back at each step: h, d, b; forward there are 12 ways. Without: tries gates one after the other. Needed: helps; with 24 ways it is needed.
- **6c Undo** (*Transform*, Machines). Three cards ran: first goes to the end; the middle two swap; the row is turned round. Now it reads `* o ^ #`. What was it before? Answer: `* # o ^`. Undo the last card first. Without: undoes in the order of the cards, or tries some of 24 orders. Needed: yes. One start only (all 24 tried).
- **6d One lamp** (*Barter*). At the gate 2 shells are kept. 3 shells buy a cloth. On the bridge 1 cloth is kept. 2 cloths buy a lamp. How many shells for one lamp? Answer: 11. Without: 6. Needed: yes in 60 seconds. Back: 1 lamp, 2 cloths, 3 cloths, 9 shells, 11.
- **Everyday, Film at eight.**
  > The film starts at 20:00. The bus takes 25 minutes and leaves on the hour, at 20 past and at 20 to. The stop is five minutes from home, ten from the cinema. When must you leave at the latest?

  19:15 (bus at 19:20). Without: 19:20, "40 minutes in all"; then the bus is gone.
- **Same idea?** Yes, a way of working: begin where there is only one way. Every place needs many ways forward and few back, otherwise it isn't needed. At home people do this already, so the timetable must bite.

### "If" runs one way
- **10a Every liar wears a hat** (*Truth-tellers*) → T7.
- **10b The wires** (*Switchboard*). If A is on, B is on. Same for C and B, B and D, E and D. B is on. Tap everything that must be on. Answer: D only. Without: A and C too. Needed: yes.
- **10c Whom do you check?** (*Objection*, Box). "Everyone with a ticket sits inside." P has a ticket. Q has none. R sits inside. S stands outside. Whom must you ask or look for to see if the sentence holds? Answer: P and S. Without: P and R. Needed: yes. (A known type of puzzle; own story.)
- **10d The sign at the door** (*Sort*, Figures). In: full circle, striped circle, striped square, empty triangle. Out: full square, full triangle. Now sort: empty square, striped triangle, full diamond. Answer: in, in, out; "if full, then a circle" says nothing about the others. Without: "only circles go in", all out; the striped square refutes it. Needed: yes. One rule fits (checked in a small library).
- **Everyday, The beach bus.**
  > All buses to the beach stop at the school. You are at the school and want to go to the beach. A bus comes. The Voice: "It stops here, so get in." Which fact would sink that?

  The bus to the hospital stops here too. Idle: it is a long bus; it is on time; the driver waves.
- **Same idea?** Yes, exactly the same in all. Keep causes out of the cases (wet streets, ill people): there "something else did it" is the better sentence.

### Full laps don't count
- **2a Twenty-three quarter turns** (*Give the order*, Grids). The Plotter gets one card: *quarter turn right*, 23 times. Build what it shows.
```
 b . .        . . .
 b o .   →    . o .
 . . .        b b .
```
  23 is five laps of four and 3 more: one quarter to the left. Without: turning in the head and losing count, or one turn right. Four taps. Needed: yes above about ten turns.
- **2b The picture that never comes back** (*Probe the box*). A button changes the picture.
```
 start  press 1  2  3  4  5  6  7  8  9        press 100 ?
   o        ^    #  *  ^  #  *  ^  #  *
```
  Answer: ^ (triangle). The ring at the start is never seen again: a lap has three pictures and begins at press 1; the 99 presses after the first are 33 full laps. Without: "four pictures, 100 is 25 laps, so the ring". Needed: yes.
- **2c Twenty-one steps** (*Last move*). A track with 21 fields. In turn, move the stone 1, 2 or 3 fields. Who reaches the last field wins; you start. Answer: 1. Then you fill every round up to four. Without: 3, "to get there faster". Needed: yes, and checked: only 1 wins; lost distances are 4, 8, 12, 16, 20.
- **2d Bead forty-eight** (*Sequence*, Strings). `r r b w b r r b w b r r …` Which colour is bead 48? Answer: b; laps of five, 45 are full, the third of the lap. Without: counts along and slips. A gentle first meeting.
- **Everyday, Four on, two off.**
  > Mia works four days, then has two days off, and so on. Today is her first working day. A friend's party is in exactly 30 days. Is Mia free that day?

  No: 30 days are five full rounds, so it is a first working day again.
- **Same idea?** Yes, in the sharp form. In the plan's form ("the pattern repeats") the places share only the word: nobody who sees that beads repeat is helped in a game with stones. The numbers must be too large to count.

### Silence is an answer too
- **13a Who knows?** Cards: green box, blue cross, red cross, blue ring, red ring, green star, red star. A sees the shape, B the colour. A: "I don't know." B: "I don't know." A: "Now I know." Which card? Answer: red star. Each sentence removes cards: 7, 6, 5, 1. Without: green box, the only box; but then A would have known at once.
- **13b Nothing** (*Code breaker*). Three different signs out of A to F.
```
 A B C    nothing right
 A B D    one right sign, wrong place
 C E F    one in the right place, one in the wrong place
```
  Answer: E D F. "Nothing" is the best line: alone it cuts 120 rows to 6, the others to 36 and 18. Without it 12 rows are left. Without the law: "nothing right, bad guess, forget it".
- **13c The lamp that stayed lit** (*Fault finder*): puzzle 9c, asked as "Which lamp clears fuse 1?" Answer: C.
- **Everyday, The damage list.**
  > A courier firm notes what is broken when a bike comes back: handlebars, saddle, rack. Never the front wheel. The Voice: "Front wheels need no better protection." Which fact would sink that?

  With a broken front wheel nobody rides back. (An old story in new clothes.)
- **Same idea?** Yes: "if it were so, I would have seen something else". It is the honest twin of *"If" runs one way* and should come after it.

### The narrowest place sets the pace
- **14a The bridges** (*Routes*). Each bridge bears so many tons.
```
 S ─12─ a ─5─ c ─14─ G       S ─7─ b ─9─ d ─8─ G       a ─6─ d       b ─4─ c
```
  How heavy may the heaviest lorry be, and which way does it take? Answer: 7 tons, S b d G. Without: S a c G, with the two strongest bridges; it bears 5. Needed: yes.
- **14b Two dials** (*Probe the box*). Dials 3 and 5 give 3; 6 and 2 give 2; 3 and 9 give 3; 4 and 4 give 4. Now they stand at 4 and 7. You may turn one a step up. Which? Answer: the first; the second changes nothing. Without: the bigger one. Ten two-dial rules tried, only "the smaller" fits.
- **14c Sandwiches** (*Barter*). One needs 2 slices of bread, 1 of cheese, 3 of tomato. You have 12, 8 and 12. You may fetch three more slices of one kind. Which? Answer: tomato (5 instead of 4). Without: cheese, the smallest number.
- **Everyday, The waffles.**
  > Each waffle needs two minutes mixing, five in the iron, one at the till. There is one of each, and the queue stands at the till. A friend lends you a second mixer, iron or till. Which brings most waffles?

  The iron: 24 an hour instead of 12. The other two change nothing. Without: the till, because the queue is there.
- **Same idea?** Yes: one place limits everything. When the links of a chain are shown as chances, people already lean towards the weakest one (R23: Lewis et al. 2022). So the narrowest place must not simply be the smallest number: hide it behind "how many of it does one need".

### Two stories at once
- **3a Big ones and small ones** (*Sequence*, Figures). Big and full: `T S O` (triangle, square, circle). Small: `e` empty diamond, `s` striped diamond.
```
 T e S O s e T s S O  ?        The next one is small.
```
  Answer: a small empty diamond. The big ones go T S O, the small ones empty, striped. Without: "after square and circle comes the triangle", a small triangle. Needed: yes; as one row nothing repeats (tried up to laps of nine).
- **3b One light, two lighthouses** (*Sequence*, Numbers). A light flashes at 3, 4, 6, 8, 9, 12, 15, 16. When does it flash next? Answer: 18, then 20, 21: one beats every 3, one every 4. Without: gaps 1 2 2 1 3 3 1, a guess. Needed: yes for the third flash. Checked: 3 and 4 are the only two beats that fit.
- **3c The start price** (*Probe the box*). 1 → 5, 2 → 8, 4 → 14. What comes out for 8? Answer: 26: two are always there, three come with each piece. Without: 28, twice as much. Needed: yes.
- **3d Two things broke** (*Fault finder*).
```
 fuse 1 ─ line ─┬─ A dark        fuse 2 ─┬─ D dark
          │     └─ B dark                └─ E lit
          └─ C lit
```
  Smallest cause? Answer: the line and bulb D; no single fault explains all (all sets tried). Without: "fuse 1" or "fuse 2", because one cause is always looked for. Needed: yes.
- **Everyday, Three stars.**
  > 200 people rated a film: 3 stars out of 5 on average. The Voice: "So it's so-so. Nobody will hate it." Which fact would sink that?

  Half gave five stars, half gave one. Idle: it runs two hours; most saw it at the weekend; the director is well known.
- **Same idea?** Yes in 3a, 3b, 3c and the case: something looks odd because two simple things lie on top of each other. 3d is looser, but the step is the same: stop looking for one story. Must not be told: if colours or sizes show the split at once, the law is not needed.

### Out of how many?
- **12a More stripes** (*Objection*, Claims). On screen: 12 circles, 6 of them striped; 4 squares, 3 striped. The Voice: "Circles are striped more often." Does it stand? Answer: no, 6 of 12 against 3 of 4. Without: yes, 6 is more than 3. Needed: yes.
- **12b When does it play rock?** (*Read the rival*).
```
 after your paper      R R R R R R S S S P P P
 after your scissors   R R R R
 after your rock       P S
```
  You want it to play rock next. What do you play now? Answer: scissors, 4 of 4. Without: paper, 6 rocks. Needed: yes.
- **12c The golden bag** (*Evidence*). Ten bags with ten balls each. Nine plain ones hold 2 red balls, the golden one 8. You draw blindly from some bag: red. Plain or golden? Answer: plain, 18 of all 26 red balls are there. Without: golden. Needed: yes.
- **12d Two jugs** (*Mixtures*). 3 scoops in 5 cups, 4 scoops in 8 cups. Which is stronger? Answer: the first. Without: the second.
- **Everyday, The helmets.**
  > 1,000 people cycle in a town, 900 of them with a helmet. Last year 18 people with a helmet were badly hurt and 8 without. The Voice: "Helmets don't help." Does that stand?

  No: 2 in 100 with, 8 in 100 without.
- **Same idea?** Yes: the count means nothing until you know out of how many. The bags are the hardest form of the same step.

### No law: rules about neighbours
- **4a Frost** (*Transform*, Grids). An empty cell with two or more frozen neighbours freezes. Fill the frame (rows and columns 2 to 4).
```
 . . . . .    . . . . .      # . . . #    # . . . #      # . . . #    # # . . #
 . . # . .    . . # # .      # . . . .    # # . . .      . # . . .    # # # . .
 . . . # . →  . . # # #      . # . # . →  # # # # .      # . # . . →  # # # . .
 # . . . #    # . . # #      # . . . .    # # . . .      # . . . .    # . . . .
 # . # . #    # # # # #      . # . . .    # # . . .      # . . . .    # . . . .
```
  Of 1,024 "count the neighbours" rules 16 fit both examples and all agree on the frame. Two taps.
- **4b The news** (*Sequence*, Networks). Links 1-2 2-3 3-4 2-5 5-6 6-7 4-7 7-8 1-9 9-10. Point 1 knows something and tells its neighbours, they tell theirs. Who hears it last? Answer: 8, in step 5. Can be followed with a finger; no idea needed.
- **4c The wall that grows** (*Sequence*, Strings). Above two equal stones lies o, above two different ones x.
```
 row 3    x x o o          new:  x o o x x   What lies on top?
 row 2   x o x x x
 row 1  o x x o x o
```
  Answer: o (rows xoxo, xxx, oo, o).
- **4d Count the neighbours** (*Constraint grids*). A number says how many fields beside it are marked. `. 0 . .` / `0 . . 3` / `. 1 . .` Answer: `. . . #` / `. . # .` / `. . # #`; one solution.
- **Everyday, The tenth car.**
  > Ten cars wait at a red light. After green, every driver starts one and a half seconds after the car in front. Green lasts twelve seconds. Does the tenth car move in time?

  No: it starts after 13.5 or 15 seconds.
- **Same idea?** Easy to see and easy to name: each one looks only at those beside it. But the worlds are alike, there is no wrong answer that the law corrects, and somebody who has it is not better off at the traffic light. So a line could never be tested. Keep it as a family of rules in Grids and Networks.

### No law: something nobody said
- **11a Make 21** (*Unspoken rules*). Three tiles: 6, 3, 6. They make 15. Make 21 with these three. Answer: turn both sixes over: 9, 3, 9. Without: "can't be done".
- **11b They go up** (*Guess my rule*, Numbers). 2 4 6 yes, 10 12 14 yes, 1 2 7 yes. Your idea: they go up. Which test could show that you are wrong: 3 8 9, 20 30 50, 6 4 1, 4 6 9? Answer: 6 4 1. If it passes, "three different numbers" is left. Without: 20 30 50.
- **11c One, two, four** (*Two ways*, Numbers). Build two different next numbers. Answer: 8 (double) and 7 (one more each time).
- **Everyday, One orange.**
  > Two children want the last orange, so they halve it. One squeezes her half and throws the peel away. The other grates the peel and throws the rest away. What should somebody have asked first?

  What do you need it for?
- **Same idea?** Only the slogan. Turning a tile over does not help with going down instead of up, and neither helps with the orange. 11b is move 2, 11c is move 3. For *Who knows?* and *Enough?* I could not write a puzzle that needs this law. Good puzzles, no law.

## 3. The question about a line
**Rule for the four sentences:** the wrong one that sounds good must be *true in two of the three puzzles and false in the third*. The two about looks are true somewhere, so they can't be thrown out unread.

| Law | Three puzzles | Right | Looks | Looks | Sounds good; breaks on |
|---|---|---|---|---|---|
| Something never changes | Leapfrog · Money changer · Nothing stays put | However much moves, one thing can't change. | Things swap places. | It's about three colours. | The number of pieces stays the same. — *Money changer: 4 in, 6 out* |
| One thing decides | Wall that pulls · Same start, other way · Two tempers | First find what decides. Then you know which rule counts. | Everything gets more or fewer. | Something slides. | The rule changes every time. — *Same start: rows 2 and 3 both shrink* |
| A few can fool you | Two wheels, pair 1 · Against whom? · One slip | A few tries can look like anything. Many can't. | Somebody wins. | You choose between two. | The higher share is the wrong one. — *One slip: machine 2 misses most, and it is the changed one* |
| Something else did it | Lamp with a beat · The tea · Usual suspect, turned | Look at what happens without it. | A light goes on. | It takes some time. | The suspect never does anything. — *turned suspect: ring and cube only work together* |

**How it plays.** The three puzzles run side by side. The sentence that is tapped is played on all three and stops where it breaks. When one runs through all three, the line gets its name: three suggestions or the player's own. The third law in the table is the hardest to see, because chance doesn't show in one picture; it needs the hundred replays.

## 4. Ten puzzles, ready to build
Signs: `#` piece, `.` empty. "Idea" is the sentence for the second author. My guess for the middle time in seconds, to be replaced by playtests: T1 70 · T2 40 · T3 45 · T4 45 · T5 40 · T6 40 · T7 55 · T8 50 · T9 55 · T10 45.

### T1 Leapfrog
*Impossible?* · M1 · *Something never changes* · kind 16 · solver
- **Idea.** Swap only across one seat: nobody ever leaves the odd or the even seats.
- **Screen.** Five figures A to E, goal row on top. Small move picture: two figures with exactly one between them change places.
```
 goal    A B C D E
 row 1   B A C D E
 row 2   E D C B A
 row 3   A C B D E
 row 4   C D A B E
```
- **Question.** "Which rows can get home?" Tap them (2 taps). Then: "Why not row 1?" Four small pictures: who sits on seats 1, 3 and 5 · how many already sit right · who sits in the middle · who sits next to B.
- **Answer.** Rows 2 and 4. Who sits on seats 1, 3 and 5.
- **Without the law.** Rows 1 and 3: three figures already sit right. In rows 2 and 4 only one does.
- **Run, right.** Row 2 walks home in four swaps; seats 1, 3 and 5 glow and hold the same three figures all the time. **Wrong.** Row 1 swaps on and on; A only ever sits on 2 or 4, and it stops there.
- **Show me.** 1 *Does it fit everything?* 2 "Follow A in row 1. Which seats can it reach?" 3 One swap played, odd seats glowing.
- **Why.** A swap jumps over one seat, so whoever sits on 1, 3 or 5 stays on 1, 3 or 5.
- **Mind.** Swapping is locked until the choice is set: ten random swaps bring row 2 home in 38 % of tries, so trying would answer the question.
- **Checked.** All 120 orders: 12 get home. All four reasons on every order and move: only the first never changes.
- **Sisters.** 150 sets of four with the same trap; six seats with exactly two between (8 of 720 orders get home).

### T2 The money changer
*Probe the box*, Machines · M1 · *Something never changes* · kind 4 · tester at level 2
- **Idea.** One square is worth two dots; the worth stays, the number of pieces doesn't.
- **Screen.** A box, three runs, one open.
```
 in   # # # o            out   # o o o o o
 in   # #                out   o o o o
 in   # o o o o          out   # # #
 in   # # # # o o        out   # #  and  ?  dots
```
- **Question.** "Two squares come out. How many dots come with them?" Number pad, 1 tap.
- **Answer.** 6.
- **Without the law.** 4, "as many pieces as before". Run 1 refutes it: 4 in, 6 out.
- **Run, right.** Squares break into two dots each; a purse shows 10 on both sides. **Wrong.** "As many as before" plays on run 1 and stops at 4 against 6.
- **Show me.** 1 *Does it fit everything?* 2 "Look at run 2. Only squares go in." 3 One square rolls in, two dots roll out.
- **Why.** A square always turns into two dots or back, so ten dots' worth goes in and ten come out.
- **Checked.** All formulas from squares in, dots in and squares out with whole numbers from −6 to 6: every one that fits says 6.
- **Sisters.** One square = three dots; two squares = three dots. 124 of 400 random draws pass. Level 2: two runs shown, the player feeds the third tray.

### T3 Nothing stays put
*Transform*, Grids · second build · *Something never changes* · kind 3 · solver
- **Idea.** Shape and place change; the number of cells is the only name tag.
- **Screen.** Two pairs in colour (b blue, o orange, g green), then a new before; its after is grey.
```
 before 1        after 1         before 2        after 2         new before      new after (grey)
 b b . . o .     o . . . g .     b . . . o .     . g g . b b     o o o o . .     . 1 . . 3 3
 b b . . o o     o . . . g .     b . . o o o     g g . . b .     . . . . . b     . 1 . . 3 3
 . . . . . .     o . . . . .     b . . . o .     . . . . . .     g . . . b b     . 1 . . . .
 . . . . . .     . . . . . .     . . . g . .     . . . . . .     g . . . . .     . . . . . .
 . g g . . .     . b b b b .     . . g g g .     . o o o o o     g g g . . .     2 2 2 2 2 .
```
- **Question.** "The colours are gone. Who is who?" Chips blue, orange, green in turn; tap a grey piece for each (3 taps).
- **Answer.** Blue 1, orange 3, green 2.
- **Without the law.** By place: blue 3, orange 1. By look: orange was a line, so 1 or 2.
- **Run, right.** The cells of each piece fly over one by one and fill the new piece exactly. **Wrong.** Three blue cells fly into the square; one hole stays open.
- **Show me.** 1 *Does it fit everything?* 2 "Blue before and blue after: not the shape, not the place. What then?" 3 In example 1 the blue cells fly over one by one.
- **Why.** Everything about a piece may change except its size: three cells stay three cells.
- **Checked.** Ten features and the order by place: only the number of cells stays with its colour in both examples.
- **Sisters.** Pieces of 3, 4 and 5 cells: 49 of 2,721 random draws pass, 43 of them with the place trap.

### T4 The wall that pulls
*Transform*, Grids · second build (as order cards in the opening script, section 1) · *One thing decides* · kind 3 · solver
- **Idea.** Everything slides to the wall where the lamp burns.
- **Screen.** One colour. A lamp (*) outside the picture. Only the marked 3 × 3 fields (?) are filled; they start empty.
```
 example 1, lamp right               example 2, lamp below               new, lamp left
 . # . . .        . . . . #          . . . # .        . . . . .            . . # . #        . . . . .
 # . . # .        . . . # #          # . # . .        . . . . .            . # . . .        . . . . .
 . . . . .*   →   . . . . .          . # . . .    →   . . . . .           *. . . # .    →   ? ? ? . .
 . # . # .        . . . # #          . . . . .        . . # . .            # . . . #        ? ? ? . .
 # . . . .        . . . . #          . . # . #        # # # # #            . . # . .        ? ? ? . .
                                         *
```
- **Question.** "Do the same to the new picture." Fill the frame (4 taps).
- **Answer.** `# . .` / `# # .` / `# . .`
- **Without the law.** "Everything falls", like the last example: `. . .` / `. . #` / `# # #`. Or "everything goes right", like the first: empty.
- **Run, right.** The lamp flares, all pieces slide. **Wrong.** "Everything falls" plays on example 1: the wall with the lamp stays empty, stop.
- **Show me.** 1 *Does it fit everything?* 2 "The two examples go different ways. What else is different?" 3 Example 1 again, the lamp blinking.
- **Why.** The lamp decides: everything slides to its wall, right, down or left.
- **Checked.** Against "always one way", fullest and emptiest wall, heavy and light side, taking turns, turns and mirrors: only the lamp is left, and "one wall further each time", which gives the same answer. My first draft let "the emptiest wall" live; the second example was changed for that.
- **Sisters.** Lamp at any wall, new picture always with a wall not shown. Deeper: two lamps, the bigger one counts.

### T5 Same start, other way
*Missing piece*, Figures · M1 · *One thing decides* · kind 1 · solver
- **Idea.** Full figures grow by one, empty ones shrink by one.
- **Screen.** Six rows of two fields. Numbers stand for that many figures in the field, never more than four.
```
 full triangles     3    4
 empty circles      3    2
 empty triangles    4    3
 full squares       1    2
 full diamonds      2    3
 full circles       3    ?
```
- **Question.** "Build the last one." It starts as a copy of the row's first field; plus and minus (1 tap).
- **Answer.** 4 full circles.
- **Without the law.** 2: row 2 also starts with three circles. Row 1 refutes it: three, and it grows.
- **Run, right.** All full rows grow together, all empty ones shrink. **Wrong.** "Three shrinks" plays on row 1 and stops at the second field.
- **Show me.** 1 *Does it fit everything?* 2 "Rows 1 and 2 both start with three. One grows, one shrinks. What is different?" 3 Both rows run, the fill blinking.
- **Why.** The fill decides: full ones grow, empty ones shrink. Shape and number don't matter.
- **Checked.** 31 simple readings (fill, shape, number, every second or third row, any block of rows): two fit all rows, the fill and "rows 2 and 3 are different", and both say 4. The first version had three fields a row and needed five figures, which the world doesn't have; with five rows a fair second reading was left ("every third row grows").
- **Sisters.** About 11 of 1,000 random tables pass all conditions; the look-alike row must say the wrong thing. By guessing one in four.

### T6 The lamp with a beat
*Probe the box*, Machines · M1 · *Something else did it* · kind 4 · tester at level 2
- **Idea.** The lamp lights every third tick, whether you press or not.
- **Screen.** A strip that has run for twelve ticks, then five open ones.
```
 tick      1  2  3  4  5  6  7  8  9 10 11 12 | 13 14 15 16 17
 pressed   .  P  .  .  P  .  .  P  .  .  .  P |  P  .  P  P  .
 lamp      .  *  .  .  *  .  .  *  .  .  *  . |  ?  ?  ?  ?  ?
```
- **Question.** "When does the lamp light next? Tap the ticks." (2 taps)
- **Answer.** 14 and 17.
- **Without the law.** 13, 15, 16: where somebody presses. Ticks 11 and 12 refute it: light without a press, a press without light.
- **Run, right.** The strip runs on, one tone every three ticks. **Wrong.** "Pressing lights it" plays from tick 1 and stops at 11: lit, and nobody pressed.
- **Show me.** 1 *Does it fit everything?* 2 "Look at ticks 11 and 12." 3 The strip runs with the press row hidden.
- **Why.** The lamp keeps its own beat, every third tick. The presses only happened to fall on it.
- **Checked.** 100 rules (pressing, delays, every beat up to seven, mixtures): one is left, one future.
- **Sisters.** Beats of 3 to 5; 1,871 of 3,000 random draws leave one future. Level 2: the strip stops at tick 8, where both ideas fit; the player chooses the next press or none, and is told how many ideas it removed. Turned: pressing really lights it, the beat is an accident of the first ticks.

### T7 Every liar wears a hat
*Truth-tellers* · M1 · *"If" runs one way* · kind 9 · solver
- **Idea.** Every liar wears a hat, but not every hat is a liar.
- **Screen.** Three people; A and C wear hats, B doesn't. Sign: "Every liar here wears a hat." Liars always lie, the others never.
```
 A (hat)       "Exactly one of us lies."
 B             "C lies."
 C (hat)       "Exactly two of us lie."
```
- **Question.** "Who lies? Tap them all." (1 tap)
- **Answer.** Only C.
- **Without the law.** A and C: two hats, and C even says "two". But then C would have told the truth.
- **Run, right.** B gets the stamp *true* first, then C *lies*, then A *true*. **Wrong.** With A and C stamped as liars, C's sentence comes true: stop on C.
- **Show me.** 1 *Does it fit everything?* 2 "Who can't be a liar, whatever they say?" 3 B gets the stamp; B's words are played.
- **Why.** No hat, no liar: so B is honest and C lies. A wears a hat and tells the truth.
- **Checked.** All eight cases: the words alone allow {C} and {A, B}; with the sign only {C}.
- **Sisters.** 50 talks with two hats in which the sign is needed and one hat is honest. Turned: "Liars wear hats, and nobody else does."

### T8 The dead end is not for you
*Last move* · M1 · *Start at the end* · kind 12 · rival
- **Idea.** Don't step next to a dead end: your rival takes it.
- **Screen.** Ten points, twelve arrows; a stone on S.
```
 S → a b c      a → d h      b → d f      c → d e      d → g h      h → i
 e, f, g, i: no arrow leads out
 places (across, down, 0 to 100):  S 50 5 · b 15 25 · a 50 25 · c 85 25 · f 10 55 · d 45 55 · e 90 55 · h 70 75 · g 35 90 · i 90 95
```
- **Question.** "Take turns to move the stone along an arrow. Who can't move loses. You start." Tap a point; the Rival answers; play it out (2 moves).
- **Answer.** a. The Rival goes to d; then g, not h.
- **Without the law.** b or c, "there is a dead end close by". The Rival steps onto it and you are stuck.
- **Run, right.** Dead ends turn red, the points before them green, the point S last. **Wrong.** The Rival's stone slides onto the dead end; you have no arrow.
- **Show me.** 1 *What would settle it?* 2 "Start at the dead ends. Who is lost when the stone lies there?" 3 Dead ends red, b and c green.
- **Why.** From b and c the Rival reaches a dead end at once. From a, whatever the Rival does, you reach the next one.
- **Checked.** Full search: a is the only winning first step. By luck 1 in 6.
- **Sisters.** 982 of 60,000 random maps of this size. One pair of arrows crosses in this layout.

### T9 Fall first, or clear first?
*Give the order*, Grids · M1 · *Order matters* · kind 20 · programmer
- **Idea.** Fall, then take red away: the holes show what came first.
- **Screen.** One pair (r red, b blue, g green), eight cards, one new picture for the Plotter.
```
 before      after        new        cards:  [everything slides to ▢]  [▢ goes away]
 b . . r     . . . .      . b . g            [quarter turn right]  [half turn]
 r . b .     b . . .      r . r .            [left and right swap]  [top and bottom swap]
 . b r .     . b b .      . r . b            [the top row goes away]  [the left column goes away]
 g r . b     g . . b      b . g r
```
- **Question.** "Tell the Plotter what was done." Place cards in order and fill their blanks (4 taps); it runs them on the new picture.
- **Answer.** Everything slides to the bottom, red goes away.
- **Without the law.** The same two cards the other way round. That leaves no holes.
- **Run, right.** The new picture falls, red leaves, the holes stay. **Wrong.** Red goes, everything drops, and the picture has no holes where the after has some: the first such field blinks.
- **Show me.** 1 *Does it fit everything?* 2 "Some pieces hang over a hole. When can a hole appear?" 3 *Everything slides to the bottom* runs once, red still there.
- **Why.** Things fell while red was still there. Red left later, so its places stayed empty.
- **Checked.** With these eight cards no single card and one order of two fits. Six orders of three fit as well; one of them gives another new picture ("That fits too. A simpler rule gives something else."). On the new picture the other order gives something else.
- **Sisters.** Turn and fall; copy and recolour. Turned: two recolourings that don't touch each other; both orders count.

### T10 Two wheels, and the pair turned round
*Evidence* · M2 · *A few can fool you* · kind 13 · solver
- **Idea.** Three wins in three tries say less than sixty-five in a hundred.
- **Screen.** Sign: "Lucky wheels win 7 times in 10, plain ones 5 times. There are as many of each." Two pairs; dots show wins (full) and misses (empty), the hundred as a 10 × 10 field.
```
 pair 1   A  ● ● ●            3 of 3       B  [10 × 10]   65 of 100
 pair 2   C  ● ● ● ○          3 of 4       D  [10 × 10]   48 of 100
```
- **Question.** "Tap the wheel in each pair that you would bet on." (2 taps, luck 1 in 4)
- **Answer.** B and C.
- **Without the law.** A and C: the higher share. With the cheap version, "always the hundred": B and D. Each gets one wrong.
- **Run.** A hundred wheels that began just like each one are opened: 73 of the A kind are lucky, 98 of B, 62 of C, none of D.
- **Show me.** 1 *What else fits?* 2 "How often does a plain wheel win three times running?" 3 Eight plain wheels start; one of them wins three in a row.
- **Why.** A plain wheel wins three in a row once in eight tries. It almost never wins 65 of 100.
- **Checked.** Exact chances: 73, 98, 62 and 0 %. A plain wheel reaches 65 or more with 0.2 %.
- **Sisters.** Small samples of 3 to 6 against 100 tries: in 102 of 169 pairs the smaller share is the surer one.

**Close behind:** 7d, 2b, 9b, 13a, 14a, 5c.

## 5. Ideas per law before they repeat
P = written and checked above. The rest are ideas only. An idea counts when it needs the law, has a wrong door and looks different.

1. **Something never changes, 12.** P seats · P worth · P cells · P links · P equal rows · coins turned two at a time · three colours that meet and change · planks on a board with two corners missing · turning three neighbours round · pouring between a 4 and a 6 litre jug · each match removes one player, so 37 players need 36 · a walk over every bridge once.
2. **One thing decides, 14.** P lamp · P fill · P even or odd · P who won · P where bought · odd shape gives its colour · the biggest piece keeps its place · a marked field says which row repeats · dots in the corner say how many turns · the first sign says from which end to read · a main switch that reverses the others · the step size stands in the figure before · ring on the machine and all others work the other way round · weekday or weekend price.
3. **A few can fool you, 8.** P wheels · P slip · P rival · P run of six · P cafés · small towns at both ends of a list · best of twenty after the first round · 1 error in 5 or 12 in 100.
4. **Something else did it, 10.** P beat · P suspect · P line · P tea · P hidden group · P lamp and bell · P planner · better after the worst game · the rule that changes every fifth round · which way round: big fires bring many engines.
5. **Order matters, 9.** P fall and clear · P cards on the box · P three stops · P voucher · turn and mirror · swap and copy in a row · which colour was painted last · fold, then cut · order that makes no difference.
6. **Start at the end, 11.** P dead end · P gate · P undo · P lamp · P film · which tile was laid last · which crate goes last · from the bell back to the switch · what went into the box · how was the paper folded · a game lost five moves before its end.
7. **"If" runs one way, 9.** P hats · P wires · P whom to check · P sign at the door · P bus · a chain of three ifs · the lamp that is off tells most · which clue turned round would settle it · a sign that runs both ways.
8. **Full laps don't count, 10.** P turns · P button · P track · P beads · P shifts · three rights make a left · arrow and colour with different laps · when do both lamps light again · a shuffle that is back after three · the clock in 50 hours.
9. **Silence, 9.** P who knows · P nothing right · P lit lamp · P damage list · two things on the machine and nothing happens · three hats and nobody speaks up · the doorbell that didn't ring · the win the rival didn't take · nobody bought a return ticket.
10. **Narrowest place, 9.** P bridges · P dials · P sandwiches · P waffles · a rope of three strengths · after widening one place the next one limits · pipes in a row and side by side · the group walks as fast as the slowest · a clue chain is as sure as its weakest link.
11. **Two stories, 9.** P big and small · P lighthouses · P start price · P two faults · P film · two wallpapers on top of each other · a row that runs from both ends · two rivals who take turns · weekday and weekend in one average.
12. **Out of how many, 8.** P stripes · P rock · P bags · P jugs · P helmets · the alarm that is usually false · most accidents near home · two jugs poured together.

Together 118. With one law puzzle per round, and each idea retired after three first-time solutions, that lasts twelve weeks at any dose. All ideas need the checks of section 6 before they count.

## 6. For whoever writes law puzzles
1. **Write the wrong door first.** What does somebody answer who has never heard of the law? If that answer is right, or silly, it is not a law puzzle. Something on the screen must refute it. By guessing, at most one in four: ask for two taps, a number or a small build, never yes or no.
2. **Turn one in three.** Ask what a lazy player will have learned after three puzzles ("more tries wins", "the suspect never did it") and build one where that fails.
3. **Let the program look for the second reading, and keep the law out of the words.** Six of the 55 drafts were broken and looked fine. Place names, instructions and hints must not contain the law's sentence.
