/* Made by tools/build.mjs from docs/dev/catalogue.json and data/live.json. Do not edit. */
globalThis.TR.registry = [
 {
  "id": "teach.figures",
  "place": "teach",
  "hill": "teach",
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
  "hill": "order",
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
  "hill": "probe",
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
  "hill": "missing",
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
  "hill": "last",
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
  "hill": "impossible",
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
  "hill": "truth",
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
  "hill": "transform",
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
  "hill": "twoways",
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
  "hill": "flaw",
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
  "hill": "sort",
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
  "hill": "guess",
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
  "hill": "carry",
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
  "hill": "sequence",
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
  "hill": "kinds",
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
  "hill": "lineup",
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
  "hill": "who",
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
  "hill": "knows",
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
  "hill": "enough",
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
  "hill": "spark",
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
  "hill": "fault",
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
  "hill": "barter",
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
  "hill": "evidence",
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
  "hill": "routes",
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
  "hill": "crates",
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
  "hill": "code",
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
  "hill": "moving",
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
 },
 {
  "id": "sequence.strings",
  "place": "sequence.strings",
  "hill": "sequence",
  "world": "strings",
  "region": "next",
  "kind": 1,
  "role": "solver",
  "laws": [
   "round",
   "key",
   "two"
  ],
  "secs": [
   14,
   27,
   41
  ],
  "status": "live"
 },
 {
  "id": "sort.strings",
  "place": "sort.strings",
  "hill": "sort",
  "world": "strings",
  "region": "rule",
  "kind": 2,
  "role": "solver",
  "laws": [],
  "secs": [
   28,
   50,
   85
  ],
  "status": "live"
 },
 {
  "id": "sequence.networks",
  "place": "sequence.networks",
  "hill": "sequence",
  "world": "networks",
  "region": "next",
  "kind": 1,
  "role": "solver",
  "laws": [
   "narrow",
   "round"
  ],
  "secs": [
   18,
   32,
   50
  ],
  "status": "live"
 },
 {
  "id": "roles.networks",
  "place": "roles.networks",
  "hill": "roles",
  "world": "networks",
  "region": "done",
  "kind": 5,
  "role": "solver",
  "laws": [],
  "secs": [
   20,
   42,
   72
  ],
  "status": "live"
 },
 {
  "id": "switch",
  "place": "switch",
  "hill": "switch",
  "world": "",
  "region": "true",
  "kind": 9,
  "role": "solver",
  "laws": [
   "if",
   "back",
   "key"
  ],
  "secs": [
   22,
   45,
   80
  ],
  "status": "live"
 },
 {
  "id": "mix",
  "place": "mix",
  "hill": "mix",
  "world": "",
  "region": "much",
  "kind": 10,
  "role": "solver",
  "laws": [
   "many",
   "narrow"
  ],
  "secs": [
   14,
   28,
   50
  ],
  "status": "live"
 },
 {
  "id": "works",
  "place": "works",
  "hill": "works",
  "world": "",
  "region": "much",
  "kind": 13,
  "role": "solver",
  "laws": [
   "other",
   "many"
  ],
  "secs": [
   20,
   38,
   65
  ],
  "status": "live"
 },
 {
  "id": "unspoken",
  "place": "unspoken",
  "hill": "unspoken",
  "world": "",
  "region": "assume",
  "kind": 6,
  "role": "solver",
  "laws": [],
  "secs": [
   35,
   80,
   170
  ],
  "status": "live"
 },
 {
  "id": "hands",
  "place": "hands",
  "hill": "hands",
  "world": "",
  "region": "move",
  "kind": 11,
  "role": "planner",
  "laws": [
   "narrow",
   "back"
  ],
  "secs": [
   30,
   60,
   110
  ],
  "status": "live"
 },
 {
  "id": "rival",
  "place": "rival",
  "hill": "rival",
  "world": "",
  "region": "move",
  "kind": 12,
  "role": "rival",
  "laws": [
   "key",
   "few",
   "many"
  ],
  "secs": [
   40,
   70,
   120
  ],
  "status": "live"
 },
 {
  "id": "constraint",
  "place": "constraint",
  "hill": "constraint",
  "world": "",
  "region": "true",
  "kind": 8,
  "role": "solver",
  "laws": [],
  "secs": [
   45,
   90,
   160
  ],
  "status": "live"
 },
 {
  "id": "setseen",
  "place": "setseen",
  "hill": "setseen",
  "world": "",
  "region": "cause",
  "kind": 4,
  "role": "tester",
  "laws": [
   "other"
  ],
  "secs": [
   35,
   66,
   115
  ],
  "status": "live"
 },
 {
  "id": "carry.strings",
  "place": "carry.strings",
  "hill": "carry",
  "world": "strings",
  "region": "done",
  "kind": 5,
  "role": "solver",
  "laws": [
   "order",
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
  "id": "probe.strings",
  "place": "probe.strings",
  "hill": "probe",
  "world": "strings",
  "region": "rule",
  "kind": 4,
  "role": "tester",
  "laws": [
   "never",
   "order"
  ],
  "secs": [
   42,
   76,
   125
  ],
  "status": "live"
 },
 {
  "id": "teach.strings",
  "place": "teach.strings",
  "hill": "teach",
  "world": "strings",
  "region": "rule",
  "kind": 21,
  "role": "teacher",
  "laws": [],
  "secs": [
   28,
   48,
   80
  ],
  "status": "live"
 },
 {
  "id": "missing.grids",
  "place": "missing.grids",
  "hill": "missing",
  "world": "grids",
  "region": "next",
  "kind": 1,
  "role": "solver",
  "laws": [
   "two"
  ],
  "secs": [
   24,
   50,
   85
  ],
  "status": "live"
 },
 {
  "id": "guess.numbers",
  "place": "guess.numbers",
  "hill": "guess",
  "world": "numbers",
  "region": "rule",
  "kind": 4,
  "role": "tester",
  "laws": [],
  "secs": [
   40,
   74,
   120
  ],
  "status": "live"
 },
 {
  "id": "flaw.numbers",
  "place": "flaw.numbers",
  "hill": "flaw",
  "world": "numbers",
  "region": "next",
  "kind": 1,
  "role": "solver",
  "laws": [
   "two"
  ],
  "secs": [
   20,
   38,
   62
  ],
  "status": "live"
 },
 {
  "id": "order.machines",
  "place": "order.machines",
  "hill": "order",
  "world": "machines",
  "region": "done",
  "kind": 20,
  "role": "programmer",
  "laws": [
   "order",
   "back",
   "key"
  ],
  "secs": [
   36,
   64,
   105
  ],
  "status": "live"
 },
 {
  "id": "twoways.machines",
  "place": "twoways.machines",
  "hill": "twoways",
  "world": "machines",
  "region": "assume",
  "kind": 6,
  "role": "solver",
  "laws": [],
  "secs": [
   48,
   88,
   145
  ],
  "status": "live"
 },
 {
  "id": "sequence.grids",
  "place": "sequence.grids",
  "hill": "sequence",
  "world": "grids",
  "region": "next",
  "kind": 1,
  "role": "solver",
  "laws": [
   "round"
  ],
  "secs": [
   18,
   34,
   52
  ],
  "status": "live"
 },
 {
  "id": "sort.grids",
  "place": "sort.grids",
  "hill": "sort",
  "world": "grids",
  "region": "rule",
  "kind": 2,
  "role": "solver",
  "laws": [],
  "secs": [
   32,
   58,
   95
  ],
  "status": "live"
 },
 {
  "id": "teach.numbers",
  "place": "teach.numbers",
  "hill": "teach",
  "world": "numbers",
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
  "id": "twoways.numbers",
  "place": "twoways.numbers",
  "hill": "twoways",
  "world": "numbers",
  "region": "assume",
  "kind": 6,
  "role": "solver",
  "laws": [],
  "secs": [
   45,
   82,
   135
  ],
  "status": "live"
 },
 {
  "id": "order.drawing",
  "place": "order.drawing",
  "hill": "order",
  "world": "drawing",
  "region": "done",
  "kind": 20,
  "role": "programmer",
  "laws": [
   "round"
  ],
  "secs": [
   55,
   100,
   165
  ],
  "status": "live"
 }
];
globalThis.TR.regions = [{"id":"next","name":"What comes next?"},{"id":"done","name":"What was done to it?"},{"id":"rule","name":"What is the rule?"},{"id":"true","name":"What must be true?"},{"id":"cause","name":"What made it happen?"},{"id":"much","name":"How much, how sure?"},{"id":"move","name":"What is the best move?"},{"id":"assume","name":"What did I assume?"},{"id":"life","name":"Real life"}];
globalThis.TR.landmarks = [{"id":"sequence","region":"next","name":"Keep it going"},{"id":"missing","region":"next","name":"Missing piece"},{"id":"flaw","region":"next","name":"One is wrong"},{"id":"hidden","region":"next","name":null},{"id":"transform","region":"done","name":"Draw the after"},{"id":"order","region":"done","name":"Do the same"},{"id":"carry","region":"done","name":"Same rule, new things"},{"id":"roles","region":"done","name":"Same roles"},{"id":"sort","region":"rule","name":"In or out"},{"id":"guess","region":"rule","name":"Guess my rule"},{"id":"probe","region":"rule","name":"Probe the box"},{"id":"teach","region":"rule","name":"Teach the sorter"},{"id":"kinds","region":"rule","name":"Every jar its rule"},{"id":"moving","region":"rule","name":"Three cups"},{"id":"lineup","region":"true","name":"The queue"},{"id":"who","region":"true","name":"Who has what"},{"id":"constraint","region":"true","name":"Constraint grids"},{"id":"truth","region":"true","name":"Truth-tellers"},{"id":"switch","region":"true","name":"Switchboard"},{"id":"knows","region":"true","name":"Who knows?"},{"id":"enough","region":"true","name":"Enough?"},{"id":"spark","region":"cause","name":"What lights it?"},{"id":"fault","region":"cause","name":"What broke?"},{"id":"setseen","region":"cause","name":"Set or seen"},{"id":"barter","region":"much","name":"Swap your way"},{"id":"mix","region":"much","name":"Mixtures"},{"id":"evidence","region":"much","name":"How sure?"},{"id":"works","region":"much","name":"Does it work?"},{"id":"routes","region":"move","name":"The cheapest way"},{"id":"crates","region":"move","name":"Moving day"},{"id":"hands","region":"move","name":"Two hands"},{"id":"last","region":"move","name":"Last move"},{"id":"rival","region":"move","name":"Read the rival"},{"id":"code","region":"move","name":"Crack the lock"},{"id":"impossible","region":"assume","name":"Impossible?"},{"id":"twoways","region":"assume","name":"Two ways"},{"id":"unspoken","region":"assume","name":"Unspoken rules"},{"id":"objection","region":"assume","name":null}];
globalThis.TR.traps = {"teach.figures":{"settle":[100,100,100,100,100,100,100,100,100,100,100,100]},"order.grids":{"fits":[19,4,0,40,60,80,100,100,100,100,100,100]},"probe.machines":{"fits":[0,0,0,0,0,0,0,0,0,17,20,0],"settle":[100,100,100,100,100,100,83,83,100,83,80,100],"else":[0,0,0,0,0,0,17,17,0,0,0,0]},"missing.figures":{"fits":[13,6,56,56,100,100,100,79,79,92,100,100]},"last":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"impossible":{},"truth":{"fits":[58,50,54,88,69,63,56,50,56,69,75,50]},"transform.grids":{"fits":[100,92,97,100,100,100,100,100,100,100,100,100]},"twoways.grids":{"fits":[100,100,100,100,100,100,0,0,0,0,0,0],"settle":[0,0,0,0,0,0,100,100,100,100,100,100]},"flaw.figures":{"fits":[83,69,81,65,84,90,92,67,56,100,88,79]},"sort.figures":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"guess.figures":{"settle":[69,60,73,83,81,68,72,75,67,92,83,84]},"carry.figures":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"sequence.numbers":{"fits":[100,63,75,80,100,100,100,100,100,100,100,100]},"kinds":{"fits":[100,97,100,100,100,100,100,100,100,100,100,100]},"lineup":{"fits":[88,88,100,100,100,98,100,92,98,95,97,88]},"who":{"fits":[88,100,100,98,100,97,100,92,100,100,97,100]},"knows":{"fits":[75,100,100,100,100,100,100,100,100,100,100,100]},"enough":{"else":[69,63,88,72,80,78,85,85,72,73,75,88]},"spark":{"settle":[50,67,67,67,75,83,100,100,100,89,90,85]},"fault":{"fits":[100,100,100,100,100,100,100,100,80,60,25,33],"settle":[0,0,0,0,0,0,0,0,20,40,75,67]},"barter":{},"evidence":{"else":[69,92,97,98,100,98,96,95,96,98,100,96]},"routes":{},"crates":{},"code":{"fits":[100,100,100,100,0,0,0,20,60,75,75,75],"settle":[0,0,0,0,100,100,100,80,40,25,25,25]},"moving":{"fits":[81,88,68,69,67,63,54,66,65,66,78,56],"else":[0,0,20,27,23,30,32,23,23,25,16,28]},"sequence.strings":{"fits":[100,100,100,100,100,100,100,78,78,100,100,100]},"sort.strings":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"sequence.networks":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"roles.networks":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"switch":{"fits":[0,25,40,40,30,33,34,21,43,50,52,53],"else":[100,75,60,60,70,68,66,79,57,50,48,48]},"mix":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"works":{"fits":[29,25,25,0,33,25,50,40,80,80,75,75],"else":[33,21,67,96,63,63,50,60,20,20,25,25]},"unspoken":{},"hands":{},"rival":{"fits":[100,100,100,100,100,100,100,100,100,80,80,75]},"constraint":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"setseen":{"fits":[100,100,100,70,14,17,33,20,29,38,29,25],"settle":[0,0,0,0,43,17,0,20,29,25,29,25],"else":[0,0,0,30,43,67,67,60,43,38,43,50]},"carry.strings":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"probe.strings":{"settle":[100,100,100,100,100,100,100,100,100,100,100,100]},"teach.strings":{"settle":[100,100,100,100,100,100,100,100,100,100,100,100]},"missing.grids":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"guess.numbers":{"settle":[75,84,79,69,54,71,71,71,69,88,78,83]},"flaw.numbers":{"fits":[44,25,0,50,75,100,100,100,75,40,50,33]},"order.machines":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"twoways.machines":{"fits":[100,100,100,100,100,100,0,0,0,0,0,0],"settle":[0,0,0,0,0,0,100,100,100,100,100,100]},"sequence.grids":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"sort.grids":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"teach.numbers":{"settle":[100,100,100,100,100,100,100,100,100,100,100,100]},"twoways.numbers":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"order.drawing":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]},"box":{"fits":[100,100,100,100,100,100,100,100,100,100,100,100]}};
globalThis.TR.unseen = ["teach.figures","probe.machines","truth","lineup","who","knows","code","sequence.numbers","barter","evidence","spark","box","vcopy","vgrain","vbang","vcases","vtongues","vkin"];
