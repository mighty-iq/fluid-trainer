# PLAN v4 — fluid-reasoning trainer (working name: Isoline; the owner chooses the name)

Status: phase 1, at the plan gate. 22 December 2026, UTC. Written after the final review: 18 reviewers took v3.4 apart from 18 sides, then five fresh ones attacked the first draft of this text and a sixth compared the final files with each other. What each found and what was decided: `docs/research/R22-final-review.md`. All of them are AI agents of one model family; no person has played anything yet. This text replaces every earlier version. The older ones are archived outside the repository.

It belongs together with these files. Where they disagree, that is a bug.
- `CATALOGUE.md` — every place, puzzle type, law, visitor and held-out item. Generated from data; all counts below come from there.
- `CONTRACTS.md` — what a builder needs before the first line of code.
- `LAW-PUZZLES.md` — 55 checked puzzles and 14 everyday cases for the twelve laws, ten of them ready to build.
- `params.json` — the numbers the app uses. `tools/sims/season_check.py` plays them for 300 rounds and fails when a rule can't hold; `tools/sims/measure_check.py` does the same for section 9. Their last output is in `docs/dev/receipts/`.
- `docs/research/` — notes. R numbers point there; F and V numbers are the reviews, their sources are in R23.

---

## 1. The idea

**A country full of puzzles. Every place on the map thinks differently. When one thought opens puzzles in places that look nothing alike, a line runs through them, and it carries the name you gave it.**

- **Three questions** work everywhere: *Does it fit everything? What would settle it? What else fits?*
- **Twelve thoughts** hide in the puzzles, such as *Something never changes* or *A few can fool you*. Nobody tells you one. The map joins two unlike places with a dotted line: "Something links these two. Find the third." You find it, name the line, and from then on you spot it where you don't expect it.
- **One map** shows the three things this trainer is for: *territory* (how many kinds of thinking you have met), *depth* (how hard the puzzles are that you solve alone) and *lines* (where you recognised the same thought in an unlike place).

A line on a map that joins places of equal value is called an isoline. Hence the working name.

**What is new here**, as far as our notes go (R4, F11):
1. The game rewards recognising one thought in unlike places. The trainers we looked at mostly reward repeating.
2. The player changes sides: solves, tests, teaches a machine, gives orders to a machine, attacks a claim, plans, outthinks a rival.
3. An answer is a rule that runs. When it is wrong, it runs until it breaks, and the player sees where.
4. Some puzzles are never trained. So the app can say how far practice carried to new puzzles of a practised kind, and set a ceiling for completely new ones.

**The ambition** is that reasoning itself gets better, and everything is built as if that is possible. The evidence so far is thin. In the larger studies that compared solo training with another activity, reasoning that wasn't practised moved by next to nothing (R1, R9); a few small studies report more, and we found no independent repeat. The reviewers guessed the chance of a clear far effect at about one in ten. What did help people on new material was being taught a few things and using them again on different material; they got better at those things (F01). This design teaches three questions and twelve thoughts and checks whether players use them without being asked. We found no study that tried that.

## 2. What was asked for, and where it is

| Goal | Verdict | Where |
|---|---|---|
| So much variety that no format can be trained | **Kept, and made real.** What counts is different thinking, not different pictures: 60 puzzle types in 22 kinds of thinking and 7 roles. An idea stops coming on its own after three first-time solutions | §6 |
| Variety as the engine of far transfer | **Kept as a bet, joined by a stronger one.** Variety alone may be exposure (F01, V3: 20 memory tasks gave at best a weak gain over a quiz group). Here every kind practises the same three questions, and the same twelve thoughts run through unlike places | §4, §5 |
| Mixing the exercises | **Kept, with a limit.** Mixing helps most with things that are easily confused and can hurt elsewhere (R2). Rounds mix unlike kinds for variety; at most two types of one kind are active at the same time | §7 |
| Good progression | **Kept.** Several ways to play on one record, every step on a visible scale, a stated change when someone is stuck | §3.5, §7, §8 |
| Very comfortable | **Kept.** Rounds of five minutes, stop anywhere, one screen pattern, at most one extra question per puzzle | §3, §12 |
| Real fun | **Kept, and moved to the first build** | §3, §10, §14 |
| No size limit; language models inside | **Kept, narrower than allowed.** Nothing is left out for size. Models write and attack rules, cases and texts before release. In the app, players can have any chatbot invent a puzzle world, and our engine checks it. A chat coach is not built; reasons in §11 | §11 |
| Raise fluid reasoning, fast | **Kept as the aim; the wording stays exact.** The gauges show from the first day what a player can do; in the first days that is the app finding their level, not a gain. New puzzles of practised kinds are compared in week 5, 10 or 20 at 24, 12 or 6 rounds a week, and one person's gain shows only if it is large (§9.6). No IQ-like numbers | §9 |
| Go beyond every trainer we know | **Kept.** Nobody's code, texts or items are reused | §1, §17 |

Defaults chosen where nothing was specified: teens and adults, mixed levels, phone first, English in short sentences, no clock, no account, all data on the device. Sound is on, with the speaker button on the first screen.

## 3. What a player meets

### 3.1 The first ten minutes
1. **Welcome** (the Chimera pop-up, full version): one sentence on what this is, one honest sentence (§17), *Start*, and small below it *I have saved progress*.
2. **The Sorter.** The player knows a rule, the Sorter doesn't. The app shows it one card. The Sorter says what it believes, aloud and wrong: "Small ones go in. I'm sure." The player shows the next card. Then one tray alone.
3. **The Plotter.** The examples move once. Tap an order card and the picture changes; *Run it* plays the cards on the examples. One puzzle is shown, one is solved alone: everything slides to the wall where the lamp burns.
4. **The map** with two lit places. *On* starts the first round: an easy table with a gap, the everyday bet about two recipes, a machine whose lamp decides what it does, a good end.
5. **The card** brings the first dotted line: "Something links these two. Find the third." Below it the next puzzle, its examples already moving, its answer empty.
6. That puzzle opens round 2 and is the third place. The three puzzles play side by side, the player says what they have in common and gives the line its name.
7. After *Enough for now*: today's Daily Machine, and one very hard puzzle, the wall.

About four minutes to the map, nine to the first dotted line, twelve to the first name (season check, middle speed). A second line (*Order matters*) is prepared the same way in rounds 6 to 8 and gets its name in round 10 or 11. The puzzles of these two lines are easy ones that show the thought openly, and they are the same for everybody. From the end of round 2 on difficulty follows the player: who gets everything right meets clearly harder puzzles from round 3 on, a miss makes the next ones easier, and two in a row bring a sure one. Who arrives by a link plays that puzzle first and then starts with the Sorter like everybody else, because the Plotter's puzzle is one of the three places of the first line. No test, no study, no install offer in the first visit.

### 3.2 A round
Everything is made of **rounds of about five minutes**: three or four puzzles, often one everyday case. The scheduler fills a round by seconds, not by a count.

| Place | What | Right first time, aimed at |
|---|---|---|
| First | A sure one, often a sister of one that beat you, sometimes a kind you have never seen | 90 % (new: 85 %) |
| Second | A lesson, the question about a line, the third place of a dotted line, two sealed puzzles, a new kind, or what you have practised least | 75 % |
| Case | One a round, at most two a day. In rounds 1 to 8 only the three cases of the opening script come, and they always come | — |
| Peak | As many as there is time for. If there is time for none, the second place gives the hard one, whenever nothing else is due there | 60 % |
| Last | A good end | 85 % |

The shape of a round is planned when it starts, with the middle times of the types and this player's own speed, so the row of dots stays as it is. Everybody gets a hard puzzle in at least two rounds of five, slow readers too. **The card** ends every round: one sentence about this round, the next puzzle with its examples already moving, and two buttons of the same size, *On* and *Enough for now*. *Harder* and *Easier* stand below. If the map has nothing new, the sentence names a moment of this round ("You won two back"). Whatever stands on the card is the first thing on screen next time; nothing comes before it. After four rounds in a row the app says once that this is a good place to stop.

Under *You* a player can set a weekly goal of 6, 12 or 24 rounds. The app shows the time it means at this player's pace. It starts afresh every week, and nothing happens when it is missed.

