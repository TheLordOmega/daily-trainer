// Games: loads your games, and Stockfish reviews every move, in the way WintrChess does it.
const CLS = {
  brilliant: ['Brilliant', '!!', '#2ccfb0'], great: ['Great', '!', '#6aaef0'], best: ['Best', I.star, '#8ecb4c'], excellent: ['Excellent', I.thumb, '#8ecb4c'], okay: ['Okay', I.check, '#a9c98a'], book: ['Theory', I.book, '#d9ae84'], forced: ['Only move', I.fwd, '#a9bcc4'],
  inaccuracy: ['Inaccuracy', '?!', '#ffcb3d'], miss: ['Missed chance', I.x, '#ff8f85'], mistake: ['Mistake', '?', '#ffa04d'], blunder: ['Blunder', '??', '#ff6352'],
};
const BAD = ['inaccuracy', 'miss', 'mistake', 'blunder'], VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 };
let OPEN; const openings = () => OPEN ||= fetch('data/openings.json').then(r => r.json()).catch(() => { OPEN = null; return {} });
const G = { list: LS.get('games') || [], busy: null, msg: '', subs: new Set(), q: [], run: false };
const saveGames = () => { G.list.sort((a, b) => b.d - a.d); const old = G.list.splice(60); old.forEach(g => localStorage.removeItem('tr.rev.' + g.id)); LS.set('games', G.list) };
const tell = () => G.subs.forEach(f => f());
const rev = id => LS.get('rev.' + id);
const hashId = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36) };
const tag = (pgn, k) => pgn.match(new RegExp(`\\[${k} "([^"]*)"\\]`))?.[1] || '';
// one game out of a PGN. me: the user's name, to know the side
function readGame(pgn, me, o = {}) {
  const g = new Chess(); g.loadPgn(pgn.replace(/\{[^}]*\}/g, '').replace(/\r/g, '').trim(), { strict: false }); const h = g.history({ verbose: true }); if (!h.length) throw Error('No moves found');
  const w = tag(pgn, 'White') || 'White', b = tag(pgn, 'Black') || 'Black', side = b.toLowerCase() == (me || '').toLowerCase() ? 'b' : 'w', res = tag(pgn, 'Result') || '*';
  return { id: hashId(o.url || pgn), url: o.url || tag(pgn, 'Link') || '', d: o.d || Date.parse((tag(pgn, 'UTCDate') || tag(pgn, 'Date')).replace(/\./g, '-')) || Date.now(), w, b, rw: +tag(pgn, 'WhiteElo') || 0, rb: +tag(pgn, 'BlackElo') || 0, side, res: res == '1/2-1/2' ? 'd' : res == '*' ? '*' : (res == '1-0') == (side == 'w') ? 'w' : 'l', tc: o.tc || '', mv: h.map(uci).join(' '), ...(h[0].before != new Chess().fen() ? { fen: h[0].before } : {}) };
}
function addOwnGame(log, side, ok, lv) {
  const id = hashId(log.join() + Date.now()), g = new Chess(); log.forEach(u => mv(g, u));
  G.list.push({ id, url: '', d: Date.now(), w: side == 'w' ? 'You' : 'Stockfish, ' + lv.toLowerCase(), b: side == 'b' ? 'You' : 'Stockfish, ' + lv.toLowerCase(), rw: 0, rb: 0, side, res: g.isCheckmate() ? (g.turn() != side ? 'w' : 'l') : 'd', tc: 'practice', mv: log.join(' ') }); saveGames(); return id;
}
const TC = { rapid: 'Rapid', blitz: 'Blitz', bullet: 'Bullet', daily: 'Daily' };
// Chess.com gives games by month, for everyone, with no key.
async function loadGames() {
  const u = (S.set.user || '').trim().toLowerCase(); if (!u || G.busy) return; G.busy = 'load'; G.msg = 'Looking for new games on Chess.com…'; tell(); let fresh = 0;
  try {
    const get = async x => { const r = await fetch(x); if (!r.ok) throw Error(r.status == 404 ? 'Chess.com does not know this name.' : 'Chess.com did not answer.'); return r.json() };
    const { archives } = await get(`https://api.chess.com/pub/player/${encodeURIComponent(u)}/games/archives`);
    const have = new Set(G.list.map(g => g.id)); let n = 0;
    for (const a of archives.reverse().slice(0, 6)) {
      const { games } = await get(a.replace(/^http:/, 'https:'));
      for (const x of games.reverse()) if (x.rules == 'chess' && x.pgn && n < 40) { n++; if (have.has(hashId(x.url))) continue; try { G.list.push(readGame(x.pgn, u, { url: x.url, d: x.end_time * 1000, tc: x.time_class })); fresh++ } catch { } }
      if (n >= 40) break;
    }
    saveGames(); G.msg = ''; LS.set('synced', Date.now()); APP?.seen?.(String(Math.max(0, ...G.list.filter(g => g.url).map(g => g.d))));
  } catch (e) { G.msg = e instanceof TypeError ? (navigator.onLine === false ? 'You are offline. Your saved games are here.' : 'offline') : e.message }
  G.busy = null; tell(); queue(); return fresh;
}
// The newest ten games are reviewed without a tap. The rest wait until you open them.
function queue(id) {
  if (id) G.q = [id, ...G.q.filter(x => x != id)]; else if (S.set.auto) for (const g of G.list.slice(0, 10)) if (!G.q.includes(g.id) && !rev(g.id)?.done) G.q.push(g.id);
  work();
}
const LIVE = {}; // reviews that are not finished yet
async function work() {
  if (G.run) return; G.run = true;
  while (G.q.length) {
    const id = G.q[0], g = G.list.find(x => x.id == id); if (!g || rev(id)?.done) { G.q = G.q.filter(x => x != id); continue }
    const r = LIVE[id] ||= { g, e: [], ...positions(g) }; let failed = 0;
    while (r.e.length < r.fens.length && G.q[0] == id) {
      if (document.hidden) { await wait(1000); continue }
      const f = r.fens[r.e.length], c = new Chess(f);
      if (c.isGameOver()) r.e.push({ s: c.isCheckmate() ? -10000 : 0, l: [] });
      else { const x = await SF2.go(f, { depth: 12, pv: 2, ms: 900 }).catch(() => null); if (!x?.lines.length) { if (++failed > 2) { G.msg = 'Stockfish did not start. Close the app and open it again.'; tell(); G.run = false; return } continue } r.e.push({ s: x.lines[0].s, l: x.lines.map(y => ({ s: y.s, pv: y.pv.slice(0, 7) })) }) }
      tell();
    }
    if (r.e.length < r.fens.length) continue;
    const book = await openings(), out = judge(r, book); LS.set('rev.' + id, { done: 1, m: out.m, aw: out.aw, ab: out.ab, op: out.op }); G.q = G.q.filter(x => x != id); collect(g, out); delete LIVE[id]; tell();
  }
  G.run = false;
}
function positions(g) { const c = g.fen ? new Chess(g.fen) : new Chess(), fens = [c.fen()], ms = []; for (const u of g.mv.split(' ')) { ms.push(mv(c, u)); fens.push(c.fen()) } return { fens, ms } }
// Pieces (not pawns) that the other side can take with profit.
function loose(fen, col) {
  const c = new Chess(fen), op = col == 'w' ? 'b' : 'w', out = [];
  for (const p of c.board().flat()) if (p && p.color == col && VAL[p.type] >= 3 && p.type != 'k') { const at = c.attackers(p.square, op), df = c.attackers(p.square, col); if (at.length && (!df.length || Math.min(...at.map(s => VAL[c.get(s).type])) < VAL[p.type])) out.push(p.square) }
  return out;
}
// Every move against the best move, by winning chances. Same idea as WintrChess and Lichess.
function judge({ g, fens, ms, e }, book) {
  const m = []; let op = '', inBook = true;
  for (let i = 0; i < ms.length && i + 1 < e.length; i++) {
    const a = e[i], b = e[i + 1], u = uci(ms[i]), me = ms[i].color, wb = win(a.s), wa = win(-b.s), loss = Math.max(0, wb - wa), best = a.l[0]?.pv[0], c = new Chess(fens[i]), key = fens[i + 1].split(' ').slice(0, 2).join(' ');
    const name = inBook && book[key]; if (name) op = name; let k; const second = a.l[1] ? win(a.l[1].s) : 0, top = u == best || loss < .005;
    if (c.moves().length == 1) k = 'forced'; else if (name) k = 'book'; else {
      inBook = i < 12 && inBook;
      if (top) {
        const hang = loose(fens[i + 1], me).filter(s => (new Chess(fens[i + 1])).moves({ verbose: true }).some(x => x.to == s)), was = loose(fens[i], me);
        if (hang.some(s => s == ms[i].to || !was.includes(s)) && !(ms[i].captured && VAL[ms[i].captured] >= Math.max(...hang.map(s => VAL[new Chess(fens[i + 1]).get(s).type]))) && !c.isCheck() && second < .93 && wa > .45) k = 'brilliant';
        else if (a.l[1] && u == best && wb - second > .12 && !(i && ms[i - 1].captured && ms[i - 1].to == ms[i].to) && !(ms[i].captured && was.length == 0 && loose(fens[i], me == 'w' ? 'b' : 'w').includes(ms[i].to))) k = 'great'; else k = 'best';
      } else k = loss < .03 ? 'excellent' : loss < .07 ? 'okay' : loss < .12 ? 'inaccuracy' : loss < .22 ? 'mistake' : 'blunder';
      if ((k == 'mistake' || k == 'blunder') && BAD.includes(m[i - 1]?.k) && wa > .42) k = 'miss';
    }
    const acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-4.354 * loss) - 3.1669));
    m.push({ k, w: me == 'w' ? -b.s : b.s, b: best, a: Math.round(acc), t: why(k, ms[i], fens, i, a, b, second, me == g.side), l: a.l[0]?.pv.join(' ') });
  }
  const side = c => { const x = m.filter((_, i) => ms[i].color == c).map(y => y.a); if (!x.length) return 0; const av = x.reduce((p, q) => p + q, 0) / x.length, hm = x.length / x.reduce((p, q) => p + 1 / Math.max(q, 5), 0); return Math.round((av + hm) / 2) };
  return { m, op, aw: side('w'), ab: side('b') };
}
const line = (fen, pv, n = 3) => { const c = new Chess(fen), o = []; try { for (const u of pv.slice(0, n)) o.push(mv(c, u).san) } catch { } return o.join(' ') };
const mateIn = s => Math.abs(s) > 9000 ? Math.ceil((10000 - Math.abs(s)) / 2) : 0;
function why(k, m, fens, i, a, b, second, mine) {
  const You = mine ? 'You' : 'They', your = mine ? 'Your' : 'Their';
  const best = a.l[0]?.pv[0], bs = best && san(fens[i], best);
  if (k == 'forced') return 'There was no other legal move.'; if (k == 'book') return 'A known opening move.';
  if (k == 'brilliant') return `${You} give a piece, and it works. Stockfish agrees.`; if (k == 'great') return `The only good move here. ${your} winning chance falls to ${Math.round(100 * second)}% with the next best one.`;
  if (k == 'best') return new Chess(fens[i + 1]).isCheckmate() ? 'Checkmate.' : 'Stockfish plays this too.';
  const t = []; const mb = a.s > 9000 ? mateIn(a.s) : 0, r = b.l[0]?.pv[0], c1 = new Chess(fens[i + 1]);
  if (mb) t.push(`There was checkmate in ${mb} with ${bs}.`);
  if (b.s > 9000) t.push(`Now ${mine ? 'the other side has' : 'you have'} checkmate in ${mateIn(b.s)}.`);
  else if (r && BAD.includes(k)) { const x = mv(c1, r), was = m.captured ? VAL[m.captured] : 0; if (x.captured && VAL[x.captured] > was - (m.captured ? 0 : 1) && VAL[x.captured] > 1) t.push(`Stockfish answers ${x.san} and takes the ${NAMES[x.captured]}.`); else if (/[+]/.test(x.san)) t.push(`Stockfish answers ${x.san} with check.`); else t.push(`Stockfish answers ${x.san}.`) }
  if (c1.isStalemate()) t.push('That is stalemate, so the game is a draw.');
  if (!mb && best) { const y = mv(new Chess(fens[i]), best); t.push(y.captured && VAL[y.captured] > 1 && BAD.includes(k) ? `${You} could take the ${NAMES[y.captured]} with ${y.san}.` : `${y.san} was ${BAD.includes(k) ? 'better' : 'a little better'}.`) }
  return t.join(' ');
}
// Your own big mistakes become puzzles. They come back until you solve them three times.
function collect(g, out) {
  const { fens, ms } = positions(g); let n = 0;
  out.m.forEach((x, i) => { if (ms[i].color != g.side || !['blunder', 'mistake', 'miss'].includes(x.k) || !x.b || n > 5) return; const key = fens[i].split(' ').slice(0, 4).join(' '); if (!S.miss[key]) { n++; S.miss[key] = { b: x.b, p: uci(ms[i]), n: ms[i].san, u: g.url, g: day(new Date(g.d)), s: 0, d: day(), t: Date.now() } } });
  const all = Object.entries(S.miss); if (all.length > 150) for (const [k] of all.sort((a, b) => a[1].t - b[1].t).slice(0, all.length - 150)) delete S.miss[k]; if (n) save();
}
const missDue = () => Object.entries(S.miss).filter(([, v]) => v.s < 3 && v.d <= day()).sort((a, b) => b[1].t - a[1].t);
const missStep = ([k, v]) => ownPuzzle({ fen: k + ' 0 1', played: v.n, pl: v.p, m: [v.b], a: 0, date: v.g, url: v.u }, ok => { const s = ok ? v.s + 1 : 0; S.miss[k] = { ...v, s, d: addDays([0, 2, 6, 30][s]), t: Date.now() }; save() });
const practiseMistakes = el => play({ k: 'chess', title: 'Your mistakes', steps: missDue().slice(0, 8).map(missStep), from: el });

