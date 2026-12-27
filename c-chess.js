// Chess lessons of the course: themes, endgames, openings, master games.
for (const [k, n] of Object.entries(THN)) TH[k] = /Endgame$/.test(k) ? 'the best move' : TH[k] || n[0].toLowerCase() + n.slice(1);
const PN = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
// Says in words what a move does on the board. Only things that can be seen are said.
function moveWords(before, u) {
  const g = new Chess(before), m = mv(g, u), who = m.color, it = 'The ' + PN[m.piece], foe = who == 'w' ? 'b' : 'w', out = [];
  if (m.flags.includes('k') || m.flags.includes('q')) out.push('The king castles.'); else if (m.promotion) out.push(`The pawn becomes a ${PN[m.promotion]}${m.captured ? ` and takes a ${PN[m.captured]}` : ''}.`); else out.push(m.captured ? `${it} takes the ${PN[m.captured]} on ${m.to}.` : `${it} goes to ${m.to}.`);
  if (g.isCheckmate()) return out[0] + ' Checkmate.'; if (g.isCheck()) out.push('It is check, so there is only a little choice for the answer.');
  // what the moved piece attacks now: pass the turn and look at its captures
  try { const f = g.fen().split(' '); f[1] = who; f[3] = '-'; const h = new Chess(f.join(' ')), hit = h.moves({ square: m.to, verbose: true }).filter(x => x.captured && x.captured != 'k' && (VAL[x.captured] > VAL[m.promotion || m.piece] || !h.isAttacked(x.to, foe))).map(x => PN[x.captured]); const s = [...new Set(hit)]; if (g.isCheck()) { if (s.length) out.push(`It attacks the ${s[0]} too.`) } else if (s.length > 1) out.push(`Now it attacks the ${s[0]} and the ${s[1]} at the same time.`); else if (s.length) out.push(`Now it attacks the ${s[0]}.`) } catch { }
  return out.join(' ');
}
// Turns an easy puzzle into an example that plays by itself.
const autoExample = (p, name) => {
  const g = new Chess(p.fen); mv(g, p.m[0]); const start = g.fen(), steps = p.m.slice(1).map((u, i) => { const f = g.fen(), m = mv(g, u); return [u, m.san, (i % 2 ? 'The other side answers. ' : '') + moveWords(f, u)] });
  return example({ fen: start, t: name, intro: `${start.split(' ')[1] == 'w' ? 'White' : 'Black'} to move. Look for ${/Endgame$/.test(p.th) ? 'the best plan' : TH[p.th] || name.toLowerCase()} before you press the button.`, steps, id: p.id, src: [] });
};
const themeCard = (th, T) => ui => { const [n, ...l] = T; ui.html(`<span class="tag">The idea</span><h1>${esc(n)}</h1><div class="opts">${l.map((x, i) => `<div class="box num"><b>${i + 1}</b><span>${esc(x)}</span></div>`).join('')}</div><p class="note">${S.pz.k?.[th] ? `Your level in this theme: ${S.pz.k[th]}.` : 'The puzzles are real positions from Lichess games.'}</p>`); ui.info('Show me an example') };

