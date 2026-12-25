# Contracts for the fourth build, "Together" (draft 1, 25 December 2026)

What it is for: puzzles that players make for each other, the pages around the trainer, and everything a release needs except the release. PLAN §3.6, §11, §14 and §17 say why. One owner per part; nobody touches a file of another part. Nothing here moves a level, a coin, a line or a measurement.

## 1. Hide a machine (`js/ui/hide.js`, `styles/hide.css`, `tests/hide.test.mjs`, `tests/e2e/hide_test.py`)
- **What a player does.** Lays one to three step cards into a box (the plate and the keys of *Probe the box* with machines), sees at once what goes in and what comes out for five numbers of his choice, gives it a name of at most 20 characters if he likes, and taps *Hide it*. The app says one sentence: "It can be cracked in 3 tests." or why not: "This does nothing: 7 stays 7." · "Two cards cancel each other out." · "Nobody could tell it from “add 3”." Then *Copy* gives the text for a friend.
- **Where.** Play tab, row of things to share, from round 6 on; from the last screen of the Daily Machine; from the sheet *Send*.
- **What the engine decides.** `TR.hide.check(steps)` → `{ ok, par, why, twin }`. It uses `lib()` and `track()` of `js/worlds/machines.js`. par = fewest tests after which everything that fits and is not heavier than the hidden machine does the same on the numbers 0 to 40; at most 6, otherwise "too well hidden". The friend gets par + 2 tests.
- **The code.** `<address>#m=<code>`; without an address the bare code, opened with *Open a code*. The code holds version, steps and name, letters and digits only, a check digit at the end, at most 40 characters without the name. A broken code: "This code isn't complete." Never executed: parsed into the step list of the world, everything unknown is refused.
- **The friend** plays it like a sent puzzle: role `hidden`, title "<name> hid a machine", or "Somebody hid a machine". Tests, then prediction, like the box. At the end one line to send back: tests used, solved or not.
- Machines that are held back or sealed can't be hidden: `TR.held.free` answers "This one is kept for later." without saying which.
- Works by touch and keyboard, fits like every puzzle, says itself in words.

## 2. World maker (`js/engine/world.js`, `js/ui/world.js`, `styles/world.css`, `data/worldprompt.js`, `tests/world.test.mjs`, `tests/e2e/world_test.py`)
- **What a player does.** Types a wish ("something with trains, nasty"), taps *Copy the request*, pastes it into any chatbot he has, pastes the reply back. The app reads it and says "12 came back, 6 hold up", with one short reason for each that doesn't. *Play it* opens the world; *Copy the world* gives a code for friends, who need no chatbot.
- **What a rule is.** One line, `name | sentence | rule`. The rule is written in a small language about cards of the world Figures (shape, fill, size, count) and rows of beads (world Strings). No more worlds in the first version. The language: comparisons of the four features and of counts, `and`, `or`, `not`, `if … then`, `same`, `different`, `first`, `last`, `next to`, `more … than`, `exactly n`. The grammar is written down in `data/worldprompt.js` once: the request, the parser and the tests all use that text.
- **One rule, three puzzles.** From every rule the app makes *In or out* (which cards go in), *Guess my rule* (test cards) and, if the rule is one the Sorter knows, *Teach the sorter*. A world plays them mixed, easy ones first, in rounds of six.
- **What holds up.** Refused, each with its reason: can't be read · lets in fewer than 12 % or more than 88 % of all cards · the same as another rule of this world · the same as a rule that is much shorter ("that is just “red ones go in”") · its sentence says something else than its rule (the sentence is made by the app from the rule and shown; the author's sentence stands beside it as the title of the solution) · held back or sealed.
- **Theme.** The wish may rename the features for this world (circle → wheel) in the texts only. The drawings stay. Names and titles: at most 24 characters, letters, digits, spaces; a list of words that are not shown. A world that somebody else sent begins with "Made by a player, not by us."
- **Limits.** At most 12 rules; code at most 1,500 characters; parsed with a time limit of 200 ms; nothing in a code or reply is ever run, shown as HTML, or fetched.
- **The request** is shown in full before it is copied. It holds the wish, the grammar, five good examples, what makes a rule fun (a wrong door), and nothing about the player.
- Practice only. Role `world`; no level, no lines, no measurement, no coin. The last three worlds are kept in the save, with a way to throw one away.

## 3. About, and how this was made (`js/ui/about.js`, `data/about.js`)
You tab, last entry. Six short parts: what this is · how to train with it (three sentences, link to the guide) · what is measured and how to send a file · how it was made (a model wrote code, rules and most texts; a second program checks every puzzle; AI readers and AI players tested; how many people have played: a number the lead sets, "none yet" until then) · licences, typeface notice · Chimera, with the link. No sentence says what training can't do before saying what it is for.

## 4. Guide (`guide/`, built with `python3 guide/build.py` into `dist/isoline-guide.pdf`)
For players, 20 to 28 pages, phone-readable (A5), the look of the app. Parts: start in two minutes · a round · which way to play when · the three questions · lines · one page per bet (PLAN §5: what the studies found, what we bet on, what the app measures) with clickable references · what the numbers in the app mean · what was left out and why · for people who want to help (pool file) · how it was made · references.
- Every number about the app comes from `params.json`, `catalogue.json` or `data/`: written as `{{…}}` and filled in by the build. Every study quoted is in `docs/research/` with "full text read"; `guide/claims.json` lists each sentence that rests on a study: source, page or table, who read it. The build fails if a number or a source is missing.
- Voice: confident, curious, inviting; no promise, no IQ, no brain talk, no stacked disclaimers. The first line holds the Chimera link.
- Pictures are made by `tools/shot.py` from simulated players.
- Written by one, checked by another model against the papers' notes, read by a blind reader (Haiku) who then answers ten questions about it.

## 5. Words for outside (`docs/release/`): drafts only, nothing is posted
README (final), announcement under 2,000 characters, release notes, host kit (52 short posts for a Discord channel: one puzzle, one question or one challenge a week, no claims, nothing about Chimera beyond the fixed text), monthly questions for the pool. The owner says yes to each.

## 6. Everyday cases 153 to 240, and the dated year
88 more cases after the format and the checks of the third build; first the nearest-neighbour list of the sealed thoughts (`tests/held_twins.json`), then the texts. The dated types (seven named, five free) wait for the owner's answer: into the first release, or month by month after it.

## 7. Order
Parts 1 and 2 first (Opus max: engine; Opus high: screens), 4 after the last type of the third build is open, 3 and 5 beside them, 6 when a place is free. Reviews: engine parts by two reviewers (Fable and Opus), texts by Fable, one new player each for 1 and 2.
