/* The app on the home screen: the service worker, the one offer, the page behind You → "… as an app". */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, B = TR.brand, I = TR.install = { prompt: null, done: false, ready: false, reg: null };
  const test = () => navigator.webdriver && !/[?&]sw=1(&|$)/.test(location.search);
  /** Only a page with a web address can be installed: not the single file, not a file page, not a preview frame, not a test browser. */
  I.possible = () => { try { return !globalThis.TR_SINGLE && 'serviceWorker' in navigator && self === top && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) && !test(); } catch (e) { return false; } };
  I.standalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
  I.ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  I.installed = () => I.done || I.standalone();
  const again = () => { if (document.body.dataset.at === 'page' && TR.app.state) TR.app.redraw(); };

  I.boot = function () {
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); I.prompt = e; again(); });      // the browser's own bar would lie over the answers
    addEventListener('appinstalled', () => { I.done = true; I.prompt = null; again(); });
    if (!I.possible()) return;
    navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).then(reg => {
      I.reg = reg; let last = Date.now(); const ready = () => { if (navigator.serviceWorker.controller) { I.ready = true; again(); } };
      if (reg.waiting) ready();
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') ready(); }); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 6 * 36e5) { last = Date.now(); reg.update().catch(() => {}); } });
    }).catch(e => TR.playtest.errors.push('service worker: ' + String(e && e.message || e).slice(0, 160)));
  };
  /** Never while somebody plays: the button stands on the pages between rounds only. */
  I.update = function () {
    const w = I.reg && I.reg.waiting; if (!w) return location.reload(); let once = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!once) { once = true; location.reload(); } }); w.postMessage({ type: 'now' });
  };
  I.go = async function () { const p = I.prompt; if (!p) return I.page(); I.prompt = null; try { p.prompt(); const c = await p.userChoice; if (c && c.outcome === 'accepted') I.done = true; } catch (e) { /* the browser said no */ } again(); };

  /** A line on the Play page: a new version, or the one offer after two finished visits. */
  I.notice = function (S) {
    if (I.ready) return `<div class="notice" role="status"><span>A new version is ready. It starts the next time you open ${TR.esc(B.name)}.</span><button class="btn sm" data-in="update">Update now</button></div>`;
    if (S.seen.install || I.installed() || !(I.prompt || (I.ios() && I.possible())) || (S.visits || 0) < TR.params.install.offer_after_visits) return '';
    return `<div class="notice" role="status"><span>${TR.esc(B.name)} can live on your home screen. It opens full screen and works without internet.</span><div class="row"><button class="btn sm" data-in="no">Not now</button><button class="btn sm go" data-in="yes">${I.prompt ? 'Install' : 'Show me how'}</button></div></div>`;
  };
  I.line = () => I.installed() ? 'It is on your home screen and works without internet' : I.prompt || (I.ios() && I.possible()) ? 'Put it on your home screen' : I.possible() ? 'How to put it on your home screen' : globalThis.TR_SINGLE ? 'This file already works without internet' : 'From its web address';
  I.page = function () {
    const where = B.address ? `<b>${TR.esc(B.address.replace(/^https:\/\//, ''))}</b>` : 'its web address', name = TR.esc(B.name); let html;
    if (I.installed()) html = `<p>${name} is on your home screen. It opens full screen and works without internet.</p>`;
    else if (I.prompt) html = `<p>It opens from your home screen, full screen, and works without internet. Your progress stays as it is.</p><button class="btn go" data-act="go" data-first>Install ${name}</button>`;
    else if (I.ios() && I.possible()) html = `<p>On iPhone and iPad the app on the home screen keeps <b>its own progress</b>, apart from the browser. So take yours along:</p><ol class="how"><li><button class="btn sm" data-act="copy">Copy my progress</button></li><li>In Safari tap Share, then <b>Add to Home Screen</b>, then Add.</li><li>Open ${name} from the home screen, tap <b>I have saved progress</b>, and paste.</li></ol><p class="sm mute">Other browsers on the iPhone have Add to Home Screen in their menu.</p>`;
    else if (I.possible()) html = `<p>This browser doesn’t offer it by itself. On Android use Chrome or Edge and choose <b>Install app</b> or <b>Add to Home screen</b> in the menu. On iPhone it is Safari’s Share button.</p>`;
    else if (globalThis.TR_SINGLE && !B.address) html = `<p>This is the single file. It already works without internet. Later you can also install ${name} from its web address.</p>`;
    else html = `<p>Open ${where} in the browser of your phone. From there ${name} goes on your home screen and works without internet.</p>`;
    U.sheet(`<h2>${name} as an app</h2>${html}<button class="btn" data-act="close">Close</button>`, { label: name + ' as an app', on: async (a, b, close) => { if (a === 'go') { close(); I.go(); } if (a === 'copy') U.give(await TR.store.backup(TR.app.state), 'Your progress is copied.'); } });
  };
  I.click = function (e, S) {
    const b = e.target.closest('[data-in]'); if (!b) return false; const a = b.dataset.in;
    if (a === 'update') I.update(); else if (a === 'page') I.page(); else { S.seen.install = 1; TR.app.save(); if (a === 'yes') I.go(); else TR.app.redraw(); }
    return true;
  };
})();