### 3.3 The run
The best second of a puzzle is the one after the answer. So the answer *does* something:
- **Right:** the examples and the player's piece move together, one sound. The picture stays until the player taps *On*.
- **Wrong:** the player's own rule plays and stops where it breaks. Nothing is explained yet. The player tries again from the same answer.
- **Wrong twice:** the right rule plays slowly, with one sentence of at most 25 words. A sister puzzle goes on the **Rematch** shelf.
- If no rule gives this answer, it shakes: "One thing about it doesn't fit." If the rule fits everything but is heavier than ours: "That fits too. A simpler rule gives something else." If only one other answer is left, there is no second try.

What plays in each of the 38 places stands in the catalogue. Only the first try counts for depth. *Skip* is always there and moves no gauge. Before a first try it asks one thing: *Too easy, Too hard, Not now*. *Too hard* counts like help, *Too easy* a little like a right answer, *Not now* not at all, unless it becomes a habit (§8). Nothing that was skipped goes on the shelf. At the third *Not now* to the same type the app asks: "Fewer of these?" After "Keep them" it doesn't ask about this type again for 60 rounds. A type the player wants fewer of comes by lot only, and rests twice as soon. *You* shows it, with the way back.

### 3.4 The map
Nine regions, each named by a question: *What comes next? What was done to it? What is the rule? What must be true? What made it happen? How much, how sure? What is the best move? What did I assume?* and *Real life*. The first eight hold 38 places, Real life holds twelve everyday settings.
- A place **lights up** when a puzzle there is solved without help.
- Each place has a **depth gauge** that names what its marks mean: "two rules at once", "looks that mislead". It rises after a right first try. A miss leaves it; three misses in the last five move it down one mark. The deepest mark held (four of the last five first tries at that level, on two days) stays drawn for good.
- **Lines** (4.2) are shown one at a time: tap a name to see its stops.
- Fog shows that there is more, never how much is missing.

### 3.5 Ways to play (one record)
**Play** opens on the open puzzle with *On* below it. Under that, one row: Daily Machine, Climb, Rematch. The map is the menu for the rest.

| Way | For | How |
|---|---|---|
| **On** | The default: rounds as above | the main button |
| **Stay here** | One place for as long as you like | tap a place on the map |
| **New land** | Something you have never seen | tap the fog |
| **Climb** | How far do you get? The same ladder for everyone, new every Monday: fifteen puzzles from at least seven kinds, the last ones beyond almost everybody. It ends at the second miss and gives a card: "Climb 7 · 11 of 15 · stopped by Last move". Never measured | Play |
| **Easier, Harder** | A start, a break, a bad day; or boredom | the card and the pause screen, until changed |

The app says in one line when each fits. The rules on mixing don't apply to *Stay here* and *Climb*. When a player has met every idea a place has near their height, the app says so: they come back with new pictures. It says it again only after new ideas have come and gone.

### 3.6 Things that wait, things to share
- **The open puzzle** and the **wall** (the very hard one from the first day). The wall never plays its solution. When three of the last four sisters were solved first time, both dates are shown.
- **Daily Machine.** Three hidden machines for everyone per UTC day; nearly everyone should crack the first, about one in ten the third. The card shows one row per stage, one sign per test: tall for a test that ruled out much, flat for one that told you nothing, a cross for a wrong call.
- **Send this puzzle.** Any practice puzzle has a link that opens exactly that puzzle. Afterwards: "Solved, second try. *Send back*."
- **Hide a machine.** Build one for a friend; the engine says whether it can be cracked and in how many tests.
- **Openings.** On the first of every month, for everyone: a new puzzle type, six ideas, eight cases, one question to argue about. After the twelfth month old ideas and cases return with new pictures, numbers and names.

### 3.7 Words
Three tabs: **Play, Map, You**. The words a player has to learn: *round, place, depth, line, rematch, visitor, daily machine*. "Law", "move" and "wrong door" are words for builders. Nothing a player reads says attribute, relation, invariant, hypothesis, covariation, calibration or bank.

**A small cast** instead of lectures, about twelve sentences each: the **Sorter** ("You never showed me a big one."), the **Plotter** (does exactly what it is told), the **Rival** ("I always take three."), the **Voice** (very sure, sometimes wrong, sometimes right: "See?"), the **Visitor** (met once).

## 4. What is learned

### 4.1 Three moves

| Move | What many people do untaught | Where the app makes that fail | How we see it |
|---|---|---|---|
| **Does it fit everything?** Work out your own answer, then hold it against every example, clue and fact | Take the first idea that fits one example | Puzzles whose first example suggests a rule that a later one refutes | Share of wrong answers that something visible already refutes |
| **What would settle it?** Look for the test that tells two ideas apart; change one thing; try to break it | Test what they already believe | Tests that look useful and tell nothing | How many ideas the chosen test removed, next to the best test |
| **What else fits?** Look for a second reading before you call it settled | Stop at the first explanation | Puzzles and cases in which two readings fit, or in which nothing can be known yet | Answers given as settled when they were not |

They are questions, not buttons. A button that checks for you would do the thinking.

**Two homes.** Each move is met in puzzles and in everyday cases and is called the same in both.

**Four steps, each move for itself**
1. *Shown*, at most 90 seconds, after rounds 3, 8 and 14: the Voice solves a puzzle in front of you, fast, sure and wrong. Tap where it breaks. Then one of your own, aimed at 60 %. Everybody gets all three lessons: two puzzles that were to spare those who can do it already let about a third of all players off by luck, whether they check or not.
2. *Cued*: the question appears before the answer, in four puzzles.
3. *Asked after*: "What decided it?" in four more. The player taps an example, a clue or a test.
4. *Silent*: nothing. Now it is measured, in at least one puzzle out of six (*What else fits?*: one out of ten).

**When a question is the player's own.** A "chance" is a puzzle in which the untaught habit gives a different answer, the *quick* one. Most puzzles are solved with or without checking, so being right says little; what tells is how often the answer was the quick one. Two counts have to hold, with the last cue at least 14 days back and the last *Show me* that named the question before a first try four days: at most two quick answers in the last 20 silent chances, and at most two among the last ten misses. The second one is for people who never check but play easy puzzles: they seldom give the quick answer, yet most of their misses are quick ones. Both are looked at after every fifth chance only, because luck adds up when one looks after each. With made-up players of three models, sixty in every cell: of those who never check, who check half the time or who never check a first idea, at most 7 % are told that a question is theirs by round 144, at any pace; of those who always check at least 85 %. The price is time: the first question becomes theirs after about 3, 5 or 10 weeks at 24, 12 or 6 rounds a week, the second after 5, 10 or 19, because ten misses have to come together first. With the fewest chances the app promises it would take about twice as long.

**Back again.** Eight of the last 20 silent chances got the quick answer: the question goes back to *asked after*, at most once in 30 chances. (It was three of the last four misses. That happened to every careful player sooner or later, because a third of their misses are the quick answer by luck.) After 30 days the ten misses since then are looked at once more; six quick ones among them, and the question stands under the puzzles again. *You* then shows its counts until it is earned anew. *What else fits?* gets counts only, because too few puzzles have its trap.

A trap is worth counting only if at least 60 % of untaught players fall for it. That can be checked in pool files; until then the traps are ones with a known pull.

### 4.2 Twelve laws, met as lines
For builders a **law** is one thought that is the key to puzzles in unlike places. For players it is a line. The list with homes stands in the catalogue §1.

**What makes a law puzzle.** It has a *wrong door*: the answer people give without the law is tempting, wrong, and refuted by something on the screen; by luck it is avoided at most one time in four. A puzzle without a wrong door carries no law; the only exceptions are the easy ones of the first two lines (§3.1). In one law puzzle of three the cheap version of the law fails ("more tries wins", "the suspect never did it"). Place names, questions and hints never contain the law. At most one law puzzle a round, the least-met law first; an everyday case doesn't use up that one.

