/* Small tools for the screens: view size, swapping html so that pieces glide, sheets, toasts, saving files. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui = { calm: false, fs: 1 };
  const D = document;
  U.$ = (q, el) => (el || D).querySelector(q);
  U.$$ = (q, el) => [...(el || D).querySelectorAll(q)];
  U.el = html => { const t = D.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  U.view = () => { const w = innerWidth, h = innerHeight; return { w, h, wide: w > h && h < 480, large: w >= 900 && h >= 800 }; };
  /* the text size: the player's choice, a little more in a large window */
  U.size = pct => { U.fs = pct / 100 * (U.view().large ? 1.15 : 1); document.documentElement.style.setProperty('--fs', U.fs); return U.fs; };
  U.wait = ms => new Promise(ok => setTimeout(ok, ms));
  U.reduced = () => U.calm || (globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /** Puts new html into el. Pieces with the same data-k glide from their old place to the new one. */
  U.swap = function (el, html, ms) {
    const old = new Map();
    if (!U.reduced()) for (const n of el.querySelectorAll('[data-k]')) old.set(n.dataset.k, n.getBoundingClientRect());
    const focus = D.activeElement && el.contains(D.activeElement) ? D.activeElement.dataset.do : null;
    el.innerHTML = html;
    for (const n of el.querySelectorAll('[data-do]')) if (n.tagName !== 'BUTTON' && n.tagName !== 'INPUT') { n.setAttribute('tabindex', '0'); n.setAttribute('role', 'button'); }
    if (focus) { const n = el.querySelector('[data-do="' + CSS.escape(focus) + '"]'); if (n) n.focus({ preventScroll: true }); }
    if (!old.size) return;
    for (const n of el.querySelectorAll('[data-k]')) {
      const a = old.get(n.dataset.k), b = n.getBoundingClientRect();
      if (!a) { n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); continue; }
      let dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2;
      if (Math.abs(dx) + Math.abs(dy) < 1.5) continue;
      if (n.ownerSVGElement) { const m = n.ownerSVGElement.getScreenCTM(); if (m && m.a) { dx /= m.a; dy /= m.d; } }
      const own = n.ownerSVGElement && n.getAttribute('transform') ? n.getAttribute('transform').replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/, '$1px,$2px') : '';
      n.animate([{ transform: `translate(${dx}px,${dy}px) ${own}` }, { transform: own || 'none' }], { duration: ms || 260, easing: 'cubic-bezier(.2,.75,.25,1)' });
    }
  };

  /* ---------- sheets and toasts ---------- */
  let sheet = null;
  U.sheet = function (html, o) {
    o = o || {}; U.closeSheet();
    const back = D.activeElement, el = U.el(`<div class="sheet-back"><div class="sheet ${o.cls || ''}" role="dialog" aria-modal="true" aria-label="${TR.esc(o.label || 'Dialog')}">${html}</div></div>`);
    D.body.append(el);
    const close = () => { if (sheet && sheet.el === el) { el.remove(); sheet = null; if (back && back.isConnected) back.focus({ preventScroll: true }); if (o.onClose) o.onClose(); } };
    sheet = { el, close, locked: !!o.locked };
    el.addEventListener('click', e => {
      if (e.target === el && !o.locked) return close();
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'close') return close();
      if (o.on) o.on(b.dataset.act, b, close, el);
    });
    el.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const f = U.$$('button,a[href],input,textarea,select', el).filter(x => !x.disabled && x.offsetParent); if (!f.length) return;
      const i = f.indexOf(D.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    });
    const first = U.$('[data-first]', el) || U.$('button,a[href]', el); if (first) first.focus({ preventScroll: true });
    return { el, close };
  };
  U.closeSheet = () => { if (sheet) sheet.close(); };
  U.sheetOpen = () => sheet;
  D.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet && !sheet.locked) { e.stopImmediatePropagation(); sheet.close(); } }, true);
  U.toast = function (text) {
    const old = U.$('.toast'); if (old) old.remove();
    const el = U.el(`<div class="toast" role="status">${TR.esc(text)}</div>`); D.body.append(el); setTimeout(() => el.remove(), 3600);
  };

  /* ---------- text out ---------- */
  U.copy = async function (text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* blocked: the old way */ }
    try {
      const t = D.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;top:0;opacity:0'; D.body.append(t); t.select();
      const ok = D.execCommand('copy'); t.remove(); return ok;
    } catch (e) { return false; }
  };
  /** Copy, or show the text so that it can be copied by hand. */
  U.give = async function (text, said) {
    if (await U.copy(text)) return U.toast(said || 'Copied.');
    U.sheet(`<h2>Copy this</h2><p>This page may not use the clipboard. Select the text and copy it.</p><textarea rows="8" readonly>${TR.esc(text)}</textarea><button class="btn" data-act="close">Close</button>`, { label: 'Copy this' });
    const t = U.$('.sheet textarea'); if (t) t.select();
  };
  U.file = async function (name, text) {
    try {
      const c = globalThis.claude, d = c && c.use ? await Promise.race([c.use('downloads'), U.wait(2500)]) : null; if (c && c.use) { if (!d) return false; await d.save({ filename: name, data: text }); return true; }
      const a = D.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; D.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); return true;
    } catch (e) { return false; }
  };
  U.icon = name => ({
    undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 3.5 9.5 8 14M4 9.5h9.5a5.5 5.5 0 0 1 0 11H9"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
    skip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 8 7-8 7M18 5v14"/></svg>',
    note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L20 8l-4-4L4 16z"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v13M6 12.5l6 6 6-6"/></svg>',
    eq: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 13 5 5L20 6"/></svg>',
    no: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  }[name] || '');
})();
