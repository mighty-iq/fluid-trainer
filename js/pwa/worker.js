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