**How a line grows**
1. **Dotted.** Two places from different regions with the same law have been met, at most one of them in Real life, and a third place can come: a puzzle place within reach of this player's height, or an everyday case if neither of the two is one. Then the card joins them. Whoever stands at height 2 isn't promised a place that shows the thought from height 5 on. A line that waits all the same (the level fell, *Without sight* was switched on) says that its third place is out of reach. The third place follows, mostly within four rounds, nine times in ten within eight.
2. **Named.** The three puzzles play side by side: *What do they have in common?* Four short sentences. The one you tap is played on all three and stops where it breaks. When one runs through all three, you give the line a name, in any language: three suggestions or your own. Nobody grades the wording.
3. **Stops.** When a named line ran through a puzzle in a new place, the card shows this round's puzzles as small pictures: "One of your lines ran through this round. Where?" Right: a new stop, and both puzzles play side by side, with your own words below. Solved first time, the stop is filled; second time, a ring. Not noticed: the app shows where it was, no stop. The question comes at most once a round, never after a hard one, and now and then when no line was there ("None of them").
4. **Yours.** Six stops, the three places that made the line included; of the last four chances at least three noticed and two solved first time; one noticed stop in Real life; the last at least 14 days after naming.

The app never writes a law's name before the player has named the line. In the season check, players who never see a law get 0.2 lines of their own in twelve weeks at 24 rounds a week, players who have them all get 11. Under the first draft's rule both had got the same.

**Evidence.** Two of the twelve (*A few can fool you*, *Something else did it*) carry everyday ideas that lessons have moved in studies (R9, R12, V3). The evidence behind *"If" runs one way*, *Out of how many?* and *Start at the end* is thin. The rest is our own choice.

### 4.3 Real life
Three forms of everyday case:
- **Bet** (40 %): decide, then watch the made-up world play out a hundred times. One sentence why. In one Bet of three the first impulse is right.
- **Objection** (40 %): the Voice makes a claim and there are four facts. Tap the one that would sink it, or let it stand. One claim in three stands.
- **Settle it** (20 %): two explanations; pick the check that tells them apart.

The question comes first; nothing says that a law is at work; the story stays on screen. At most 45 words, plain names, no brands, no real people. The line's name appears only if the player has already given it one. **Aimed at:** telling whether something worked, reading a claim with numbers in it, finding a fault, planning back from a deadline, noticing what one has assumed.

**Numbers.** 20 cases in the first playable, 80 in the second build, 240 at release, 8 more every month. At 24 rounds a week a player meets 143 in twelve weeks, at 12 rounds 93. From round 84 on every sixth case plays in a setting that is never used for training.

### 4.4 Help
Three things are kept apart: what the screen shows, whether help was used, and what counts.
- *Show me* has three steps: which of the three questions fits here, where to look, the rule played once. A solution with help lights nothing and moves no gauge; a sister puzzle comes back later without help. A miss with help still counts as a miss, so nobody gets stuck on a level that is too high.
- Choosing from options is the exception: one *Missing piece* in four, and the last step of *Guess my rule*, *Two ways* and *Objection*. In *Missing piece* the options stay closed until the player taps for them; after eight clean ones they are open as usual.

## 5. Why it could carry over

No theory of transfer has won, so the design spreads its bets. Every place carries tags. "New" means we found no test of it in a trainer. What each study did, with links and how much of it was read, is in R23.

| Code | Bet | What supports it, and its limits | Our check |
|---|---|---|---|
| **M** | **Three moves, used unasked in unlike places** (new as a set) | Lessons in finding rules: d = .52 on intelligence tests close to the lessons, 74 experiments; children only, mostly against no lessons, about half by the programme's author (R1, R7). Controlling variables: g = .61, science content, 87 % tested within a day (R9). Against it: 188 and 97 students learned a logic rule in 15 minutes; a hint to use it, recalling it or a sheet with the rules made no difference on new kinds of problem (V3: van Peppen et al. 2022). Scores there rose in every group, but nobody went untaught, so nobody can say why | The habit's mistakes in silent puzzles and in visitors |
| **S** | **Build before you look** | 250 students, drawn by lot: told and made to solve before seeing the options, those with small working memory got about 12 instead of 9 of 18 matrix problems right, those with large working memory 13 instead of 12; in that same test only (R13b) | None of its own: almost nothing here has options |
| **T** | **Choose the test that settles it, with feedback on the test** | In an online planning game, feedback on *how* people planned beat feedback on the moves they chose and held for a day; in another kind of task it was still there against no feedback, but small (d = .18), and not reliable against feedback on moves (R9: Callaway et al. 2022). That was planning, not testing ideas | Worth of the first ten tests against the last ten |
| **R** | **Change sides: teach, order, object** (new) | Learning to program: g = .47 on tests of other skills in 102 studies, fewer than half with random groups; against groups taught something else .15 when results are counted and .59 when studies are, with no reliable difference (V3: Scherer et al. 2019). Pupils who had to invent a measure before being told one got 54 % of the points for using the same idea in an unrelated topic, against 23 %; both groups were taught (V3: Schwartz et al. 2011). Pupils who taught a software agent linked the ideas of a later text better; two classes, 58 pupils, known from a conference abstract (V3: Chin et al. 2010). None of these was a puzzle trainer | False claims let through, first ten against last ten |
| **C** | **Compare unlike cases, then name what is the same** | Two cases compared: 48 % used the idea in a new one, against 19 % after reading them apart (R12). With three examples, pointed questions and a new task worded to point at the shared idea, 64–83 % a week later; 23 people, no control group (R18). For adolescents one meta-analysis has only four tests, too few to tell (R2). So the step does something instead of asking something | First tries on law puzzles in new places; share of lines noticed, against chance |
| **V** | **Many kinds, few repeats** (new for reasoning puzzles) | Variation often slows learning and often helps generalisation inside one skill (R2). Mixed: 20 memory tasks of 15 minutes each beat one practised task on other kinds of memory test; against a quiz group the evidence was weak there and pointed to no gain elsewhere; no reasoning test (V3: Ritakallio et al. 2022, 188 adults) | First tries at new kinds, early against late |
| **G** | **Many links and steps at once** | Children of 7 to 9 who played planning and relation games gained far more on a reasoning test than children who played speed games; 17 and 11 children, drawn by lot (R12). In one set of 32 matrix problems the number of rules explains more than half of the differences in error rates, with the errors of 12 students (R12); in another, misleading looks mattered more (R13a). Neither says anything about training | None of its own yet: it takes more never-practised puzzles than the app deals |
| **X** | **Drop what you took for granted** (a long shot) | One round of match puzzles made the next round of the same four types easy (66 → 96 % solved); other kinds weren't tested. Training on one kind of insight puzzle mostly didn't help with other kinds. In one small experiment, about ten people a group, instruction helped when a person spoke it and not when it was read (R18) | Only a little: the kept-back ideas of *Unspoken rules*, met once |
| **E** | **Everyday laws from many settings** | Fifteen minutes on one statistical idea still helped two weeks later on questions from another field, 0.44 SD above untrained students (R12, V3: Fong & Nisbett 1991, 231 students). Ten school lessons on judging health claims still showed a year later, 51 against 39 % right on the taught ideas (V3: Chesire et al. 2024, 244 schools; the other half had no lessons) | Known thoughts in the four settings kept back |

Left out on purpose: training memory span or attention by itself. Against active controls it moved untrained reasoning by about 0.05 SD (R1). Ideas also carry tags for the demands they make (hold, update, switch, resist, juggle goals); these are logged, not used to steer practice, because the app would name the wrong demand for about half of the players (R6, R20). The themes of other community tools were used as a checklist; nothing was taken from them.

**What went wrong elsewhere, or can, and what is done here**

| What | Here |
|---|---|
| Large gains on the practised puzzles, next to nothing on untrained tests: on a reasoning test the group with reasoning puzzles gained 0.17 SD more than a quiz group, a group that trained memory, attention and maths 0.22 more than the quiz group, and more sessions didn't help (R9, V3: Owen et al. 2010; 4,678 of 11,430 people played the reasoning puzzles, two of which resemble ours) | Moves are taught and counted only when unasked; the map rewards recognising, not repeating |
| In one school, an AI chat raised practice scores; in the exam straight afterwards, without it, scores fell with the plain chat and stood still with the guarded one (R13b: Bastani et al. 2025) | Help moves nothing; sister puzzles return without it |
| Options can give the answer away: programs that saw only the options solved 72 to 94 % of a published puzzle set (R3) | 45 of 60 types are answered by building or acting; option sets are tested against players who see only the options |
| Players could learn the generator: in our own test, a table kept from 200 solved puzzles had every step of a new one among its first five guesses 62 % of the time (F06) | Written ideas, few meetings each; two depth dials that force reading the puzzle; "method players" in the tests |
| Being tested again raises scores, by about a quarter of an SD with new puzzles (R3) | Visitors are met once. In the draw both sides are tested on the same days; only the opened kinds have been seen before, so part of a gain there is knowing the kind |
| Comparing with people who do nothing made effects look larger (R1) | The draw supports claims about a kind only. A claim about reasoning in general needs an active control group (§9.5) |
| In one course the pull of a game layer dipped from week 4 and partly came back (R4: groups not random, abstract only) | What keeps opening is content: new kinds, monthly openings, puzzles from others |

