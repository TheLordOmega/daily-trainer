// The course: three long paths of short lessons. path(k) = sections, units, lessons. A lesson is { id, y, name, sub, min, u }.
const DD = 'data/c/', jc = {}, J = p => jc[p] ||= fetch(DD + p + '.json').then(r => { if (!r.ok) throw Error(p + ' ' + r.status); return r.json() }).catch(e => { delete jc[p]; throw e });
const txt = p => jc[p] ||= fetch(DD + p).then(r => { if (!r.ok) throw Error(p + ' ' + r.status); return r.text() }).catch(e => { delete jc[p]; throw e });
const pick = (a, n) => shuffle(a).slice(0, n), some = a => a[Math.floor(Math.random() * a.length)];

// ---- chess path. th: tactic theme, e: endgames (numbers in chess.json), o: opening lines, g: a master game, d: days of the first plan
const CH = [
  ['See it', 'Free pieces, mate in one, forks', [['hangingPiece', 1], ['mateIn1', 2], [{ t: 'Checkmate with the queen', e: [0, 1], d: [3] }], ['backRankMate', 4], ['fork', 5], [{ t: 'Stop the early queen attack', o: [3], d: [6, 7] }], ['attackingF2F7']]],
  ['Tactics you need most', 'Pins, skewers, discoveries', [['pin', 8], ['skewer', 9], ['mateIn2', 10], [{ t: 'Win when you are ahead', e: [20, 21], d: [11, 13] }], [{ t: 'Checkmate with the rook', e: [2], d: [12, 14] }], ['discoveredAttack', 15], ['discoveredCheck'], ['doubleCheck', 16], ['trappedPiece', 19]]],
  ['Openings that work', 'Lines to learn by heart, with the reason for each move', [['opening'], [{ t: 'Italian Game', o: [0, 1, 2] }], [{ t: 'Scotch and Petrov', o: [4, 7, 8] }], [{ t: 'Ruy Lopez', o: [5, 6] }], [{ t: 'Against the Sicilian', o: [10, 11] }], [{ t: 'Against the French', o: [12] }], [{ t: 'Caro-Kann, both sides', o: [13, 14, 15] }], [{ t: 'Scandinavian and Pirc', o: [16, 17] }], [{ t: "Queen's Gambit, both sides", o: [18, 19, 20] }], [{ t: 'London System', o: [21, 22] }], [{ t: 'Black against quiet openings', o: [23, 24] }], [{ t: 'Traps and gambits', o: [9, 25, 26] }]]],
  ['Endgames that win games', 'Pawns, rooks and the last steps', [[{ t: 'King and pawn', e: [3, 4, 5, 6], d: [17] }], ['pawnEndgame'], [{ t: 'Tricky pawns', e: [7, 8, 9, 10] }], ['promotion', 20], ['advancedPawn', 21], [{ t: 'Rook endgames you must know', e: [12, 13, 14, 15, 22], d: [25] }], ['rookEndgame'], [{ t: 'Bishops and knights', e: [16, 17, 18, 19] }], ['bishopEndgame'], ['knightEndgame'], [{ t: 'The queen alone', e: [11, 23] }], ['queenEndgame'], ['queenRookEndgame']]],
  ['Attack and defend', 'Break open the king, and save yourself', [['exposedKing'], ['kingsideAttack', 18], ['queensideAttack'], ['deflection', 22], ['capturingDefender', 23], ['attraction'], ['sacrifice', 24], ['mateIn3', 26], ['defensiveMove', 27], ['quietMove', 28]]],
  ['Famous checkmates', '17 patterns with a name', ['smotheredMate', 'operaMate', 'anastasiaMate', 'arabianMate', 'bodenMate', 'hookMate', 'dovetailMate', 'swallowstailMate', 'epauletteMate', 'cornerMate', 'killBoxMate', 'triangleMate', 'morphysMate', 'pillsburysMate', 'blindSwineMate', 'doubleBishopMate', 'vukovicMate'].map(x => [x])],
  ['Deep ideas', 'What stronger players see', ['intermezzo', 'clearance', 'interference', 'xRayAttack', 'zugzwang', 'enPassant', 'underPromotion', 'mateIn4'].map(x => [x])],
  ['Learn from Capablanca', 'The world champion explains 19 games', Array.from({ length: 19 }, (_, i) => [{ g: i }])],
  ['Climb', 'Everything mixed, a little harder each time', [900, 1050, 1200, 1350, 1500, 1650, 1800].map(r => [{ t: `Level ${r}`, mix: r }])],
];
// Lichess Practice: the free interactive lessons of Lichess, embedded.
const LICH = { fork: 'Qj281y1p', pin: '9ogFv8Ac', skewer: 'tuoBxVE5', backRankMate: 'fE4k21MW', discoveredAttack: 'MnsJEWnI', doubleCheck: 'RUQASaZm', capturingDefender: 'udx042D6', deflection: 'kdKpaYLW', attraction: 'jOZejFWk', interference: 'g1fxVZu9', clearance: 'Grmtwuft', intermezzo: 'ITWY4GN2', xRayAttack: 'lyVYjhPG', zugzwang: '9cKgYrHb', underPromotion: '49fDW0wP', sacrifice: 's5pLU7Of', doubleBishopMate: '8yadFPpU', operaMate: 'PDkQDt6u', smotheredMate: '96Lij7wH', pawnEndgame: 'xebrDvFe', rookEndgame: 'heQDnvq7', 'Checkmate with the queen': 'BJy6fEDf', 'Checkmate with the rook': 'Rg2cMBZ6', 'King and pawn': 'A4ujYOer', 'Rook endgames you must know': 'pqUSUw8Y', 'The queen alone': 'pt20yRkT', 'Bishops and knights': 'ByhlXnmM', trappedPiece: 'o734CNqp' };
const THN = {}; // theme names, filled from CH below
'hangingPiece|Free pieces mateIn1|Mate in 1 fork|Fork pin|Pin skewer|Skewer backRankMate|Back rank mate discoveredAttack|Discovered attack mateIn2|Mate in 2 doubleCheck|Double check discoveredCheck|Discovered check trappedPiece|Trapped piece opening|Tactics in the opening attackingF2F7|The weak squares f7 and f2 exposedKing|King without shelter advancedPawn|Pawn far up the board promotion|Getting a new queen deflection|Deflection attraction|Attraction capturingDefender|Take the guard sacrifice|Sacrifice kingsideAttack|Attack on the kingside queensideAttack|Attack on the queenside mateIn3|Mate in 3 mateIn4|Mate in 4 quietMove|Quiet move defensiveMove|Good defence intermezzo|In-between move clearance|Clear the way interference|Cut the line xRayAttack|X-ray zugzwang|Zugzwang enPassant|En passant underPromotion|Not a queen pawnEndgame|Pawn endgames rookEndgame|Rook endgames bishopEndgame|Bishop endgames knightEndgame|Knight endgames queenEndgame|Queen endgames queenRookEndgame|Queen and rook endgames smotheredMate|Smothered mate operaMate|Opera mate anastasiaMate|Anastasia\'s mate arabianMate|Arabian mate bodenMate|Boden\'s mate hookMate|Hook mate dovetailMate|Dovetail mate swallowstailMate|Swallow\'s tail mate epauletteMate|Epaulette mate cornerMate|Corner mate killBoxMate|Kill box mate triangleMate|Triangle mate morphysMate|Morphy\'s mate pillsburysMate|Pillsbury\'s mate blindSwineMate|Blind swine mate doubleBishopMate|Two-bishop mate vukovicMate|Vukovic mate'.match(/(\w+)\|(.+?)(?= \w+\||$)/g).forEach(x => { const [a, b] = x.split('|'); THN[a] = b });
const CAPG = ['Capablanca - Blanco', 'Capablanca - Janowski', 'Winter - Capablanca', 'Alexander - Thomas', 'Janowski - Kupchick', 'Marshall - Capablanca', 'Rubinstein - Capablanca', 'Janowski - Capablanca', 'Capablanca - Snosko-Borovski', 'Lasker - Capablanca', 'Chajes - Capablanca', 'Capablanca - Burn', 'Mieses - Capablanca', 'Capablanca - Teichmann', 'Capablanca - Marshall', 'Capablanca - Janowski (2)', 'Capablanca - Chajes', 'Morrison - Capablanca', 'Marshall - Capablanca (2)'];
const LT = { learn: ['Learn', I0('book'), 6], drill: ['Practise', I0('gym'), 6], hard: ['Harder', I0('star'), 7], speed: ['Three minutes', I0('play'), 3], test: ['Checkpoint', I0('flag'), 6], day: ['Big lesson', I0('star'), 30], play: ['Beat Stockfish', I0('games'), 8], line: ['Learn the line', I0('path'), 5], recall: ['From memory', I0('sync'), 6], lich: ['Lichess lesson', I0('path'), 6], game: ['Guess the move', I0('games'), 8], read: ['Read', I0('book'), 7], ex: ['Exercise', I0('code'), 20], words: ['New words', I0('sound'), 5], use: ['Sentences', I0('list'), 6], write: ['Write', I0('star'), 6], gram: ['Grammar', I0('book'), 5], story: ['Story', I0('book'), 6] };
function I0(n) { return I[n] }
const lesson_ = (k, u, id, y, sub, x = {}) => ({ k, id, y, name: LT[y][0], ic: LT[y][1], min: LT[y][2], sub, ...x });
const dayL = (k, n) => { const d = T[k].data[n - 1]; return { k, id: 'd' + n, y: 'day', day: n, name: d.t, ic: d.test || (k != 'code' && n % 7 == 0) ? I.flag : I.star, min: T[k].min(d), sub: sub(k, d), big: 1 } };
// The parts of the free books that belong to each C++ unit: book, chapter, sections.
const READ = 'think 1 2,5|think 2 2,3,4,5|think 2 7,8|think 3 1,2,3|think 8 11|think 7 1,2,3,4|think 4 2,3,4,5|think 5 5,6,7,8|think 6 1,2,3|think 6 4|think 6 5,6|think 3 5,6,8,10,11|think 8 6,7,10|think 6 7,8,9|think 4 7,8,9|think 10 0,1|think 10 2,3,4,5||think 7 5,7,9,11,13|think 8 1,2,3,4,5|mcf 1 12|think 14 1,2|think 11 7,8|think 14 5,6|mcf 1 11|ods 2 1|ods 3 0,1|mcf 2 1,6,12|mcf 1 17,18|mcf 1 7,8,21|mcf 1 30|think 15 1,2,3|ods 2 3|cphb 4 2,3|ods 5 1|ods 6 1,2|ods 10 1|cphb 2 0,1,2,3|cphb 3 3|cphb 3 1,2|cphb 5 1,2,3|cphb 7 0,1|cphb 11 1,2|cphb 10 1,2|cphb 2 4|think 14 8,9,10'.split('|');
const P = {};
function path_(k) {
  if (P[k]) return P[k]; const out = []; let n = 0;
  const unit = (sec, t, ls, x = {}) => { const u = { k, n: n++, t, l: ls, sec: sec.i, ...x }; ls.forEach(l => { l.u = u }); sec.u.push(u) }, sect = (t, d) => { const s = { i: out.length, t, d, u: [] }; out.push(s); return s };
  if (k == 'chess') for (const [t, d, us] of CH) {
    const s = sect(t, d); for (const [a, dn] of us) {
      const th = typeof a == 'string' ? a : null, o = th ? { th } : a, id = th || (o.g != null ? 'g' + o.g : o.mix ? 'm' + o.mix : 'u' + o.t.replace(/\W/g, '').slice(0, 24)), L = (i, y, sub, x) => lesson_(k, 0, `${id}.${i}`, y, sub, x), days = [dn, ...(o.d || [])].filter(Boolean).map(x => dayL(k, x)); let l;
      if (th) l = [L(1, 'learn', 'The idea, one example, four easy puzzles'), L(2, 'drill', '8 puzzles at your level'), ...days, L(3, 'hard', '6 puzzles above your level'), L(4, 'speed', 'As many as you can'), L(5, 'test', '8 puzzles. The theme is not shown')];
      else if (o.g != null) l = [1, 2, 3].map(i => L(i, 'game', ['The opening and the plan', 'The middle of the game', 'The finish'][i - 1], { g: o.g, part: i }));
      else if (o.mix) l = [1, 2, 3, 4].map(i => L(i, i == 3 ? 'speed' : i == 4 ? 'test' : 'drill', i == 3 ? 'As many as you can' : 'All themes mixed', { mix: o.mix }));
      else if (o.o) l = [...o.o.flatMap(i => [L('l' + i, 'line', OPN[i], { o: i }), L('r' + i, 'recall', 'The same line without help, then 4 puzzles', { o: i })]), ...days];
      else l = [...o.e.map(i => L('e' + i, 'play', ENDN[i], { e: i })), ...days];
      const lp = LICH[th || o.t]; if (lp) l.splice(1, 0, L('p', 'lich', 'Interactive boards from Lichess Practice', { lp }));
      unit(s, th ? THN[th] : o.t || CAPG[o.g], l, { th, o });
    }
  }
  if (k == 'code') { CPATH.sec.forEach(([t, d]) => sect(t, d)); CPATH.u.forEach(([t, s, b, r, x, days], i) => {
    const L = (j, y, sub, z) => lesson_(k, 0, `c${i}.${j}`, y, sub, z);
    unit(out[s], t, [L(1, 'learn', 'Three ideas. Run each one'), L(2, 'drill', 'Read code, fill gaps, find bugs'), ...x.slice(0, 1).map(e => L('x' + e, 'ex', CPATH.x[e][0] + `, ${CPATH.x[e][3]} tests`, { ex: e })), ...(READ[i] ? [READ[i].split(' ')].map(([bk, c, sc]) => L('b', 'read', BKN[bk] + ', chapter ' + c, { bk, c: +c, sc: sc.split(',').map(Number) })) : []), ...days.map(d => dayL(k, d)), ...x.slice(1, 2).map(e => L('x' + e, 'ex', CPATH.x[e][0] + `, ${CPATH.x[e][3]} tests`, { ex: e })), L(9, 'test', '8 questions, also from earlier units')], { b, r, x });
  }) }
  if (k == 'zh') {
    const SEC = [[1, 0, 17, 'First words', 'Hello, family, numbers, food, time'], [1, 17, 34, 'Your day', 'School, shopping, home, getting around'], [1, 34, 99, 'Talk about more', 'Weather, health, feelings, plans'], [2, 0, 25], [2, 25, 50], [2, 50, 99], [3, 0, 24], [3, 24, 48], [3, 48, 72], [3, 72, 99], [4, 0, 25], [4, 25, 50], [4, 50, 75], [4, 75, 199]], byL = [0, 1, 2, 3, 4].map(l => ZPATH.u.map((u, i) => [u, i]).filter(([u]) => u[1] == l)), dayAt = {}; for (const [d, u] of Object.entries(ZPATH.d)) (dayAt[u] ||= []).push(+d);
    for (const [lv, a, b, t, d] of SEC) { const us = byL[lv].slice(a, b), part = SEC.filter(x => x[0] == lv).findIndex(x => x[1] == a) + 1, s = sect(t || `HSK ${lv}, part ${part}`, d || `${us.reduce((q, [u]) => q + u[2].length, 0)} new words`); s.lv = lv;
      for (const [[ut, , w, g, st], i] of us) {
        const L = (j, y, sub, z) => lesson_(k, 0, `z${i}.${j}`, y, sub, z), sh = ws => ws.slice(0, 4).join('、') + (ws.length > 4 ? '…' : ''), h = w.length > 7 ? Math.ceil(w.length / 2) : w.length;
        unit(s, ut || sh(w.slice(0, 3)), [L(1, 'words', sh(w.slice(0, h)), { a: 0, b: h }), ...(h < w.length ? [L(2, 'words', sh(w.slice(h)), { a: h, b: w.length })] : []), L(3, 'use', 'Listen, build and understand'), ...g.map((x, j) => L('g' + j, 'gram', x, { g: j })), L(4, 'write', 'Characters by hand, pinyin, dictation'), ...(dayAt[i] || []).map(d => dayL(k, d)), ...st.map((x, j) => L('s' + j, 'story', x, { st: j })), L(9, 'test', 'Everything from this unit')], { i, w });
      } }
  }
  return P[k] = out;
}
const unitsOf = k => path_(k).flatMap(s => s.u), lessonsOf = k => unitsOf(k).flatMap(u => u.l), findL = (k, id) => lessonsOf(k).find(l => l.id == id);
const isDone = l => l.day ? !!S.done[l.k][l.day] : !!S.les[l.k][l.id];
// The next lesson: the first open one from the place where you chose to start, else the first open one at all.
const nextL = k => { const l = lessonsOf(k), f = S.set.from?.[k], i = f ? Math.max(0, l.findIndex(x => x.id == f)) : 0; return l.slice(i).find(x => !isDone(x)) || l.find(x => !isDone(x)) || null };
const doneIn = u => u.l.filter(isDone).length;

