"""Moves finished types from "next" to the game: python3 tools/golive.py <type> [<type> …] | all
Files of the place go behind the worlds and places in tools/manifest.json, the type into data/live.json. Then: node tools/build.mjs, node tests/digest.test.mjs --write, the season tests."""
import json, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parents[1]; M = R / 'tools/manifest.json'; L = R / 'data/live.json'
man = json.loads(M.read_text()); live = json.loads(L.read_text()); nx = man['next']; ids = list(nx['types']) if sys.argv[1:] == ['all'] else sys.argv[1:]
for t in ids: assert t in nx['types'], t + ' does not wait under "next"'
places = {t.split('.')[0] for t in ids}; stem = lambda f: pathlib.PurePath(f).stem; rest = {t.split('.')[0] for t in nx['types'] if t not in ids}
move = lambda f: stem(f) in places or (stem(f) not in rest)      # a file that belongs to no waiting place (a world) goes with the first type
e = [f for f in nx['engine'] if move(f)]; c = [f for f in nx['css'] if move(f)]; at = man['engine'].index('js/cases/worlds.js')
late = [f for f in e if stem(f) == 'box']; man['engine'][at:at] = [f for f in e if f not in late]; at = man['engine'].index('data/cases2.js') + 1; man['engine'][at:at] = late      # claims about cards use the drawing of the cases
at = man['css'].index('styles/app.css'); man['css'][at:at] = c
nx['engine'] = [f for f in nx['engine'] if f not in e]; nx['css'] = [f for f in nx['css'] if f not in c]; nx['types'] = [t for t in nx['types'] if t not in ids]; live['types'] += ids
M.write_text(json.dumps(man, indent=2, ensure_ascii=False) + '\n'); L.write_text(json.dumps(live, indent=1, ensure_ascii=False) + '\n'); print('moved', len(ids), 'types,', len(e), 'scripts,', len(c), 'styles')
