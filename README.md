# Isoline, a trainer for fluid reasoning, built by the Chimera community on Discord: https://discord.gg/chmr

Puzzles for the kind of thinking you use when nothing you know fits.

You teach a stubborn sorter, test machines you can't look into, give orders to a plotter, outguess a rival and argue with a
very sure voice. There are 53 kinds of puzzles and 236 small stories from everyday life, and you meet a new kind every few
rounds, so no trick lasts for long.

**Status:** test build. The name isn't final and nothing is released yet.

## Try it
Open `index.html` in a browser, or take the one file `dist/isoline.html` after a build. No account, no server, works offline.
Everything stays on your device.

## What is in it
- **Rounds of three or four puzzles,** five to eight minutes for most people. Your answer always runs: a wrong one goes on until it breaks, so you see where. In most puzzles you then try again.
- **A map.** What you crack becomes a hill, and its isolines show how high you stand there.
- **Lines.** Some thoughts run through places that look nothing alike. The map joins two of them; you find the third and give the line a name.
- **Three questions** that good solvers ask themselves, taught in short lessons and then left to you.
- **The same for everybody:** a Daily Machine, a weekly Climb, and puzzles you can send to a friend.
- **No daily streaks, no ranking, and no lives in practice.** A day off costs nothing.

## What it tries to find out
Most people get better at the puzzles they practise. Whether that helps with other thinking isn't known. Isoline is built
around nine bets on how it could. It checks most of them, some with puzzles that nobody can practise. The studies behind each bet,
with what speaks against it, are in `docs/research/`; the plan is in `docs/dev/PLAN.md`.

## Work on it
- `node tools/build.mjs` writes the generated files and `dist/isoline.html`, one file with everything inside.
- `node tests/run.mjs` runs all tests without a browser, `node tests/run.mjs --browser` all of them.
- What a puzzle type has to offer is written at the top of `js/core/place.js`.

An AI model wrote the code, the rules of the puzzles and most of the texts. Programs check every kind of puzzle for wrong
answers, second answers and shortcuts, and other AI models searched for mistakes.

Code: MIT (`LICENSE`). Texts and puzzles: CC BY-SA 4.0 (`LICENSE-TEXTS.md`). Typeface: Recursive, SIL Open Font License.