const OPN = ['Italian Game: main line', 'Two Knights: Fried Liver attack', 'Two Knights as Black', "Scholar's mate: stop it", 'Scotch Game', 'Ruy Lopez as White', 'Ruy Lopez as Black', 'Petrov Defence', 'Philidor Defence', "King's Gambit: say thank you", 'Alapin Sicilian', 'Open Sicilian', 'French: Advance', 'Caro-Kann: Advance', 'Caro-Kann for Black', 'Caro-Kann against the Advance', 'Scandinavian', 'Pirc', "Queen's Gambit for White", "Queen's Gambit for Black", 'Slav Defence', 'London System', 'Against the London', "King's Indian set-up", 'English Opening as Black', "Legal's mate", 'Englund Gambit'];
const ENDN = ['Queen and king against king', 'Two rooks: the ladder mate', 'Rook and king against king', 'King and pawn: walk in front', 'The opposition: win it', 'The opposition: hold it', 'The square of the pawn', 'The rook pawn is special', 'Pawn breakthrough', 'Distant passed pawn', 'Two passed pawns apart', 'Queen against a pawn on the seventh', 'Lucena: build the bridge', 'Philidor: hold the draw', 'Rook behind the passed pawn', 'Rook against pawn', 'Two bishops mate', 'Bishop and the wrong corner', 'Opposite bishops: a wall', 'Knight against pawn', 'A piece up: make it simple', 'The exchange up', 'Rook on the seventh', 'Queen against rook'];
const BKN = { think: 'Think C++', ods: 'Open Data Structures', cphb: "Competitive Programmer's Handbook", cpa: 'cp-algorithms', mcf: 'Modern C++ features' };