const lichUrl = (s, c) => `https://lichess.org/study/embed/${s}/${c}?theme=auto&bg=auto`;
const offNote = '<p class="note">This part comes from the internet. You are offline now.</p>';
async function chessSteps(l) {
  if (l.y == 'lich') { const x = (await J('lich')).find(x => x[0] == l.lp), n = x[2]; return n.slice(0, 7).map(([c, t], i) => ui => { ui.html(`<span class="tag">Lichess Practice, ${i + 1} of ${Math.min(7, n.length)}</span><h2>${esc(t)}</h2><p>${esc(x[1])}. Read the task in the box, then move the pieces on the board.</p>${navigator.onLine ? `<iframe class="emb" src="${lichUrl(x[0], c)}" title="${esc(t)}" allowfullscreen></iframe>` : offNote}`, true); ui.info(i < Math.min(7, n.length) - 1 ? 'Next board' : 'Finish') }) }
  const C = await J('chess'), o = l.u.o, th = l.u.th, A = (n, x) => Array.from({ length: n }, (_, i) => ratedStep(typeof x == 'function' ? x(i) : th, typeof x == 'function' ? { hide: true } : x));
  if (th) {
    const easy = Math.min(lvOf(th), S.pz.r) - 150;
    if (l.y == 'learn') { const ex = await getPuzzle(th, 700); LS.set('pzs', [...(LS.get('pzs') || []), ex.id].slice(-4000)); return [themeCard(th, C.T[th]), autoExample({ ...ex, th }, C.T[th][0]), ...A(4, { fix: Math.max(400, easy) })] }
    if (l.y == 'drill') return A(8, {}); if (l.y == 'hard') return A(6, { add: 200 }); if (l.y == 'speed') return [rush([th], easy)];
    if (l.y == 'test') { const all = unitsOf('chess').slice(0, l.u.n).map(u => u.th).filter(Boolean); return A(8, i => i % 2 && all.length ? some(all) : th) }
  }
  if (l.mix) { if (l.y == 'speed') return [rush(COMMON, l.mix - 200)]; return Array.from({ length: l.y == 'test' ? 10 : 8 }, () => ratedStep(null, { hide: true, fix: l.y == 'test' ? l.mix + 80 : l.mix })) }
  if (l.y == 'play') { const e = C.E[l.e]; return [endCard(e), card('e:' + l.e, playStep(e, 4)), ...(['mate'].includes(e.goal) ? [playStep({ ...e, fen: mirror(e.fen) }, 4)] : [])] }
  if (l.y == 'line') return [lineStep(C.O[l.o], true), lineStep(C.O[l.o], false)];
  if (l.y == 'recall') { const f = 'op:' + C.O[l.o].n.replace(/'/g, '').replace(/ /g, '_'); return [card('o:' + l.o, lineStep(C.O[l.o], false)), ...Array.from({ length: 4 }, () => ratedStep(f))] }
  if (l.y == 'game') return gameSteps(C.G[l.g], l.part, l.g);
}
// The same position seen from the other side of the board (left and right swapped). Only for positions without castling and pawns.
const mirror = f => { const [b, ...r] = f.split(' '); return [b.split('/').map(x => [...x].reverse().join('')).join('/'), ...r].join(' ') };
const GOAL = { mate: 'Give checkmate', promote: 'Get a new queen', win: 'Win the position', hold: 'Do not lose' };
const endCard = e => ui => { const b = boardUi(ui, 'Endgame', e.t, e.d, `<div class="box num"><b>${I.flag}</b><span>${GOAL[e.goal]}. You are ${e.side == 'w' ? 'white' : 'black'}, and Stockfish plays the other side at full strength.</span></div>`), B = new Board(b, { flip: e.side == 'b' }); B.lock = true; B.set(new Chess(e.fen)); ui.info('Play it') };

// An opening line. learn: the arrow shows each move and the reason. Without learn you play it from memory.
const lineStep = (o, learn) => ui => {
  const g = new Chess(), me = o.s; let i = 0, wrong = 0, tries = 0;
  const host = boardUi(ui, learn ? 'Learn the line' : 'From memory', o.t, `You play ${me == 'w' ? 'White' : 'Black'}.`, `<div class="talk" role="status"></div><div class="movs mono"></div>`), talk = (h, t) => { const e = $('.talk', ui.el); if (!e) return; e.innerHTML = `${h ? `<b>${esc(h)}</b>` : ''}<p>${esc(t)}</p>`; rise([e], 0, 8) };
  const list = () => { const e = $('.movs', ui.el); if (e) e.innerHTML = o.m.slice(0, i).map(([, s], j) => (j % 2 ? '' : `${j / 2 + 1}. `) + esc(s)).join(' ') };
  const b = new Board(host, { flip: me == 'b', onMove: async (u, m, before) => {
    b.lock = true; const [w, s, why] = o.m[i];
    if (u == w) { i++; tries = 0; b.badge = { s: m.to, t: '✓', c: '#2f9e44' }; b.draw(); talk(m.san, why || moveWords(before, u)); list(); await wait(why && learn ? 1500 : 500); if (ui.live()) step(); return }
    wrong++; tries++; sfx('bad'); shake(host); await wait(300); if (!ui.live()) return; g.load(before); b.set(g); if (learn || tries > 1) { b.arrow = w; b.draw() } b.lock = false; talk('Not this line', tries > 1 || learn ? `The move is ${s}. ${why}` : `${m.san} is legal, but this line has another move. Try once more.`);
  } });
  const step = async () => {
    if (i >= o.m.length) { const x = o.m.at(-1); if (learn) { ui.foot([{ t: 'Now from memory', fn: () => ui.next() }], '<b>That is the whole line</b>Play it again without the arrows.', 'good'); return sfx('ok') } return ui.done(wrong < 2, wrong ? `${plural(wrong, 'slip')}. The line comes back on another day.` : 'You know the whole line.', { again: false, title: wrong >= 2 && 'You reached the end' }) }
    const [u, s, why] = o.m[i]; if (g.turn() == me) { b.lock = false; if (learn) { b.arrow = u; b.draw(); talk(`Play ${s}`, why || moveWords(g.fen(), u)) } else talk('Your move', i ? '' : 'Which move starts this opening?'); return }
    await wait(i ? 420 : 600); if (!ui.live()) return; const f = g.fen(); b.uci(u); i++; list(); talk(`They play ${s}`, why || moveWords(f, u)); await wait(learn ? 900 : 250); if (ui.live()) step();
  };
  b.lock = true; b.set(g); ui.foot(learn ? [] : [{ t: 'Show me the move', ghost: 1, fn: () => { if (b.lock || i >= o.m.length) return; wrong++; b.arrow = o.m[i][0]; b.draw() } }]); step();
};

// Three minutes, one mistake costs ten seconds. Puzzles get harder while you are right.
const rush = (ths, r0) => ui => {
  const T0 = 180, best = (S.pz.b ||= {}), key = ths.length > 1 ? 'mix' : ths[0]; let end_, n = 0, bad = 0, r = Math.max(400, r0), id, over = false, i, p, g;
  const host = boardUi(ui, 'Three minutes', 'Ready?', 'Solve as many as you can. A wrong move costs 10 seconds, and the next puzzle comes at once.', `<div class="rush"><div><b id="rt">3:00</b><small>time</small></div><div><b id="rn">0</b><small>solved</small></div><div><b>${best[key] || 0}</b><small>your best</small></div></div>`);
  const b = new Board(host, { onMove: async u => {
    b.lock = true; if (u == p.m[i] || g.isCheckmate()) { i++; if (i >= p.m.length || g.isCheckmate()) { n++; r = Math.min(2300, r + 25); $('#rn').textContent = n; pop($('#rn'), 1.4); sfx('ok'); rateAs(p, true, key == 'mix' ? null : key); await wait(200); return over || load() } await wait(220); if (over || !ui.live()) return; b.uci(p.m[i++]); b.lock = false; return }
    bad++; end_ -= 1e4; r = Math.max(400, r - 40); sfx('bad'); shake(host); rate('p:' + p.id, false, [p.fen, p.m.join(' '), p.r, p.th]); rateAs(p, false, key == 'mix' ? null : key); await wait(350); if (!over) load();
  } });
  const fin = () => { if (over || !ui.live()) return; over = true; clearInterval(id); b.lock = true; const rec = n > (best[key] || 0); if (rec) { S.pz = { ...S.pz, b: { ...S.pz.b, [key]: n }, t: Date.now() }; save() } ui.done(n > 0, `${plural(n, 'puzzle')} in three minutes, ${plural(bad, 'mistake')}.${rec ? ' A new record.' : ''}${bad ? ' The ones you missed come back later.' : ''}`, { again: false, title: rec ? 'New record' : 'Time is over' }) };
  const load = async () => { const x = await getPuzzle(some(ths), r).catch(() => null); if (!ui.live() || over) return; if (!x) return fin(); p = x; i = 1; g = new Chess(p.fen); b.flip = g.turn() == 'w'; b.lock = true; b.set(g); $('h2', ui.el).textContent = b.flip ? 'Black to move' : 'White to move'; await wait(260); if (!ui.live() || over) return; b.uci(p.m[0]); b.lock = false };
  b.lock = true; b.set(new Chess()); ui.foot([{ t: 'Start', fn: () => { end_ = Date.now() + T0 * 1000; ui.foot([{ t: 'Stop', ghost: 1, fn: fin }]); id = setInterval(() => { const s = Math.max(0, Math.ceil((end_ - Date.now()) / 1000)), e = $('#rt'); if (e) { e.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; e.classList.toggle('low', s < 20) } if (!s) fin() }, 200); load() } }]);
  return () => { over = true; clearInterval(id) };
};

// Guess the move of the master. The notes are his own words from the book.
function gameSteps(G_, part, gi) {
  const n = G_.m.length, a = Math.max(12, Math.round(n * (part - 1) / 3)), z = Math.round(n * part / 3), me = G_.s, idx = []; for (let i = a; i < z; i++) if ((i % 2 ? 'b' : 'w') == me) idx.push(i);
  const g = new Chess(), F = [g.fen()]; for (const u of G_.m) { mv(g, u); F.push(g.fen()) }
  const who = me == 'w' ? G_.w : G_.b, few = idx.length > 10 ? idx.filter((_, i) => i >= idx.length - 10 || part == 1).slice(0, 10) : idx, from = part == 1 ? 0 : few[0];
  return [replay(G_, F, from, few[0], part, who), ...few.map(i => guessStep(G_, F, i, who))];
}
const noteOf = (G_, i) => G_.n[i] ? `<div class="box note">${esc(G_.n[i].length > 700 ? G_.n[i].slice(0, 700).replace(/\s\S*$/, '') + ' …' : G_.n[i])}</div>` : '';
const replay = (G_, F, a, z, part, who) => ui => {
  const host = boardUi(ui, part == 1 ? 'The opening' : 'Where we were', `${G_.w} against ${G_.b}`, `${G_.t}. You take the side of ${who} and guess every move.`, '<div id="nt"></div>'), b = new Board(host, { flip: G_.s == 'b' }); let i = Math.max(a, z - 14), id; b.lock = true; b.set(new Chess(F[i]));
  const go = () => { if (!ui.live()) return; if (i >= z) return ui.info('Guess the first move'); b.uci(G_.m[i++]); if (G_.n[i]) $('#nt').innerHTML = noteOf(G_, i); id = setTimeout(go, 650) }; ui.foot([{ t: 'Skip', ghost: 1, fn: () => ui.next() }]); id = setTimeout(go, 900); return () => clearTimeout(id);
};
const guessStep = (G_, F, i, who) => ui => {
  const w = G_.m[i], g = new Chess(F[i]), name = who.split(' ').at(-1); let base = SF.go(F[i], { depth: 12 }).catch(() => null);
  const host = boardUi(ui, `Move ${Math.floor(i / 2) + 1}`, `What did ${name} play?`, i ? `The last move was ${san(F[i - 1], G_.m[i - 1])}.` : '', '<div id="nt"></div>');
  const show = async (txt_, ok, title) => { if (!ui.live()) return; g.load(F[i]); b.set(g, [w.slice(0, 2), w.slice(2, 4)]); b.arrow = w; b.draw(); await wait(500); if (!ui.live()) return; b.uci(w); $('#nt').innerHTML = noteOf(G_, i + 1); ui.done(ok, txt_, { again: false, title }) };
  const b = new Board(host, { flip: G_.s == 'b', onMove: async (u, m) => {
    b.lock = true; if (u == w) { $('#nt').innerHTML = noteOf(G_, i + 1); return ui.done(true, `${esc(m.san)} is the move from the game.`) }
    ui.foot([], '<b>Stockfish compares the two moves…</b>'); const [A, B, C] = [await base, g.isGameOver() ? null : await SF.go(g.fen(), { depth: 12 }).catch(() => null), await SF.go(F[i + 1], { depth: 12 }).catch(() => null)], mine = B?.lines[0] ? -B.lines[0].s : g.isCheckmate() ? 9999 : 0, his = C?.lines[0] ? -C.lines[0].s : 9999, good = win(his) - win(mine) < .04, s = san(F[i], w);
    show(good ? `${esc(m.san)} is as good (${say(mine)}). ${esc(name)} chose ${esc(s)} (${say(his)}).` : `You: ${esc(m.san)} (${say(mine)}). ${esc(name)}: ${esc(s)} (${say(his)}).`, good, good ? 'Also a good move' : false);
  } });
  b.set(g, i ? [G_.m[i - 1].slice(0, 2), G_.m[i - 1].slice(2, 4)] : []); ui.foot([{ t: 'Show the move', ghost: 1, fn: () => { if (b.lock) return; b.lock = true; show(`${esc(name)} played ${esc(san(F[i], w))}.`, false) } }]);
};
