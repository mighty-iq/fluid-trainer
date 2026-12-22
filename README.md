# Isoline (working name), a trainer for fluid reasoning, built by the Chimera community on Discord: https://discord.gg/chmr

Status: first playable build. Nothing is released yet, and nobody but simulated players and AI testers has played it so far.

Puzzles for the kind of thinking you use when nothing you know fits. You solve, test machines, teach a stubborn sorter,
give orders to a plotter and argue with a very sure voice. What you crack becomes a hill on your own map; the isolines
around it show how deep you got. Some thoughts run through places that look nothing alike: the map joins two of them,
you find the third and give the line a name.

## Try it
Open `index.html` in a browser. No server, no account, no network. Everything stays on your device.

## Work on it
- `node tools/build.mjs` writes the generated files and `dist/isoline.html`, one file with everything inside
- `node tests/run.mjs` runs all tests without a browser, `node tests/run.mjs --browser` all of them
- The plan is in `docs/dev/PLAN.md`, the contract of a puzzle type in `js/core/place.js`, the research in `docs/research/`

Code: MIT (`LICENSE`). Texts and puzzles: CC BY-SA 4.0 (`LICENSE-TEXTS.md`).
