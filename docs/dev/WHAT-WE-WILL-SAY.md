# What we will say

**DRAFT. None of this counts before the owner has said yes.** Written on 24 December 2026 (UTC), before anybody has shared a file. After the yes the sentences and the rules stay as they are; a change needs a new date, a reason, and a yes before the next reading.

People who play can share a file with counts (`js/engine/pool.js`). This page fixes beforehand how the files are read and which sentence follows from which result, so that nobody picks the words after seeing the numbers. All numbers about certainty come from `docs/dev/receipts/measure_check.txt`. They hold if people differ from each other about as much as we assumed.

## Which files count

- One file per person: the last one with the same code.
- Not counted: files that say an AI or somebody else helped, and files that say days or rounds were moved by hand (`moved`).
- Question 1 needs all six kinds of the draw, with at least four sealed puzzles in each of the two sets that are compared. A kind somebody opened by hand stays on the side it was drawn for.
- Question 2 needs at least two guests at the start and two after about twenty hours. A guest the player knew before is left out.
- **Two readings and no others: at 100 files that count, and at 300.** If there are fewer than 100 a year after release, we read what is there, once. In between we only say how many files there are.
- The sentence for the result is posted within two weeks, whatever it is: on Discord, in the guide, and in the app under *About*.

## The rule

Every result is a difference in **puzzles right of 100**, taken within the same person, with the range in which the true value lies in 95 of 100 cases.

| Result | When |
|---|---|
| **Yes** | the whole range is above 0 |
| **Looks like harm** | the whole range is below 0 |
| **No** | the whole range lies between −4 and +4 of 100. Less than 4 of 100 (about 0.2 of the usual difference between two people) wouldn't be worth ten hours |
| **Can't tell** | everything else |

If there is nothing, one reading says *yes* or *harm* in about 5 of 100 cases, and one of the two readings in 9 of 100. {D} is the difference, {A} and {B} the ends of the range, {N} the number of files.

## 1. Does practising a kind help with puzzles of that kind that nobody trains?

Compared, on the same days (rounds 85 to about 121): six sealed puzzles in each of the three kinds that were drawn to open early, and six in each of the three kinds that were still closed. Same people, same difficulty, same number of steps. The calculation is `compare()` in `tools/sims/measure_check.py`.

| Result | What we will say | Files it needs |
|---|---|---|
| Yes | "{N} people shared their results. In kinds of puzzles they had practised, they got {D} more of 100 new puzzles right than in kinds they hadn't opened yet (between {A} and {B}). So practice here helps with new puzzles of the same kind, puzzles nobody trains. Knowing how the kind works is part of that. It doesn't show that people reason better in general." | 100 if practice is worth 6 of 100: then this sentence comes in 91 % of cases |
| No | "{N} people shared their results. They did about as well in kinds they hadn't opened yet as in kinds they had practised (between {A} and {B} of 100). If practice helps with new puzzles of the same kind, it's by less than 4 of 100. Whether anything else carried over, this can't say." | 300: if there is nothing, this sentence comes in 18 % of cases with 100 files and in 94 % with 300 |
| Can't tell | "{N} people shared their results. Between practised kinds and kinds they hadn't opened yet the difference was {D} of 100, but anything between {A} and {B} would fit these files. We can't tell yet. We read them again at 300." At the last reading: "…We can't tell, and we stop here." | any number |
| Looks like harm | "{N} people shared their results. In kinds they had practised, they got {D} **fewer** of 100 new puzzles right than in kinds they hadn't opened yet (between {A} and {B}). That looks like harm: practice may have taught habits that get in the way of new ideas. Until we know why, the app says so on its first page, and the way these kinds are practised changes." | 100 if it costs 6 of 100: 93 % of cases |

**What this can't separate.** In the window the opened kinds are in their second six, the closed ones in their first. So people have met some of the held-back ideas once before, without a solution, only in the opened kinds. If that alone is worth 0.1 of the usual difference between two people, it looks like +0.04 of it and is called an effect in 8 % of cases with 60 files. The files carry a mark for every sealed puzzle, so we also compare the first and the later meetings of an idea **inside** one six. If later meetings are better there, the sentence for *Yes* gets one more: "Some of this comes from having met an idea once before."

## 2. Is anything better with completely new kinds?

Compared: the guests (kinds of puzzles nobody trains, each met once, eight puzzles) at the start and after about twenty hours, in an order drawn for each player. The guests after about ten hours are shown beside it and decide nothing. The calculation is `change()` in the same program. Only people who stayed for twenty hours can be in it.

| Result | What we will say | Files it needs |
|---|---|---|
| Yes | "{N} people stayed for about twenty hours. With kinds of puzzles they had never seen, they then got {D} more of 100 right than with other such kinds at the start (between {A} and {B}). They also knew the app by then, so this is the most that can have carried over, not what surely did." | 100 if it is worth 5 of 100: 90 % of cases |
| No | "{N} people stayed for about twenty hours. With kinds of puzzles they had never seen, they did about as well as at the start (between {A} and {B} of 100). Knowing the app should have pushed this up. So if anything carried over to completely new puzzles, it was less than 4 of 100, unless they were tired by then." | 300: if there is nothing, 28 % of cases with 100 files, 95 % with 300 |
| Can't tell | "{N} people stayed for about twenty hours. With completely new kinds the difference from the start was {D} of 100, but anything between {A} and {B} would fit. We can't tell yet." At the last reading: "…and we stop here." | any number |
| Looks like harm | "{N} people stayed for about twenty hours. With kinds of puzzles they had never seen, they then got {D} **fewer** of 100 right than at the start (between {A} and {B}). They may have been tired or bored of guests by then. It is no sign that training helped, and we say it as it is." | 100 if it costs 5 of 100: 90 % of cases |

## 3. Is it better to explain before or after two tries of your own?

From the third build on. Then a coin per place decides whether the first world of a place explains at once or after two tries. Compared: the first two tries in the **second** world of the same place. How many files it needs is worked out when the coin is built; about 100 is our guess today.

| Result | What we will say | What happens then |
|---|---|---|
| Yes, own tries first is better | "In places where people first tried twice on their own, they got {D} more of 100 right at the start of the next world (between {A} and {B}). So from now on every place lets you try first." | every place lets you try first |
| No difference | "It made no difference that we could see whether a place explained at once or after two tries (between {A} and {B} of 100). From now on you choose." | the player chooses |
| Can't tell | "We can't tell yet whether explaining at once or after two tries is better: anything between {A} and {B} of 100 would fit." | the coin goes on |
| Looks like harm, explaining first is better | "In places that explained at once, people got {D} more of 100 right at the start of the next world (between {A} and {B}). So from now on every place explains first." | every place explains first |

## One player

The app says "Up" about a single player's never-practised puzzles only from +6 of 18 and from +8 of 36 (`params.json`, `up`). Without any gain that happens to 4 of 100 players. Everything else is "Too early to say." About guests a single player gets counts, never "better" or "worse".

## What we won't say, whatever comes out

- That anybody became more intelligent, or a number that sounds like a test score.
- That a *yes* to question 1 means people reason better in general, or that a *no* means nothing carried over.
- Results from only a part of the files because they look better there. If we look at parts (one kind, one group), we say that we went looking.
- That it works because people who stayed longer do better. People who do well stay longer.
