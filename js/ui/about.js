/* The page About: what this is, how to train, what is measured, how it was made, licences, Chimera (data/about.js has the words). TR.showAbout(root, back) */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, esc = TR.esc, B = TR.brand;
  const people = n => n < 1 ? 'No person outside the project has tested it yet. If something is wrong, tell us.' : `${n === 1 ? 'One person has' : `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six'][n] || n} people have`} tried early versions so far. If something is wrong, tell us.`;
  /** Fills in what the build knows; *word* becomes bold. */
  const fill = t => esc(t.replace('{name}', B.name).replace('{version}', TR.version).replace('{kinds}', String(TR.registry.filter(t => !t.case).length)).replace('{played}', people(TR.about.played))).replace(/\*([^*]+)\*/g, '<b>$1</b>');
  TR.aboutHTML = () => `<h1>About ${esc(B.name)}</h1>${TR.about.parts.map(x => `<section><h2>${esc(x.h)}</h2>${x.p.map(p => `<p>${fill(p)}</p>`).join('')}${x.guide && B.address ? `<p><a href="${B.address}guide/${B.file}-guide.pdf" target="_blank" rel="noopener">The guide</a> says more, with every study behind it.</p>` : ''}</section>`).join('')}<section><h2>Chimera</h2><p>${esc(B.name)} ${esc(TR.about.chimera)} <a href="${B.chimera}" target="_blank" rel="noopener">discord.gg/chmr</a></p></section>`;
  TR.showAbout = (root, back) => { U.full(root, `<div class="about">${TR.aboutHTML()}</div>`, 'Back', back); const h = U.$('h1', root); if (h) { h.tabIndex = -1; h.focus(); } };
})();
