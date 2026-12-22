/* Build. node tools/build.mjs          writes data/params.js, data/registry.js, index.html, bench.html and dist/<name>.html (one file, everything inside)
            node tools/build.mjs --check  fails if a generated file in the repository is out of date */
import fs from 'node:fs'; import { createHash } from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = f => path.join(root, f), read = f => fs.readFileSync(at(f), 'utf8'), has = f => fs.existsSync(at(f));
const check = process.argv.includes('--check'); let stale = 0;
const out = (f, text, committed = true) => { if (check) { if (committed && (!has(f) || read(f) !== text)) { console.log('out of date: ' + f); stale++; } return; } fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), text); };
const strip = o => { if (Array.isArray(o)) return o.map(strip); if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('_')).map(([k, v]) => [k, strip(v)])); return o; };

/* ---------- data made from the plan's files ---------- */
const params = strip(JSON.parse(read('docs/dev/params.json')));
const makers = JSON.parse(read('tools/manifest.json')).engine.filter(f => has(f) && /^(js\/(worlds|places|cases)|data\/(ideas|cases|daily))/.test(f)), stamp = createHash('sha256').update(makers.map(read).join('\n')).digest('hex').slice(0, 10);
out('data/params.js', '/* Made by tools/build.mjs from docs/dev/params.json. Do not edit. */\nglobalThis.TR.params = ' + JSON.stringify(params) + ';\n/* Changes when anything that makes puzzles changes: an open puzzle of an older build is dealt anew. */\nglobalThis.TR.stamp = ' + JSON.stringify(stamp) + ';\n');
const cat = JSON.parse(read('docs/dev/catalogue.json')), live = JSON.parse(read('data/live.json'));
const reg = live.types.map(id => { const t = cat.types.find(x => x.id === id); if (!t) throw new Error('not in the catalogue: ' + id); return { id, place: t.place, world: t.world.toLowerCase(), region: t.region, kind: t.kind, role: t.role, laws: t.laws, secs: t.secs, status: 'live' }; });
const places = Object.values(cat.places).map(p => ({ id: p.id, region: p.region, name: live.types.some(i => cat.types.find(t => t.id === i).place === p.id) ? p.name : null }));
out('data/registry.js', '/* Made by tools/build.mjs from docs/dev/catalogue.json and data/live.json. Do not edit. */\nglobalThis.TR.registry = ' + JSON.stringify(reg, null, 1) + ';\nglobalThis.TR.regions = ' + JSON.stringify(cat.regions) + ';\nglobalThis.TR.landmarks = ' + JSON.stringify(places) + ';\n');

/* ---------- the pages ---------- */
const man = JSON.parse(read('tools/manifest.json')), css = man.css.filter(has), js = [...man.engine, ...man.ui].filter(has), miss = [...man.css, ...man.engine, ...man.ui].filter(f => !has(f));
if (miss.length) console.log('not there yet: ' + miss.join(', '));
const brand = JSON.parse(/TR\.brand\s*=\s*(\{[\s\S]*?\n\})\s*;/.exec(read('data/brand.js'))[1]);
const head = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${brand.name}</title>
<meta name="description" content="${brand.line}">
<meta name="author" content="The Chimera community">
<meta name="theme-color" content="#fbfbf8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#141618" media="(prefers-color-scheme: dark)">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(read('assets/icon.svg').trim())}">`;
const body = '\n</head>\n<body>\n<div id="app"><noscript>This app needs JavaScript.</noscript></div>\n';
const linked = extra => head + '\n' + css.map(f => `<link rel="stylesheet" href="${f}">`).join('\n') + body + js.filter(f => !extra || f !== 'js/ui/app.js').map(f => `<script src="${f}"></script>`).join('\n') + (extra || '') + '\n</body>\n</html>\n';
out('index.html', linked());
out('dist/bench.html', linked('\n<script src="../tools/bench.js"></script>').replace(/(href|src)="(?!data:|\.\.)/g, '$1="../'), false);
const font = `url("data:font/woff2;base64,${fs.readFileSync(at('assets/fonts/recursive.woff2')).toString('base64')}")`;
const styles = css.map(read).join('\n').replace(/url\("\.\.\/assets\/fonts\/recursive\.woff2"\)/, font);
const code = js.map(f => `/* ${f} */\n` + read(f)).join('\n').replace(/<\/script/gi, '<\\/script');
const licence = '<!-- ' + brand.name + '. Code: MIT. Texts: CC BY-SA 4.0. Typeface Recursive: SIL Open Font License 1.1, copyright 2019 The Recursive Project Authors. -->';
out('dist/' + brand.file + '.html', head + '\n' + licence + '\n<style>\n' + styles + '\n</style>' + body + '<script>\n' + code + '\n</script>\n</body>\n</html>\n', false);
if (!check) console.log('built ' + js.length + ' scripts, single file ' + Math.round(fs.statSync(at('dist/' + brand.file + '.html')).size / 1024) + ' KB');
process.exit(stale ? 1 : 0);