## 6. Puzzles

### 6.1 Units
**Region** (a question) › **place** (38) › **puzzle type** (place in a world, 60) › **idea** (one sentence that says what there is to find). 53 types are open at release, twelve more open month by month: 7 of them are named; the first release carries only those that are finished by then (the owner, 25 December). Six worlds: Figures and Numbers (states are features), Grids, Strings, Machines and Networks (states are data, rules are small programs), plus everyday situations. A seventh, Drawing, belongs to one type, the Plotter's pen.

**One hill, several worlds.** *Keep it going* is one hill on the map, whether it is played with numbers or with beads. Each world is a type with its own file, ideas, controls and record: its own height, marks and light. The hill shows the best of them, its sheet lists the ones this player has met, each with *Play here*. For a line and for the count of places they are one place. A type whose top can't be filled well ends below height 12 and is never dealt above that.

**Variety is counted in kinds of thinking and in roles.** 22 kinds: two types are of the same kind if one method solves both without changing a step. Seven roles. In any four rounds a player gets at least three roles and at most three puzzles of one kind (sealed ones not counted); in any twelve rounds at most 60 % are plain solving (48–49 % in the season check).

### 6.2 What makes a puzzle good
Of 1,500 grid puzzles from our first generator that our solver passed, only 1 in 18 passed four simple tests: steps that work on each other, more than one example needed, few taps, fits a phone (F06). So:
- **Written ideas, not random mixtures.** Example: "everything slides to the wall where the lamp burns." At least 360 trained ideas at release and 40 held back: 60 in Grids, 40 in Figures, 20 in each of the four other worlds, 8 in each of the 24 places with their own engine (12 in *Impossible?*, 16 in *Unspoken rules*). 118 ideas for law puzzles exist; 48 of them are written out as puzzles and 11 as cases, checked by program (`LAW-PUZZLES.md`). Six more every month.
- **Two depth dials next to the number of rules.** *False scent*: how many examples the simplest wrong reading survives. *Dependence*: rules side by side, rules whose order matters, or one thing that decides what another does. From level 5 on at least half of the puzzles have one of them. "Repeat the last change" may solve at most 40 % from level 4 on. Of every four puzzles in a place, one gets its level from the number of rules, one from false scent, one from dependence, and the fourth from the dial this player is weakest on.
- **Things that only make a puzzle longer** are used with care: rule count up to three; harder-to-see arrangements in at most a third of the figure puzzles; remembering hidden parts only if the player switches it on.
- **Puzzles don't lie about the world.** One clue puzzle in three has a clue too many; in one of six the right answer is "can't be known".
- **Taste gate.** Someone who did not build a type looks at 24 random puzzles: at least 8 surprises, at most 6 dull, none broken.
- **Fun gate.** Fun below 3 of 5 or clarity below 4 of 5, rated by the owner or by beta players: one rework, then out.

### 6.3 One intended answer
The answer is the one the **simplest rule that fits** gives. The app says so in one sentence. For every puzzle:
1. A second program, written from the player's sentence alone, solves it.
2. It is run against a list of **rival rules**. A fair rival with another answer means: one more example, or both answers count.
3. Rules are checked on turned, mirrored and recoloured pictures, so that nothing hangs on something the sentence leaves open.
4. Planted mistakes (200 per place) must be found, at least 99 %.

Six of the 55 law puzzles written for the review were broken and looked fine to their author. After a miss there is a quiet button in *Missing piece*, *Transform*, *Do the same* and *Probe the box*, **"My rule fits too"**: it puts the level back and keeps the puzzle for review. Twice in 20 puzzles that is free; every further time it counts like a puzzle solved with help, and the sheet says so before. Elsewhere the same spot says "Something is wrong here". Texts say "checked by a second program", never "proven".

### 6.4 Limits set in the generators
Grids are at most 6 × 6; in *Transform* a marked frame of 3 × 3 cells is drawn (4 × 4 on high levels), and the frame stands enlarged under the puzzle with fields of 44 px. At most three example pairs. Logic tables at most 4 × 3 on phones. Where a figure, a row or a frame is built, the shortest way to enter an answer takes at most four touches for one rule, six for two, eight for three; places played by moves have their own limit.

### 6.5 The workshop
Language models write rules, ideas, cases and texts; the engine admits them (§11). The release banks are made once, after the last idea of the first year, because a new rule can make an old puzzle ambiguous (F09). The banks of the first two builds are provisional.

## 7. Choosing the next puzzle

