// Chess board, Stockfish, and the chess lessons.
class Engine {
  constructor(hash = 32) { this.q = Promise.resolve(); this.hash = hash }
  boot() {
    return this.up ||= new Promise((ok, no) => {
      const w = this.w = new Worker('engine/stockfish-19-lite-single.js'); this.on = l => { if (l == 'uciok') { w.postMessage('setoption name Hash value ' + this.hash); ok() } };
      w.onmessage = e => this.on(String(e.data)); w.onerror = e => { this.up = null; no(e) }; w.postMessage('uci');
    });
  }
  // resolves lines [{s, pv, uci}] best first. s: centipawns for the side to move, mate as +-(10000 - n)
  go(fen, { depth = 12, pv = 1, skill = 20, ms = 0 } = {}) {
    const run = () => this.boot().then(() => new Promise(ok => {
      const L = [];
      this.on = l => {
        const m = l.match(/^info .*?depth (\d+)(?:.*? multipv (\d+))?.*? score (cp|mate) (-?\d+).* pv (.+)/);
        if (m && !/upperbound|lowerbound/.test(l)) { const v = +m[4]; L[(+m[2] || 1) - 1] = { s: m[3] == 'cp' ? v : v > 0 ? 10000 - v : -10000 - v, pv: m[5].trim().split(' ') } }
        if (l.startsWith('bestmove')) { const b = l.split(' ')[1]; ok({ lines: L.filter(Boolean), best: b == '(none)' ? null : b }) }
      };
      for (const c of [`setoption name MultiPV value ${pv}`, `setoption name Skill Level value ${skill}`, 'position fen ' + fen, 'go depth ' + depth + (ms ? ' movetime ' + ms : '')]) this.w.postMessage(c);
    }));
    return this.q = this.q.then(run, run);
  }
}
const SF = new Engine(), SF2 = new Engine(16); // the second one reviews games while you use the first
const win = s => 1 / (1 + Math.exp(-.00368 * Math.max(-2000, Math.min(2000, s))));
const uci = m => m.from + m.to + (m.promotion || '');
const mv = (g, u) => g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });
const san = (fen, u) => { try { return mv(new Chess(fen), u).san } catch { return u } };
const say = s => Math.abs(s) > 9000 ? (s > 0 ? 'checkmate for you' : 'checkmate for them') : (s >= 0 ? '+' : '') + (s / 100).toFixed(1);
const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

