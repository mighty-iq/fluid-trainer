/* What the four sentences of data/laws.js are worth in puzzles that don't say it themselves: 'place.idea' (or 'place.idea turned') → { holds: [1,0,0,1], breaks: { 1: 'why sentence 1 fails here' } }.
   A row counts for every puzzle of the idea, so a reason names only what all of them show. `turned` is on the puzzle (item.law.turned); without a turned row the plain one counts.
   holds[0] = 0: the thought itself fails there, and the puzzle gets no place on the line. */
(function () {
  'use strict';
  const NO_CLOCK = 'No clock here. Nothing is early or late.', FOUR = 'Here you look for one fact among four.', FACT = 'Nobody bets here. One fact is looked for.', COUNTED = 'Nothing is counted here. One card would be enough.', OPEN = 'Nothing is dark. All cards lie open.';
  globalThis.TR.lawlines = {
    /* ---------- few: 1 What happened last counts most. · 2 Who never missed is the best. · 3 You choose between two. ---------- */
    'evidence.wheel': { holds: [1, 0, 0, 0], breaks: { 1: 'No turn is last here. Only the sums are shown.', 2: 'The wheel that never missed is not the surest one.', 3: 'There are four wheels.' } },
    'evidence.wheel turned': { holds: [1, 0, 1, 0], breaks: { 1: 'No turn is last here. Only the sums are shown.', 3: 'There are four wheels.' } },
    'moving.once': { holds: [1, 0, 0, 0], breaks: { 1: 'One time was odd. After it the old habit went on.', 2: 'Nobody is the best here. A stone goes its way.', 3: 'There are four cups.' } },
    'moving.once turned': { holds: [1, 1, 0, 0], breaks: { 2: 'Nobody is the best here. A stone goes its way.', 3: 'There are four cups.' } },
    'bet.recipes': { holds: [1, 0, 0, 1], breaks: { 1: 'The new dish came last, and it is the worse bet.', 2: 'The new dish never missed, and the old one is better.' } },
    'bet.schools': { holds: [1, 0, 0, 1], breaks: { 1: 'It is one test. Nothing came earlier or later.', 2: 'No school here has a full score.' } },
    'bet.weather': { holds: [1, 0, 0, 1], breaks: { 1: 'Both apps are counted over all their days.', 2: 'No app was right every day.' } },
    'bet.darts': { holds: [1, 0, 0, 1], breaks: { 1: 'Today’s record came last, and it won’t come back.', 2: 'It is about points. Nobody has a full score.' } },
    'bet.shortgame': { holds: [1, 0, 0, 1], breaks: { 1: 'No game was played yet. Nothing came last.', 2: 'Nobody wins every point here.' } },
    'bet.repairshops': { holds: [1, 0, 0, 1], breaks: { 1: 'The counts decide, not which shop is newer.', 2: 'A few happy people prove little, full score or not.' } },
    'objection.cards': { holds: [1, 0, 0, 0], breaks: { 1: 'Tonight came last. The whole year says more.', 2: 'Three wins in a row, and still not the best.', 3: FOUR } },
    'objection.cards turned': { holds: [1, 0, 1, 0], breaks: { 1: 'Tonight came last. The whole year says more.', 3: FOUR } },
    'objection.stars': { holds: [1, 1, 0, 0], breaks: { 2: 'Five stars from three people, and it is not great.', 3: FOUR } },
    'objection.stars turned': { holds: [1, 1, 1, 0], breaks: { 3: FOUR } },

    /* ---------- other: 1 Nothing does it. It comes and goes by itself. · 2 What is new did it. · 3 A lamp goes on. ---------- */
    'setseen.wouldanyway': { holds: [1, 0, 0, 0], breaks: { 1: 'Somebody moves the others. It isn’t by itself.', 2: 'The hand was new, and all stood as they would anyway.', 3: 'Animals come up here, no lamp.' } },
    'works.bundle': { holds: [1, 0, 0, 0], breaks: { 1: 'It doesn’t come by itself. One of the two does it.', 2: 'Both things are new here. That doesn’t say which.', 3: 'There is no lamp, only rows.' } },
    'works.before': { holds: [1, 0, 0, 0], breaks: { 1: 'It doesn’t come and go. One kind does better all along.', 2: 'Not all of it. Some do well without it, too.', 3: 'There is no lamp, only rows.' } },
    'works.split': { holds: [1, 0, 0, 0], breaks: { 1: 'It doesn’t come and go. One kind does better all along.', 2: 'Not all of it. Some do well without it, too.', 3: 'There is no lamp, only rows.' } },
    'probe.beat': { holds: [1, 1, 0, 1], breaks: { 2: 'Nothing is new. The lamp kept its beat all along.' } },
    'probe.pressed': { holds: [1, 0, 0, 1], breaks: { 1: 'The press does it. Without one the lamp stays dark.', 2: 'Nothing is new. The press was there from the start.' } },
    'probe.turns': { holds: [1, 0, 0, 0], breaks: { 1: 'The box does it: one rule, then the other.', 2: 'Nothing is new. The box took turns from the start.', 3: 'Numbers come out. There is no lamp.' } },
    'spark.suspect': { holds: [1, 0, 0, 1], breaks: { 1: 'A thing on the machine does it.', 2: 'Nothing is new. Every thing was there before.' } },
    'fault.suspect': { holds: [1, 0, 0, 0], breaks: { 1: 'A part did it. Nothing happens by itself here.', 2: 'The new part doesn’t explain all of it.', 3: 'Here something stops. Nothing goes on.' } },
    'fault.suspect turned': { holds: [1, 0, 1, 0], breaks: { 1: 'A part did it. Nothing happens by itself here.', 3: 'Here something stops. Nothing goes on.' } },
    'bet.workshop': { holds: [1, 0, 0, 0], breaks: { 1: 'Somebody fixes the bikes. They don’t mend themselves.', 2: 'Nobody is new here. Both fix bikes every day.', 3: 'No lamp. It is about bikes.' } },
    'bet.driving': { holds: [1, 0, 0, 0], breaks: { 1: 'The teacher does count. Look at the new drivers.', 2: 'Neither teacher is new. Only some students are.', 3: 'No lamp. It is about a driving test.' } },
    'objection.planner': { holds: [1, 0, 0, 0], breaks: { 1: 'The students did it. They were good before.', 2: 'The app is new, and it is not the reason.', 3: 'No lamp. It is about grades.' } },
    'objection.planner turned': { holds: [1, 0, 1, 0], breaks: { 1: 'The app did it. Before it they were no better.', 3: 'No lamp. It is about grades.' } },
    'objection.laps': { holds: [1, 1, 0, 0], breaks: { 2: 'The run was new. Without it they got better, too.', 3: 'No lamp. It is about a team.' } },
    'objection.laps turned': { holds: [1, 0, 1, 0], breaks: { 1: 'The run did it. Without it they lost again.', 3: 'No lamp. It is about a team.' } },
    'objection.umbrella': { holds: [1, 0, 0, 0], breaks: { 1: 'Rain or the umbrella does it. Not nothing.', 2: 'Nothing here is new. Umbrella and rain are old.', 3: 'No lamp. It is about rain and being late.' } },
    'objection.umbrella turned': { holds: [1, 0, 0, 0], breaks: { 1: 'Without the umbrella it doesn’t happen, rain or not.', 2: 'Nothing here is new. Umbrella and rain are old.', 3: 'No lamp. It is about rain and being late.' } },
    'settle.phone': { holds: [1, 0, 0, 0], breaks: { 1: 'The phone or the holidays did it. Not nothing.', 2: 'Two things are new. A test shows which one it is.', 3: 'No lamp. It is about sleep.' } },
    'settle.walk': { holds: [1, 0, 0, 0], breaks: { 1: 'The word or the jacket does it. Not nothing.', 2: 'Nothing is new. Word and jacket always came together.', 3: 'No lamp. It is about a dog.' } },
    'settle.pen': { holds: [1, 0, 0, 0], breaks: { 1: 'The pen or the learning does it. Not nothing.', 2: 'Nothing is new. Pen and learning were always there.', 3: 'No lamp. It is about marks.' } },

    /* ---------- back: 1 Take the step that looks best right now. · 2 The early one is the right one. · 3 Something blocks the way. ---------- */
    'barter.parts': { holds: [1, 0, 0, 0], breaks: { 1: 'The swap that looks good first leaves you short.', 2: NO_CLOCK, 3: 'Nothing blocks the way. The goods run out.' } },
    'routes.gate': { holds: [1, 0, 0, 0], breaks: { 1: 'The cheapest next line leads to a dear way.', 2: NO_CLOCK, 3: 'Every line is open. It only costs.' } },
    'routes.gate turned': { holds: [0, 0, 0, 0], breaks: { 0: 'Here the cheap line at the flag comes after dear ones.', 1: 'The cheapest next line leads to a dear way.', 2: NO_CLOCK, 3: 'Every line is open. It only costs.' } },
    'crates.last': { holds: [1, 0, 0, 1], breaks: { 1: 'The push that looks good is the end here.', 2: NO_CLOCK } },
    'bet.van': { holds: [1, 0, 0, 1], breaks: { 1: 'First street first looks right, and it is wrong.', 2: 'The parcels for the first street go in last.' } },
    'bet.lastboat': { holds: [1, 0, 1, 0], breaks: { 1: 'Leaving late looks fine, but that bus is too late.', 3: 'Nothing blocks the way. The clock decides.' } },
    'bet.lastboat turned': { holds: [1, 1, 0, 0], breaks: { 2: 'Here the later bus is early enough.', 3: 'Nothing blocks the way. The clock decides.' } },
    'objection.floor': { holds: [1, 0, 0, 1], breaks: { 1: 'The door looks like a good start. It is a trap.', 2: NO_CLOCK } },
    'objection.floor turned': { holds: [1, 1, 0, 0], breaks: { 2: NO_CLOCK, 3: 'A second door at the far wall leads out.' } },
    'objection.fasttrain': { holds: [1, 0, 1, 0], breaks: { 1: 'The fast train looks best and misses the bus.', 3: 'Nothing blocks the way. The clock decides.' } },
    'objection.fasttrain turned': { holds: [1, 1, 0, 0], breaks: { 2: 'Here the train that leaves later is the better one.', 3: 'Nothing blocks the way. The clock decides.' } },

    /* ---------- if: 1 What a rule does not name is not allowed. · 2 The bigger group wins. · 3 It is about shapes. ---------- */
    'sort.sign': { holds: [1, 0, 0, 1], breaks: { 1: 'Cards the rule doesn’t name are in, too.', 2: 'Nothing is counted here. The rule decides.' } },
    'sort.sign turned': { holds: [0, 1, 0, 1], breaks: { 0: 'Here the rule runs both ways.', 2: 'Nothing is counted here. The rule decides.' } },
    'enough.coat': { holds: [1, 0, 0, 0], breaks: { 1: 'The rule is silent about one kind of hook.', 2: 'No group wins here. One person is looked for.', 3: 'It is about coats and hooks.' } },
    'box.oneway': { holds: [1, 0, 0, 1], breaks: { 1: 'What the rule leaves open is allowed in the box.', 2: COUNTED } },
    'box.oneway turned': { holds: [0, 0, 0, 1], breaks: { 0: 'Here the Voice goes the safe way, not the way back.', 1: 'What the rule leaves open is allowed in the box.', 2: COUNTED } },
    'box.facedown': { holds: [1, 0, 0, 1], breaks: { 1: 'Other figures may have any number behind them.', 2: COUNTED } },
    'box.facedown turned': { holds: [0, 0, 0, 1], breaks: { 0: 'With “never” the rule runs both ways.', 1: 'Other figures may have any number behind them.', 2: COUNTED } },
    'bet.taxi': { holds: [1, 0, 1, 0], breaks: { 1: 'Other cars may be yellow, too.', 3: 'It is about cars.' } },
    'bet.grey': { holds: [1, 0, 1, 0], breaks: { 1: 'Dry days may start grey, too.', 3: 'It is about the weather.' } },
    'objection.winners': { holds: [1, 0, 0, 0], breaks: { 1: 'Others trained every day, too, and lost.', 2: FACT, 3: 'It is about runners.' } },
    'objection.winners turned': { holds: [1, 1, 0, 0], breaks: { 2: FACT, 3: 'It is about runners.' } },
    'objection.bank': { holds: [1, 0, 0, 0], breaks: { 1: 'Strangers may use the full name, too.', 2: FACT, 3: 'It is about messages.' } },
    'objection.bank turned': { holds: [1, 1, 0, 0], breaks: { 2: FACT, 3: 'It is about messages.' } },

    /* ---------- round: 1 Everything starts again from the very first one. · 2 In the end it is back where it began. · 3 A week is the round. ---------- */
    'sequence.tune': { holds: [1, 0, 0, 0], breaks: { 1: 'The start comes only once. Then the round begins.', 2: 'The first tone never comes back.', 3: 'A round has four or five tones here.' } },
    'sequence.climb': { holds: [0, 0, 0, 0], breaks: { 0: 'Every round is a little higher. The rounds count.', 1: 'It starts again, but higher each time.', 2: 'It climbs. It never comes back to the start.', 3: 'A round has three or four tones here.' } },
    'bet.birthday': { holds: [1, 1, 0, 1], breaks: { 2: 'One day is left over. The birthday moves on.' } },
    'bet.birthday turned': { holds: [1, 1, 1, 1], breaks: {} },
    'bet.nights': { holds: [1, 1, 0, 0], breaks: { 2: 'Nights are left over. It ends on a free night.', 3: 'A round has five or six nights here.' } },
    'bet.nights turned': { holds: [1, 1, 1, 0], breaks: { 3: 'A round has five or six nights here.' } },
    'objection.payday': { holds: [1, 1, 0, 0], breaks: { 2: 'Four weeks are left over: one more pay day.', 3: 'A round is four weeks here, not one.' } },
    'objection.payday turned': { holds: [0, 1, 0, 0], breaks: { 0: 'Here one pay day is left out. That decides, not a rest.', 2: 'Money comes again and again. Nothing goes back.', 3: 'A round is four weeks here, not one.' } },

    /* ---------- silence: 1 Silence means that all is well. · 2 Wait long enough and the answer comes by itself. · 3 Something stays dark. ---------- */
    'knows.quiet': { holds: [1, 0, 1, 0], breaks: { 1: 'Silent here only means: I don’t know it yet.', 3: OPEN } },
    'knows.quiet turned': { holds: [1, 0, 0, 0], breaks: { 1: 'Silent here only means: a mouth full of cake.', 2: 'Waiting told nothing. The mouth was full of cake.', 3: OPEN } },
    'knows.still': { holds: [1, 0, 1, 0], breaks: { 1: 'Nobody is silent. They say that they don’t know.', 3: OPEN } },
    'spark.quiet': { holds: [1, 0, 0, 1], breaks: { 1: 'Dark is not good or bad here. It rules things out.', 2: 'Waiting lights nothing. Only the tests tell.' } },
    'fault.calls': { holds: [1, 1, 0, 1], breaks: { 2: 'Nobody else will call. The calls are all in.' } },
    'fault.calls turned': { holds: [1, 0, 0, 1], breaks: { 1: 'The window with no phone is silent and dark.', 2: 'Nobody else will call. The calls are all in.' } },
    'code.nothing': { holds: [1, 0, 0, 0], breaks: { 1: 'Nothing right is bad news for that key.', 2: 'The lock tells no more. One key is left to cut.', 3: 'Nothing is dark. A lock counts teeth.' } },
    'bet.trainapp': { holds: [1, 1, 0, 0], breaks: { 2: 'No message will come. The bet is now.', 3: 'Nothing is dark. An app sends no message.' } },
    'bet.trainapp turned': { holds: [1, 0, 0, 0], breaks: { 1: 'The app is silent for most late trains, too.', 2: 'No message will come. The bet is now.', 3: 'Nothing is dark. An app sends no message.' } },
    'objection.oldchairs': { holds: [1, 0, 0, 0], breaks: { 1: 'The chairs you don’t see broke long ago.', 2: 'Waiting shows nothing. The broken chairs are gone.', 3: 'Nothing is dark. It is about chairs.' } },
    'objection.oldchairs turned': { holds: [1, 1, 0, 0], breaks: { 2: 'Waiting shows nothing. A fact about all chairs does.', 3: 'Nothing is dark. It is about chairs.' } },
    'settle.groupchat': { holds: [1, 0, 0, 0], breaks: { 1: 'Maybe nobody got the message. A call shows it.', 2: 'Waiting brings nothing. One call tells more.', 3: 'Nothing is dark. It is about a message.' } },

    /* ---------- narrow: 1 What there is least of runs out first. · 2 Whatever you add, it helps a bit. · 3 Something has to get through. ---------- */
    'barter.short': { holds: [1, 0, 0, 0], breaks: { 1: 'Of the three, the scarcest lasts. Another runs out.', 2: 'More of the wrong kind brings nothing more.', 3: 'Things are swapped here. Nothing has to pass.' } },
    'barter.short turned': { holds: [1, 1, 0, 0], breaks: { 2: 'More of the wrong kind brings nothing more.', 3: 'Things are swapped here. Nothing has to pass.' } },
    'routes.bridge': { holds: [1, 0, 0, 1], breaks: { 1: 'Nothing runs out here. A bridge is too weak.', 2: 'Nothing is added here. You choose a way.' } },
    'bet.oven': { holds: [1, 0, 0, 0], breaks: { 1: 'Nothing runs out here. One step is slow.', 2: 'More hands don’t help. The oven sets the time.', 3: 'Nothing moves through here. Pizzas bake.' } },
    'bet.oven turned': { holds: [1, 0, 1, 0], breaks: { 1: 'Nothing runs out here. One step is slow.', 3: 'Nothing moves through here. Pizzas bake.' } },
    'bet.giftbags': { holds: [1, 0, 0, 0], breaks: { 1: 'There are fewest toys, but the stickers run out.', 2: 'Six more toys fill no more bags.', 3: 'Bags are filled here. Nothing has to pass.' } },
    'bet.giftbags turned': { holds: [1, 1, 0, 0], breaks: { 2: 'Six more stickers fill no more bags.', 3: 'Bags are filled here. Nothing has to pass.' } },
    'objection.fastcar': { holds: [1, 0, 0, 1], breaks: { 1: 'Nothing runs out here. The queue is slow.', 2: 'A faster car adds nothing in a queue.' } },
    'objection.fastcar turned': { holds: [1, 0, 1, 1], breaks: { 1: 'Nothing runs out here. The old car was slow.' } },
    'settle.shower': { holds: [1, 0, 0, 1], breaks: { 1: 'Nothing runs out. The water is held back somewhere.', 2: 'Nothing is added here. One test shows the tight spot.' } },

    /* ---------- two: 1 One simple rule explains all of it. · 2 One part is fixed. The other part grows. · 3 It is about money. ---------- */
    'bet.queues': { holds: [1, 0, 1, 0], breaks: { 1: 'Two things take time: paying, and every thing.', 3: 'It is about time in a queue.' } },
    'objection.playground': { holds: [1, 0, 0, 0], breaks: { 1: 'Two groups stand there: about 5 and about 35.', 2: 'Nothing grows here. There are two groups of people.', 3: 'It is about how old people are.' } },
    'objection.playground turned': { holds: [0, 1, 0, 0], breaks: { 0: 'Here it is one group: nearly all are about twenty.', 2: 'Nothing grows here. It is one group of people.', 3: 'It is about how old people are.' } },
    'objection.meter': { holds: [1, 0, 1, 1], breaks: { 1: 'The price has two parts: the start and the km.' } },
    'objection.meter turned': { holds: [0, 1, 0, 1], breaks: { 0: 'Here only the km count. It is one thing.', 2: 'Nothing is fixed here. Only the km count.' } },
    'fault.apart': { holds: [1, 0, 0, 0], breaks: { 1: 'No single one explains all of it.', 2: 'Nothing grows here.', 3: 'It is about light, water or news.' } },
    'fault.apart turned': { holds: [0, 1, 0, 0], breaks: { 0: 'Here it is one fault, in front of all of it.', 2: 'Nothing grows here.', 3: 'It is about light, water or news.' } },
    'settle.bill': { holds: [1, 0, 0, 1], breaks: { 1: 'A bill is the price times the water used.', 2: 'Price and water can both change.' } },

    /* ---------- many: 1 The bigger count shows where the trouble is. · 2 Something this rare can’t be chance. · 3 It is about danger. ---------- */
    'works.many': { holds: [1, 0, 0, 0], breaks: { 1: 'The count is of those that ended well. No trouble.', 2: 'Nothing is rare here. Each row has ten or more.', 3: 'Nobody is in danger here.' } },
    'works.ill': { holds: [1, 0, 0, 0], breaks: { 1: 'Not by itself. It takes the length of the rows, too.', 2: 'Nothing is rare here. Each row has ten or more.', 3: 'Nobody is in danger here.' } },
    'bet.light': { holds: [1, 0, 0, 0], breaks: { 1: 'Who forgets most often is still the worse bet.', 2: 'A light left on is nothing rare.', 3: 'It is about a light in a kitchen.' } },
    'bet.light turned': { holds: [1, 1, 0, 0], breaks: { 2: 'A light left on is nothing rare.', 3: 'It is about a light in a kitchen.' } },
    'bet.bikes': { holds: [1, 0, 0, 1], breaks: { 1: 'Most bikes go at the school, and it is safer there.', 2: 'Stolen bikes are nothing rare here.' } },
    'bet.bikes turned': { holds: [1, 1, 0, 1], breaks: { 2: 'Stolen bikes are nothing rare here.' } },
    'objection.nearhome': { holds: [1, 0, 0, 1], breaks: { 1: 'Most accidents are near home, and it is safer there.', 2: 'Accidents are nothing rare here.' } },
    'objection.nearhome turned': { holds: [1, 1, 0, 1], breaks: { 2: 'Accidents are nothing rare here.' } },
    'objection.called': { holds: [1, 0, 0, 0], breaks: { 1: 'Nothing is counted in two places here.', 2: 'A call after such a thought comes now and then.', 3: 'It is about a friend who calls.' } },
    'objection.called turned': { holds: [1, 0, 1, 0], breaks: { 1: 'Nothing is counted in two places here.', 3: 'It is about a friend who calls.' } },

    /* ---------- never, order, key: most of their puzzles say it themselves. Here stand the claims that may stand: when they do, the thought fails (turned) ----------
       never: 1 The number of pieces stays the same. · 2 Things swap places. · 3 Something is split into smaller parts.
       order: 1 First comes what touches everything. · 2 Something goes away. · 3 It is about numbers.
       key:   1 The rule changes every time. · 2 Everything gets more or fewer. · 3 There is a lamp. */
    'objection.groups': { holds: [1, 1, 0, 0], breaks: { 2: 'One student moves. Nobody comes back.', 3: 'Nothing is split.' } },
    'objection.groups turned': { holds: [0, 1, 0, 0], breaks: { 0: 'Here every single mark did change.', 2: 'Nobody moves to the other class here.', 3: 'Nothing is split.' } },
    'objection.eight': { holds: [1, 0, 0, 1], breaks: { 1: 'Six pieces became eight.', 2: 'Nothing swaps here.' } },
    'objection.eight turned': { holds: [0, 0, 0, 1], breaks: { 0: 'Here the pizza itself did get bigger.', 1: 'Six pieces became eight.', 2: 'Nothing swaps here.' } },
    'objection.ceiling': { holds: [1, 1, 0, 0], breaks: { 2: 'Nothing goes away. Paint is added.', 3: 'It is about paint. Nothing is counted.' } },
    'objection.ceiling turned': { holds: [0, 0, 0, 0], breaks: { 0: 'On covered walls both orders end the same.', 1: 'The cover keeps the paint off the walls.', 2: 'Nothing goes away. Paint is added.', 3: 'It is about paint. Nothing is counted.' } },
    'objection.boot': { holds: [1, 0, 0, 0], breaks: { 1: 'Nothing touches everything here.', 2: 'Nothing goes away.', 3: 'It is about cases and bags.' } },
    'objection.boot turned': { holds: [0, 0, 0, 0], breaks: { 0: 'Here both orders leave two things out.', 1: 'Nothing touches everything here.', 2: 'Nothing goes away.', 3: 'It is about cases and bags.' } },
    'objection.cat': { holds: [1, 0, 0, 0], breaks: { 1: 'The cat’s rule stays the same.', 2: 'Nothing gets more or fewer.', 3: 'No lamp here.' } },
    'objection.cat turned': { holds: [0, 0, 0, 0], breaks: { 0: 'Same call, same box, two answers. Nothing decides.', 1: 'No rule shows here at all.', 2: 'Nothing gets more or fewer.', 3: 'No lamp here.' } },
    'objection.bikebus': { holds: [1, 0, 0, 0], breaks: { 1: 'The rule for bikes stays the same.', 2: 'Nothing gets more or fewer.', 3: 'No lamp here.' } },
    'objection.bikebus turned': { holds: [0, 0, 0, 0], breaks: { 0: 'Here the driver may choose. No fact decides it.', 1: 'It is one rule: the driver may choose each time.', 2: 'Nothing gets more or fewer.', 3: 'No lamp here.' } }
  };
})();