- **Start.** Seven types from seven kinds, by script (§3.1): the Sorter and the Plotter before the map, Missing piece and Probe the box in round 1, Last move in 2, Impossible? in 3, Truth-tellers in 5; the script also prepares the first two lines. A puzzle of the script is the same for everybody and keeps its own written difficulty (levels 1 to 4). The first 30 counted tries, about eight rounds, are the start (§8). As long as the level isn't sure, the puzzles are aimed from a **careful level** below it: the less sure, the further below. Right answers take this care away, up to twelve of them; a miss takes four of them back. When the start is over the care fades within 40 tries, whatever is missed: otherwise whoever slips often would get puzzles too easy for good. No puzzle comes more than three heights above the hardest one solved so far. Puzzles with a wrong door come when the careful level has climbed one logit above the start value. For everybody else they wait until 10 tries after the start and then take every second turn for 10 more. The script's own are the exception. One of them that lies more than two heights above the careful level after two misses in a row waits until it fits; an easy puzzle comes instead. *Harder* ends all this at once: the next puzzle is dealt anew, and the script's puzzles come at the player's level too, except those that prepare a line.
- **What fills the second place,** in this order: a lesson that is due, a question about a line, a puzzle of the script that was put off, the third place of a dotted line, two sealed puzzles, a new type, a held-back piece (§9.3), the floor this player is furthest behind on, what they have practised least. No lesson comes right after a hard round, and no new kind opens in its round.
- **Rematch.** The shelf holds the last 20 puzzles that weren't solved alone. In every second round at most, a sister of one of them opens the round, as soon as this player knows it with a chance of 70 %. With simulated players 54 to 67 % come back that way, 46 % for the weakest and 91 % for the strongest; the others wait there for a tap until newer ones take their place.
- **New types.** One after every 8 puzzles until every open kind has been met (about round 48), then one after every 9; sealed puzzles not counted, puzzles skipped or solved with help counted. Kinds this player has never met come first. When all are met the next type is drawn by lot, and a type has up to three lots where the open types of its kind have had many puzzles each, because a second one there brings the most relief. If the second place is taken, the new type opens the round. **Its first puzzles come whatever its kind is: three in its first six rounds.** Until then the other types of its kind make room for it, and it doesn't rest. Only a question that has waited long enough for its chance (§4.1) goes before it, except in the last round for them.
- **Active types.** At most 12, at most 7 of them plain solving, at most 2 of one kind, at least 2 each of planning and of second readings once they have been met. Two worlds of a hill are two types here. After 10 puzzles a type rests and comes back now and then, so that in the third hundred of rounds nearly all kinds are still about. An idea is used up after three first-time solutions, and after five meetings however they went. It then stays away as long as the place has a fresh one at the same level, one level up or down, or two up. No idea comes again within 12 puzzles as long as another one lies within one height. Up to height 3 nothing lies more than one height above the aim: there a known idea with a new picture goes before a new one that is far too hard. An everyday case isn't told again within sixty rounds.
- **How a new type starts.** The controls are always shown, on a puzzle that needs no insight. What a structure is about is explained after two own tries at the latest, in the solution and in *Show me*. *Moving rules* come unannounced inside other places: no controls puzzle. *Unspoken rules* has a board of its own, "The table", with controls like the others; one puzzle in four is plain there, so that the table is no signal.
- **Floors per 12 rounds.** At least 10 puzzles in which the player tests, teaches, orders or objects; 4 of planning or playing the Rival; 3 with a second reading or too little to know; 6 cases, as far as two a day allow; at least 55 % of all answers built or acted (73 % on average).
- **Bad runs.** After two misses in a row the next puzzle is at 90 % or more (in *Harder* at 80 %) and has no wrong door; a puzzle that was solved with help or skipped as *Too hard* counts as a miss here, but only own misses keep new things away. As long as three of the last five went wrong there is nothing new, no wrong door and no peak. That wait has an end: a lesson that has waited three rounds, a new kind that is due for twice as long and a sealed pair that was put off once are kept away by two misses in a row only. Without it, made-up players who never check got the first lesson, the one they need most, in round 15; now it is round 7. Once a visit, and only when the next puzzle really is easier than the last five were, a line says: "The next ones are a little easier."
- **Stuck.** The last 13 first tries in one kind brought so few right that luck alone does it once in 1,000 times, if what was expected of this player is true: 4 of 13 where ten were expected, 2 of 13 where eight were. What is expected knows the player's level in this kind and how often they slip, so the rule holds for everybody alike. The card says so, about the kind and not about one place: "Puzzles like “Crack the lock” have been tough lately." The name is the place with most of the misses. Only when it has said it one thing changes, for twelve rounds at the most: the question whose quick answer dominates the misses stands under the puzzles again, or this kind comes one level lower. After eight more puzzles of the kind, or when the twelve rounds are over, the card shows both counts, all of them of the kind, without a verdict. If the kind went worse than expected even there, it stays one level below where it stood when the help began; what the level has come down by itself is a part of that. A type the player wants fewer of gets no help. With 100 simulated players, about 2 % of those who improve steadily get such a note in twelve weeks, and a kind that really breaks down is noticed in 60 % of cases within 84 rounds. The app's own composer deals whole levels and notices more: 89 % within 160 rounds, with a false note for 2 % (`tests/loop.test.mjs`). A smaller drop hardly ever brings a note: the level follows it within about 13 puzzles, and the puzzles get easier by themselves.
- **The whole level.** Every 20 puzzles the app notes where the player stands: the height at which two of three go right. (The level itself still moves while the app finds out how often somebody slips; this hardly does.) Once every 100 puzzles it compares the last 100 with the 100 that ended 400 puzzles before, never with one of the start. **Higher** by 1.1 heights or more: "You’re about one height higher than 400 puzzles ago." **Lower** by a quarter of a height or more, with something above to reach: "Your overall height is about where it was 400 puzzles ago", and one thing changes for twelve rounds. In between it says nothing, because two such averages of somebody who stays the same differ by about half a height. The change follows the first reason that fits and wasn't the last one: many misses were the quick answer (the question stands there again) · hardly any puzzle was hard (every round has a hard one) · half of the last hundred came from five places (others come first) · nothing stands out, which is the usual case (kinds that weren't seen for long come first). At most one word of the two in 200 puzzles, and none about standing still while a kind is being helped. With made-up players who play 300 rounds: of those who stand still 82 % are told and 7 % hear that they are higher; of those who gain a height in every 400 puzzles 87 % hear it and 7 % are told that they stand still. For people who slip often the levels differ more: at 22 % slips 37 % of those who stand still hear good news. No promise, no blame.

**What a player gets in twelve weeks** (season check, 100 simulated players per row, middle solving times; the times are estimates until people have played):

| Rounds a week | Hours | Puzzles | Cases | Types met | Kinds met | Lines named | Stops after that | Lines of their own | Time spent measuring |
|---|---|---|---|---|---|---|---|---|---|
| 6 | 7.1 | 211 | 64 | 23 | 19 | 10 | 14 | 1.5 | 9 % |
| 12 | 14.4 | 487 | 93 | 45 | 22 | 12 | 32 | 5.2 | 12 % |
| 24 | 26.9 | 1,088 | 143 | 53 | 22 | 12 | 66 | 8.9 | 9 % |

A round takes 5.7 minutes at middle speed, 3.9 for quick and 8.2 for slow solvers. The app's own composer, with stand-ins for the types that aren't built yet (`tests/worlds.test.mjs`), gives a type of the third build 7 to 8 puzzles a player in twelve weeks at 12 rounds a week; three players in ten don't meet it in that time, the others get about ten. At 24 rounds a week everybody has met every type by week 7. In weeks 2 to 4 measuring takes about a sixth of the time at 6 rounds a week, less at the higher paces. How fast people learn, how often they slip (0 to 12 % of the puzzles they know) and how many recognise a line is assumed (`LEARN` in the script).

## 8. Level

- **Scale.** Twelve levels of 0.6 logits. Nothing is made below the first or above the last. Two levels share a name that says what they mean ("two rules at once").
- **Level and slips are read together, for good.** A miss can mean "too hard" or "slipped", and people slip at very different rates. So the app keeps five rates beside each other: 3, 7, 14, 22 and 30 % of the puzzles somebody knows; it takes them to be true for 30, 35, 17, 12 and 6 of 100 players. Each has a level of its own. After every first try the rates that saw the answer coming gain, and the level is the middle of them all. A hard puzzle can go right by luck (3 %). After 30 tries hardly anything is known about the rate, after a few hundred it is mostly right.
- **Start.** A new player stands at −0.8. Nothing is known yet, so for the first 30 counted tries each rate has five levels, from 4 logits below to 4 above that value; when the start is over they become one. A puzzle that is played beside the round (*Play here*, a *Rematch* from the shelf) says much about its own kind and counts 5 % for the general level, after the start as well, so that one kind played alone doesn't make all the others harder. Five of them use up one of the 30.
- **What an answer weighs.** The quick answer of a puzzle that has one weighs 40 % of a miss: it says more about checking than about ability, and with a whole miss people who don't check sink to the lowest levels, where the quick answer is just as wrong. In return a right answer to such a puzzle weighs 88 %, so that the level of careful people stays where it was. A puzzle with a wrong door says next to nothing (30 %).
- **How well the start works** (`start_check.mjs`, simulated players, abilities from −3 to 3, slips of up to 10 %): after 25 puzzles the level is 0.69 logits off on average; with the rule of the first two builds it was 1.42. Weak players (−3 and −2) pay for it with 3 points fewer right first time in rounds 1 to 8 and 3 fewer in rounds 9 to 14. Strong players who get 20 to 25 % of everything wrong still find 85 to 87 % of the puzzles in rounds 3 to 8 too easy: thirty answers don't show yet how often they slip. Until later ones do, there is *Harder*, which the card offers when most of the last eight were right and quick; who takes it at ability 2 has 49 instead of 83 % too easy ones in rounds 4 to 8.
- **Model.** One general level per player, plus how far each kind and each world lies from it. Most kinds lie near the rest (0.45 logits), three in ten far away (1.4). A surprise is shared out by how unsure each part still is, so a kind with few answers moves a lot. Every try (0.05 logits) and every day (0.1) makes the level a little less sure again; that is how somebody who gets better, or has a bad week, is followed. No other rule catches up. A sudden change of 1.5 logits takes about 55 puzzles upwards and 80 downwards. Following it in 45 would let the level of everybody else wander nearly as much as before. What is expected of an answer counts luck, this player's slips and everything that isn't sure; the targets of §3.2 are the chance of knowing a puzzle, so 2 to 5 points fewer are right first time, and 12 to 20 fewer for people who slip often.
- **Difficulty** of a puzzle is a sum of written weights: number of rules, kind of rule, false scent, dependence, misleading looks, values to keep in mind (sources: R12, R13a, R13c; false scent and dependence are our own idea, F06), and for places with their own engine the effort of an efficient solver. It is the shortest rule that counts, not the program that made the puzzle. Weights are fixed per release and re-estimated from pooled files.
- **Law puzzles** have their own expectation: 45 % right first time before a line has its name, 65 % after. First guesses, to be replaced by data.
- **Help** before the first try weighs 80 % of a miss. A skip weighs what its reason says: *Too hard* as much as help, *Too easy* 35 % of a right answer, *Not now* nothing. But whoever leaves again and again what they would have missed would climb and climb. So from the third *Not now* in ten puzzles on it weighs a quarter of *Too hard*, unless the puzzle was a sure one (known with 80 % or more), and from the third "My rule fits too" in twenty puzzles on that weighs like help. Whoever takes help on every puzzle they would have missed ends up at most 0.61 logits off, about one level; whoever takes it on a third of all puzzles for no reason sinks far too low. One fixed weight can't put both right.
- **What the player sees** is depth per place, in words: "Two-rule tables: first one solved alone." There is no overall number.

