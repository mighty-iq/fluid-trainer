=== round | | A round
# A round
You play in rounds of about {{p.round.seconds|min|word}} minutes: {{p.round.puzzles_min|word}} or {{p.round.puzzles_max|word}} puzzles, often with a small story from everyday life among them. The first and the last puzzle are the friendly ones. The hard one sits in between.

## Your answer runs
::: side
![A wrong answer has run and stopped at the row that says no](broke)

You build most answers yourself. When you tap *Check*, your answer does something. A right one moves on through all the examples. A wrong one runs too, until it breaks, and you see where.

Then you try again from where you were. Watch the place where it stopped before you change anything: it is the best clue on the screen.
:::

After a second miss the right rule plays slowly, with one sentence that explains it. Another puzzle of the same sort goes on the *Rematch* shelf and comes back later.

=== round2 | more |
## Why there is a second try
A second look is worth a lot. In one study 1,729 adults shared out 800 picture puzzles with a rule to discover. Of the easier set they got 60 % right at the first try and 73 % by the second; of the harder set 48 % and 60 %. The study shows how often a second try helps. It didn’t ask whether it teaches, and its puzzles differ from ours. It hasn’t been reviewed by other researchers yet.[^second-try]

%bars second-try | 100 | % | Right by the second try = 73 | Right at the first try = 60

## You can always
- **Skip.** It costs nothing. The puzzle’s sister waits on the shelf.
- **Say “My rule fits too”.** Some puzzles have this button. If your rule really fits everything you were shown, the puzzle doesn’t count for or against you.
- **Pause.** The two bars at the top left keep everything as it is.
- **Stop.** After every round there are two buttons of the same size, *Continue* and *Enough for now*. After {{p.round.suggest_stop_after|word}} rounds in a row the app says once that this is a good place to stop.

## How hard it gets
The app follows you. It aims at about {{p.round.targets.first|pct}} right first time for the first puzzle of a round and {{p.round.targets.peak|pct}} for the hardest one. After {{p.recovery.after_misses_in_a_row|word}} misses in a row it deals you one that you’ll most likely get.

=== questions | | Three questions
# Three questions
Good solvers have a habit that is easy to describe and hard to keep: they ask themselves something before they answer. {{brand.name}} trains three of these questions, in every kind of puzzle.

::: asks
**{{live.questions.fits}}** Hold your answer against every example, clue and fact on the screen. The first idea often fits the first example and breaks at the third.

**{{live.questions.settle}}** Look for the test that tells two ideas apart. A test that can only agree with you teaches you nothing.

**{{live.questions.else}}** Before you call it settled, look for a second reading. Sometimes there is one, and sometimes nothing can be known yet.
:::

::: side
![The Voice, sure as ever](voice){20mm}

Each question has a short lesson, after rounds {{p.moves.lesson_after_round.0}}, {{p.moves.lesson_after_round.1}} and {{p.moves.lesson_after_round.2}}. The Voice solves a puzzle in front of you, fast, sure and wrong. You tap the spot where it breaks. Then you get one of your own.
:::

=== questions2 | more |
## How a question becomes yours
1. **Shown.** The lesson, at most {{p.moves.lesson_seconds}} seconds.
2. **Cued.** The question stands beside {{p.moves.cued|word}} puzzles.
3. **Asked.** After {{p.moves.asked_after|word}} more puzzles you’re asked what decided it.
4. **Silent.** Nothing reminds you any more. From here on it counts.

Many puzzles have a quick answer, the one that comes to mind without the question. When you give it only rarely in silence, for weeks, the app says that the question is yours: at most {{p.loop.yours.quick_misses|word}} times in your last {{p.loop.yours.chances|word}} chances, and at most {{p.loop.yours.quick_misses|word}} times among your last {{p.loop.yours.misses|word}} misses. You see the counts under *You*. The third question only has its count, because too few puzzles can tell.

## Why we go to this trouble
Knowing something and thinking of it are two different things. In an experiment 27 students learned a story that held the key to a puzzle. Told to use it, 11 of 12 solved the puzzle. Without that hint, 3 of 15 did. It was one story and one puzzle, minutes apart.[^knowing-is-not-using]

%bars knowing-is-not-using | 100 | % | With the hint to use it = 92 | Without the hint = 20

And here is a study that speaks against us. Two groups of students, 188 and 97 of them, had a 15-minute lesson on a rule of logic. Later some got a hint that the rule applies, some wrote it down from memory and some had it on paper. On new kinds of problem it made no difference.[^hint-to-the-rule] So a reminder that fades may not be enough. That is why the app watches what you do after the reminders are gone.
