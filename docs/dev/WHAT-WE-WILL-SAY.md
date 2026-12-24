# What we will say

**DRAFT. None of this counts before the owner has said yes.** Written on 24 December 2026 (UTC), before anybody has shared a file, and changed on the same day after two reviews. After the yes the sentences and the rules stay as they are; a change needs a new date, a reason, and a yes before we look again.

People who play can share a file with counts (`js/engine/pool.js`). This page fixes beforehand how the files are read and which sentence follows from which result, so that nobody picks the words after seeing the numbers. All numbers about certainty come from `docs/dev/receipts/measure_check.txt`. They hold if people differ from each other about as much as we assumed; nobody has played the whole of it yet.

## Which files count

- One file per person: the last one with the same code.
- Not counted: files that say an AI or somebody else helped; files that say days or rounds were moved by hand (`moved`); files in which something that is met only once was met twice, because one person played on two devices (`mixed`). Bringing back a backup is fine: the app keeps what was met.
- Question 1 needs all six kinds of the draw, with at least four sealed puzzles in each of the two sets that are compared. A kind somebody opened by hand stays on the side it was drawn for.
- Question 2 goes by the round in which a guest came: rounds 1 to 45 are the start, 120 to 200 about ten hours, 240 to 340 about twenty. It needs at least two guests at the start and two after about twenty hours. A guest that came at another time, or that the player knew before, is left out.
- **What wasn't answered is counted both ways.** A sealed puzzle left open ("I can't tell") is wrong in the first count and left out in the second. When a guest was broken off, the puzzles that weren't played are wrong in the first count, and in the second the whole guest is left out. *Yes*, *no* and *harm* are said only if both counts give the same.
- **We look at two moments and no others: at 100 files that count, and at 300.** If there are fewer than 100 a year after release, we look at what is there, once. In between we only say how many files there are.
- The sentence for the result is posted within two weeks, whatever it is: on Discord, in the guide, and in the app under *About*.

## The rule

Every result is a difference in **puzzles right of 100**, taken within the same person, with the range in which the true value lies in 95 of 100 cases.

| Result | When, in both counts |
|---|---|
| **Yes** | the whole range is above 0 |
| **Looks like harm** | the whole range is below 0 |
| **No** | the whole range lies between −4 and +4 of 100. Less than 4 of 100 (about 0.2 of the usual difference between two people) wouldn't be worth ten hours |
| **Can't tell** | everything else, also when the two counts disagree |

If there is nothing, one look says *yes* or *harm* in about 5 of 100 cases, and one of the two looks in 8 of 100. {D} is the difference in the first count, {A} and {B} are the ends of its range, {N} is the number of files.

## 1. Does practising a kind help with puzzles of that kind that nobody trains?

Compared, on the same days (rounds 85 to about 125): six sealed puzzles in each of the three kinds that were drawn to open early, and six in each of the three kinds that were drawn to open later. Same people, puzzles written to be equally hard, as many short ones as long ones. Nobody has met one of the ideas before, on either side: the puzzles of a kind are built on four ideas, two for the first six and two for the second, and which two come first is drawn for each player. Both sides see the same guided puzzles right before. The calculation is `both()` in `tools/sims/measure_check.py`.

| Result | What we will say | Files it needs |
|---|---|---|
| Yes | "{N} people shared their results. In kinds of puzzles they had practised, they got {D} more of 100 new puzzles right than in kinds that were drawn to open later (between {A} and {B}). So practice here helps with new puzzles of the same kind, puzzles nobody trains. Knowing how the kind works is part of that. It doesn't show that people reason better in general." | 100 if practice is worth 6 of 100: then this sentence comes in 89 % of cases |
| No | "{N} people shared their results. They did about as well in kinds that were drawn to open later as in kinds they had practised (between {A} and {B} of 100). If practice helps with new puzzles of the same kind, it's by less than 4 of 100. Whether anything else carried over, this can't say." | 300: if there is nothing, this sentence comes in 16 % of cases with 100 files and in 93 % with 300 |
| Can't tell | "{N} people shared their results. Between practised kinds and kinds that were drawn to open later the difference was {D} of 100, but anything between {A} and {B} would fit these files. We can't tell yet. We look again at 300." The last time: "…We can't tell, and we stop here." If only the two counts disagree: "…It depends on how we count the puzzles people left open, so we can't tell." | any number |
| Looks like harm | "{N} people shared their results. In kinds they had practised, they got {D} **fewer** of 100 new puzzles right than in kinds that were drawn to open later (between {A} and {B}). That looks like harm: practice may have taught habits that get in the way of new ideas. Until we know why, the app says so on its first page, and the way these kinds are practised changes." | 100 if it costs 6 of 100: 88 % of cases |

