/* Made by tools/build.mjs from js/pwa/worker.js. Do not edit. */
const FILES = {"prefix":"tr-isoline-","version":"d8ae018b35d6","list":[["index.html","24f24a01cbc88fae"],["styles/font.css","583408a385d2aebf"],["styles/base.css","a9a6c9074b290155"],["styles/figures.css","aceb5ad6a480ce63"],["styles/grids.css","5c4254759b8194b0"],["styles/machines.css","17510b2be3ba0fdc"],["styles/last.css","f5612a4748d22fb2"],["styles/impossible.css","8e4ef60d5716ee2c"],["styles/truth.css","8bac9ba9da9dd3d3"],["styles/cases.css","18dd321363130bce"],["styles/app.css","db926cb759f6c7c8"],["js/core/base.js","f1c22360c53d80d1"],["data/params.js","3ef2166cf2550210"],["data/registry.js","7369d51a7e17587e"],["data/brand.js","33537e0127c552d3"],["js/core/place.js","a0466e1530fccdd6"],["js/engine/level.js","2e8324a7601e676a"],["js/engine/lines.js","373204ec609cef3c"],["js/core/store.js","407d764de8509513"],["js/worlds/figures.js","42e5f6eb953fb68e"],["js/places/missing.js","1c78b83463f064d6"],["js/places/teach.js","ceed412ebee212bd"],["data/ideas/missing.js","a05c2500fca23ac7"],["data/ideas/teach.js","54aa5e16b9c3925d"],["js/worlds/grids.js","11673618ea115d76"],["js/places/order.js","cc4180b32b9f3a16"],["data/ideas/order.js","c8ad3ab146242acc"],["js/worlds/machines.js","c093ba12672257e2"],["js/places/probe.js","497e37086eaf744a"],["data/ideas/probe.js","6b1dfca7b64e4230"],["data/daily.js","5f5ef3dc3dd6e233"],["js/places/last.js","521905d3c7683ef8"],["data/ideas/last.js","46ece46dd2940d50"],["js/places/impossible.js","c782fdbf080eb2b7"],["data/ideas/impossible.js","5ebf70f1d905dad3"],["js/places/truth.js","cf3cd4883a5fdd6e"],["data/ideas/truth.js","132264ff1dbbffc5"],["js/cases/worlds.js","505b52ff5d4b6b6a"],["js/cases/cases.js","e833ec71e8d9c49a"],["data/cases.js","1a33ed2fc1887b1f"],["data/cases2.js","d74dac4c0fe69886"],["data/laws.js","2d56fc6388eea891"],["js/engine/composer.js","2a4a9148fae9dc7d"],["js/engine/record.js","ffd38f00820d071c"],["js/core/sound.js","10b036c67652b14d"],["js/ui/dom.js","6440b023ecb77c6a"],["js/ui/item.js","c708ad55ba4eb1ee"],["js/ui/map.js","fc4028df01d87f36"],["js/ui/line.js","6e2f5332edc54205"],["js/ui/daily.js","acbaa1660b964de2"],["js/ui/you.js","702cc2c745435abb"],["js/ui/playtest.js","238023b760ba7e2e"],["js/ui/install.js","bd0ae8e71b778578"],["js/ui/flow.js","0d126b623e4a3ad0"],["js/ui/app.js","58405ce8d3f03a64"],["manifest.webmanifest","0340ff788d5ecd4a"],["assets/fonts/recursive.woff2","bda8bb8f02a021cb"],["assets/icon-180.png","f3be5b5e5dbc9f36"],["assets/icon-192.png","98ff147dab3101dd"],["assets/icon-512.png","c85f5345a1aabbd9"]]};
/* The service worker. tools/build.mjs puts the list of files in front of this text and writes sw.js; js/ui/install.js registers it,
   only from a web address, never in the single file, a frame, a file page or a test browser.
   One cache per version. Every file is checked against the hash the build wrote, so an install never mixes two deploys: a server
   that still hands out an older copy makes the install fail, and the browser tries again later. Files that did not change are taken
   over from the last version. A new version waits until no page uses the old one, or until the player taps "Update now".
   Expects FILES = { prefix, version, list: [[path, hash]] }. */
'use strict';
const CACHE = FILES.prefix + FILES.version, SCOPE = new URL(self.registration.scope), abs = p => new URL(p, SCOPE).href, HASH = 'x-file-hash';
const mine = k => k.startsWith(FILES.prefix) && k !== CACHE;
async function fetchChecked([path, hash]) {
  const res = await fetch(abs(path), { cache: 'no-cache', credentials: 'same-origin' }); if (!res.ok) throw new Error(path + ': ' + res.status);
  const body = await res.arrayBuffer(), got = [...new Uint8Array(await crypto.subtle.digest('SHA-256', body)).slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('');
  if (got !== hash) throw new Error(path + ': not this version yet');
  return new Response(body, { status: 200, headers: { 'content-type': res.headers.get('content-type') || 'application/octet-stream', [HASH]: hash } });
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  for (const k of (await caches.keys()).filter(mine)) {
    const old = await caches.open(k);
    await Promise.all(FILES.list.map(async f => { const r = await old.match(abs(f[0])); if (r && r.headers.get(HASH) === f[1] && !(await cache.match(abs(f[0])))) await cache.put(abs(f[0]), r); }));
  }
  const todo = FILES.list.slice();
  await Promise.all(Array.from({ length: 6 }, async () => { for (let f; (f = todo.shift());) if (!(await cache.match(abs(f[0])))) await cache.put(abs(f[0]), await fetchChecked(f)); }));
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of (await caches.keys()).filter(mine)) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const url = new URL(e.request.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  let p = decodeURIComponent(url.pathname.slice(SCOPE.pathname.length)); if (e.request.mode === 'navigate' && (p === '' || p === 'index.html')) p = 'index.html';
  if (!FILES.list.some(f => f[0] === p)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(abs(p))).then(hit => hit || fetch(e.request)));
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'now') self.skipWaiting(); });