// ---- start a lesson of the path
const make = { chess: l => chessSteps(l), code: l => codeSteps(l), zh: l => zhSteps(l) };
let opening = 0;
async function startL(l, from) {
  if (!l || opening) return; if (l.day) return start(l.k, l.day, from);
  opening = 1; from?.classList.add('busy'); let steps; const slow = setTimeout(() => toast('Loading the lesson…'), 700);
  try { steps = await make[l.k](l) } catch (e) { console.warn(e); toast(navigator.onLine ? 'The lesson did not load. Try again.' : 'You are offline, and this lesson is not saved on this device yet.') }
  clearTimeout(slow); opening = 0; from?.classList.remove('busy'); if (!steps) return;
  // Two or three old things first, then the new ones: this is how you keep them.
  const old = ['learn', 'drill', 'words', 'use', 'line'].includes(l.y) ? await reviewSteps(dueKeys(KINDS[l.k]).slice(0, 3)).catch(() => []) : [];
  const need = l.y == 'test' ? .75 : 0; if (!$('#lesson').hidden) return;
  play({ k: l.k, title: l.name, steps: [...old, ...steps], from, onEnd() {
    const sc = L.all ? L.right / L.all : 1; if (need && sc < need) return `You need ${need * 100}% to pass the checkpoint. You had ${Math.round(sc * 100)}%. Practise, then come back.`;
    S.les[l.k][l.id] ||= day(); finished(l.k); setTimeout(ahead, 1500); const u = l.u.l, nx = nextL(l.k); return u.every(isDone) ? `You finished the unit "${esc(l.u.t)}".` : nx ? `Next: ${esc(nx.big ? nx.name : nx.u.t + ', ' + nx.name)}.` : '';
  } });
}
// Loads the next lesson of each subject early, so it also works without internet.
const ahead = () => { if (navigator.connection?.saveData) return; for (const k of KEYS) { const l = nextL(k); if (!l || l.day) continue; const f = k == 'zh' ? [J('zh/' + l.u.i), fetch(DD + `zh/${l.u.i}.mp3`)] : k == 'code' ? [J('cpp/' + l.u.n), ...(l.ex ? [J('ex/' + l.ex)] : l.bk ? [J(`lib/${l.bk}/${l.c}`)] : [])] : []; f.forEach(x => x.catch(() => { })) } };
// Counts a finished lesson for the streak, the rings and the daily quests.
function finished(k, n = 1) { const d = S.days[day()] ||= { xp: 0 }; d[k] = (d[k] || 0) + n; d.l = (d.l || 0) + 1 }