## 9. Measurement

### 9.1 What a player sees
| Question | Answer | When |
|---|---|---|
| What can I do now? | Depth gauges and the deepest mark held | from the first puzzle |
| Do I use the three questions unasked? | Under *You*: which ones are yours, and how many of the last misses were the quick answer | the first after about 3, 5 or 10 weeks at 24, 12 or 6 rounds a week, the second after 5, 10 or 19; the third is only counted |
| Where did I recognise the same thought? | Lines and their stops | from the first day |
| Am I better at puzzles I never practised? | "Never practised: 7 of 18 before, 11 of 18 now. Too early to say." | when the second six of the early kinds are done, and again when those of the late kinds are, about rounds 120 and 229: after 5 and 10 weeks at 24 rounds a week, 10 and 19 at 12, 20 and 39 at 6 |
| How do I do with something completely new? | Visitors: "5 of 8 on a kind you had never seen" | near the start, after about 10 and 20 hours |

Everything in the first two rows is called practice. A stop shows that a player saw the thought again; it doesn't show that this made reasoning better. The app says so where lines are explained.

### 9.2 The draw
Everyone gets the full trainer. Six of the 22 kinds take part in a draw, kept in the save: **three are the first new kinds to open from round 9 on, three stay closed until round 120** (about ten hours) and until their own first six sealed puzzles are done. A light player loses nothing by this: at 6 rounds a week the other 19 kinds last twelve weeks. Until round 84 the three early kinds never rest, and two rounds in three end with one of them, about 18 practice puzzles each.

Each of the six has **sealed puzzles** that are never trained. Their difficulty is set once per player, before the first of them, and is the same for all six kinds, before and after. It is aimed at 60 % right, because the level stands a little too high at that moment; in our simulations about 55 % are right. It is read from the first tries so far, quick answers at 40 % as for the level, because sealed puzzles have quick answers too. They come in pairs, show right or wrong, and never come after two misses in a row.

**Nobody meets an idea twice.** The puzzles of a kind are built on four held-back ideas. The first six use two of them, three puzzles each, the second six the other two; which two come first is drawn per player. Before every six, on both sides of the draw, the same guided puzzles show how it is played, never what there is to find.
- Early kinds: six right after the controls have been shown, before practice starts. A pair comes every third round at most, so the first eighteen take until about round 43.
- Rounds 85 to 119, every second round: six more per early kind and the first six per late kind, whose controls are shown first. When a lesson, a line or two misses push a pair back, the last one comes by about round 130.
- Late kinds: six more from round 204 on, every third round.

Averaged over many players, the difference between opened and still-closed kinds on the same days shows what playing a kind adds to new puzzles of that kind. That includes knowing how the kind works. A gain in everything at once doesn't show here, because it lifts both sides.

The solutions of a kind open when its last six are done. A player may open a closed kind early; for the count it stays on the side it was drawn for, because people open what they are good at. A puzzle somebody passes with "I can't tell" is counted both ways, as wrong and left out, and a yes needs both. Whoever restores a backup keeps everything that is met only once; a file in which a sealed puzzle stands twice stays out of the comparison. A save from before the draw joins it only below round 9. *New land*, sent puzzles, made worlds and dated types don't open closed kinds. Their places in the fog say "opens later, drawn by lot". Round 120 is the biggest opening of the season and gets its own scene.