// The board is painted on canvas, because the dark mode of Samsung Internet repaints CSS colours and pictures, but not a canvas.
const PCI = {}, pcs = Promise.all(['w', 'b'].flatMap(c => ['p', 'n', 'b', 'r', 'q', 'k'].map(t => { const e = document.createElement('i'), im = new Image(), c2 = PCI[c + t] = document.createElement('canvas'); e.className = 'p-' + c + t; document.body.append(e); im.src = getComputedStyle(e).backgroundImage.slice(5, -2); e.remove(); c2.width = c2.height = 144; return im.decode().then(() => c2.getContext('2d').drawImage(im, 0, 0, 144, 144), () => { }) })));
const piece = t => `<canvas class="pc" width="144" height="144" data-pc="${t}"></canvas>`;
const paintPcs = el => { const go = () => $$('.pc', el).forEach(c => c.getContext('2d').drawImage(PCI[c.dataset.pc], 0, 0)); go(); if (!PCI.ok) pcs.then(() => { PCI.ok = true; $$('.pc', el).forEach(c => c.getContext('2d').clearRect(0, 0, 144, 144)); go() }) };
const dye = (c, col, x = 0, y = 0) => { const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(x, y, 1, 1) }, dot = col => `<canvas width="1" height="1" data-f="${col}"></canvas>`, dyeAll = el => $$('[data-f]', el).forEach(c => dye(c, c.dataset.f));
const SQ = { l: '#eceed4', d: '#7a9e58', last: '#f3ec7c', dlast: '#c3cc4a', sel: '#8ad4ff', chk: '#ff7a6b' };
class Board {
  constructor(host, { flip = false, onMove }) { Object.assign(this, { host, flip, onMove, lock: false, sel: null, arrow: null, badge: null, last: [] }); host.className = 'bd'; host.addEventListener('pointerdown', e => this.down(e)); host.addEventListener('click', e => { if (e.detail == 0) this.tap(e.target.closest('button')?.dataset.s) }) }
  set(g, last = [], slide) { this.g = g; this.last = last; this.sel = null; this.arrow = null; this.badge = null; this.draw(slide) }
  draw(slide) {
    const g = this.g, f = 'abcdefgh', sq = []; const to = this.sel ? g.moves({ square: this.sel, verbose: true }).map(m => m.to) : [];
    const px = []; const ck = g.isCheck() && g.board().flat().find(p => p?.type == 'k' && p.color == g.turn())?.square;
    const foc = document.activeElement?.dataset?.s;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const s = f[this.flip ? 7 - c : c] + (this.flip ? r + 1 : 8 - r), p = g.get(s);
      const d = (r + c) % 2 ? 'd' : ''; px.push(SQ[ck == s ? 'chk' : this.sel == s ? 'sel' : this.last.includes(s) ? d + 'last' : d || 'l']);
      sq.push(`<button data-s="${s}" class="${d} ${to.includes(s) ? 'to' + (p ? ' cap' : '') : ''}" aria-label="${s}${p ? ', ' + (p.color == 'w' ? 'white ' : 'black ') + NAMES[p.type] : ''}">${p ? `${piece(p.color + p.type)}` : ''}${this.badge?.s == s ? `<i class="bg">${dot(this.badge.c)}<span>${this.badge.t}</span></i>` : ''}${r == 7 ? `<small class="f">${s[0]}</small>` : ''}${c == 0 ? `<small class="r">${s[1]}</small>` : ''}</button>`);
    }
    const xy = s => { const c = f.indexOf(s[0]), r = 8 - s[1]; return this.flip ? [7.5 - c, 7.5 - r] : [c + .5, r + .5] };
    const line = (m, col) => { const [a, b] = [xy(m.slice(0, 2)), xy(m.slice(2, 4))], d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], e = [b[0] - u[0] * .38, b[1] - u[1] * .38]; return `<g fill="${col}" stroke="${col}" opacity=".88"><path class="ln" pathLength="1" d="M${a}L${e}" stroke-width=".17" stroke-linecap="round"/><path class="hd" stroke="none" d="M${b[0]} ${b[1]}L${e[0] - u[1] * .24} ${e[1] + u[0] * .24}L${e[0] + u[1] * .24} ${e[1] - u[0] * .24}z"/></g>` };
    const ar = this.arrow ? `<svg viewBox="0 0 8 8">${[].concat(this.arrow).map((m, i) => line(m, i ? '#ff6352' : '#1d8fe8')).join('')}</svg>` : '';
    this.host.innerHTML = '<canvas class="sqs" width="8" height="8"></canvas>' + sq.join('') + ar; paintPcs(this.host); px.forEach((col, i) => dye($('.sqs', this.host), col, i % 8, i >> 3)); dyeAll(this.host); if (foc) $(`[data-s=${foc}]`, this.host)?.focus({ preventScroll: true });
    if (slide && !calm()) for (const [a, b] of slide) { const pc = $(`[data-s=${b}] .pc`, this.host); if (!pc) continue; const A = xy(a), B = xy(b), w = pc.parentNode.offsetWidth; pc.parentNode.style.zIndex = 3; const an = pc.animate([{ transform: `translate(${(A[0] - B[0]) * w}px,${(A[1] - B[1]) * w}px)` }, { transform: 'none' }], { duration: 210, easing: EO }); an.onfinish = () => { pc.parentNode.style.zIndex = '' } }
  }
  tap(s) {
    if (!s || this.lock) return; const g = this.g, p = g.get(s);
    if (this.sel && this.sel != s && this.go(this.sel, s)) return;
    this.sel = p && p.color == g.turn() && this.sel != s ? s : null; this.draw();
  }
  // The pawn reaches the last row: which piece?
  ask(a, b, c) {
    this.sel = null; this.draw(); this.host.insertAdjacentHTML('beforeend', `<div class="prom" role="dialog" aria-label="Which piece?">${['q', 'n', 'r', 'b'].map(p => `<button data-p="${p}" aria-label="${NAMES[p]}">${piece(c + p)}</button>`).join('')}</div>`); paintPcs($('.prom', this.host));
    const d = $('.prom', this.host); d.onclick = e => { e.stopPropagation(); const p = e.target.closest('[data-p]')?.dataset.p; if (p) this.go(a, b, false, p); else this.draw() }; $('button', d).focus({ preventScroll: true }); return true;
  }
  slideOf(m) { const l = [[m.from, m.to]], r = m.from[1]; if (m.flags.includes('k')) l.push(['h' + r, 'f' + r]); if (m.flags.includes('q')) l.push(['a' + r, 'd' + r]); return l }
  go(a, b, drag, pr) {
    const ms = this.g.moves({ square: a, verbose: true }).filter(m => m.to == b), m = ms.find(m => (m.promotion || '') == (pr || '')); if (!ms.length) return false; if (!m) return this.ask(a, b, ms[0].color);
    const before = this.g.fen(); this.g.move(m); sfx(m.captured ? 'take' : 'move'); this.set(this.g, [a, b], drag ? this.slideOf(m).slice(1) : this.slideOf(m)); this.onMove?.(uci(m), m, before); return true;
  }
  down(e) {
    const s = e.target.closest?.('button')?.dataset.s; if (!s || this.lock || e.button) return; e.preventDefault();
    const p = this.g.get(s), was = this.sel; if (!p || p.color != this.g.turn()) return this.tap(s);
    if (was != s) { this.sel = s; this.draw() }
    const pc = $(`[data-s=${s}] .pc`, this.host), w = pc.offsetWidth, x0 = e.clientX, y0 = e.clientY, up1 = e.pointerType == 'touch' ? .55 : 0; let mvd = false;
    const move = v => { if (!mvd && Math.hypot(v.clientX - x0, v.clientY - y0) < 6) return; if (!mvd) { document.body.append(pc) } mvd = true; pc.classList.add('drag'); Object.assign(pc.style, { width: w + 'px', height: w + 'px', transform: `translate(${v.clientX - w / 2}px,${v.clientY - w / 2 - w * up1}px) scale(1.25)` }) };
    const up = v => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (mvd) { pc.remove(); const t = document.elementsFromPoint(v.clientX, v.clientY).find(x => x.dataset?.s && this.host.contains(x))?.dataset.s; if (v.type == 'pointercancel' || !t || !this.go(s, t, true)) this.draw() } else if (was == s) { this.sel = null; this.draw() } };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  uci(u) { const m = mv(this.g, u); sfx(m.captured ? 'take' : 'move'); this.set(this.g, [m.from, m.to], this.slideOf(m)); return m }
}
const boardUi = (ui, tag, h, sub, extra = '') => { ui.html(`<div class="cols"><div><div class="b"></div></div><div><span class="tag">${esc(tag)}</span><h2>${esc(h)}</h2><p>${esc(sub)}</p>${extra}</div></div>`, true); return $('.b', ui.el) };
const think = t0 => (Date.now() - t0) / 1000;