// ---- repetition
async function reviewSteps(keys) {
  const out = await Promise.all(keys.map(k => cardStep(k).catch(() => null))); return out.filter(Boolean);
}
async function cardStep(key) {
  const id = key.slice(2);
  if (key[0] == 'w') { await words(); const w = WORD[id]; if (!w) { delete S.srs[key]; return null } return wordCard(w) }
  if (key[0] == 'g') { const D = await J('words'); return D.g[id] && card(key, gramGap(D.g[id])) }
  if (key[0] == 'c') { const [u, q] = id.split('.'), D = await J('cpp/' + u); return D.q[q] && card(key, codeItem(some(D.q[q]))) }
  if (key[0] == 'p') { const p = S.srs[key][6]; return p && card(key, puzzle({ id, fen: p[0], m: p[1].split(' '), r: p[2], th: p[3] }, 'You missed this one before', () => '')) }
  if (key[0] == 's') { await signs(); return SIGN[id] && card(key, signAsk(SIGN[id])) }
  if (key[0] == 'm') { const x = ownItem(key); if (!x) { delete S.srs[key]; return null } return card(key, ownAsk(x)) }
  const C = await J('chess'); if (key[0] == 'o') return C.O[id] && card(key, lineStep(C.O[id], false)); if (key[0] == 'e') return C.E[id] && card(key, playStep({ ...C.E[id] }, 4));
}
async function review(from, kinds) {
  const keys = dueKeys(kinds), ms = !kinds || kinds.includes('p') ? missDue().slice(0, 3) : []; if (!keys.length && !ms.length) return toast('Nothing to repeat right now.');
  // Endgames take long, so at most one in a session.
  let e = 0; const take = keys.filter(k => k[0] != 'e' || !e++).slice(0, 18); toast('Collecting your cards…');
  const st = await reviewSteps(take), all = [...shuffle(st), ...ms.map(missStep)]; if (!all.length) return toast('The cards did not load. Check your internet.');
  const ks = [...new Set(take.map(k => 'wg'.includes(k[0]) ? 'zh' : k[0] == 'c' ? 'code' : k[0] == 's' ? 'signs' : k[0] == 'm' ? 'mixed' : 'chess'))], k = ks.length == 1 ? ks[0] : 'mixed';
  play({ k, title: 'Repeat', steps: all, from, onEnd() { S.days[day()].l = (S.days[day()].l || 0) + 1; const left = dueKeys(kinds).length; return left ? `${plural(left, 'card')} left for today.` : 'All cards are done for today.' } });
}
const dueCount = kinds => dueKeys(kinds).length + (!kinds || kinds.includes('p') ? missDue().length : 0);