**When people have opened a later kind by hand,** the sentence gets one more: "{H} of them had opened a later kind themselves, so the real difference may be a little larger." Such a kind stays on its side, because people open what they are good at. If three people in ten have done it, 0.3 of the usual difference between two people looks like 0.27

**What this can't separate.** In the opened kinds people have already met six sealed puzzles, so they know what these look like. That is part of "knowing how the kind works".

## 2. Is anything better with completely new kinds?

Compared: the guests (kinds of puzzles nobody trains, each met once, eight puzzles) at the start and after about twenty hours, in an order drawn for each player. The guests after about ten hours are shown beside it and decide nothing. The calculation is `change()` in the same program.

**This will have few files.** The last three guests come from round 240 on: in week 12 at 24 rounds a week, in week 20 at 12, after 40 weeks at 6. So most likely there will be one look, a year after release, with fewer than 100 files. With 60 of them the range is about ±4 of 100, and "We can't tell" is the likely answer.

| Result | What we will say | Files it needs |
|---|---|---|
| Yes | "{N} people stayed for about twenty hours. With kinds of puzzles they had never seen, they then got {D} more of 100 right than with other such kinds at the start (between {A} and {B}). Some of that is knowing the app. So something may have carried over to completely new puzzles, but we can't say how much." | 100 if it is worth 5 of 100: 88 % of cases |
| No | "{N} people stayed for about twenty hours. With kinds of puzzles they had never seen, they did about as well as at the start (between {A} and {B} of 100). If anything carried over to completely new puzzles, it was less than 4 of 100, unless being tired of guests hid it." | 300: if there is nothing, 26 % of cases with 100 files, 95 % with 300 |
| Can't tell | "{N} people stayed for about twenty hours. With completely new kinds the difference from the start was {D} of 100, but anything between {A} and {B} would fit. We can't tell yet." The last time: "…and we stop here." | any number |
| Looks like harm | "{N} people stayed for about twenty hours. With kinds of puzzles they had never seen, they then got {D} **fewer** of 100 right than at the start (between {A} and {B}). They may have been tired or bored of guests by then. It is no sign that training helped, and we say it as it is." | 100 if it costs 5 of 100: 90 % of cases |

**What this can't separate.** There is nobody to compare with who didn't practise. People also see their own counts of guests before they share, and somebody who likes them may share more readily. That is why a *yes* says "may" here and not in question 1: there nobody is shown the two sides against each other.

## 3. Is it better to explain before or after two tries of your own?

From the third build on. Then a coin per place decides whether the first world of a place explains at once or after two tries. Compared: the first two tries in the **second** world of the same place. How many files it needs is worked out when the coin is built; about 100 is our guess today.

| Result | What we will say | What happens then |
|---|---|---|
| Yes, own tries first is better | "In places where people first tried twice on their own, they got {D} more of 100 right at the start of the next world (between {A} and {B}). So from now on every place lets you try first." | every place lets you try first |
| No difference | "It made no difference that we could see whether a place explained at once or after two tries (between {A} and {B} of 100). From now on you choose." | the player chooses |
| Can't tell | "We can't tell yet whether explaining at once or after two tries is better: anything between {A} and {B} of 100 would fit." | the coin goes on |
| Looks like harm, explaining first is better | "In places that explained at once, people got {D} more of 100 right at the start of the next world (between {A} and {B}). So from now on every place explains first." | every place explains first |

## One player

- *Up* is said about a single player's never-practised puzzles at two moments only, from +6 of 18 and from +8 of 36 (`params.json`, `up`), and only if it also holds without the puzzles that were left open. Without any gain that happens to 5 of 100 players.
- A gain has to be large to show. If it reaches the whole of the usual difference between two people by twenty hours, 4 in 10 players read *Up*. As long as more puzzles come, everybody else reads "Too early to say."
- After the last one nothing is early any more. Then the app says "Too few puzzles to say.", or, for about 1 player in 13, "So many were right at the start that a gain has little room to show."
- An *Up* at the first moment can be gone at the second, when all 36 are counted. The app says that too: "The first half looked like up, all of them together don’t."
- About guests a single player gets counts, never "better" or "worse".

## What we won't say, whatever comes out

- That anybody became more intelligent, or a number that sounds like a test score.
- That a *yes* to question 1 means people reason better in general, or that a *no* means nothing carried over.
- Results from only a part of the files because they look better there. If we look at parts (one kind, one group), we say that we went looking.
- That it works because people who stayed longer do better. People who do well stay longer.