### 9.3 Visitors
Nine kinds that are never trained (catalogue §5), eight short puzzles each, met once, in an order drawn per player. Three from rounds 9, 18 and 27 on; three after round 120 but not before week 6; three after round 240 but not before week 12; at least five rounds apart. A visitor takes the place of a round, never the first of a visit (unless the player's last five visits had one round each) and in the same visit never within four rounds of a lesson: "You'll meet it once. Nobody has shown you how it works." First and last puzzle are easy. Right or wrong shows after each; after the eighth, all solutions can be watched. After four misses in a row: *Finish here*. "Not today" is always possible.

What is met by round 45 counts as the start, rounds 120 to 200 as after ten hours, 240 to 340 as after twenty; a visitor met at another time is left out of the comparison. How much was played before the first ones is said with the result. Three people who did not build the trainer rate how far each visitor is from what is trained, before release. The ones rated far are the far measure.

**Kept-back ideas of known kinds** come from round 124 on, a new one every fourth round, each once: 18 ideas in seven kinds outside the draw, in places where the player has at least 8 own tries. Each has a partner: an idea this player has met there at least twice before, drawn by lot, at the same height and in the second place of another round, as ordinary practice. Which of the two comes first is drawn, too. By round 200 a player has met about 9 of the 18, by round 300 about 14. From round 84 on every sixth everyday case plays in one of four settings kept free for it, with a thought met at least three times elsewhere; its partner tells the same thought in a setting that is practised. Nothing is announced, and the kept-back halves move nothing (CONTRACTS-M4 §8).

### 9.4 What the community can find out
Adults can copy a **pool file**: counts per kind and type, no dates, no answers, no player id, only a file code used nowhere else, all shown before copying. With it, if people vary as we assumed (`measure_check.py`):

| Question | Compared | How many files |
|---|---|---|
| Does practice carry to never-practised puzzles of the same kind? | Kinds drawn to open early against kinds drawn to open later, same people, same days, no idea met before | 60 files see 0.3 SD in 67 % of cases, 100 files in 90 %; 30 files see 0.5 SD in 76 %; 0.2 SD takes about 200 files. "No difference" takes 200 to 300 |
| Is anything better with completely new kinds? | Visitors at the start, after 10 h, after 20 h | 60 files: ±0.20 SD, 100 files: ±0.16 SD (90 % interval). Few people get there: the last set comes in week 12, 20 or 41 at 24, 12 or 6 rounds a week. Getting used to the app is in it, and tiredness could pull it down |
| Are ideas a place never showed harder than ideas people know there? | First tries at the 18 kept-back ideas against their partners, both against what the app expected. Every idea is one vote, because some are harder by nature, and that doesn't average out with more people. Trained ideas, first meeting against later ones, have to say the same, and the smallest number counts | If people stop anywhere between round 170 and 300, 100 files see a gap of 10 of 100 in 91 % of cases, 60 files in 85 %. If there is none, 100 files say "less than 10 of 100" in 86 %; closer than about ±5 it never gets |
| Does a known thought go as well in a setting never used? | The same with everyday stories, two for each of the twelve thoughts | About as many (the stories are still being written) |

Puzzles that weren't answered ("Pass", a visitor that was broken off) are counted both ways, as wrong and left out; a yes, a no or harm is said only if both give it. A yes in the first row doesn't say that reasoning in general improved. The third row says how much hangs on knowing the particular idea, not whether practice helped at all: if nobody had learned anything, new ideas would go as well as known ones, too. A no doesn't say that nothing carried over. What will be said for each possible result is written down before the first file is read (`docs/dev/WHAT-WE-WILL-SAY.md`, a draft until the owner says yes).

### 9.5 A classic study with two groups: only behind a gate
Not in this release. It needs all of these: visitors rise by at least 0.2 SD in the pool; about 1,000 adults on a list, enough for 250 to 500 finishers a group; a research partner who takes responsibility, with an ethics decision **before** the first volunteer; the analysis plan published first. The control group and its games are built only then. A study in this community without that would run for weeks and probably end without an answer (F03, F13, F18).

### 9.6 What can't be shown
- **One person, puzzles never practised.** "Up" is said only at the two checkpoints, from +6 of 18 and from +8 of 36. False alarms: 5 %; 5 % for people who leave three of the first eighteen open. In our model a gain that reaches one standard deviation by twenty hours, 70 % of it by ten, shows for about 1 player in 7 after ten hours and 4 in 10 by twenty; if everything rises at once, for about a fifth by twenty. Smaller gains mostly don't show, and 26 of 100 players start so well that +6 of 18 is out of reach (8 of 100 for +8 of 36); the app then says so.
- **Practised puzzles.** Gauges show what a player can do now, not how much was gained: in the season check, players who learn nothing hold as many marks after twelve weeks as the others. The wall (§3.6) is the one place that sets early against late on the same kind of puzzle. **The project rule that one person's gain should be visible within weeks is therefore only partly met,** and the app says "too early to say" instead of hiding it.
- **Better reasoning in general** can't be shown for one person at all.

## 10. The game around it

| Part | What it does |
|---|---|
| Map, depth, lines | The one collection. There is no separate album, list or shelf of badges |
| Something to go for | The dotted line: two places, find the third |
| The run | Being right moves something; being wrong is worth watching |
| The next puzzle on the card, the open puzzle, Rematch, the wall | Reasons to come back that threaten nothing |
| The cast | Sorter, Plotter, Rival, Voice, Visitor: characters who talk, briefly |
| Daily Machine, Climb, Send and send back, Hide a machine | Things to talk about. No times, no ranks; only the first attempt counts for a card |
| Openings | One date a month for everyone, 12 months on board, no upkeep needed |
| Sound | A small set: place, set, each step of the run, right, break, new place, line. While something is shown that will be hidden, nothing else moves or sounds |

**Left out, with the harmless version we use:** streaks (→ a weekly goal that starts afresh), lives (→ second try, *Skip*), leaderboards (→ the same ladder and machine for all, paths to compare), random rewards (→ visitors, unannounced ideas; never tied to counts or money), points for turning up (→ nothing), timers (→ none). The guide has a box with this list.

**Chimera** (fixed): full pop-up at first launch, one tap later; permanent link in the header of Play; link at the end of the first tutorial, in the README's first line, the guide and every share text; links open in a new tab. Invitations at high points: first named line, first mark held, a line that becomes yours, a cracked third stage; one line of text on the card, never on the same screen as the moment itself. Never during a round, never after a hard one. Nothing is said about Chimera that the owner has not said.

## 11. Language models

**Before release: the workshop.** From the first milestone on, models write rules, ideas, cases, wrong claims and hint sentences. Nothing passes without the gates: the wrong door first (for law puzzles) → one sentence of at most 15 words → generator → checker written by another author from that sentence alone → turned and mirrored pictures → planted mistakes → rival list → two attackers (one hunts shortcuts, one a second reading) → taste gate. Planned loss: one in four. Whoever writes training texts never writes visitors.

**In the app: the World maker.** The player types a wish ("something with trains, nasty") and taps *Copy*. The text goes into any chatbot the player already has; the reply is pasted back. The engine reads the rule cards, throws out what is broken, ambiguous, known or held out, and says "12 came back, 6 hold up". Those become a world to play and to share by code; friends need no AI. A code holds cards and a plain title, never program code. Practice only, never measured.

**Not built:** a chat coach. It would need a player's own key or an account; on claude.ai, people who open a page through a shared link don't get its AI part (help page, read on 21 December 2026, not tried). In one school an AI chat raised practice scores and lowered the exam (§5). Supervised or teacher-built tools have helped in two trials (R5, F09); a page without a teacher is neither. Players' own sentences are not judged by a model.

**A model never** says whether an answer is right, speaks while a puzzle is open, judges the player, touches level or measurement, sees a held-out item, fills a gap in what a player said, or sends anything the player has not seen. AI has become very good at grid puzzles like these: in the 2026 contest a system built for it solved 91 % of the private set of the ARC-AGI-2 benchmark, against 24 % the year before (V3). The engine still decides, because it knows the intended answer, is free and works offline.

**How this was made** stands in About and in the guide: a model wrote the code, rules and most texts; a second program checks every puzzle; AI readers and AI players tested the texts; how many people played it before release. "Hand-written", "readers", "players" and "tested" are used only for people, with their number.

## 12. Interface

- **One screen pattern.** Header 44 px (pause, five dots for the round, "?" with two sentences on the controls). Plate: the puzzle. Slot, 200 px: a line of text (first the question, later the verdict) and the tools below it. Bar, 56 px: *Undo, Skip*, from the second build on *Show me*, and the main button bottom right, always in the same place. The slot keeps one height from the first to the last state of a puzzle. Wider than high and under 480 px: two columns.
- **Fits without scrolling** at 360 × 560, at 640 × 300 (drawing may scroll there), and at 360 × 640 with text at 130 %. Tests run from the first playable on.
- **The puzzle is the loudest thing on screen.** Example cells at least 12 px and at least a quarter of the size of answer cells; answer cells at least 36 px. No type name before the verdict.
- **Nothing that is needed disappears**: examples, clues, own tests and the story stay until the answer is given.
- **At most one extra question per puzzle and two per round**, always about the puzzles on screen. None while a sealed puzzle or a visitor is open.
- **Interruptions.** Every tap is saved. Back within 30 minutes: same puzzle, paused. Later: Play with the open puzzle. *Back* goes up one level and never throws a puzzle away, except one whose hidden part has been seen.
- **Input.** Tap to place; a tap selects, the main button commits; dragging paints; undo always. The phone's keyboard opens only for a player's own names and codes.
- **For everyone.** Every world can say in neutral words what is on screen; types that work without sight are tagged and can be chosen. Colour never alone; marks at least 3 : 1 and 6 px. Text at 100, 115 and 130 %; main button left or right; calm motion; full keyboard use.
- **Kind to people who are struggling.** No "x of y" after a hard round, no share or install prompt after a round under 50 %, no words like failed, weak or stalled, nothing named as a weakness of the person. A hard visit names one thing that worked. No screen and no section of the guide opens with what training can't do.
- **Speed.** With the processor slowed four times: first tap within 3 s of opening, every tap answered within 100 ms, next puzzle ready when the last one is checked.
- **Look.** Paper and ink, contour lines, registration marks. This leaves the usual lab look on purpose: a map shows the three things this trainer is for. Gauges and plates keep the lab side. Two versions: Field map (paper, ink, magenta) and Night map (charcoal, chalk, yellow and magenta); the app follows the phone's light or dark setting. Typeface Recursive (open licence, notice included). No neon, no gradients, no brains or lightbulbs, no confetti.
- **Size.** No target. The single file holds all banks, sounds and the first year of openings.

## 13. Quality bar

1. **Correct.** 2,500 accepted puzzles per type and level; second program agrees; same recipe gives the same puzzle; a figure that looks the same counts as the same.
2. **Fair.** Rival list, turned pictures, planted mistakes at least 99 % found (§6.3).
3. **No shortcuts, by use.** Puzzles that measure: every trick player within ±0.05 of chance per level. Practice puzzles with options: at most 0.10 above chance per level. Built answers: handing in the start state or a copy is right at most 5 % of the time. *Teach the sorter* gives exactly the fewest cards that can do it, one more on the first four levels, because showing everything would always win (V2). An exception needs a line in DECISIONS with its measured share, and that type never measures. Within a day of landing, someone else writes new tricks against each type.
4. **Good.** Taste gate and fun gate (§6.2). Every type: an agent new to the project, given nothing but the screens, solves the first puzzle after the controls within two minutes.
5. **The season check** (§7) runs on the app's own composer and has no failed line. It holds the floors, the mix, the success rates against their targets, false "stuck" notes, the draw, the visitors, lines for players who never see a law, a two-week break, players who come for one round at a time, and the rule that every number in `params.json` is played or listed as text-only. Added in the app: a player who succeeds only with help gains nothing; one who misses 45 % is caught by the rule for bad runs. `measure_check.py` holds section 9.
6. **Texts.** Every case: a program knows the answer; an agent that sees only the options stays within 10 points of chance; a contrarian finds no second answer; a reader for whom English is a second language understands it at once. Laws stay out of names, questions and hints. A claims check compares every number in app, guide and announcement with its source.
7. **Screens.** Every type played by touch and by keyboard, with screen (phone, sideways, desktop), look and host (web, disk, sandboxed preview) rotating, and the full cross on five types; closing and reopening in every state; *Back* on every screen; screenshots looked at. A save from every earlier build opens in the new one.
8. **Install** (R21, §17): offline start, one offer, updates only between visits, the move on iPhone.
9. **Privacy check** before every push, on exactly what would be published, binary files included. Sample saves, fixtures and pictures come from simulated players only.
10. **Before release:** a table with one row per fixed requirement and per instruction of the owner, each tested on the built files; and the verification section of the project's playbook, gone through before M1, M2 and M5.

Each engine keeps a receipt (hash of its files and its last full run), so a round of work re-tests only what changed.

## 14. Build order

| Step | Contents | Done when |
|---|---|---|
| **M0 Ground** | Contracts as code; the item screen; the composer; the opening script; the small rule finder that runs in the app; save format with all rows and draws; registry, held-out register and its test; both checks in the test suite; workshop gates; privacy check | A dummy type runs through round, run, save, resume and test bar; a trained held-out item breaks the build |
| **M1 First playable** | **Seven types from seven kinds and five roles:** Teach the sorter, Do the same (Grids), Probe the box, Missing piece, Last move, Impossible?, Truth-tellers. 56 ideas, 20 cases in all three forms, five laws, three of which can become a line, the first move. The whole loop: opening script, rounds, run, second try, Rematch, card with the next puzzle, Harder and Easier, bad runs, *My rule fits too*, map with depth and lines, "Where?", sound, Daily Machine, Send, the wall. Chimera welcome, backup, playtest mode, both looks, text size; one file and linked build. Goes to the owner at once, with one line on what to try | Five people who have not read this plan have played on their own phones, among them one who doesn't like puzzles, one strong puzzler, one who reads English as a second language. At least four press *On* after the first round unasked, at least three open it again within two days, at least four can say what the dotted line wants, each names a puzzle they would send to a friend. Read beside it: fun 4 of 5 for the round, 3 for each type, clarity 4 |
| **M2 Second build** | +21 types: every one of the 22 kinds, all roles; *Transform* is answered by drawing. Three moves, ten laws, 80 cases, all ways to play, weekly goal, the other settings of §12 (calm motion, main button left, types that work without sight), stuck rule, *Show me*, Climb, install and the move on iPhone; 288 sealed puzzles, the draw, visitors 1–9, pool file; what will be said for each possible result | Quality bar 1–9. **Then the owner is asked whether to open it as a beta** |
| **M3 Breadth** | +25 types (53 open) and 12 dated ones, 7 of them named, all twelve laws, 240 cases plus 96 dated, 360 + 40 ideas plus 72 dated, all banks made afresh; three people rate the visitors | Quality bar 1–4 for every type; difficulty refitted if a beta has run |
| **M4 Together** | Hide a machine, World maker, twelve openings, About, guide (PDF: start in two minutes, which way to play when, the three questions and the lines, one page per bet with links, what is measured, what was left out and why), README, announcement, host kit (52 short posts) | Two devices play the same Daily, link and code; guide's numbers match the app; every source quoted in the guide has been read in the paper; the owner has approved host kit and monthly questions |
| **M5 Release** | Independent review from fresh agents, fixes, table of requirements, real phones (install, offline, link opened from the chat app), a page with pass-or-fail taps for what only a person can judge, build log and lessons for the playbook | No open blocker or major finding. **The owner says yes** |

Test builds go to the owner after M1, M2, M3 and M4 without stopping work. Until a repository is named, a zip of the tracked files goes out at the end of each milestone. While M1 has not been played yet, engines, checkers, ideas and cases for M2 go on; new *screens* wait, because the loop may change. If M1 misses its goals, the loop is reworked before anything is added.

**Why Do the same and not Transform in the first playable.** Both read a change off examples. In *Do the same* the answer is made of steps, so the player's own rule is known and always runs; that is the best effect we have. In *Transform* the player draws the result, and one slipped cell matches no rule in four cases out of five (V2). It comes one build later, answered by drawing, so that the two stay different.

**If something has to go:** at the end of M1 visitors 7–9 and Climb; in M3 the five dated types that are still free; in M4 the World maker, then Hide a machine.

**Size.** First two steps about 18,000 lines of code and 11,000 of tests (V2, from a working slice). The whole about 95,000 and 55,000 by F08's unit costs, against 204,000 for v3.4 and 155,000 for the largest earlier tool of this family.

**After release, in this order:** *Two sides* (argue one of four topics by copy and paste, then answer the other side's best point) · *Calls* (a small forecast about your own week, scored later) · refit of difficulties from pool files · *Relay* (put a rule into 80 characters, a friend builds from it) · melodies as a new world · more places by rating · the two-group study if its gate opens.

## 15. Corrections to earlier versions
v3.4 said several things that don't hold: the size of the study, how soon one person's gain shows, the count of task types, "proven" answers, a coach "free inside claude.ai". The first draft of v4 rewarded lines that proved nothing, had a draw whose schedule worked against itself, and a season check that could not fail. The lists with reasons are in R22 §7 and §9. Sources that only a reviewer has read are marked in R23 and are checked against the paper before the guide quotes them.

## 16. Risks
| Risk | Sign | Answer |
|---|---|---|
| It doesn't carry over | Never-practised puzzles don't rise; the moves' mistakes stay in visitors | Say so. Change the teaching of the moves before adding types |
| It isn't fun | M1 misses its goals | Rework the loop, not the catalogue |
| Too big to finish well | A milestone's list isn't green | The cut list, never the quality bar |
| Lines feel like school | Players skip the question, or tap at random | Fewer, later; the run on three puzzles stays |
| Nobody falls for a wrong door | First tries on law puzzles above 80 % before naming | That law loses its tag there; eleven or ten laws are enough |
| Regions or titles give the method away | Moves cued by the place, not by the puzzle | Hidden assumptions and changing rules come unlabelled inside other places |
| A fair second answer is marked wrong | "My rule fits too" above 1 % of built answers | Extend the rival list, withdraw the type |
| The keenest run out | More than 24 rounds a week | At 24 rounds a week new types last about nine weeks, ideas more than twelve; then openings, Climb, machines and worlds from others |
| Nobody sends files | Fewer than 30 complete files six months after release | The app says "not known yet"; the player's own counts stay |

## 17. Fixed requirements and boundaries
- **Deliverables:** repository ready for GitHub Pages; one offline HTML file; PDF guide with clickable sources; announcement under 2,000 characters; build log and lessons for the project.
- **Install on the phone:** a permanent entry; an install button where the browser offers one, otherwise the steps; one offer after two finished visits, between visits, never twice; works offline; a new version starts at the next launch or on "Update now", never while someone plays. On iPhone the home-screen copy starts empty, so the steps begin with *Copy my progress*, and an empty copy asks for it first. No store listing without the owner's yes.
- **Data:** everything on the device; versioned saves; backup and restore from the first playable on. What may leave the device is a fixed list: puzzle link, machine code, world code, the request for the World maker, share card, backup (marked private), pool file, playtest report (off at release). None of them carries a name the player didn't type, a browser string, a language or a time zone, except the playtest report.
- **Licences:** MIT for code, CC BY-SA 4.0 for texts. No copied items, no clinical look-alikes (catalogue §4), no code or assets under GPL, AGPL or NC, no commercial trainer names or units.
- **People:** the tool names the Chimera community as its maker and says nothing else in its name without the owner's yes. Ideas that came from other community work are credited only by public handle and only if the owner says so.
- **What the app says about itself:** "Most people get better at the puzzles they practise. Whether that helps with other thinking isn't known; trainers like this have mostly not shown it. We're trying to find out, and what we find will stand here, whatever it is." No promise, no percentile, no IQ, nothing about ADHD, ageing or mood. One line for people who are about to be tested: "Tell your psychologist that you practise puzzles like these."

## 18. Decisions for the owner
On the decision board, each with a recommendation: **name** · **look** · **language models in the app** (World maker) · **finding out whether it works** (the draw for everyone). Smaller switches: credit for community ideas (ask the authors first), links to the owner's other trainers. The go and the name of the repository are asked in the chat. Papers still wanted: `docs/research/ACCESS.md`.
