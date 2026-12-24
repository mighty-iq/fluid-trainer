/* Made by tools/build.mjs from docs/dev/catalogue.json and data/live.json. Do not edit. */
globalThis.TR.registry = [
 {
  "id": "teach.figures",
  "place": "teach",
  "world": "figures",
  "region": "rule",
  "kind": 21,
  "role": "teacher",
  "laws": [],
  "secs": [
   25,
   45,
   75
  ],
  "status": "live"
 },
 {
  "id": "order.grids",
  "place": "order",
  "world": "grids",
  "region": "done",
  "kind": 20,
  "role": "programmer",
  "laws": [
   "key",
   "order",
   "round"
  ],
  "secs": [
   40,
   70,
   115
  ],
  "status": "live"
 },
 {
  "id": "probe.machines",
  "place": "probe",
  "world": "machines",
  "region": "rule",
  "kind": 4,
  "role": "tester",
  "laws": [
   "never",
   "key",
   "order",
   "other",
   "few",
   "round",
   "narrow",
   "two"
  ],
  "secs": [
   40,
   72,
   120
  ],
  "status": "live"
 },
 {
  "id": "missing.figures",
  "place": "missing",
  "world": "figures",
  "region": "next",
  "kind": 1,
  "role": "solver",
  "laws": [
   "key"
  ],
  "secs": [
   20,
   55,
   90
  ],
  "status": "live"
 },
 {
  "id": "last",
  "place": "last",
  "world": "",
  "region": "move",
  "kind": 12,
  "role": "rival",
  "laws": [
   "back",
   "round",
   "never"
  ],
  "secs": [
   35,
   65,
   110
  ],
  "status": "live"
 },
 {
  "id": "impossible",
  "place": "impossible",
  "world": "",
  "region": "assume",
  "kind": 16,
  "role": "solver",
  "laws": [
   "never"
  ],
  "secs": [
   35,
   68,
   120
  ],
  "status": "live"
 },
 {
  "id": "truth",
  "place": "truth",
  "world": "",
  "region": "true",
  "kind": 9,
  "role": "solver",
  "laws": [
   "if"
  ],
  "secs": [
   25,
   55,
   100
  ],
  "status": "live"
 },
 {
  "id": "transform.grids",
  "place": "transform",
  "world": "grids",
  "region": "done",
  "kind": 3,
  "role": "solver",
  "laws": [
   "never",
   "key",
   "order"
  ],
  "secs": [
   35,
   62,
   100
  ],
  "status": "live"
 },
 {
  "id": "twoways.grids",
  "place": "twoways",
  "world": "grids",
  "region": "assume",
  "kind": 6,
  "role": "solver",
  "laws": [],
  "secs": [
   50,
   92,
   150
  ],
  "status": "live"
 },
 {
  "id": "flaw.figures",
  "place": "flaw",
  "world": "figures",
  "region": "next",
  "kind": 1,
  "role": "solver",
  "laws": [
   "key"
  ],
  "secs": [
   22,
   42,
   70
  ],
  "status": "live"
 },
 {
  "id": "sort.figures",
  "place": "sort",
  "world": "figures",
  "region": "rule",
  "kind": 2,
  "role": "solver",
  "laws": [
   "if"
  ],
  "secs": [
   28,
   50,
   85
  ],
  "status": "live"
 },
 {
  "id": "guess.figures",
  "place": "guess",
  "world": "figures",
  "region": "rule",
  "kind": 4,
  "role": "tester",
  "laws": [],
  "secs": [
   45,
   80,
   130
  ],
  "status": "live"
 },
 {
  "id": "carry.figures",
  "place": "carry",
  "world": "figures",
  "region": "done",
  "kind": 5,
  "role": "solver",
  "laws": [
   "key"
  ],
  "secs": [
   25,
   48,
   80
  ],
  "status": "live"
 },
 {
  "id": "sequence.numbers",
  "place": "sequence",
  "world": "numbers",
  "region": "next",
  "kind": 1,
  "role": "solver",
  "laws": [
   "round",
   "two"
  ],
  "secs": [
   14,
   24,
   38
  ],
  "status": "live"
 },
 {
  "id": "kinds",
  "place": "kinds",
  "world": "",
  "region": "rule",
  "kind": 17,
  "role": "solver",
  "laws": [],
  "secs": [
   35,
   65,
   115
  ],
  "status": "live"
 },
 {
  "id": "lineup",
  "place": "lineup",
  "world": "",
  "region": "true",
  "kind": 7,
  "role": "solver",
  "laws": [],
  "secs": [
   20,
   40,
   70
  ],
  "status": "live"
 },
 {
  "id": "who",
  "place": "who",
  "world": "",
  "region": "true",
  "kind": 8,
  "role": "solver",
  "laws": [],
  "secs": [
   45,
   85,
   150
  ],
  "status": "live"
 },
 {
  "id": "knows",
  "place": "knows",
  "world": "",
  "region": "true",
  "kind": 18,
  "role": "solver",
  "laws": [
   "silence"
  ],
  "secs": [
   25,
   48,
   85
  ],
  "status": "live"
 },
 {
  "id": "enough",
  "place": "enough",
  "world": "",
  "region": "true",
  "kind": 19,
  "role": "solver",
  "laws": [
   "if"
  ],
  "secs": [
   20,
   42,
   72
  ],
  "status": "live"
 },
 {
  "id": "spark",
  "place": "spark",
  "world": "",
  "region": "cause",
  "kind": 4,
  "role": "tester",
  "laws": [
   "other",
   "silence",
   "many"
  ],
  "secs": [
   35,
   65,
   110
  ],
  "status": "live"
 },
 {
  "id": "fault",
  "place": "fault",
  "world": "",
  "region": "cause",
  "kind": 15,
  "role": "solver",
  "laws": [
   "other",
   "two",
   "silence"
  ],
  "secs": [
   40,
   80,
   140
  ],
  "status": "live"
 },
 {
  "id": "barter",
  "place": "barter",
  "world": "",
  "region": "much",
  "kind": 10,
  "role": "solver",
  "laws": [
   "never",
   "back",
   "narrow"
  ],
  "secs": [
   28,
   55,
   95
  ],
  "status": "live"
 },
 {
  "id": "evidence",
  "place": "evidence",
  "world": "",
  "region": "much",
  "kind": 13,
  "role": "solver",
  "laws": [
   "few",
   "many"
  ],
  "secs": [
   25,
   48,
   85
  ],
  "status": "live"
 },
 {
  "id": "routes",
  "place": "routes",
  "world": "",
  "region": "move",
  "kind": 11,
  "role": "planner",
  "laws": [
   "back",
   "order",
   "narrow"
  ],
  "secs": [
   25,
   55,
   110
  ],
  "status": "live"
 },
 {
  "id": "crates",
  "place": "crates",
  "world": "",
  "region": "move",
  "kind": 11,
  "role": "planner",
  "laws": [
   "back"
  ],
  "secs": [
   40,
   90,
   180
  ],
  "status": "live"
 },
 {
  "id": "code",
  "place": "code",
  "world": "",
  "region": "move",
  "kind": 4,
  "role": "tester",
  "laws": [
   "silence"
  ],
  "secs": [
   35,
   78,
   140
  ],
  "status": "live"
 },
 {
  "id": "moving",
  "place": "moving",
  "world": "",
  "region": "rule",
  "kind": 14,
  "role": "solver",
  "laws": [
   "few",
   "other"
  ],
  "secs": [
   40,
   75,
   120
  ],
  "status": "live"
 }
];
globalThis.TR.regions = [{"id":"next","name":"What comes next?"},{"id":"done","name":"What was done to it?"},{"id":"rule","name":"What is the rule?"},{"id":"true","name":"What must be true?"},{"id":"cause","name":"What made it happen?"},{"id":"much","name":"How much, how sure?"},{"id":"move","name":"What is the best move?"},{"id":"assume","name":"What did I assume?"},{"id":"life","name":"Real life"}];
globalThis.TR.landmarks = [{"id":"sequence","region":"next","name":"Keep it going"},{"id":"missing","region":"next","name":"Missing piece"},{"id":"flaw","region":"next","name":"One is wrong"},{"id":"hidden","region":"next","name":null},{"id":"transform","region":"done","name":"Draw the after"},{"id":"order","region":"done","name":"Do the same"},{"id":"carry","region":"done","name":"Same rule, new things"},{"id":"roles","region":"done","name":null},{"id":"sort","region":"rule","name":"In or out"},{"id":"guess","region":"rule","name":"Guess my rule"},{"id":"probe","region":"rule","name":"Probe the box"},{"id":"teach","region":"rule","name":"Teach the sorter"},{"id":"kinds","region":"rule","name":"Every jar its rule"},{"id":"moving","region":"rule","name":"Three cups"},{"id":"lineup","region":"true","name":"The queue"},{"id":"who","region":"true","name":"Who has what"},{"id":"constraint","region":"true","name":null},{"id":"truth","region":"true","name":"Truth-tellers"},{"id":"switch","region":"true","name":null},{"id":"knows","region":"true","name":"Who knows?"},{"id":"enough","region":"true","name":"Enough?"},{"id":"spark","region":"cause","name":"What lights it?"},{"id":"fault","region":"cause","name":"What broke?"},{"id":"setseen","region":"cause","name":null},{"id":"barter","region":"much","name":"Swap your way"},{"id":"mix","region":"much","name":null},{"id":"evidence","region":"much","name":"How sure?"},{"id":"works","region":"much","name":null},{"id":"routes","region":"move","name":"The cheapest way"},{"id":"crates","region":"move","name":"Moving day"},{"id":"last","region":"move","name":"Last move"},{"id":"rival","region":"move","name":null},{"id":"code","region":"move","name":"Crack the lock"},{"id":"impossible","region":"assume","name":"Impossible?"},{"id":"twoways","region":"assume","name":"Two ways"},{"id":"unspoken","region":"assume","name":null},{"id":"objection","region":"assume","name":null}];
globalThis.TR.traps = {};
globalThis.TR.unseen = ["teach.figures","probe.machines","truth","lineup","who","knows","code","sequence.numbers","barter","evidence","spark","box"];
