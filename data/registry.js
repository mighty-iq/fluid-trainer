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
 }
];
globalThis.TR.regions = [{"id":"next","name":"What comes next?"},{"id":"done","name":"What was done to it?"},{"id":"rule","name":"What is the rule?"},{"id":"true","name":"What must be true?"},{"id":"cause","name":"What made it happen?"},{"id":"much","name":"How much, how sure?"},{"id":"move","name":"What is the best move?"},{"id":"assume","name":"What did I assume?"},{"id":"life","name":"Real life"}];
globalThis.TR.landmarks = [{"id":"sequence","region":"next","name":null},{"id":"missing","region":"next","name":"Missing piece"},{"id":"flaw","region":"next","name":null},{"id":"hidden","region":"next","name":null},{"id":"transform","region":"done","name":null},{"id":"order","region":"done","name":"Give the order"},{"id":"carry","region":"done","name":null},{"id":"roles","region":"done","name":null},{"id":"sort","region":"rule","name":null},{"id":"guess","region":"rule","name":null},{"id":"probe","region":"rule","name":"Probe the box"},{"id":"teach","region":"rule","name":"Teach the sorter"},{"id":"kinds","region":"rule","name":null},{"id":"moving","region":"rule","name":null},{"id":"lineup","region":"true","name":null},{"id":"who","region":"true","name":null},{"id":"constraint","region":"true","name":null},{"id":"truth","region":"true","name":"Truth-tellers"},{"id":"switch","region":"true","name":null},{"id":"knows","region":"true","name":null},{"id":"enough","region":"true","name":null},{"id":"spark","region":"cause","name":null},{"id":"fault","region":"cause","name":null},{"id":"setseen","region":"cause","name":null},{"id":"barter","region":"much","name":null},{"id":"mix","region":"much","name":null},{"id":"evidence","region":"much","name":null},{"id":"works","region":"much","name":null},{"id":"routes","region":"move","name":null},{"id":"crates","region":"move","name":null},{"id":"last","region":"move","name":"Last move"},{"id":"rival","region":"move","name":null},{"id":"code","region":"move","name":null},{"id":"impossible","region":"assume","name":"Impossible?"},{"id":"twoways","region":"assume","name":null},{"id":"unspoken","region":"assume","name":null},{"id":"objection","region":"assume","name":null}];
