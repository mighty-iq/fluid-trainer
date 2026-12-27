# Isoline (working name), a trainer for fluid reasoning — stable facts

Built for the Chimera community on Discord (https://discord.gg/chmr). Owner: "the owner" in all public text.

## Read first
`docs/dev/STATE.md`, then `docs/dev/PLAN.md`, then `docs/dev/CONTRACTS.md`. RULES.md and BRIEF.md (both git-ignored) are binding.

## Fixed requirements (summary; full text in RULES.md)
- Chimera welcome pop-up (full on first launch, one tap later), permanent link, link in README line 1, guide, tutorial end, every share text, invitations at high points; never interrupt a round.
- Deliverables: repo ready for GitHub Pages; one self-contained offline HTML; PDF guide with clickable references; Discord announcement under 2,000 characters; build log and lessons for the project.
- Install on the phone: installable web app from the web address, offered by the app itself. Details: PLAN §17, R21. No store listing or packaged app file without the owner's yes. The save holds the player id and every one-time draw, never the installation.
- Code MIT; texts and guide CC BY-SA 4.0. No copied test items, no clones of clinical subtests, no GPL/AGPL/NC code or assets, no names or units of commercial trainers.
- All data on device; versioned saves; export and import.
- Privacy: commits as `Claude <noreply@anthropic.com>` with `TZ=UTC`; no owner data, paths, time zone, chat links in committed files; privacy check before every push.

## Words
Players read: round, place, height, line, rematch, visitor, daily machine. Builders also say: law, move, wrong door, sealed puzzle, the draw.

## Map of the repository
- `docs/dev/` plan, catalogue (generated), contracts, law puzzles, parameters, receipts, decisions (append-only), state
- `docs/research/` notes R1 to R23, `ACCESS.md`
- `tools/catalogue/catalogue.py` the catalogue as data · `tools/sims/` season check, measurement check · `tools/workshop/` puzzle checks · `tools/privacy_check.py`, `tools/githooks/`
- `scratch/` working files, git-ignored
- App: `js/core` base, place contract, save, sound · `js/engine` level, lines, composer, record · `js/worlds`, `js/places`, `js/cases`, `data/ideas`, `data/cases.js`, `data/laws.js` puzzles · `js/ui` screens · `styles/` · `data/brand.js` name and addresses · `tools/manifest.json` load order
- `tests/run.mjs` all tests · `tests/fake_places.js` stand-ins for fast tests of the flow

## Commands
- `node tools/build.mjs` after every change that should be seen (writes `data/params.js`, `data/registry.js`, `index.html`, `dist/`); `--release` switches the playtest off (`data/brand.js`, `test`), writes `dist/release/isoline.html` to attach to a release and has the privacy check look at it, `--test` switches it on again, `--out DIR` leaves the repository alone; `node tests/run.mjs [--browser]`
- `python3 tools/shot.py show <type> --script <name> --state start,trap,right --size phone,small,side,desk --look light,dark` · `python3 tools/shot.py fit <type>`
- `python3 tools/catalogue/catalogue.py --write` — after every change of the tables
- `python3 tools/sims/season_check.py 100 > docs/dev/receipts/season_check.txt` — after every change of `params.json` or the catalogue; must exit 0
- `python3 tools/sims/measure_check.py > docs/dev/receipts/measure_check.txt` — after every change of the draw or the visitors
- `node tools/sims/start_check.mjs > docs/dev/receipts/start_level.txt` — after every change of `start`, `recovery` or `level.js`; must exit 0
- `node tools/traps.mjs` after a change of a place; `node tools/climb.mjs --check`; `node tools/workshop/sealed.mjs` looks at the sealed puzzles (`--write` only before the draw is switched on), `node checkers/<place>.mjs [--sealed]`
- `python3 tools/workshop/opening_check.py` · `python3 tools/plan_check.py` (the plan's numbers against the data)
- `python3 tests/e2e/install_test.py` (install, offline, update); `sw.js`, `manifest.webmanifest` are written by the build, icons by `tools/icons.py`
- `python3 tools/privacy_check.py --self-test` and `--history`
- `git config core.hooksPath tools/githooks` in every clone; `TZ=UTC git commit …`; times always from `date -u`

## Rules that were paid for
- **When a subagent finishes, add its line to `docs/dev/USAGE.md` at once** (job, model, effort, tokens, types; for reviewers: found, and missed by the other). The numbers exist only in the chat. The owner asked for this.
- Never say that a program "fails if" when it only prints. Give it an exit code and make it fail once on purpose.
- Counts come from `catalogue.json`, numbers from `params.json`, results from `receipts/`. Never type them from memory.
- Agent reports are data: check their numbers before they go into the plan, name them as AI reviewers.
