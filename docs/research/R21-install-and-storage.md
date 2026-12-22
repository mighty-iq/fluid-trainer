# R21 — Installing on the phone: browser storage facts and what they mean here (lead, 2026-12-21 22:03 UTC)

Why: the standing rules of 2026-12-21 require every tool to be installable from its web address. This trainer keeps things that must happen only once per player (a baseline, first-contact sets, held-out puzzles, a study group), so where the save lives matters more here than usual.

## Sources (all read through the fetch or search summariser; pages not seen by the lead)
- WebKit, Tracking Prevention policy, https://webkit.org/tracking-prevention/ (page metadata: published 2020-06-24, modified 2023-04-27). Read: the parts asked about.
- WebKit blog, 12 November 2020, https://webkit.org/blog/11338/cname-cloaking-and-bounce-tracking-defense/, section on home-screen web apps.
- WebKit blog, March 2020, "Full Third-Party Cookie Blocking and More", https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/. Search extract only.
- WebKit blog, "Updates to Storage Policy" (Safari 17), https://webkit.org/?p=14403. Search extract only.
- WebKit bug 181849, https://bugs.webkit.org/show_bug.cgi?id=181849 (reported 2018, last comment seen from 2022). Search extract only.

## Facts
- Safari's tracking prevention deletes a site's script-written storage (IndexedDB, localStorage, service worker registrations and caches among them) after seven days without interaction. A tap, click or key press counts; scrolling does not. The announcement of March 2020 counts days on which Safari is used.
- Web apps added to the home screen are exempt from that deletion, and their data is kept apart from Safari's.
- So a site used in Safari and then added to the home screen starts there with nothing saved (the bug report describes players who believe their work was deleted).
- Safari 17 and later answer a request for persistent storage by heuristics, one of which is being opened from the home screen. The policy page does not say that a granted request changes the seven-day rule.

## The reference build, read in its released code
- Its install part matches PLAN §12 point by point: one cache per version, every file checked against the build's hash, unchanged files carried over, on-demand packs with a "save everything for offline" button that shows the size, one offer after two finished sessions, an update that waits for the next launch or "Update now", nothing registered in the single file, on file pages, in frames or in test browsers.
- On iPhone it explains on its install page that the installed app keeps its own progress and links to the backup page. The installed copy itself does not ask for existing progress when it opens empty, and the code contains no request for persistent storage and no mention of the seven-day rule.

## Consequences for this trainer (PLAN v3.4)
1. Without a move step, an iPhone player who installs would take the baseline a second time after having trained, meet "first contact" sets again, get a new random order and could be drawn into the other study group. So the player id and every one-time draw live in the save, and an empty installed copy asks for existing progress before anything that happens only once.
2. A pause of more than a week in Safari can erase everything, which contradicts "missing days costs nothing". So the app offers a copy of the save where it matters, says why, and requests persistent storage where a browser grants it.
3. An installed copy may run an older version for a while. Shared puzzles therefore come from pools that never change once released, and the study's measures stay fixed while a study runs.

## Not checked
- Behaviour on a real iPhone, and current iOS versions beyond what the pages state. Both go on the release checklist.