// ---- jump ahead: pass a test and everything before it counts as known
async function jump(k, sec, from) {
  const secs = path_(k), prev = secs[sec - 1], pool = prev.u.flatMap(u => u.l.filter(l => l.y == 'test')); toast('Preparing the test…'); let st;
  try { st = (await Promise.all(pick(pool, 5).map(l => make[k](l)))).flatMap(s => s.slice(0, 3)).slice(0, 14) } catch { return toast('The test did not load. Check your internet.') }
  if (!st.length) return; play({ k, title: 'Jump ahead', steps: st, from, onEnd() {
    const sc = L.all ? L.right / L.all : 0; if (sc < .8) return `You need 80% to jump. You had ${Math.round(sc * 100)}%. Nothing is lost. You can still start any lesson by hand.`;
    for (const s of secs.slice(0, sec)) for (const u of s.u) for (const l of u.l) if (!l.day) S.les[k][l.id] ||= day(); finished(k); setS({ from: { ...S.set.from, [k]: secs[sec].u[0].l[0].id } }); return `Passed. You start now at "${esc(secs[sec].t)}".`;
  } });
}

// ---- three quests a day, the same for the whole day
const QUESTS = [['l', 3, 'Finish 3 lessons'], ['l', 5, 'Finish 5 lessons'], ['r', 10, 'Repeat 10 cards'], ['r', 20, 'Repeat 20 cards'], ['c', 8, '8 right answers in a row'], ['c', 12, '12 right answers in a row'], ['xp', 200, 'Get 200 points'], ['xp', 400, 'Get 400 points'], ['s', 2, 'Learn in 2 subjects'], ['s', 3, 'Learn in all 3 subjects']];
function quests() {
  const n = dnum(), d = S.days[day()] || {}, val = f => f == 's' ? KEYS.filter(k => d[k]).length : d[f] || 0, a = [n % 2, 6 + (n >> 1) % 2, [2, 4, 8, 3, 5, 9][n % 6]];
  return a.map(i => { const [f, to, t] = QUESTS[i]; return { t, at: Math.min(to, val(f)), to } });
}
