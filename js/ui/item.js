/* The item screen: one pattern for every place. Plate above, slot with a line of text and the tools, bar with the main button.
   States: answer -> (set) -> right | broke -> second -> right | told -> on. A sealed puzzle and a rung of the ladder end in `closed`: a verdict, and never the solution. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, LINE = 22, HEAD = 44, BAR = 56, IDLE = 60000;

  /* o: { role, dots: [n, i], title, note: a short text in the header ("1 of 2"), marks: [1|0 …] and of: 8 (a row of signs instead of dots), left: main button on the left,
          state, count, noSkip, onLabel, cue: a question that stands after the puzzle's own, unlimited: as many tries as it takes,
          sealed: one try, a verdict and nothing else · single: one try with the run, then on · help: true = Show me is there · helpKnown: its first page was seen, onHelpKnown()
          why: true = Skip asks for the reason before a first try · after: true = "What decided it?" may be asked once it is solved · quick: true = after a first try that was right, the quick answer can be watched
          onState(st), onFirst(ok, answer, st) → { expected }, onUndoFirst(), objects(): true if one more "My rule fits too" counts like a puzzle solved with help, onWrong(), onFitsNote(text), onPause(), onDone(result) }
     result: { recipe, first, second, solved, skipped, why: 'easy' | 'hard' | 'later' if it was asked, end, … as below, help: 0..3, helped: solved with help, helpBefore: help was taken before the first try,
               asked: null | { at, tap: what was tapped or null }, passed: "Pass" } */
  const HAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 12.500V5a1.700 1.700 0 0 1 3.400 0v5.500l5 1.100a2.300 2.300 0 0 1 1.800 2.500l-.5 3.900a3.500 3.500 0 0 1-3.500 3h-3.700a3.500 3.500 0 0 1-2.900-1.500l-3.800-5.400a1.500 1.500 0 0 1 2.200-2z"/></svg>';
  const FIRST = `<h2>Show me</h2><p>Help comes in three steps. You decide how far you go.</p><ol class="help-steps"><li><b>The question</b>What this puzzle asks.</li><li><b>Where to look</b>One finger on one thing.</li><li><b>The whole rule</b>That counts as a miss.</li></ol><p>Solved with help, it lights nothing, and another one of its kind comes back later.</p><button class="btn go" data-act="go" data-first>Show me the question</button><button class="btn" data-act="close">Not now</button>`;
  /** One tap on Skip, one on the reason, and it is gone. A tap beside the sheet goes back to the puzzle. */
  const WHY = `<h2>Why skip it?</h2><div class="why"><button class="btn" data-act="easy">Too easy</button><button class="btn" data-act="hard">Too hard</button><button class="btn" data-act="later">Not now</button></div><p class="sm mute">It helps to choose what comes next. To go back to this one, tap outside.</p>`;
  /** The row in the middle of the header. */
  const middle = o => { const n = o.note ? `<span class="inote">${TR.esc(o.note)}</span>` : ''; if (o.marks) { const of = o.of || 8, k = o.marks.length; return `<div class="dots marks" role="img" aria-label="Puzzle ${Math.min(of, k + 1)} of ${of}. ${o.marks.filter(Boolean).length} solved so far.">${Array.from({ length: of }, (_, i) => `<i class="${i < k ? o.marks[i] ? 'yes' : 'not' : i === k ? 'now' : ''}">${i < k ? U.icon(o.marks[i] ? 'ok' : 'no') : ''}</i>`).join('')}${n}</div>`; }
    return `<div class="dots" aria-label="${o.dots ? 'Puzzle ' + (o.dots[1] + 1) : ''}">${o.dots ? Array.from({ length: o.dots[0] }, (_, i) => `<i class="${i < o.dots[1] ? 'on' : i === o.dots[1] ? 'now' : ''}"></i>`).join('') : `<b${(o.title || '').length > 22 ? ' class="long"' : ''}>${TR.esc(o.title || '')}</b>`}${n}</div>`; };
  TR.itemScreen = function (root, item, o) {
    const p = TR.places[item.place];
    const st = o.state || { recipe: item.recipe, work: p.start(item), phase: 'answer', tries: 0, first: null, firstAnswer: null, end: null, ms: 0, tapMs: null, guide: item.guide ? 0 : null, verdict: null, fits: false, refuted: null };
    let undo = [], busy = false, stopRun = null, last = performance.now(), dead = false;
    root.innerHTML = `<div class="item">
      <header class="ihead"><button class="icon" data-ui="pause" aria-label="Pause">${U.icon('pause')}</button>${middle(o)}<button class="icon" data-ui="help" aria-label="How this screen works">?</button></header>
      <main class="plate"><div class="stage" role="group"></div></main>
      <section class="slot"><div class="line"><div class="say" aria-live="polite"></div></div><div class="tools"></div></section>
      <div class="look" hidden><i>${HAND}</i></div><footer class="bar"><button class="icon" data-ui="undo" aria-label="Undo">${U.icon('undo')}</button><button class="quiet ihelp" data-ui="show" hidden>${HAND}<span></span></button><button class="quiet" data-ui="skip">Skip</button><button class="quiet" data-ui="fits" hidden></button><button class="quiet" data-ui="quick" hidden>See the quick answer fail</button><span class="sp"></span><button class="go" data-ui="main"></button></footer></div>`;
    const E = { item: U.$('.item', root), stage: U.$('.stage', root), plate: U.$('.plate', root), slot: U.$('.slot', root), line: U.$('.line', root), say: U.$('.say', root), tools: U.$('.tools', root), undo: U.$('[data-ui=undo]', root), skip: U.$('[data-ui=skip]', root), fits: U.$('[data-ui=fits]', root), quick: U.$('[data-ui=quick]', root), show: U.$('[data-ui=show]', root), look: U.$('.look', root), bar: U.$('.bar', root), main: U.$('[data-ui=main]', root) };
    let box = null, known = !!o.helpKnown, asking = 0; const helps = TR.helps && TR.helps[item.place];
    E.item.classList.toggle('left', !!o.left);

    const clock = () => { const t = performance.now(); if (!document.hidden && !busy && (st.phase === 'answer' || st.phase === 'second')) st.ms += Math.min(t - last, IDLE); last = t; };
    const save = () => { clock(); if (o.onState) o.onState(st); };
    const value = () => p.value(item, st.work);
    const alike = (a, b) => p.same ? p.same(item, a, b) : TR.same(a, b);
    const answering = () => st.phase === 'answer' || st.phase === 'second';

    function measure() {
      const v = U.view(), wide = v.wide, line = Math.round(LINE * U.fs * 2) + 8, w = wide ? 360 : v.w;
      const most = Math.floor(v.h * (wide ? 1 : 0.6)) - line - (wide ? HEAD + BAR : 0);
      const toolsH = Math.min(most, Math.max(44, Math.round(p.toolsHeight(item, { w: Math.min(w, 560) - 24, h: v.h, wide }))));
      E.item.classList.toggle('wide', wide);
      E.item.style.setProperty('--line-h', line + 'px'); E.item.style.setProperty('--tools-h', toolsH + 'px');
      box = { plate: wide ? { w: v.w - 360 - 24, h: v.h - 16, wide } : { w: Math.min(v.w - 24, v.large ? 760 : 560), h: v.h - HEAD - BAR - line - toolsH - 14, wide }, tools: { w: Math.min(w, 560) - 24, h: toolsH, wide } };
    }
    function draw(ms) {
      U.swap(E.stage, p.plate(item, st.work, box.plate), ms);
      U.swap(E.tools, p.tools(item, st.work, box.tools), ms);
      reach(); E.stage.setAttribute('aria-label', p.words(item, st.work)); if (!busy && (st.phase === 'broke' || st.phase === 'closed' && o.single && !st.won) && !st.free) stopped();
      bar();
    }
    /** Large text on a very small screen: where something to tap lies below the edge, that half of the screen scrolls, and its lower edge fades as long as there is more. */
    function reach() {
      for (const x of [E.plate, E.tools]) {
        const b = x.getBoundingClientRect(), low = U.$$('[data-do]', x).some(n => { const r = n.getBoundingClientRect(); return r.height && r.bottom + x.scrollTop - b.bottom > r.height / 4; }); x.classList.toggle('reach', low);
        x.onscroll = low ? () => x.classList.toggle('end', x.scrollTop + x.clientHeight > x.scrollHeight - 4) : null; if (low) x.onscroll();
      }
    }
    /** After a miss the screen was drawn anew (opened again, turned): the run stands where it stopped. */
    function stopped() {
      if (st.lastAnswer === undefined || o.sealed) return; let r = null; try { r = p.run(item, st.lastAnswer, st.work); } catch (e) { return; }
      for (const s of r.steps) { const n = s.at && U.$('[data-at="' + CSS.escape(s.at) + '"]', root); if (!n) continue; if (s.show !== undefined && s.show !== null) U.swap(n, s.show, 0); if (s.ok === false) n.classList.add('bad', 'lit'); }
    }
    function bar() {
      const m = p.main(item, st.work), g = st.guide !== null ? item.guide[st.guide] : null;
      let label = m.label, on = m.ready;
      if (stuck()) on = false;
      if (st.phase === 'broke') { label = 'Try again'; on = true; }
      if (over()) { label = o.onLabel || 'Next'; on = true; }
      if (g && g.at !== 'main' && answering()) on = false;
      E.main.textContent = label; E.main.setAttribute('aria-disabled', busy ? false : !on);      // it can still be tapped: then it says what is missing
      E.undo.disabled = !undo.length || !answering() || busy; E.undo.style.visibility = answering() ? '' : 'hidden';
      E.skip.hidden = !answering() || st.guide !== null || o.noSkip || (o.sealed && !!m.quit); E.skip.textContent = o.sealed ? 'Pass' : 'Skip'; E.skip.classList.remove('small'); E.skip.removeAttribute('aria-label');
      E.show.hidden = !canHelp(); if (!E.show.hidden) { const t = !st.hint ? 'Show me' : st.help === 1 ? 'Where?' : 'Show it'; E.show.lastElementChild.textContent = t; E.show.setAttribute('aria-label', t === 'Where?' ? 'Show me where to look' : t === 'Show it' ? 'Show the whole rule. Counts as a miss.' : t); E.show.classList.remove('tight'); E.bar.classList.remove('close'); const full = () => E.bar.scrollWidth > E.bar.clientWidth + 1; if (full() && !E.skip.hidden) { E.skip.innerHTML = U.icon('skip'); E.skip.classList.add('small'); E.skip.setAttribute('aria-label', 'Skip'); } if (full()) E.bar.classList.add('close'); if (full()) E.show.classList.add('tight'); }      // little room: Skip becomes a sign first, the words of Show me stay
      const canFit = !o.sealed && !o.single && o.count !== false && !st.fits && st.tries > 0 && (st.phase === 'broke' || st.phase === 'told') && st.guide === null;
      E.fits.hidden = !canFit; E.fits.textContent = p.ruleFits ? 'My rule fits too' : 'Something’s wrong';
      E.quick.hidden = !(o.quick && st.phase === 'right' && !busy && !asking && !st.asked && st.first === true && !st.quick && quickRun());
      E.item.classList.toggle('off', !answering() && st.phase !== 'broke'); E.item.classList.toggle('broke', st.phase === 'broke'); E.item.classList.toggle('told', st.phase === 'told');
      E.item.classList.toggle('guided', !!g && answering());
      for (const n of U.$$('.point', root)) n.classList.remove('point');
      if (g && answering()) { const n = g.at === 'main' ? E.main : U.$('[data-do="' + CSS.escape(g.at) + '"]', root); if (n) n.classList.add('point'); }
      ring();
    }
    const over = () => st.phase === 'right' || st.phase === 'told' || st.phase === 'closed';
    const canHelp = () => !!o.help && !!helps && !o.sealed && !o.single && !o.unlimited && st.guide === null && answering() && !busy;
    /** The thing that is pointed at: on the plate first, then in the tools. */
    const spot = at => U.$('[data-at="' + CSS.escape(at) + '"]', E.stage) || U.$('[data-do="' + CSS.escape(at) + '"]', E.stage) || U.$('[data-at="' + CSS.escape(at) + '"]', E.tools) || U.$('[data-do="' + CSS.escape(at) + '"]', E.tools);
    /** A quiet ring with a finger on it. It lies over the picture, so that it is the same on every kind of plate. */
    function ring() {
      const at = answering() && st.hint === 2 && st.look ? st.look.at : st.phase === 'right' && !busy && st.asked && st.asked.tap ? st.asked.at : null, n = at && spot(at); E.look.hidden = !n; if (!n) return;
      const a = n.getBoundingClientRect(), b = E.item.getBoundingClientRect(), p = E.plate.getBoundingClientRect(), pad = 4, x = Math.max(p.left + 2, a.left - pad), y = Math.max(p.top + 1, a.top - pad), r = Math.min(p.right - 2, a.right + pad), d = Math.min(Math.max(p.bottom, a.bottom) - 1, a.bottom + pad);
      E.look.style.cssText = `left:${x - b.left}px;top:${y - b.top}px;width:${Math.max(20, r - x)}px;height:${Math.max(20, d - y)}px`; E.look.classList.toggle('edge', b.right - r < 22 || p.right - r < 22);      // no room beside it: the finger comes from below
    }
    /** After a miss the old answer is still there: it has to change first. */
    const stuck = () => st.phase === 'second' && p.main(item, st.work).final && TR.same(value(), st.lastAnswer);
    function hint() { const m = p.main(item, st.work); E.line.className = 'line'; E.say.innerHTML = `<span>${TR.esc(stuck() ? 'That’s the answer from before. Change something.' : m.why || 'Give an answer first.')}</span>`; E.main.classList.remove('nudge'); void E.main.offsetWidth; E.main.classList.add('nudge'); }
    const THERE = rest => `That idea ${rest}`;
    function talk() {
      const g = st.guide !== null ? item.guide[st.guide] : null; let kind = '', text = p.ask ? p.ask(item, st.work) : item.ask;
      if (answering() && g) text = g.say;
      else if (st.phase === 'answer' && o.cue) text += ' ' + o.cue;
      else if (stuck()) text = p.again || 'Your answer is still there. Change something.';      // again: what a second try can do here
      else if (!answering()) { kind = st.phase === 'right' || st.phase === 'closed' && st.won ? 'ok' : st.phase === 'broke' ? st.free ? 'eq' : 'no' : st.phase === 'closed' || st.phase === 'told' && !item.retry && !st.shown ? 'no' : ''; text = st.verdict && no(st.verdict); }
      let html = `<span>${st.phase === 'told' ? '<span class="sol">Solution<span class="vh">. </span></span>' : ''}${TR.esc(text)}</span>`, sign = kind;      // so that nobody takes it for his own answer
      if (answering() && !g && st.hint) { sign = 'hand'; html = st.hint === 1 ? `<span><b>${TR.esc(TR.moves.name[st.ask.move])}</b> ${TR.esc(st.ask.kind)}</span>` : `<span>${TR.esc(st.look ? st.look.say : asks())}</span>`; }
      if (st.phase === 'right' && st.asked && !asking) { sign = 'hand'; html = st.asked.tap === null ? `<span><b>What decided it?</b> ${st.asked.idea ? `Some would say “${TR.esc(st.asked.idea)}”. Tap what rules that out.` : 'Tap it in the picture.'}</span>` : st.asked.idea ? `<span><b>${THERE(TR.esc(st.asked.rest))}</b> ${TR.esc(p.why(item))}</span>` : `<span>${TR.esc(st.asked.say)}</span>`; }
      E.line.className = 'line ' + (sign === 'hand' ? 'hint' : kind);
      E.say.innerHTML = (sign ? `<i class="sign">${sign === 'hand' ? HAND : U.icon(sign)}</i>` : '') + html;
      const long = () => E.say.scrollHeight > E.line.clientHeight - (st.phase === 'told' ? 12 : 0), fit = least => { E.say.style.fontSize = ''; for (let k = 0.95; k > least && long(); k -= 0.05) E.say.style.fontSize = k.toFixed(2) + 'em'; return !long(); };      // a long verdict in large text
      if (st.phase === 'right' && st.asked && st.asked.tap === null && !asking && !fit(0.74) && st.asked.idea) { E.say.innerHTML = E.say.innerHTML.replace('<b>What decided it?</b> ', '').replace('Tap what rules that out.', '<b>What rules that out?</b>'); fit(0.7); }
      if (st.phase === 'right' && st.asked && st.asked.tap !== null && st.asked.idea && !asking && !fit(0.84)) E.say.innerHTML = E.say.innerHTML.replace(THERE(TR.esc(st.asked.rest)), 'There it breaks.');      // the ring shows where
      if (!fit(0.74) && st.phase === 'right' && st.asked && st.asked.tap !== null && st.asked.idea && !asking) { E.say.innerHTML = E.say.innerHTML.replace('<b>There it breaks.</b> ', ''); fit(0.59); }
    }

    /* ---------- Show me ---------- */
    /** A help or a verdict quotes the rule that comes to mind and shows where it breaks. As a question (“Always double”? The 16 says no.) new players took it for a tip, so here it says no at once. */
    const no = s => String(s).replace(/^“([^”]+)”\? (?!Try |No )/, 'Not “$1”. ');
    const asks = () => p.ask ? p.ask(item, st.work) : item.ask;
    /** First the question, then where to look, then the whole rule. After a tap in the puzzle the last step is shown again before the next one comes. */
    function show() {
      if (!canHelp()) return; const n = st.help || 0;
      if (!known) return U.sheet(FIRST, { label: 'Show me', on: (a, b, close) => { if (a !== 'go') return; known = true; close(); if (o.onHelpKnown) o.onHelpKnown(); if (canHelp()) show(); } });
      if (n && !st.hint) st.hint = Math.min(2, n);
      else if (n < 2) {
        if (st.helpBefore === undefined) st.helpBefore = st.tries === 0;
        if (n === 0) st.ask = TR.helps.read(item); else { const l = helps.where(item, st.work); st.look = l ? Object.assign({}, l, { say: no(l.say) }) : { at: '', say: asks() }; } st.help = st.hint = n + 1;
      } else return U.sheet('<h2>The whole rule?</h2><p>It plays now, slowly, and this puzzle is over.</p><button class="btn go" data-act="tell">Show it. Counts as a miss.</button><button class="btn" data-act="close" data-first>Not yet</button>', { label: 'The whole rule', on: (a, b, close) => { if (a !== 'tell') return; close(); if (!canHelp()) return; giveUp(); } });
      TR.sound.play('tap'); talk(); bar(); save();
    }
    function giveUp() {
      clock(); st.help = 3; st.hint = 0; st.shown = true;
      if (st.first === null) { st.first = false; st.end = 'shown'; if (o.onFirst) st.count = o.onFirst(false, null, st); }
      if (o.onState) o.onState(Object.assign({}, st, { phase: 'told' })); explain();
    }

    /* ---------- the quick answer, after the puzzle was solved without it ---------- */
    let wrong = null;
    /** The wrong door the player walked past: its work and its run, or null when it can't be shown or speaks of the player. */
    function quickRun() {
      if (wrong !== null) return wrong || null; wrong = false; const a = item.trap && item.trap.answer; if (a === undefined || a === null || item.data && item.data.lesson) return null;
      try { if (p.judge(item, a).right || !p.refuted(item, a)) return null; const work = p.fill(item, a), r = p.run(item, a, work); if (r.end === 'breaks' && r.steps.length && !/\b(you|your|yours)\b/i.test(r.say + JSON.stringify(r.steps))) wrong = { work, answer: a, say: r.say }; } catch (e) { /* then there is no button */ }
      return wrong || null;
    }
    async function quick() {
      const q = quickRun(); if (!q || busy) return; const own = st.work; st.quick = true; st.work = q.work; busy = true; E.item.classList.remove('won'); E.line.className = 'line'; E.say.innerHTML = '<span>The quick answer:</span>'; draw(); const r = p.run(item, q.answer, q.work); await play(r.steps.filter(s => !s.second)); if (dead) return;      // second: a word about the second question, for who has it still before them
      st.work = own; E.line.className = 'line'; E.say.innerHTML = `<i class="sign quick">${U.icon('no')}</i><span><b>The quick answer.</b> ${TR.esc(q.say)}</span>`; bar(); save();
    }

    /* ---------- what decided it? ---------- */
    /** Asked once after a solved puzzle, if one thing among three or more on the plate decided it. The question names the quick idea it is about; after the tap comes where that idea breaks, and the rule that holds. No verdict on the tap. */
    function decide() {
      if (!o.after || st.help || o.sealed || o.single || !helps || !helps.decided || st.asked !== undefined) return; const x = helps.decided(item, st.work); st.asked = null;
      const y = TR.helps.named(x);
      if (y && spot(x.at) && E.stage.contains(spot(x.at)) && things().length > 2) st.asked = { at: x.at, say: x.say, idea: y.idea, rest: y.rest, tap: null };
    }
    const things = () => [...new Map(U.$$('[data-at],[data-do]', E.stage).map(n => [n.dataset.at || n.dataset.do, n])).values()];
    function open() { const on = st.phase === 'right' && !!st.asked && st.asked.tap === null && !asking; E.item.classList.toggle('asking', on); if (on) for (const n of things()) { n.setAttribute('tabindex', '0'); n.setAttribute('role', 'button'); } }
    function answerIt(n) { st.asked.tap = n.dataset.at || n.dataset.do; TR.sound.play('tap'); for (const x of U.$$('.lit', root)) x.classList.remove('lit'); open(); talk(); bar(); save(); }

    /* ---------- the run ---------- */
    async function play(steps, slow) {
      const groups = []; for (const s of steps) { const g = groups[groups.length - 1]; if (g && s.t !== undefined && g[0].t === s.t) g.push(s); else groups.push([s]); }
      const gap = U.reduced() ? 60 : slow ? 620 : Math.min(320, 3000 / Math.max(1, groups.length)); let stopped = false;
      busy = true; E.item.classList.add('running'); bar(); stopRun = () => { stopped = true; };
      for (let i = 0; i < groups.length && !dead; i++) {
        const quick = stopped;
        for (const s of groups[i]) {
          const n = s.at && U.$('[data-at="' + CSS.escape(s.at) + '"]', root); if (!n) continue;
          if (s.show !== undefined && s.show !== null) U.swap(n, s.show, Math.min(300, gap * 0.9));
          for (const x of U.$$('.lit', root)) if (!groups[i].some(q => U.$('[data-at="' + CSS.escape(q.at || '') + '"]', root) === x)) x.classList.remove('lit');
          n.classList.add('lit'); if (s.ok === false) n.classList.add('bad'); if (n.closest('.reach')) n.scrollIntoView({ block: 'nearest' });
        }
        if (!quick) { TR.sound.play(groups[i].some(s => s.ok === false) ? 'broke' : groups.length > 10 ? 'tick' : 'step', i); for (let t = 0; t < gap && !stopped && !dead; t += 40) await U.wait(40); }
      }
      if (!stopped && !dead) await U.wait(U.reduced() ? 0 : 160);
      busy = false; stopRun = null; E.item.classList.remove('running');
      return !stopped;
    }

    async function set() {
      clock();
      const answer = value(), right = p.judge(item, answer).right, run = p.run(item, answer, st.work), free = run.end === 'heavier' && st.tries === 0 && !st.heavier, first = st.tries === 0, one = o.sealed || o.single;      // a heavier rule that fits everything: the first time it costs nothing
      if (free) st.heavier = true; else st.tries++; st.lastAnswer = answer; TR.sound.play('set'); if (run.work) undo = []; st.hint = 0;
      if (first && !free) {
        const known = right && (!run.luck || run.luck.sure); if (run.luck) st.luck = run.luck;      // opened while several answers could still have been the right one: solved, but not known
        st.first = o.sealed ? right : known; st.firstAnswer = answer; st.end = run.end; const helped = right && !!st.help; if (helped) st.first = null;      // solved, with help
        if (!right) { const f = p.refuted(item, answer, st.work); st.refuted = !!f; }
        if (o.onFirst && st.guide === null && !helped) st.count = o.onFirst(st.first, answer, st);
      }
      st.verdict = run.say; const work = st.work;
      if (o.sealed) {      // no run, no reason, and the picture stays as the player left it
        if (free) { st.phase = 'broke'; st.free = true; st.next = work; } else { st.phase = 'closed'; shut = performance.now() + 400; st.won = right; st.verdict = right ? 'That’s right.' : 'Not this one.'; TR.sound.play(right ? 'right' : 'broke'); }
        talk(); bar(); return save();
      }
      if (run.end === 'none') { E.plate.classList.add('shake'); TR.sound.play('shake'); setTimeout(() => E.plate.classList.remove('shake'), 420); }
      const g = st.guide; if (g !== null) st.guide = null;
      st.phase = 'run'; busy = true; E.say.innerHTML = ''; E.line.className = 'line'; bar(); if (o.onState) o.onState(Object.assign({}, st, { phase: right ? 'right' : free || (first && item.retry && g === null && !o.single) ? 'broke' : o.single ? 'closed' : 'told', work: o.single && !right && !free ? work : run.work || work }));
      await play(run.steps); if (dead) return;
      if (right) {
        st.work = run.work || work; st.phase = 'right'; st.won = true; shut = performance.now() + LATE(); TR.sound.play('right'); decide(); asking = st.asked ? 1 : 0; talk(); bar(); E.item.classList.add('won'); save();
        if (asking) { for (let t = 0; t < 1700 && asking && !dead; t += 40) await U.wait(40); if (dead) return; asking = 0; open(); talk(); bar(); }
        return;
      }
      if (o.unlimited) { if (o.onWrong) o.onWrong(); st.phase = 'broke'; st.next = run.work || work; slip = performance.now() + 400; talk(); bar(); return save(); }
      if (one && !free) { st.phase = 'closed'; st.won = false; shut = performance.now() + LATE(); talk(); bar(); return save(); }      // a rung: the run has shown where it stops, and the ladder goes on
      if (free || (first && item.retry)) { st.phase = 'broke'; st.free = free; st.next = run.work || work; slip = performance.now() + 400; talk(); bar(); return save(); }
      // the second miss: the right rule plays slowly
      st.phase = 'broke'; talk(); st.phase = 'told'; busy = true; bar(); stopRun = null;
      let go = false; stopRun = () => { go = true; }; for (let t = 0; t < 1300 && !go && !dead; t += 40) await U.wait(40); if (dead) return;
      await explain();
    }
    /** The right rule, slowly. */
    async function explain() {
      st.phase = 'told'; busy = true; bar();
      const t = p.tell(item, st.work); st.work = t.work || p.fill(item, item.answer); st.verdict = t.say; talk(); draw(300);
      await play(t.steps, true); if (dead) return;
      shut = performance.now() + LATE(); talk(); bar(); save();
    }

    const LATE = () => globalThis.LATE_TAP === undefined ? 600 : globalThis.LATE_TAP;      // ms; tests that tap at once set it to 0
    let shut = 0;      // the result has just appeared: a tap that was meant for the run, or a double tap on Check, must not go past it
    let slip = 0;      // and a tap on a key right behind a miss is one that came too late
    let held = 0;      // a test that can't be taken back was just made: a second tap right behind it is a slip
    function act(id) {
      if (performance.now() < held && st.guide === null && !(p.main(item, st.work) && id === 'main')) return;
      if (busy) { if (stopRun) stopRun(); return; }
      if (asking) { asking = 0; return; }
      if (over()) return id === 'main' && performance.now() >= shut ? done(false) : undefined;
      if (st.phase === 'broke') {      // Try again; a tap on a piece or a key does the same, and counts if it is still there and can be taken back
        if (id !== 'main' && performance.now() < slip) return;
        st.free = false; st.phase = 'second'; st.work = st.next || st.work; E.item.classList.remove('won'); last = performance.now(); draw(); talk(); save();
        if (id === 'main' || !U.$('[data-do="' + CSS.escape(id) + '"]:not([disabled])', root)) return; const w = p.tap(item, st.work, id); return w === st.work || w.fixed || p.main(item, w).now ? undefined : act(id);
      }
      const g = st.guide !== null ? item.guide[st.guide] : null;
      if (g && g.at !== id) { const n = U.$('.point', root); if (n) { n.classList.remove('nudge'); void n.offsetWidth; n.classList.add('nudge'); } if (!st.ring) { st.ring = 1; const word = n ? n.textContent.trim().replace(/\s+/g, ' ') : ''; U.toast(word && word.length < 25 ? 'Tap “' + word + '”.' : 'Tap the one with the pink frame.'); } return; }
      if (st.tapMs === null) { clock(); st.tapMs = Math.round(st.ms); }
      if (id === 'main') {
        const m = p.main(item, st.work); if (!m.ready || stuck()) return hint();
        if (m.final) return set();
      }
      let w = p.tap(item, st.work, id);
      if (w === st.work) { if (g) step(); return; }
      if (w.fixed) { held = w.fixed === 'move' ? 0 : performance.now() + 400;      // where every tap is a move, no tap is swallowed
        undo = []; w = Object.assign({}, w); delete w.fixed; } else { undo.push([st.work, st.guide]); if (undo.length > 50) undo.shift(); }      // a test was made: no way back before it
      st.work = w; st.hint = 0; TR.sound.play('tap'); draw(); if (g) step(); else talk(); save();
      const end = p.main(item, w); if (!end.now || busy) return;
      if (!end.wait || U.reduced()) return set();
      busy = true; bar(); let go = false; stopRun = () => { go = true; };      // the player's own move is still running on the plate: the verdict comes when it's at rest, or at the next tap
      (async () => { for (let t = 0; t < end.wait && !go && !dead; t += 40) await U.wait(40); if (dead) return; busy = false; stopRun = null; set(); })();
    }
    function step() { st.guide++; if (st.guide >= item.guide.length) st.guide = null; talk(); bar(); }
    function done(skipped, passed, why) {
      clock(); dead = true; const solved = st.phase === 'right' || st.phase === 'closed' && !!st.won;
      const r = { recipe: item.recipe, first: st.first, end: st.end, second: st.tries > 1 ? solved : null, solved, skipped, why: why || null, passed: !!passed, help: st.help || 0, helped: solved && !!st.help, helpBefore: !!st.helpBefore, asked: st.asked ? { at: st.asked.at, tap: st.asked.tap } : null, ms: Math.round(st.ms), tapMs: st.tapMs, firstAnswer: st.firstAnswer, refuted: st.refuted, fits: st.fits, count: st.count, tries: st.tries, luck: st.luck, work: st.work, tests: p.tests ? p.tests(item, st.work) : undefined,
        trap: item.trap && st.firstAnswer !== null ? { move: item.trap.move, fell: alike(item.trap.answer, st.firstAnswer) } : null,
        without: item.law && item.law.without !== undefined && item.law.without !== null && st.firstAnswer !== null ? alike(item.law.without, st.firstAnswer) : null };
      destroy(); o.onDone(r);
    }
    function onClick(e) {
      const ui = e.target.closest('[data-ui]'), d = e.target.closest('[data-do]');
      if (st.phase === 'right' && st.asked && st.asked.tap === null && !busy && !ui) { if (asking) { asking = 0; return; } const n = e.target.closest('[data-at],[data-do]'); if (n && E.stage.contains(n)) answerIt(n); return; }
      if (busy && !(ui && (ui.dataset.ui === 'pause' || ui.dataset.ui === 'help'))) { if (stopRun) stopRun(); return; }
      if (ui) {
        const a = ui.dataset.ui;
        if (a === 'main') return act('main');
        if (a === 'undo') { if (undo.length) { [st.work, st.guide] = undo.pop(); st.hint = 0; draw(); talk(); save(); } return; }      // a guided puzzle goes back one step too
        if (a === 'show') return show(); if (a === 'quick') return quick();
        if (a === 'skip') {
          if (o.why && st.first === null && !st.fits) return U.sheet(WHY, { label: 'Why skip it?', on: (why, b, close) => { close(); if (!answering() || busy) return; st.end = 'skip'; done(true, false, why); } });
          if (st.first === null) st.end = 'skip'; if (o.sealed) { st.first = false; st.end = 'passed'; return done(false, true); } if (o.single) st.first = false; return done(true);
        }
        if (a === 'pause') { save(); return o.onPause && o.onPause(); }
        if (a === 'help') return U.sheet(`<h2>${TR.esc(p.name)}</h2><p>${TR.esc(p.how)}</p><button class="btn go" data-act="close">Got it</button>`, { label: 'How this screen works' });
        if (a === 'fits') { const often = !!o.objects && o.objects(), so = 'You’ve said so more than once lately, so this one counts like one solved with help.'; return U.sheet(p.ruleFits ? `<h2>My rule fits too</h2><p>Hold it against everything you were shown. Does it fit all of it? ${often ? so : 'Then this puzzle doesn’t count for or against you.'}</p><label class="sm" for="fr">Your rule in a few words, if you like</label><input id="fr" type="text" maxlength="160" autocomplete="off"><div class="row"><button class="btn" data-act="close">Not quite</button><button class="btn go" data-act="yes">It fits all of it</button></div>`
          : `<h2>Something is wrong here</h2><p>${often ? 'Is the puzzle itself wrong, or can’t it be read? ' + so : 'If the puzzle itself is wrong or can’t be read, it doesn’t count for or against you.'}</p><label class="sm" for="fr">What is wrong, if you like</label><input id="fr" type="text" maxlength="160" autocomplete="off"><div class="row"><button class="btn" data-act="close">It’s fine</button><button class="btn go" data-act="yes">${often ? 'Yes, it is wrong' : 'Don’t count it'}</button></div>`,
          { label: 'About this puzzle', on: (x, b, close, el) => { if (x !== 'yes') return; const t = U.$('#fr', el).value.trim(); st.fits = true; if (o.onUndoFirst) o.onUndoFirst(st); if (o.onFitsNote) o.onFitsNote(t); close(); U.toast(often ? 'Noted. It counts like one solved with help.' : 'Noted. This one doesn’t count.'); bar(); save(); } }); }
      }
      if (d && !d.disabled && (answering() || st.phase === 'broke' && (p.plateAgain || E.tools.contains(d)))      /* plateAgain: a place whose hand works on the plate */) act(d.dataset.do);
    }
    function onKey(e) {
      if (U.sheetOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      const d = e.target.closest && e.target.closest('[data-do]'), b = e.target.tagName === 'BUTTON';
      if ((e.key === 'Enter' || e.key === ' ') && E.item.classList.contains('asking') && E.stage.contains(e.target)) { e.preventDefault(); const n = e.target.closest('[data-at],[data-do]'); if (n) answerIt(n); return; }
      if (e.key === 'Enter' && over() && !(b && e.target.dataset.ui && e.target.dataset.ui !== 'main')) { e.preventDefault(); return act('main'); }      // it is over: Enter goes on, wherever the last tap left the focus
      if ((e.key === 'Enter' || e.key === ' ') && d && !b) { e.preventDefault(); return act(d.dataset.do); }
      if (e.key === 'Enter' && !d && !(b && e.target.dataset.ui && e.target.dataset.ui !== 'main')) { e.preventDefault(); if (busy) return stopRun && stopRun(); act('main'); return; }
      if (e.key === 'Escape') { e.preventDefault(); save(); return o.onPause && o.onPause(); }
      if ((e.key === 'Backspace' || e.key === 'u') && !busy && undo.length && answering()) { e.preventDefault(); return E.undo.click(); }
      const map = p.keys && answering() && !busy ? p.keys(item, st.work, d ? d.dataset.do : null) : null, to = map && map[e.key]; if (!to) return; e.preventDefault();
      if (to[0] === '>') { const n = U.$('[data-do="' + CSS.escape(to.slice(1)) + '"]', root); if (n) n.focus({ preventScroll: true }); } else act(to);      // '>id' only moves the focus
    }
    const onSize = () => { if (busy) return; measure(); draw(0); talk(); }, onHide = () => { if (document.hidden) save(); else last = performance.now(); };
    function destroy() { dead = true; root.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); removeEventListener('resize', onSize); document.removeEventListener('visibilitychange', onHide); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!dead && !busy) { talk(); ring(); } });      // the line is fitted again when the typeface is there
    root.addEventListener('click', onClick); document.addEventListener('keydown', onKey); addEventListener('resize', onSize); document.addEventListener('visibilitychange', onHide);
    if (st.phase === 'run') st.phase = 'answer';
    if (o.sealed && (st.phase === 'told' || st.phase === 'right')) { st.won = st.phase === 'right'; st.phase = 'closed'; }      // whatever the save says: a sealed puzzle never comes back with its solution
    if (st.phase === 'broke' && !st.next) st.next = st.work;
    if (st.phase === 'told') { const t = p.tell(item, st.work); st.work = t.work || p.fill(item, item.answer); st.verdict = t.say; }
    measure(); draw(0); talk(); open(); save();
    if (answering() && !busy && p.main(item, st.work).now) set();      // closed while the last move was still running
    return { destroy, state: st, item, act, pause: () => { save(); if (o.onPause) o.onPause(); }, wake: () => { last = performance.now(); }, refresh: onSize, get busy() { return busy; } };
  };
})();
