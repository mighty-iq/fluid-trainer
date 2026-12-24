"""Moves finished types from "next" to the game: python3 tools/golive.py <type> [<type> …] | all [--dry] [--root <folder>]
Moves the files of these types and nobody else's. <name> is the type with a dash for the dot: js/places/<name>.js, data/ideas/<name>.js, styles/<name>.css. A new world goes along with the first type that draws with it
(by the type's name, or because its files say so); it stands in front of all places. A file that uses the drawing of the everyday cases goes behind them.
--dry only says what would move. Exit 1, and nothing is written, if a type doesn't wait or has no files.
Then: node tools/build.mjs, node tools/traps.mjs, node tests/digest.test.mjs --write, node tests/season.test.mjs, node tests/loop.test.mjs. A type that can be played without sight also has to be written into "unseen" in data/live.json by hand."""
import json, pathlib, re, sys
a = sys.argv[1:]; dry = '--dry' in a; R = pathlib.Path(a[a.index('--root') + 1]) if '--root' in a else pathlib.Path(__file__).resolve().parents[1]; a = [x for i, x in enumerate(a) if x not in ('--dry', '--root') and (not i or a[i - 1] != '--root')]
M = R / 'tools/manifest.json'; L = R / 'data/live.json'; man = json.loads(M.read_text(encoding='utf8')); nx = man['next']; ids = list(nx['types']) if a == ['all'] else a
if not ids: sys.exit(__doc__)
name = lambda t: t.replace('.', '-'); WORLD = {'strings': 'strings', 'networks': 'networks', 'machines': 'cards', 'drawing': 'cards'}      # by the part behind the dot
text = lambda f: (R / f).read_text(encoding='utf8') if (R / f).exists() else ''; bad = [t + ' does not wait under "next"' for t in ids if t not in nx['types']] + [f'{t}: {f} is not there' for t in ids for f in (f'js/places/{name(t)}.js', f'data/ideas/{name(t)}.js') if not text(f)]
if bad: sys.exit('\n'.join(bad))
mine = {name(t) for t in ids}; stem = lambda f: pathlib.PurePosixPath(f).stem; waits = [stem(f) for f in nx['engine'] if f.startswith('js/worlds/')]; needs = {WORLD.get(t.split('.')[1]) for t in ids if '.' in t} & set(waits)
while True:      # a world may draw with another one
    code = ''.join(text(f) for f in nx['engine'] if stem(f) in mine or f.startswith('js/worlds/') and stem(f) in needs); more = {w for w in waits if re.search(r'worlds\.' + w + r'\b|worlds\[.' + w + r'.\]', code)} - needs
    if not more: break
    needs |= more
moves = lambda f: stem(f) in needs if f.startswith('js/worlds/') else stem(f) in mine or f.startswith('styles/') and stem(f) in needs
e = [f for f in nx['engine'] if moves(f)]; c = [f for f in nx['css'] if moves(f)]; late = {stem(f) for f in e if re.search(r'TR\.cases\b', text(f)) and not f.startswith('js/worlds/')}
back = [f for f in e if stem(f) in late]; front = [f for f in e if f not in back]; gone = [f for f in c if not text(f)]
print('types:   ' + ', '.join(ids) + '\nscripts: ' + ', '.join(front) + ('\nbehind the cases: ' + ', '.join(back) if back else '') + '\nstyles:  ' + (', '.join(f for f in c if f not in gone) or 'none'))
if dry: sys.exit(0)
E = man['engine']; at = E.index('js/cases/worlds.js'); E[at:at] = front; at = E.index('data/cases2.js') + 1; E[at:at] = back; at = man['css'].index('styles/app.css'); man['css'][at:at] = [f for f in c if f not in gone]
nx['engine'] = [f for f in nx['engine'] if f not in e]; nx['css'] = [f for f in nx['css'] if f not in c]; nx['types'] = [t for t in nx['types'] if t not in ids]
live = L.read_text(encoding='utf8'); block = re.search(r'"types": \[[^\]]*\]', live); types = json.loads('{' + block.group(0) + '}')['types'] + ids; out = live[:block.start()] + '"types": [\n' + ',\n'.join('  ' + json.dumps(t) for t in types) + '\n ]' + live[block.end():]; json.loads(out)
M.write_text(json.dumps(man, indent=2, ensure_ascii=False) + '\n', encoding='utf8'); L.write_text(out, encoding='utf8'); print(f'moved {len(ids)} types, {len(e)} scripts, {len(c) - len(gone)} styles; {len(nx["types"])} types still wait')