// ---- pages
const progress = id => { const r = LIVE[id]; return r ? r.e.length / r.fens.length : 0 };
const when = d => { const n = Math.round((new Date(day()) - new Date(day(new Date(d)))) / 864e5); return n == 0 ? 'Today' : n == 1 ? 'Yesterday' : new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) };
const acc = (r, s) => s == 'w' ? r.aw : r.ab;
function gamesPage(m) {
  m.className = 'chess'; m.innerHTML = `<header class="top"><div><h1>Games</h1><p id="gm" class="note" role="status"></p></div><button class="icb" id="gs" aria-label="Look for new games">${I.sync}</button></header><div id="gh"></div><div id="gl" class="glist"></div><button class="tile" id="gp"><b>Add a game by hand</b><span>Paste the PGN of any game, from any site.</span></button>${sources([['Stockfish 19 checks each move', 'https://github.com/nmrugg/stockfish.js'], ['WintrChess: where the move names come from', 'https://wintrchess.com'], ['Lichess: how accuracy is counted', 'https://lichess.org/page/accuracy'], ['Opening names: Lichess', 'https://github.com/lichess-org/chess-openings']], 'How it works')}`;
  let first = true; const draw = () => {
    if (!$('#gm', m)) return G.subs.delete(draw); const rs = G.list.map(g => [g, rev(g.id)]).filter(x => x[1]?.done), n = G.q.length;
    $('#gm').textContent = G.busy ? G.msg : n ? `Stockfish is reviewing. ${plural(n, 'game')} left.` : G.msg && G.msg != 'offline' ? G.msg : G.list.length ? `${S.set.user} on Chess.com` : ''; $('#gs').classList.toggle('spin', !!G.busy);
    const mine = rs.slice(0, 20), due = missDue().length, bl = mine.reduce((s, [g, r]) => s + r.m.filter((x, i) => (i % 2 == 0) == ((g.fen?.split(' ')[1] || 'w') == g.side) && x.k == 'blunder').length, 0);
    const hd = mine.length ? `<div class="hero3"><div><b>${Math.round(mine.reduce((s, [g, r]) => s + acc(r, g.side), 0) / mine.length)}%</b><small>accuracy, last ${mine.length}</small></div><div><b>${(bl / mine.length).toFixed(1)}</b><small>blunders in a game</small></div><div><b>${mine.filter(x => x[0].res == 'w').length}</b><small>wins</small></div></div>${due ? `<button class="btn wide" id="pm1">Practise ${due > 8 ? '8 of ' : ''}your ${plural(due, 'mistake')}</button>` : ''}` : '';
    if ($('#gh').dataset.h != hd) { $('#gh').innerHTML = hd; $('#gh').dataset.h = hd; if ($('#pm1')) $('#pm1').onclick = e => practiseMistakes(e.currentTarget) }
    const h = G.list.length ? G.list.map(g => { const r = rev(g.id), p = progress(g.id), op = g.side == 'w' ? [g.b, g.rb] : [g.w, g.rw]; return `<a class="game" href="#game=${g.id}" data-g="${g.id}"><i class="res ${g.res}">${{ w: 'W', l: 'L', d: 'D' }[g.res] || '·'}</i><span><b>${esc(op[0])}${op[1] ? ` <small>${op[1]}</small>` : ''}</b><small>${when(g.d)}${g.tc ? ', ' + (TC[g.tc] || g.tc) : ''}${r?.op ? ', ' + esc(r.op.replace(/^\w+ /, '').split(':')[0]) : ''}</small></span>${r?.done ? `<em>${acc(r, g.side)}<small>%</small></em>` : p ? `<em class="pr" style="--p:${p}"></em>` : '<em class="no">Review</em>'}</a>` }).join('') : `<div class="empty">${G.busy ? '<div class="skel"></div><div class="skel"></div><div class="skel"></div>' : `<h2>${APP ? 'No games yet' : 'Paste a game here'}</h2><p>${APP ? 'Check your Chess.com name in Settings, then press the round arrow.' : 'This web page may not talk to Chess.com. The phone app can, and it loads your games by itself. Here you can paste a game.'}</p>`}</div>`;
    if ($('#gl').dataset.h != h) { $('#gl').innerHTML = h; $('#gl').dataset.h = h; if (first && G.list.length) { rise($$('.game', m).slice(0, 10), 35); first = false } }
  };
  G.subs.add(draw); draw(); $('#gs').onclick = () => { sfx('tap'); loadGames() }; $('#gp').onclick = pasteGame;
  if (!G.busy && Date.now() - (LS.get('synced') || 0) > 6e4) loadGames(); else queue();
}
function pasteGame() {
  const d = sheet(`<h2>Paste a game</h2><p class="note">On Chess.com: open the game, press Share, then copy the PGN.</p><textarea class="txt mono" id="pgn" rows="7" aria-label="PGN"></textarea><p id="pe" role="status"></p><button class="btn wide" id="pg">Review it</button>`);
  $('#pg').onclick = () => { try { const g = readGame($('#pgn').value, S.set.user); if (!G.list.some(x => x.id == g.id)) { G.list.push(g); saveGames() } d.close(); location.hash = 'game=' + g.id } catch { $('#pe').textContent = 'I cannot read this game. Copy the whole PGN, with the moves.'; shake($('#pgn')) } };
}
const evalTxt = w => Math.abs(w) > 9000 ? 'M' + mateIn(w) : (w > 0 ? '+' : '') + (w / 100).toFixed(1);
let stopPlay = () => { };
function gamePage(m, id) {
  if (id == 'new') { const g = G.list[0]; id = g?.id; if (Date.now() - (LS.get('synced') || 0) > 6e4) loadGames().then(n => { if (n && view() == 'game') { render() } }) }
  const g = G.list.find(x => x.id == id); m.className = 'chess w2'; if (!g) { m.innerHTML = `<header class="top"><a class="icb" href="#games" aria-label="Back to all games">${I.back}</a></header><div class="empty"><h2>${G.busy ? 'Loading your games…' : 'This game is not here'}</h2></div>`; return }
  const { fens, ms } = positions(g); let i = 0, flip = g.side == 'b', R = null, timer; if (!rev(id)?.done) queue(id);
  const pl = c => `<div class="plr"><i class="${c}">${dot(c == 'w' ? '#fff' : '#0b1720')}</i><b>${esc(c == 'w' ? g.w : g.b)}</b><small>${(c == 'w' ? g.rw : g.rb) || ''}</small><em data-ac="${c}"></em></div>`;
  m.innerHTML = `<header class="top"><a class="icb" href="#games" aria-label="Back to all games">${I.back}</a><div class="grow"><h1 class="sm" id="op">Game review</h1><p class="note">${when(g.d)}${g.tc ? ', ' + (TC[g.tc] || g.tc) : ''}, ${{ w: 'you won', l: 'you lost', d: 'draw' }[g.res] || 'not finished'}</p></div><button class="icb" id="fl" aria-label="Turn the board">${I.flip}</button></header>
  <div class="rv"><div class="rvb"><div id="pt"></div><div class="bw"><div class="eb" aria-hidden="true">${dot('#f4f7f5')}<b></b></div><div class="b"></div></div><div id="pb2"></div><div class="ctl"><button aria-label="First move" data-c="0">${I.first}</button><button aria-label="Back" data-c="-">${I.back}</button><button aria-label="Play" data-c="p">${I.play}</button><button aria-label="Next" data-c="+">${I.fwd}</button><button aria-label="Last move" data-c="$">${I.last}</button></div></div>
  <div class="rvi"><div class="coach" role="status"></div><div class="gr" id="gr"></div><div id="ct"></div><div class="moves"></div>${/^https/.test(g.url) ? sources([['Open this game on Chess.com', g.url]], 'Link') : ''}</div></div>`;
  const b = new Board($('.b', m), { flip }); b.lock = true;
  const names = () => { $('#pt').innerHTML = pl(flip ? 'w' : 'b'); $('#pb2').innerHTML = pl(flip ? 'b' : 'w'); dyeAll(m); if (R) $$('[data-ac]', m).forEach(e => { e.textContent = (e.dataset.ac == 'w' ? R.aw : R.ab) + '%' }) };
  const at = (n, how) => {
    n = Math.max(0, Math.min(ms.length, n)); const step = n - i; i = n; const c = new Chess(fens[n]), mo = ms[n - 1], x = R?.m[n - 1];
    b.flip = flip; b.g = c; b.sel = null; b.last = mo ? [mo.from, mo.to] : []; b.arrow = null; b.badge = null;
    if (x) { b.badge = { s: mo.to, t: CLS[x.k][1], c: CLS[x.k][2] }; if (x.b && uci(mo) != x.b && !['book', 'forced'].includes(x.k)) b.arrow = x.b }
    b.draw(how == 'jump' ? null : step == 1 ? b.slideOf(mo) : step == -1 ? b.slideOf(ms[n]).map(([p, q]) => [q, p]) : null); if (step == 1 && how != 'jump') sfx(mo.captured ? 'take' : 'move'); if (x && step == 1) pop($('.bg', b.host), .3);
    const w = x ? x.w : n == 0 ? 20 : null, e = $('.eb', m); if (w != null) { $('canvas', e).style.transform = `scaleY(${win(w)})`; $('b', e).textContent = evalTxt(w).replace(/^[+-]/, ''); e.classList.toggle('bl', w < 0); e.classList.toggle('fl', flip) }
    const co = $('.coach', m); co.style.setProperty('--k', x ? CLS[x.k][2] : 'var(--c)');
    co.innerHTML = !mo ? (R ? `<b>${summary()}</b><p>Press the arrow to go through the game. ${keyMoments().length ? 'Or jump to the moments that decided it.' : ''}</p><div class="row">${keyMoments().map(j => `<button class="chip" data-j="${j + 1}" style="--k:${CLS[R.m[j].k][2]}"><i>${CLS[R.m[j].k][1]}</i>${Math.floor(j / 2) + 1}${j % 2 ? '…' : '.'} ${esc(ms[j].san)}</button>`).join('')}</div>` : `<b>Stockfish is reading your game</b><p id="rp">You can already go through the moves.</p><div class="bar"><i style="transform:scaleX(${progress(id)})"></i></div>`)
      : x ? `<b><i>${CLS[x.k][1]}</i>${esc(mo.san)} <span>${CLS[x.k][0]}</span><em>${evalTxt(x.w)}</em></b><p>${esc(x.t)}</p>${x.l && !['book', 'forced', 'best', 'great', 'brilliant'].includes(x.k) ? `<button class="chip" id="bl">${I.play}Show the better line</button>` : ''}` : `<b>${esc(mo.san)}</b><p>Stockfish has not looked at this move yet.</p>`;
    if (step) { co.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 160 }) } $$('.chip[data-j]', co).forEach(q => q.onclick = () => at(+q.dataset.j, 'jump'));
    if ($('#bl')) $('#bl').onclick = async () => { stopPlay(); const me = i; let ok = true; stopPlay = () => { ok = false; stopPlay = () => { } }; const c2 = new Chess(fens[i - 1]); b.set(c2); $('.coach p', m).textContent = line(fens[i - 1], x.l.split(' '), 6); for (const u of x.l.split(' ').slice(0, 6)) { await wait(750); if (!ok || i != me || !m.contains(co)) return; try { b.uci(u) } catch { break } } await wait(1600); if (ok && i == me && m.contains(co)) at(me, 'jump') };
    $$('.moves button', m).forEach(q => q.setAttribute('aria-pressed', q.dataset.j == n)); const cur = $('.moves [aria-pressed=true]', m), box = $('.moves', m); if (cur && box) box.scrollTop = cur.offsetTop - box.offsetHeight / 2;
    const cl = $('#gcur'); if (cl) cl.setAttribute('transform', `translate(${ms.length ? 100 * n / ms.length : 0} 0)`);
  };
  const mineIdx = () => R.m.map((_, j) => j).filter(j => ms[j].color == g.side);
  const keyMoments = () => R ? R.m.map((x, j) => [j, x]).filter(([, x]) => ['blunder', 'miss', 'mistake', 'brilliant'].includes(x.k)).sort((p, q) => p[1].a - q[1].a).slice(0, 5).map(p => p[0]).sort((p, q) => p - q) : [];
  const summary = () => { const a = g.side == 'w' ? R.aw : R.ab, bl = mineIdx().filter(j => ['blunder', 'mistake'].includes(R.m[j].k)).length; return `You played with ${a}% accuracy. ${bl ? `${plural(bl, 'big mistake')}.` : 'No big mistakes.'}` };
  const full = () => {
    R = rev(id); const op = R.op ? R.op.replace(/^(\w+) (.*)/, '$2') : ''; $('#op').textContent = op || 'Game review'; names();
    const N = ms.length, pts = [.52, ...R.m.map(x => win(x.w))], path = pts.map((p, j) => `${(100 * j / N).toFixed(2)} ${(40 - 40 * p).toFixed(2)}`).join('L');
    $('#gr').innerHTML = `<svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="Who is winning, move by move. Light is white."><path class="ar1" d="M0 40L${path}L100 40z"/><path class="mid" d="M0 20H100"/><g id="gcur"><path d="M0 0V40"/></g></svg>${R.m.map((x, j) => ['blunder', 'brilliant', 'great', 'mistake', 'miss'].includes(x.k) ? `<i style="left:${100 * (j + 1) / N}%;top:${100 - 100 * win(x.w)}%;background:${CLS[x.k][2]}"></i>` : '').join('')}`;
    const seek = e => { const r = $('#gr').getBoundingClientRect(); at(Math.round((e.clientX - r.left) / r.width * N), 'jump') }; $('#gr').onpointerdown = e => { $('#gr').setPointerCapture(e.pointerId); seek(e); $('#gr').onpointermove = seek; $('#gr').onpointerup = $('#gr').onpointercancel = () => { $('#gr').onpointermove = null } };
    const cnt = (c, k) => R.m.filter((x, j) => ms[j].color == c && x.k == k).length;
    $('#ct').innerHTML = `<table class="cnt"><caption class="sr">How many moves of each kind</caption><thead><tr><th>${esc(g.w)}</th><th></th><th>${esc(g.b)}</th></tr></thead><tbody><tr class="ac"><td>${R.aw}%</td><th>Accuracy</th><td>${R.ab}%</td></tr>${Object.entries(CLS).filter(([k]) => cnt('w', k) + cnt('b', k)).map(([k, [n, s, c]]) => `<tr style="--k:${c}"><td>${cnt('w', k)}</td><th><i>${s}</i>${n}</th><td>${cnt('b', k)}</td></tr>`).join('')}</tbody></table>`;
    moves(); if (!calm()) $('.ar1', m).animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 900, easing: EO });
  };
  const moves = () => { const b0 = ms[0].color == 'b' ? 1 : 0; $('.moves', m).innerHTML = ms.map((x, j) => `${(j + b0) % 2 == 0 || !j ? `<span>${Math.floor((j + b0) / 2) + 1}</span>${b0 && !j ? '<span></span>' : ''}` : ''}<button data-j="${j + 1}">${esc(x.san)}${R ? `<i style="--k:${CLS[R.m[j].k][2]}">${['book', 'okay', 'excellent', 'forced', 'best'].includes(R.m[j].k) ? '' : CLS[R.m[j].k][1]}</i>` : ''}</button>`).join(''); $$('.moves button', m).forEach(q => q.onclick = () => { stopPlay(); at(+q.dataset.j) }) };
  names(); if (rev(id)?.done) full(); else moves(); at(0, 'jump');
  const upd = () => { if (!m.contains(b.host)) return G.subs.delete(upd); if (R) return; if (rev(id)?.done) { full(); sfx('ok'); at(i, 'jump') } else { const e = $('.coach .bar i', m); if (e) e.style.transform = `scaleX(${progress(id)})`; const p = $('#rp'); if (p && LIVE[id]) p.textContent = `Move ${Math.ceil(LIVE[id].e.length / 2)} of ${Math.ceil(ms.length / 2)}. You can already go through the moves.` } }; G.subs.add(upd);
  const auto = () => { if (timer) { clearInterval(timer); timer = null } else { if (i >= ms.length) at(0, 'jump'); timer = setInterval(() => { if (!m.contains(b.host) || i >= ms.length) { clearInterval(timer); timer = null; const q = $('[data-c=p]', m); if (q) q.innerHTML = I.play; return } at(i + 1) }, 1100) } $('[data-c=p]', m).innerHTML = timer ? ico('<path d="M8 5v14M16 5v14"/>', 'style="stroke-width:3.500"') : I.play };
  const go = c => { stopPlay(); if (c == 'p') return auto(); if (timer) auto(); at(c == '0' ? 0 : c == '-' ? i - 1 : c == '+' ? i + 1 : ms.length, c == '0' || c == '$' ? 'jump' : '') };
  $$('.ctl button', m).forEach(q => q.onclick = () => go(q.dataset.c)); $('#fl').onclick = () => { flip = !flip; names(); at(i, 'jump') };
  const key = e => { if (!m.contains(b.host)) return removeEventListener('keydown', key); if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; const k = { ArrowLeft: '-', ArrowRight: '+', Home: '0', End: '$' }[e.key]; if (k) { e.preventDefault(); go(k) } }; addEventListener('keydown', key);
}
// ---- rated puzzles. Your level goes up and down like on Lichess (Elo).
let PZ; const puzzles = () => PZ ||= fetch('data/puzzles.json').then(r => r.json()).then(({ th, p }) => ({ th, p: p.map(l => { const [id, f, m, r, t] = l.split('|'); return { id, fen: f + ' 0 1', m: m.split(' '), r: +r, t: t.split(' ').map(i => th[i]) } }) })).catch(e => { PZ = null; throw e });
Object.assign(TH, { smotheredMate: 'a smothered mate', queenEndgame: 'a queen ending', bishopEndgame: 'a bishop ending', knightEndgame: 'a knight ending', intermezzo: 'a move in between', quietMove: 'a quiet move', zugzwang: 'zugzwang', xRayAttack: 'an x-ray attack', interference: 'interference', clearance: 'clearing a line' });
// One puzzle near your level. th: theme, 'op:Name' or null for mixed. hide: do not name the theme. add: harder or easier. fix: a fixed level.
const COMMON = ['hangingPiece', 'fork', 'pin', 'skewer', 'mateIn1', 'mateIn2', 'discoveredAttack', 'backRankMate', 'trappedPiece', 'deflection', 'attraction', 'capturingDefender', 'kingsideAttack', 'defensiveMove', 'advancedPawn', 'pawnEndgame', 'rookEndgame', 'mateIn3', 'opening', 'sacrifice', 'quietMove', 'intermezzo', 'exposedKing', 'knightEndgame'];
async function getPuzzle(th, r) {
  const seen = new Set(LS.get('pzs') || []), near = p => { const l = p.filter(x => !seen.has(x.id)).sort((a, b) => Math.abs(a.r - r) - Math.abs(b.r - r)).slice(0, 25); return l[Math.floor(Math.random() * l.length)] };
  try {
    const name = th || COMMON[Math.floor(Math.random() * COMMON.length)]; let f;
    if (name.startsWith('op:')) f = ['op_' + name.slice(3)];
    else { const { ix } = await J('chess'), bs = ix.th[name] || [2], want = Math.max(0, ix.bands.findIndex(([a, b]) => r < b)), d = r >= 2100 ? 6 : want; f = [`${name}-${bs.reduce((a, b) => Math.abs(b - d) < Math.abs(a - d) ? b : a)}`] }
    const p = (await txt(`pz/${f[0]}.txt`)).trim().split('\n').map(l => { const [id, fn, m, q, t] = l.split('|'); return { id, fen: fn + ' 0 1', m: m.split(' '), r: +q, t: t.split(',') } }), x = near(p); if (x) return { ...x, th: name.startsWith('op:') ? x.t[0] : name };
  } catch (e) { if (navigator.onLine) console.warn(e) }
  // Offline, or everything seen: the small set that is always on the device.
  const { p } = await puzzles(), x = near(p.filter(x => !th || x.t.includes(th))) || near(p); return x && { ...x, th: th && x.t.includes(th) ? th : x.t[0] };
}
const lvOf = th => S.pz.k?.[th] ?? S.pz.r;
const rateAs = (x, ok, th) => { LS.set('pzs', [...(LS.get('pzs') || []), x.id].slice(-4000)); const r = S.pz.r, el = (a, k) => Math.max(400, Math.round(a + k * ((ok ? 1 : 0) - 1 / (1 + 10 ** ((x.r - a) / 400))))), n = el(r, S.pz.n < 20 ? 40 : 20); S.pz = { ...S.pz, r: n, n: S.pz.n + 1, t: Date.now(), h: [...(S.pz.h || []), n].slice(-60), k: { ...S.pz.k, ...(th && !th.startsWith('op:') ? { [th]: el(lvOf(th), 36) } : {}) } }; save(); return n - r };
const ratedStep = (th, { hide, add = 0, fix } = {}) => ui => {
  let clean; ui.html('<div class="skel"></div>'); const r = fix || Math.max(400, lvOf(th) + add);
  getPuzzle(th, r).then(x => {
    if (!ui.live()) return; if (!x) { ui.html('<h2>You did all of these puzzles.</h2>'); return ui.info() }
    clean = card('p:' + x.id, puzzle(x, hide ? 'What is the best move?' : th && !th.startsWith('op:') ? '' : `Your level ${S.pz.r}`, ok => { const d = rateAs(x, ok, th); return ` ${hide || !th ? `It was ${TH[x.th] || 'a tactic'}. ` : ''}Your level is now <strong>${S.pz.r}</strong> (${d > 0 ? '+' : ''}${d}).${ok ? '' : ' This puzzle comes back in a few days.'}` }), { only: true, pay: [x.fen, x.m.join(' '), x.r, x.th] })(ui);
  }).catch(() => { if (ui.live()) { ui.html('<h2>The puzzles did not load.</h2><p>Check your internet and try again.</p>'); ui.foot([{ t: 'Close', fn: () => leave() }]) } }); return () => clean?.();
};
const ratedPuzzles = (th, el) => play({ k: 'chess', title: 'Puzzles', steps: Array.from({ length: 10 }, () => ratedStep(th)), from: el });
