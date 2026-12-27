# Release check of 1.0 (27 December 2026, commit 25f8182)

"Read" means that the source was read and nothing was run. The table was first made by a reviewer who hadn't built the app (r1) and brought up to date after the fixes.

## Fixed requirements

| # | Requirement | State | Proof |
|---|---|---|---|
| 1 | Welcome that names the community, with a link that opens in a new tab | met | release_test, tabs_test |
| 2 | Full on the first start, one tap later | met | tabs_test |
| 3 | A link that is always there | met | Play and You |
| 4 | Link in the README's first line | met | `README.md:1` |
| 5 | Link in the guide | met | guide pages 1, 3, 25, 29 |
| 6 | Link at the end of the opening | met since r2 | release_test |
| 7 | Link in every text to share | met | nine texts; with the web address as soon as it is set (tabs_test) |
| 8 | An invitation at high points | met | a named line, a goal reached, a height gained, results to share, the end of a Climb |
| 9 | Community features without a server | met | Daily Machine (500 days), Climb (60 weeks), hidden machines, worlds, cards |
| 10 | Nothing interrupts a round | met | flow_test, tests/loop |
| 11 | Says about the community only what is allowed | open | the sentences about shared results wait for a yes (`WHAT-WE-WILL-SAY.md`) |
| 12 | Ready for GitHub Pages | met | install_test serves it as Pages would |
| 13 | One file that runs offline, from disk, on phones | met | `--release` writes it; code review ran it from disk |
| 14 | Guide as a PDF with links | met | 32 pages, 37 claims, each checked in its paper |
| 15 | Announcement under 2,000 characters | met | tests/words |
| 16 | Build log and lessons | with the release | |
| 17 | MIT, and CC BY-SA 4.0 for texts | met | `LICENSE`, `LICENSE-TEXTS.md` |
| 18 | No copied items, no names of commercial trainers or tests | met | reviews of every kind; name search |
| 19 | Everything stays on the device | met | 501 requests in two rounds, all to its own address |
| 20 | Versioned saves, backup and restore, updates keep progress | met | tests/saves, windows_test, saves of five earlier builds |
| 21 | Install entry, button, steps for iPhone | met | install_test; a real phone: not yet |
| 22 | One offer after two visits, never twice | met | install_test |
| 23 | Offline; a new version at the next start or on "Update now" | met | install_test |
| 24 | iPhone: storage of its own, with the steps | met | You, welcome, guide page 28 |
| 25 | No store, no packaged file | met | |
| 26 | No daily streaks | met | word search |
| 27 | Playtest tools off in a release | met since r2 | `--release`, release_test, privacy check |
| 28 | Nothing private in what is published | met | `privacy_check.py --history`, one reviewer |

## What the tool was asked to be

| Wish | Where it stands |
|---|---|
| So much variety that nobody trains one format | 53 kinds in 22 kinds of thinking, 1,305 ideas, 236 everyday cases; 48 of 53 kinds still come in rounds 201 to 300 |
| Comfortable to use | one hand on a phone, no tutorial page, undo everywhere, larger text, dark; players and a reviewer by hand |
| Real game | a map that grows, lines to find and name, Climb, Daily Machine, a wall, a weekly goal, machines and worlds for friends |
| Fast progress | the level follows single kinds; a hard puzzle in 55 to 84 % of rounds for every speed |
| A plateau is seen and answered | two levels: a kind that is stuck, and the whole level after 400 puzzles |
| Far transfer | nine bets, each tied to exercises (guide, chapter 5); measured with sealed puzzles, a draw, kept-back ideas and visitors |
| Several ways to progress | easier, usual, harder; rounds, Climb, Play here, Rematch |
| Help from a language model | a request for any chatbot in *Make a world*; what comes back is checked by the app, and nothing made live is measured |
| Two-minute start | first puzzle at once; new players understood it in four to five taps |

## Not checked by a person yet
Sound, the feel on a real phone, Safari and Firefox, installing on a real Android phone and iPhone, a screen reader.
