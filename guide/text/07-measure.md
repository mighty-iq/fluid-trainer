=== measured | | What is measured
# What is measured
## Practice: what you can do now
Your hills, their heights and the counts of the three questions. They come from puzzles you practise, so expect them to rise. Part of that is simply knowing how a kind works: in an online test with 287 adults, people who had just been shown the difficult kinds of rule found 95 % of the rules, the others 88 %.[^knowing-the-rules]

## Lines: what you recognise
A stop says that you saw a known thought in a new place.

## Visitors: what nobody can practise
%visitors vpuppet vcopy vtongues vcontrol

Now and then somebody knocks: a kind of puzzle you’ve never seen, {{p.visitors.items|word}} short ones, and nobody tells you how it works. The first three come soon after rounds {{p.visitors.first_set.0}}, {{p.visitors.first_set.1}} and {{p.visitors.first_set.2}}, three more after about ten hours and three after about twenty.

You meet each visitor once, because taking a test again makes you better at the test. Across 122 studies the second time brought a third of a standard deviation, and with new questions still about a quarter.[^again-is-better]

A visitor gives you a count, such as “{{=5|an example}} of {{p.visitors.items}}”. It is no test score. Each visitor is a different kind, so it takes many players together to see a change.

=== draw | if:draw more |
## Puzzles drawn by lot
There is a second look at what nobody can practise. {{p.draw.kinds|Word}} kinds of puzzles take part in a draw. For you, half of them open early, from round {{p.draw.early_from_round}} on. The other half stay closed until about round {{p.draw.late_open_from_round}}. Which ones is decided by lot, and on the map their places say so.

Each of these kinds has sealed puzzles that are never trained. They come in pairs, with one try each. You hear right or wrong, and the solutions open when the set is done.

Because chance decides which kinds open early, we can compare them fairly: the same people, on the same days, with kinds they have played and kinds they haven’t. That shows what playing a kind adds to new puzzles of that kind.

## When you’ll hear something
Under *You* stands a line such as “Never practised: {{=7|example}} of {{=18|three kinds, six each}} before, {{=11|example}} of {{=18|three kinds, six each}} now. Too early to say.” The app says *Up* only from {{p.up.of_18}} more of {{=18|key of_18}} on, and at the end from {{p.up.of_36}} more of {{=36|key of_36}} on.

One person is a small sample. In our simulations {{sim.falseUp}} of {{=100|per cent}} players without any gain read *Up* by luck. Of players who gained a whole standard deviation by twenty hours, {{sim.seenUp}} of {{=100|per cent}} did. So a gain has to be large to show for one person, and “too early to say” is a full answer.

::: small
You can open a closed kind by hand. For the comparison it then says a little less.
:::

=== together | | Finding out together
# Finding out together
One player’s counts jump around. Many players together are steadier, and that’s where you can help.

Under *You*, *Share your results* makes one file with counts: how many puzzles of which kind, how many right, how the visitors went. It holds no name, no date, none of your answers and nothing about your device. You see all of it before you copy it, and nothing is ever sent by itself. **Please share only if you’re {{=18|adults only, PLAN §9.4}} or older.**

How much steadier? We tried it with simulated players. When we ask whether completely new kinds get easier, the average of {{=30|a row of measure_check.txt}} files can still be off by about {{sim.files30|round}} of {{=100|per cent}} puzzles. With {{=100|a row of measure_check.txt}} files it is about {{sim.files100|round}}.
{if:draw}
For the kinds drawn by lot, {{=60|a row of measure_check.txt}} files would show a gain of {{=0.3|measure_check.txt}} of a standard deviation in {{sim.draw60}} of {{=100|per cent}} cases, and {{=100|a row}} files in {{sim.draw100}}.
{end}

## What we’ll do with the answer
- We fix what each result will mean before we read the first file.
- We tell you what comes out, whatever it is.
- If it looks as if practice here did harm, we say that too.
- Nobody’s results are read out alone.

A yes would say that practice here helps with puzzles nobody practised. It wouldn’t say that people reason better in general. A no wouldn’t say that nothing carried over.

You can post your file here: [Chimera on Discord]({{brand.chimera}}).

=== share | | Things to share
# Things to share
::: side daily
![The card of a Daily Machine: three rows of signs](daily)

**The Daily Machine.** Three hidden machines, new every day, the same for everybody. You feed them, watch what comes out, and say what they’ll do next. The card has a sign for every test you made.
:::

**The Climb.** {{p.climb.puzzles|Word}} puzzles, new every Monday, the same for everybody. They get harder, and the climb ends at the {{p.climb.ends_at_miss|nth}} miss. It opens when you know {{p.climb.kinds_min|word}} sorts of puzzle.

**Send this puzzle.** Pause any practice puzzle and copy it for a friend. The code opens exactly that puzzle.

{if:hide}
## Hide a machine
From round {{p.hide.from_round}} on you can build a machine for a friend. Lay one to {{p.hide.cards_most|word}} step cards into a box and watch what it does to five numbers. The app tells you whether it can be cracked, and how many tests a careful friend needs. Tap *Hide it* and copy the code. The best machines look like something simpler at first.

{end}
{if:world}
## Make a world
Invent your own rules, from round {{p.world.from_round}} on. Pick a pattern, fill its gaps, and see at once which cards go in and which stay out. Or type a wish, copy the request into any chatbot you have, and paste the reply back. The app keeps the rules that hold up. Your friends get a code and need no chatbot.

{end}
