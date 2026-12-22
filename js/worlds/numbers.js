/* World Numbers: the number pad (first part, by the lead). Everything else is added by the builder of Keep it going (sequence) and Same rule, new things (carry); others only call it. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.numbers = {};
  /** The pad, two rows of six keys, 106 px high. v: the number that stands there, or null. */
  W.pad = v => `<div class="nu-pad">${[1, 2, 3, 4, 5, 'del', 6, 7, 8, 9, 0].map(k => k === 'del' ? `<button class="key" data-do="del" aria-label="delete"${v === null ? ' disabled' : ''}><svg viewBox="0 0 24 18" width="24" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M8 2H22V16H8L2 9ZM12 6.500l5 5M17 6.500l-5 5"/></svg></button>` : `<button class="key num" data-do="d${k}">${k}</button>`).join('')}</div>`;
  /** The number after a key. old: it stands there from the last try, so the next digit replaces it. undefined: not a key of the pad. most: digits. */
  W.padTap = (v, old, id, most) => id === 'del' ? (v === null || old || v < 10 ? null : Math.floor(v / 10)) : /^d\d$/.test(id) ? (v === null || old || v === 0 || String(v).length >= (most || 2) ? +id[1] : v * 10 + +id[1]) : undefined;
  W.padKeys = () => Object.assign(Object.fromEntries([...'0123456789'].map(k => [k, 'd' + k])), { Delete: 'del' });
})();
