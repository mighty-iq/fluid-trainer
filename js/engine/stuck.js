/* A kind that goes worse than expected for a while (docs/dev/CONTRACTS-LOOP.md §10). Step 0: signatures only. */
(function () { 'use strict'; const TR = globalThis.TR; TR.stuck = { look: (S, day) => null }; })();
