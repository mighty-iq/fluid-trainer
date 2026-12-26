# The players' guide: outline

The plan of the first version. Since 26 December 2026 the text has 32 pages, the nine bets stand in a table before `closest-study`, their order follows what fits on a page, and *Hide a machine* and *Make a world* have a page of their own. The names in `code` are claims in `guide/claims.json`; what stands there under `limits` belongs on the same page. Claims in brackets only if there is room. The builder reads numbers about the app from the files named here and never from this text; figures in the plan's prose have fallen behind before.

Rules for every page: say first what a thing is for. Every hopeful study is told with who took part and what wasn't tested. `closest-study` stands on the first page of part 8, before the bets. Nothing the app shows is a test score.

| # | Part (pages) | What it says | Claims | Numbers about the app, and where they come from |
|---|---|---|---|---|
| 1 | Hello (1) | What this is, who made it, the link to Chimera; an invitation to test the bets with us | – | name, address, link: `data/brand.js` · open puzzle types: length of `types` in `data/live.json` · kinds, places, roles: `counts` in `docs/dev/catalogue.json` |
| 2 | Two minutes to start (1) | The Sorter, the Plotter, the map; no account, everything stays on your device | – | opening script: `first_session` in `docs/dev/params.json` |
| 3 | A round (2) | Three or four puzzles; your answer runs, and a wrong one runs until it breaks; second try, *Skip*, *Rematch*, stop anywhere | `second-try` | `round.seconds`, `round.puzzles_min`, `puzzles_max`, `round.targets`, `suggest_stop_after`, `recovery` (params) |
| 4 | Three questions (2) | *Does it fit everything? What would settle it? What else fits?* How a question becomes yours: shown, cued, asked, silent | `knowing-is-not-using`, `hint-to-the-rule` | `moves` and `loop.yours` (params) |
| 5 | Lines (2) | One thought in unlike places: dotted, named by you, stops, yours. The guide gives none of the twelve thoughts away | `why-three`, `name-it-last` | `lines` (params) · number of thoughts: `laws` (catalogue) |
| 6 | Map, height, level (1) | What the marks mean, when one goes up or down, what *Easier* and *Harder* do; why pictures can fool you | `misleading-looks` | `depth`, `level.levels`, `round.harder`, `round.easier` (params) · regions: `regions` (catalogue) |
| 7 | How to train (2) | Three habits: check your answer against everything, wait with *Show me*, come back when you like. Weekly goal, what a week at each pace brings, what to do when stuck; why rounds jump about | `feels-worse` | `goal_rounds_per_week`, `stuck` (params) · hours, puzzles and kinds after twelve weeks: `docs/dev/receipts/season_check.txt` (simulated players: say so) |
| 8 | Why it could carry over (6) | First `closest-study`, then one bet after the other, each with what speaks for it, what doesn't, and how the app checks it | see the next table | tags: `bets` (catalogue) · the bet of a type: `types` (catalogue) |
| 9 | What earlier trainers ran into (1) | Close things get better, far things mostly don't; choices give answers away; hope moves scores. And what we do about each | `near-not-far`, `answers-give-it-away`, `app-against-cards`, (`the-poster`) | share of answers built: `floors_per_12_rounds.share_built_or_acted` (params) · checks of the choices: `tools/traps.mjs` |
| 10 | Help (1) | *Show me* has three steps, lights nothing on the map (it counts as most of a miss for the hidden level), and the puzzle's sister comes back without it. No chat helper, and why | `help-that-does-it` with `help-that-teaches`, `hints-in-a-game`, (`ten-minutes-later`, `split-for-you`) | `recovery.help_counts` (params) |
| 11 | What we left out (1) | A box: streaks, lives, ranks, random prizes, points for turning up, clocks, each with what stands in its place. For streaks both sides | `broken-streak` with `streaks-can-work`, `no-ranks`, `pay-for-play` | – |
| 12 | What is measured, and how to read it (2) | Practice, lines, never-practised puzzles, visitors. When a verdict comes and how sure it is | `again-is-better`, `knowing-the-rules` | `draw`, `visitors`, `up`, `held_pieces` (params) · how often a gain shows, false alarms: `docs/dev/receipts/measure_check.txt` · if `draw` is false in `data/brand.js`, the part on the draw stays out |
| 13 | Finding out together (1) | The pool file: what is in it, that you see it before you copy it, adults only; what we'll say for each result | – | numbers of files: `measure_check.txt` · sentences: `docs/dev/WHAT-WE-WILL-SAY.md`, only after the owner's yes |
| 14 | Things to share (½) | Daily Machine, Climb, sending a puzzle, hiding a machine, making a world | – | `climb`, `hide`, `world` (params) |
| 15 | Keep your progress (1) | Backup and restore, installing, the move on an iPhone, Safari's seven days | – | `install` (params) · browser facts: `docs/research/R21-install-and-storage.md`, to be checked again on a real phone |
| 16 | How this was made, licences (½) | A model wrote code, rules and most texts; a second program checks the puzzles; AI readers tested; how many people have played | – | number of players: set by the lead in `data/about.js` (not there yet) |
| 17 | Sources (2) | All studies with links; which ones we read through a page reader; what we couldn't read | all, plus `not_used` in short | `guide/claims.json` |

## Part 8, bet by bet

| Bet (code) | Page says | Claims | How the app checks it |
|---|---|---|---|
| Three questions, used unasked (M) | Lessons in finding rules and in changing one thing work; a mere reminder didn't | `find-rules`, `one-thing`, (`still-there`); look back to `hint-to-the-rule` | quick answers in silent puzzles, visitors |
| Build before you look (S) | Working it out first helped, most of all people with a small working memory | `build-first` | none of its own: almost nothing here has choices |
| Choose the test that settles it (T) | Hearing how you planned beat hearing whether the move was good; in another kind of task little was left | `feedback-on-how` | worth of the first ten tests against the last ten |
| Change sides (R) | Inventing first, telling a machine what to do, being wrong on purpose. Correcting others did nothing in the one study we have. Teaching a machine as practice is our own bet: the study closest to it couldn't be read | `invent-first`, `telling-a-machine`, (`wrong-on-purpose`) | false claims let through, first ten against last ten |
| Compare, then name (C) | Two cases side by side beat two in a row | `two-cases`; look back to part 5 | first tries on known thoughts in new places |
| Many kinds, few repeats (V) | Mixing helps you choose the method; variety slows you down first; alone it is no magic | `mixed-practice`, `slow-then-wide`, `variety-alone` | first tries at new kinds, early against late |
| Many links at once (G) | Children who played planning games did better on pattern puzzles; a small study | `planning-games` | never-practised puzzles by number of steps |
| Drop what you took for granted (X) | One meeting with a trick is enough, for that trick. Our longest shot | `once-is-enough` | hidden assumptions met only once |
| Everyday thoughts (E) | A few minutes on one idea, ten lessons at school, one game: all three showed up later in what they had taught | `few-can-fool`, `claims-at-school`, (`one-game-one-decision`) | taught thoughts in settings kept back |

## For the writer
- The study a page is happiest about is usually about children, students or older people in another task. Say who, in the same breath.
- `telling-a-machine`: the plan's 0.15 tells half; the limits have both numbers.
- Two claims speak against parts of our own game (`hint-to-the-rule`, `wrong-on-purpose`). Keep them.
- Three sources are preprints or a working paper (`ten-minutes-later`, `help-that-teaches`, `streaks-can-work`; also `second-try`). The page says "not yet reviewed" where that is so.
- No names of commercial trainers, no handles, nothing about Chimera beyond the fixed text.