const TH = { hangingPiece: 'a hanging piece', mateIn1: 'checkmate in one', mateIn2: 'checkmate in two', mateIn3: 'checkmate in three', backRankMate: 'mate on the back row', fork: 'a fork', pin: 'a pin', skewer: 'a skewer', attackingF2F7: 'an attack on f7 or f2', rookEndgame: 'a rook ending', pawnEndgame: 'a pawn ending', advantage: 'a better position', discoveredAttack: 'a discovered attack', doubleCheck: 'a double check', kingsideAttack: 'an attack on the king', trappedPiece: 'a trapped piece', promotion: 'a new queen', advancedPawn: 'a pawn far up the board', deflection: 'deflection', capturingDefender: 'removing the defender', sacrifice: 'a sacrifice', attraction: 'pulling a piece to a bad square', defensiveMove: 'a good defence' };

// Lichess puzzle: one line is right. Stockfish shows why a wrong move fails.
const puzzle = (p, check, end) => ui => {
  const g = new Chess(p.fen), me = g.turn() == 'w' ? 'b' : 'w'; let i = 1, t0 = Date.now(), miss = false, fens;
  const col = me == 'w' ? 'White' : 'Black';
  const host = boardUi(ui, check === true ? 'Mixed puzzle' : check ? check : 'Look for ' + (TH[p.th] || 'the best move'), `${col} to move`, 'Take 10 seconds first. Look at every check, then every capture, then every threat.', `<p class="note"><a href="https://lichess.org/training/${esc(p.id)}" target="_blank" rel="noopener">Lichess puzzle ${esc(p.id)}</a>, level ${p.r}</p>`);
  const b = new Board(host, { flip: me == 'b', onMove: async (u, m, before) => {
    b.lock = true;
    if (u == p.m[i] || g.isCheckmate()) {
      i++; if (i >= p.m.length || g.isCheckmate()) { const x = end?.(!miss) || ''; ui.done(!miss, `${esc(m.san)} is right.${x}${miss && !end ? ' It comes back in a few days.' : ''}`, { title: miss && 'You found it', again: !end }); return }
      await wait(450); if (!ui.live()) return; b.uci(p.m[i++]); b.lock = false; ui.foot([hint()], '<b>Good, keep going</b>There is one more move to find.', 'good'); return;
    }
    const quick = think(t0) < 6; miss = true; ui.count(false); ui.foot([], '<b>Stockfish is looking…</b>', 'bad');
    const r = g.isGameOver() ? null : await SF.go(g.fen(), { depth: 11 }).catch(() => null); if (!ui.live()) return;
    let why = g.isStalemate() ? 'That is stalemate, so the game is a draw.' : r?.best ? `Stockfish answers ${esc(san(g.fen(), r.best))}. Your score is then ${say(-r.lines[0].s)}.` : '';
    if (r?.best) { b.arrow = r.best; b.draw() }
    if (quick) why += ' You moved in under 6 seconds. Slow down.';
    ui.foot([{ t: 'Show answer', ghost: 1, fn: () => reveal(before) }, { t: 'Try again', fn: () => { g.load(before); b.set(g); b.lock = false; t0 = Date.now(); ui.foot([hint()]) } }], `<b>${esc(m.san)} is not the best</b>${why}`, 'bad');
  } });
  const reveal = f => { g.load(f); b.set(g); b.lock = true; b.arrow = p.m[i]; b.draw(); const x = end?.(false) || ''; ui.done(false, `The best move is ${esc(san(f, p.m[i]))}.${x}`, { again: !end }) };
  const hint = () => ({ t: 'Hint', ghost: 1, fn: () => { miss = true; ui.count(false); b.sel = p.m[i].slice(0, 2); b.draw() } });
  b.lock = true; b.set(g); ui.foot([hint()]);
  setTimeout(() => { if (!ui.live()) return; b.uci(p.m[0]); b.lock = false; t0 = Date.now() }, 700);
};
// A blunder from a real game. Any move that Stockfish likes is right.
const ownPuzzle = (p, end) => ui => {
  const fin = (ok, t, o = {}) => { end?.(ok); ui.done(ok, t, { ...o, ...(end ? { again: false } : {}) }) };
  const g = new Chess(p.fen), w = g.turn() == 'w'; let miss = false, t0 = Date.now(); const base = SF.go(p.fen, { depth: 13 }).catch(() => null);
  const host = boardUi(ui, 'From your own game', `You played ${p.played}. Find a better move.`, `This is your game from ${new Date(p.date + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. You are ${w ? 'white' : 'black'}.`, `${/^https/.test(p.url || '') ? `<p class="note"><a href="${esc(p.url)}" target="_blank" rel="noopener">Open the game on Chess.com</a></p>` : ''}`);
  const b = new Board(host, { flip: !w, onMove: async (u, m, before) => {
    b.lock = true; if (u == p.m[0] || g.isCheckmate()) return fin(!miss, `${esc(m.san)} is Stockfish's first choice.`, { title: miss && 'You found it' });
    ui.foot([], '<b>Stockfish is checking your move…</b>');
    const [a, r] = await Promise.all([base, g.isGameOver() ? { lines: [{ s: 0 }] } : SF.go(g.fen(), { depth: 12 }).catch(() => null)]); if (!ui.live()) return;
    if (!r?.lines[0]) return fin(false, `Stockfish did not start. Its best move here is ${esc(san(before, p.m[0]))}.`, { again: false });
    const best = Math.max(a?.lines[0]?.s ?? p.a, -10000), mine = -r.lines[0].s;
    if (win(best) - win(mine) < .07) return fin(!miss, `${esc(m.san)} is a good move too (${say(mine)}). Stockfish likes ${esc(san(before, p.m[0]))} the most.`, { title: miss && 'You found it' });
    miss = true; ui.count(false); if (r.best) { b.arrow = r.best; b.draw() }
    ui.foot([{ t: 'Show answer', ghost: 1, fn: () => { g.load(before); b.set(g); b.arrow = p.m[0]; b.draw(); fin(false, `The best move is ${esc(san(before, p.m[0]))} (${say(best)}).`) } }, { t: 'Try again', fn: () => { g.load(before); b.set(g); b.lock = false; t0 = Date.now(); ui.foot([]) } }],
      `<b>${u == p.pl ? 'That is the same mistake' : esc(m.san) + ' gives something away'}</b>${r.best ? `Stockfish answers ${esc(san(g.fen(), r.best))}. ` : ''}Your score goes from ${say(best)} to ${say(mine)}.${think(t0) < 6 ? ' You moved in under 6 seconds. Slow down.' : ''}`, 'bad');
  } });
  b.set(g); ui.foot([]);
};
// Play a position against Stockfish. goal: mate | promote | win | hold | free
const LV = [['Beginner', 0, 1, .35], ['Easy', 0, 2, .15], ['Medium', 3, 4, 0], ['Strong', 10, 8, 0], ['Full strength', 20, 13, 0]];
const playStep = (p, lv = 4) => ui => {
  const goal = { mate: 'Goal: checkmate.', promote: 'Goal: get a new queen and keep it.', win: 'Goal: checkmate, or play 8 moves and reach +9. Then Stockfish gives up.', hold: 'Goal: play 10 moves without losing the game.', free: 'Play slowly. Take at least 10 seconds for each move.' }[p.goal];
  const g = new Chess(p.fen), side = p.side || g.turn(), hist = [p.fen], log = []; let n = 0, over = false, help = 0;
  const host = boardUi(ui, p.goal == 'free' ? 'Full game against Stockfish' : 'Beat Stockfish', p.t, p.d, `<p><strong>${goal}</strong></p><div class="ev" ${p.goal == 'free' && lv < 4 ? 'hidden' : ''}><span>Score</span><div class="bar"><i style="width:50%"></i></div><span id="evs">0.0</span></div><p id="pm" class="note" role="status"></p>${p.url ? `<p class="note"><a href="${esc(p.url)}" target="_blank" rel="noopener">Open the game on Chess.com</a></p>` : ''}<div class="row"><button class="btn ghost small" id="pb">Take back</button><button class="btn ghost small" id="ph">Hint</button><button class="btn ghost small" id="pr">Start again</button></div>`);
  const m = t => { const e = $('#pm', ui.el); if (e) e.textContent = t };
  const score = s => { if (!$('#evs')) return; $('.ev i', ui.el).style.width = 100 * win(s) + '%'; $('#evs').textContent = say(s) };
  const finish = (ok, t) => { over = true; b.lock = true; if (p.goal == 'free') { ui.count(ok); return ui.foot([{ t: 'Review it', ghost: 1, fn: () => { const id = addOwnGame(log, side, ok, LV[lv][0]); leave(); location.hash = 'game=' + id } }, { t: 'Finish', fn: () => ui.next() }], `<b>${ok ? 'You win' : 'Game over'}</b>${esc(t)}`, ok ? 'good' : 'bad') } if (ok) return ui.done(!help, esc(t) + (help ? ` You used ${plural(help, 'hint')}.` : ''), { again: false, title: 'You beat Stockfish' }); ui.foot([{ t: 'Skip', ghost: 1, fn: () => { ui.count(false); ui.next() } }, { t: 'Start again', fn: restart }], `<b>Not this time</b>${esc(t)}`, 'bad') };
  const ended = () => {
    if (g.isCheckmate()) return finish(g.turn() != side, g.turn() != side ? 'Checkmate.' : 'Stockfish gave checkmate.'), true;
    if (g.isStalemate() && p.goal == 'hold') return finish(true, 'Stalemate. That is a draw, and a draw was your goal.'), true;
    if (g.isStalemate()) return finish(false, 'Stalemate. The king had no legal move, so the game is a draw. Before you move, check that a lone king still has a square.'), true;
    if (g.isDraw() || g.isThreefoldRepetition()) return finish(p.goal == 'hold', 'The game is a draw.'), true;
  };
  const reply = async () => {
    b.lock = true; if (ended()) return; m('Stockfish is thinking…');
    const L = LV[lv], f = g.fen(), r = await SF.go(f, { depth: L[2], skill: L[1] }).catch(() => null); if (!ui.live() || g.fen() != f) return;
    if (!r?.best) return m('Stockfish did not answer. Press Take back and try again.');
    let u = r.best; if (Math.random() < L[3]) { const a = g.moves({ verbose: true }); u = uci(a[Math.floor(Math.random() * a.length)]) }
    b.uci(u); log.push(u); hist.push(g.fen()); const s = lv < 4 && p.goal == 'free' ? null : -r.lines[0]?.s; if (s != null) score(s);
    if (ended()) return; b.lock = false; m(`Stockfish played ${g.history().at(-1) || ''}.`);
    if (p.goal == 'promote' && g.board().flat().some(x => x?.type == 'q' && x.color == side) && s > 500) return finish(true, 'Your pawn became a queen.');
    if (p.goal == 'win' && n >= 8 && s >= 900) return finish(true, 'Stockfish gives up. You kept the win.');
    if (p.goal == 'win' && s < 60) return finish(false, 'The win is gone. Trade pieces and keep your king safe this time.');
    if (p.goal == 'hold') { if (s < -400) return finish(false, 'Stockfish is winning now. Press Start again and look for the safe squares.'); if (n >= 10) return finish(true, 'You held for 10 moves.') }
    if (p.goal == 'promote' && s < 60) return finish(false, 'Now it is a draw. Start again and count the king moves first.');
  };
  const b = new Board(host, { flip: side == 'b', onMove: u => { n++; log.push(u); hist.push(g.fen()); ui.foot([]); reply() } });
  const load = () => { over = false; g.load(hist.at(-1)); b.set(g); b.lock = false; ui.foot([]) };
  const restart = () => { hist.length = 1; log.length = 0; n = 0; load(); m(''); if (g.turn() != side) reply() };
  $('#pr', ui.el).onclick = restart;
  $('#pb', ui.el).onclick = () => { if (b.lock && !over) return; let k = g.turn() == side ? 2 : 1; if (hist.length <= k) return; while (k--) { hist.pop(); log.pop() } n--; load(); m('Taken back.') };
  $('#ph', ui.el).onclick = async () => { if (b.lock) return; help++; b.lock = true; m('Looking for a good move…'); const f = g.fen(), r = await SF.go(f, { depth: 13 }).catch(() => null); if (!ui.live()) return; b.lock = false; if (r?.best && g.fen() == f) { b.arrow = r.best; b.draw(); m(`Stockfish would play ${san(f, r.best)}.`) } };
  b.set(g); ui.foot([]); if (g.turn() != side) reply(); else if (p.goal != 'free') SF.go(p.fen, { depth: 11 }).then(r => { if (ui.live() && n == 0 && r.lines[0]) score(r.lines[0].s) }).catch(() => { });
};
// A worked example. Every move slides on the board and says why.
const example = (x, k = 'chess') => ui => {
  const g = new Chess(x.fen), side = g.turn(); let i = -1, busy = false;
  const host = boardUi(ui, 'Watch first', x.t, '', `<div class="talk" role="status"></div><div class="dots">${x.steps.map(() => '<i></i>').join('')}</div>${sources([...(x.id ? [['Lichess puzzle ' + x.id, 'https://lichess.org/training/' + x.id]] : []), ...x.src])}`);
  const b = new Board(host, { flip: side == 'b' }); b.lock = true; b.set(g);
  const talk = (h, t) => { const e = $('.talk', ui.el); e.innerHTML = `${h ? `<b>${esc(h)}</b>` : ''}<p>${esc(t)}</p>`; rise([e], 0, 10) }; talk('', x.intro);
  const go = async () => {
    if (busy) return; if (i >= x.steps.length - 1) return ui.next(); busy = true; const [u, s, t] = x.steps[++i], bad = u[0] == 'x';
    $$('.dots i', ui.el).forEach((d, j) => d.classList.toggle('on', j <= i)); talk((bad ? 'Not ' : '') + s, t);
    const f = g.fen(), m = b.uci(bad ? u.slice(1) : u); b.badge = bad ? { s: m.to, t: '?', c: '#d93434' } : { s: m.to, t: g.isCheckmate() ? '#' : '✓', c: '#2f9e44' }; if (m.color == side) b.draw(b.slideOf(m));
    if (bad) { await wait(calm() ? 1600 : 2200); if (!ui.live()) return; g.load(f); b.set(g, [], [[m.to, m.from]]) } busy = false;
    ui.foot([{ t: i < x.steps.length - 1 ? 'Next move' : 'Now you', fn: go }]);
  }; ui.foot([{ t: 'Show me', fn: go }]);
};
function chessLesson(n) {
  const d = CHESS[n - 1], test = n % 7 == 0, x = LEARN.chess[n];
  return [
    ui => { ui.html(`<span class="tag">Day ${n}</span><h1>${esc(d.t)}</h1><p>${esc(d.why)}</p><div class="opts">${d.idea.map((x, i) => `<div class="box num"><b>${i + 1}</b><span>${esc(x)}</span></div>`).join('')}</div>${sources([...(d.link ? [d.link] : []), ...(x?.src || [])], 'Read more, free')}`); ui.info('Start') },
    ...(x ? [example(x)] : []), ...d.pz.map(p => puzzle(p, test)), ...d.own.map(p => ownPuzzle(p)), playStep(d.play),
    ui => { ui.html(`<h1>One slow game today</h1><p>Play one 15+10 game on Chess.com or Lichess. Your Chess.com games come into the Games page by themselves, and Stockfish marks every move.</p><div class="opts"><button class="tile" id="gg"><b>Open Games</b><span>See your last game, move by move</span></button></div>${sources([['Lichess: play for free', 'https://lichess.org'], ...(d.link ? [d.link] : [])], 'Links')}`); $('#gg').onclick = () => { ui.next(); setTimeout(() => { leave(); location.hash = 'games' }, 30) }; ui.info('Finish') },
  ];
}
