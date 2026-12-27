/* The playtest is on by itself in a test build only: the build switch, a new save, saves from a test build, the report, and the file that goes with a release. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { load, ok, end, root } from './load.mjs';
const TR = load(), run = (c, a) => spawnSync(c, a, { cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { PYTHONDONTWRITEBYTECODE: '1' }) }), read = f => fs.readFileSync(f, 'utf8');

/* ---------- saves ---------- */
const was = TR.brand.test, old = more => { TR.brand.test = true; const S = TR.store.fresh(); Object.assign(S.settings, more); TR.brand.test = false; return S; };
TR.brand.test = true; ok(TR.store.fresh().settings.playtest === true, 'a test build: a new save has the playtest on');
{ const S = TR.store.fresh(); ok(TR.store.migrate(TR.clone(S)).settings.playtest === true, 'a test build leaves its saves alone'); S.settings.playtest = false; ok(TR.store.migrate(S).settings.playtest === false, 'and somebody who switched it off'); }
TR.brand.test = false; ok(TR.store.fresh().settings.playtest === false, 'a release: a new save has it off');
ok(TR.store.migrate(old({})).settings.playtest === false, 'a save from a test build: it goes off');
{ const S = old({}); S.v = 1; ok(TR.store.migrate(S).settings.playtest === false, 'and from an older one'); }
{ let S = TR.store.migrate(old({})); Object.assign(S.settings, { playtest: true, playtestChosen: true }); for (let i = 0; i < 3; i++) S = TR.store.migrate(TR.clone(S)); ok(S.settings.playtest === true, 'who switches it on keeps it'); S.settings.playtest = false; ok(TR.store.migrate(S).settings.playtest === false, 'and off is off'); }
{ const S = old({}), b = TR.store.readBackup(JSON.stringify({ format: 'tr-backup', v: S.v, core: S, rows: [], events: [] })); ok(b.ok && b.core.settings.playtest === false, 'a backup from a test build brings no playtest along'); }
delete TR.brand.test; ok(TR.store.fresh().settings.playtest === false, 'nothing said: off'); TR.brand.test = was;

/* ---------- the build ---------- */
const at = path.join(os.tmpdir(), 'isoline-release-' + process.pid), before = read(path.join(root, 'data/brand.js')), file = TR.brand.file + '.html';
const r = run('node', ['tools/build.mjs', '--release', '--out', at]); ok(r.status === 0, 'a release build: ' + r.stdout + r.stderr);
ok(/"test": false/.test(read(path.join(at, 'data/brand.js'))) && read(path.join(root, 'data/brand.js')) === before, 'it says that this is no test, and only in its own folder');
const one = read(path.join(at, 'dist/release', file)); ok(/"test": false/.test(one) && !/"test": true/.test(one) && one === read(path.join(at, 'dist', file)), 'the file for the release');
{ const list = JSON.parse(/const FILES = (\{.*\});/.exec(read(path.join(at, 'sw.js')))[1]).list; ok(list.length > 100 && list.every(([f]) => fs.existsSync(path.join(at, f))), 'every file the page loads lies in the folder'); }
ok(run('python3', ['tools/privacy_check.py', '--release', path.join(at, 'dist/release', file)]).status === 0, 'the privacy check lets it through');
fs.writeFileSync(path.join(at, 'x.html'), one.replace('"test": false', '"test": true')); ok(run('python3', ['tools/privacy_check.py', '--release', path.join(at, 'x.html')]).status === 1, 'and stops one with the playtest on');
ok(run('node', ['tools/build.mjs', '--relaese']).status === 2, 'a word the build doesn’t know stops it'); fs.rmSync(at, { recursive: true, force: true });
end('release');
