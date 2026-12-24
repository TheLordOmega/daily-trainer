// Pages, settings, reminders, start.
const lesson = { chess: chessLesson, code: codeLesson, zh: zhLesson };
function start(k, n, from) {
  const d = T[k].data[n - 1];
  play({ k, key: `${k}:${n}`, title: d.t, steps: lesson[k](n), from, onEnd() {
    S.done[k][n] ||= day(); (S.days[day()] ||= { xp: 0 })[k] = 1; const m = next(k);
    return KEYS.every(x => did(x)) ? '' : m == n + 1 ? `Tomorrow in ${T[k].name}: ${esc(T[k].data[n].t)}.` : '';
  } });
}
const VIEWS = [['today', 'Today', I.home, today], ['path', 'Lessons', I.path, path], ['games', 'Games', I.games, gamesPage], ['book', 'Book', I.book, bookPage], ['practice', 'Practise', I.gym, practice]];
const MORE = { game: [2, m => gamePage(m, location.hash.split('=')[1])], settings: [0, settings] }, OLD = { chess: 'path', code: 'path', chinese: 'path', review: 'games' };
const view = () => { let h = location.hash.slice(1).split('=')[0]; if (h in OLD) { if (OLD[h] == 'path') LS.set('trk', h == 'chinese' ? 'zh' : h); h = OLD[h] } return VIEWS.some(v => v[0] == h) || h in MORE ? h : 'today' };
const place = v => v in MORE ? MORE[v][0] : VIEWS.findIndex(x => x[0] == v), depth = v => place(v) + (v in MORE ? .5 : 0);
let shown;
function render() {
  const v = view(), m = $('#main'), nav = $('#nav'); if (RD) return;
  if (!nav.children.length) nav.innerHTML = VIEWS.map(([k, t, i]) => `<a href="#${k}">${i}<span>${t}</span></a>`).join('');
  $$('a', nav).forEach((a, i) => { i == place(v) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current') }); nav.style.setProperty('--i', place(v));
  const w = KEYS.filter(k => !did(k) && next(k)).length, b = $('em', nav); if (b) b.remove(); if (w && w < 3) $('a', nav).insertAdjacentHTML('beforeend', `<em aria-label="${w} left today">${w}</em>`);
  const nw = shown != v; shown = v; m.className = ''; (v in MORE ? MORE[v][1] : VIEWS[place(v)][3])(m, nw); if (nw && !document.documentElement.dataset.vt?.startsWith('c')) rise([...m.children].slice(0, 8), 40, 16);
}
const PIC = {
  chess: '<svg class="pic" viewBox="0 0 100 100" aria-hidden="true"><path d="M18 92h66v-9H18z" fill="#3b2180"/><path d="M26 83h50c2-9-6-14-7-24-2-17 8-38-17-45L49 5 40 17 21 45c-2 4 0 9 4 11l5 2 16-7c6 0 9-2 12-5-1 16-28 18-32 37z" fill="#fff"/><path d="M52 14c25 7 15 28 17 45 1 10 9 15 7 24H62c0-16-6-20-2-37 3-14 3-22-8-32z" fill="#d9cdf9"/><circle cx="43" cy="30" r="4" fill="#3b2180"/></svg>',
  code: '<svg class="pic" viewBox="0 0 100 100" aria-hidden="true"><rect x="8" y="14" width="84" height="64" rx="10" fill="#fff"/><path d="M8 24a10 10 0 0 1 10-10h64a10 10 0 0 1 10 10v6H8z" fill="#bfe0fa"/><path d="M34 42 22 54l12 12M66 42l12 12-12 12M56 38 45 70" stroke="#0a5fa3" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 78h28l4 12H32z" fill="#083f6e"/></svg>',
  zh: '<svg class="pic" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4v12" stroke="#6b2a02" stroke-width="5"/><rect x="34" y="14" width="32" height="9" rx="3" fill="#6b2a02"/><ellipse cx="50" cy="49" rx="42" ry="29" fill="#fff"/><path d="M50 20c23 0 42 13 42 29S73 78 50 78c14-6 20-16 20-29s-6-23-20-29z" fill="#ffd9bd"/><rect x="34" y="75" width="32" height="8" rx="3" fill="#6b2a02"/><path d="M42 83v13M50 83v16M58 83v13" stroke="#ffd34d" stroke-width="4" stroke-linecap="round"/><path d="M50 30v38M36 40h28v15H36z" stroke="#c84d08" stroke-width="6" fill="none" stroke-linejoin="round"/></svg>',
};
const cardOf = k => {
  const n = todayDay(k), ok = did(k), d = T[k].data[(n || 28) - 1], on = LS.get('pos')?.key == `${k}:${n}`;
  if (ok || !n) return `<article class="card ${k} done" data-card="${k}"><i class="ck">${I.check}</i><p>${T[k].name}${ok ? ', done for today' : ''}</p><h2>${n ? esc(d.t) : 'You finished the plan'}</h2>${next(k) ? `<button class="chip" data-go="${k}:${next(k)}">Next one</button>` : ''}</article>`;
  return `<article class="card ${k}" data-card="${k}">${PIC[k]}<p>${T[k].name}, day ${n} of 28</p><h2>${esc(d.t)}</h2><div class="cardb"><button class="btn" data-go="${k}:${n}">${on ? 'Continue' : 'Start'}</button><p>${sub(k, d)}</p></div></article>`;
};
function today(m) {
  const left = KEYS.filter(k => !did(k) && next(k)), s = streak(), mon = (new Date().getDay() + 6) % 7, g = G.list.find(x => rev(x.id)?.done), dw = due().length, ms = missDue().length, h = new Date().getHours();
  const t = !xpAll() ? 'One lesson a day in each subject. Start with any of them.' : !left.length ? 'All three are done. Enjoy your evening.' : left.length == 3 ? (s ? `Do one lesson to keep your ${s}-day streak.` : 'One lesson is enough to start a streak.') : `${left.map(k => T[k].name).join(' and ')} ${left.length > 1 ? 'are' : 'is'} still open.`;
  // The first days on the phone: what is still to set up.
  const su = APP ? [APP.web && !APP.alone() && ['code', I.plus, 'Install the app', 'Its own icon, full screen, works offline', 'su0'], APP.web && !S.set.user && ['chess', I.games, 'Add your Chess.com name', 'Then your games get reviewed by themselves', 'su4'], APP.notif() != 'granted' && ['chess', I.sound, 'Turn on notifications', 'A reminder for each subject, at your time', 'su1'], !APP.web && !APP.hasWidget() && ['code', I.plus, 'Add the widget', 'Your streak on the home screen', 'su2'], !LS.get('book') && ['zh', I.book, 'Pick your Malik PDF', 'Then you read it here', 'su3']].filter(x => x && !LS.get(x[4])) : [];
  const ex = [ms && ['chess', I.games, plural(ms, 'mistake') + ' to practise', 'From your own games', 'mis'], dw && ['zh', I.sound, plural(dw, 'word') + ' to repeat', 'Before you forget them', 'wrd'], g && ['chess', I.flag, `Your game against ${g.side == 'w' ? g.b : g.w}`, `${{ w: 'Won', l: 'Lost', d: 'Draw' }[g.res] || ''}, ${acc(rev(g.id), g.side)}% accuracy`, 'gme']].filter(Boolean);
  m.className = 'w2'; m.innerHTML = `<header class="top"><h1>${h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}</h1><a class="icb" href="#settings" aria-label="Settings">${I.gear}</a></header>
  <div class="home"><section class="hub"><div class="ringbox">${rings()}<div>${flame(s)}<b>${s}</b><span>${s == 1 ? 'day' : 'days'} in a row</span></div></div><p>${t}</p><div class="week">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => { const on = active(addDays(i - mon)); return `<div class="${i == mon ? 'now' : ''} ${on ? 'on' : ''}"><i>${on ? I.check : ''}</i>${d}</div>` }).join('')}</div>${APP?.web && xpAll() && LS.get('tow') != APP.line() ? '<button class="chip" id="tow">Send to widget</button>' : ''}</section>
  ${su.length ? `<div class="tiles">${su.map(([k, i, a, b, id]) => `<div class="tile rowt ${k}" role="button" tabindex="0" id="${id}"><i class="ic">${i}</i><span class="grow"><b>${a}</b><span>${b}</span></span><button class="x" data-no="${id}" aria-label="Not now">${I.x}</button></div>`).join('')}</div>` : ''}
  <div class="today">${KEYS.slice().sort((a, b) => did(a) - did(b)).map(cardOf).join('')}</div>${ex.length ? `<div class="tiles">${ex.map(([k, i, a, b, id]) => `<button class="tile rowt ${k}" id="x-${id}"><i class="ic">${i}</i><span class="grow"><b>${esc(a)}</b><span>${esc(b)}</span></span>${I.fwd}</button>`).join('')}</div>` : ''}</div>`;
  drawRings(m); $$('.card', m).forEach(c => c.onclick = e => { const b = e.target.closest('[data-go]') || (!c.classList.contains('done') && $('[data-go]', c)); if (!b) return; sfx('tap'); const [k, n] = b.dataset.go.split(':'); start(k, +n, c) });
  const ac = { su0: () => APP.install(), su4: askName, su1: () => APP.askNotif(), su2: () => { if (!APP.pinWidget('today')) location.hash = 'settings' }, su3: () => pickBook(render) }; su.forEach(x => { $('#' + x[4]).onclick = e => { if (e.target.closest('[data-no]')) { LS.set(x[4], 1); $('#' + x[4]).remove() } else ac[x[4]]() } });
  if ($('#tow')) $('#tow').onclick = () => APP.toWidget();
  if (ms) $('#x-mis').onclick = e => practiseMistakes(e.currentTarget); if (dw) $('#x-wrd').onclick = e => repeatWords(e.currentTarget); if (g) $('#x-gme').onclick = () => { location.hash = 'game=' + g.id };
}
function path(m, nw) {
  const k = LS.get('trk') || 'code', nx = next(k), D = T[k].data; m.className = k;
  m.innerHTML = `<header class="top"><h1>Lessons</h1></header><div class="seg" style="--i:${KEYS.indexOf(k)}">${KEYS.map(x => `<button data-t="${x}" aria-pressed="${x == k}">${T[x].name}</button>`).join('')}</div><p class="note">${{ chess: 'Goal: 1500. Puzzles from your own games and from Lichess.', code: 'Goal: the Schols C++ paper. With the Malik book and a real compiler.', zh: 'Goal: 150 words in 28 days. Real voices and a stroke checker.' }[k]}</p><div class="tr">` +
    T[k].units.map((u, i) => `<section class="unit"><span>Week ${i + 1}</span><h2>${u}</h2></section><div class="path"><svg aria-hidden="true"></svg>${D.slice(i * 7, i * 7 + 7).map((d, j) => { const n = i * 7 + j + 1, dn = S.done[k][n], ts = d.test || (k != 'code' && n % 7 == 0); return `<button class="node ${dn ? 'done' : n == nx ? 'next' : ''} ${ts ? 'test' : ''}" style="--x:${[0, 17, 24, 13, -7, -21, -14][j] * (i % 2 ? -1 : 1)}%" data-n="${n}" aria-label="Day ${n}: ${esc(d.t)}${dn ? ', done' : ''}"><i>${dn ? I.check : ts ? I.flag : n == nx ? I.star : n}</i><span>${esc(d.t)}</span></button>` }).join('')}</div>`).join('') + '</div>';
  // the line between the lessons
  const lines = () => $$('.path', m).forEach(p => { const b = p.getBoundingClientRect(), P = $$('.node i', p).map(e => { const r = e.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2] }), c = (a, z) => `C${a[0]} ${(a[1] + z[1]) / 2} ${z[0]} ${(a[1] + z[1]) / 2} ${z[0]} ${z[1]}`, dn = $$('.node', p).filter(x => x.classList.contains('done') || x.classList.contains('next')).length, mk = q => q.length ? `M${q[0]}` + q.slice(1).map((z, i) => c(q[i], z)).join('') : ''; $('svg', p).innerHTML = `<path d="${mk(P)}"/><path class="on" d="${mk(P.slice(0, dn))}"/>` }); lines(); document.fonts?.ready.then(() => { if (m.contains($('.path', m)) && view() == 'path') lines() });
  $$('[data-t]', m).forEach(b => b.onclick = () => { if (b.dataset.t == k) return; sfx('tap'); LS.set('trk', b.dataset.t); const f = KEYS.indexOf(k), g = $('.seg', m); path(m); const s = $('.seg', m); s.style.setProperty('--i', f); s.getBoundingClientRect(); s.style.setProperty('--i', KEYS.indexOf(b.dataset.t)); rise($$('.unit,.node', m).slice(0, 9), 30) });
  $$('.node', m).forEach(b => b.onclick = () => {
    sfx('tap'); const n = +b.dataset.n, d = D[n - 1], dn = S.done[k][n], s = sheet(`<div class="${k}"><span class="tag">Day ${n}${dn ? ', done' : ''}</span><h2>${esc(d.t)}</h2><p>${sub(k, d)}. About ${T[k].min(d)} minutes.</p>${!dn && n > nx && nx ? `<p class="note">You skip ${plural(n - nx, 'day')} if you start here.</p>` : ''}<button class="btn wide">${dn ? 'Do it again' : 'Start'}</button></div>`); $('.btn', s).onclick = () => { s.remove(); start(k, n, $('i', b)) };
  }); if (nw && nx > 3 && !document.documentElement.dataset.vt?.startsWith('c')) $(`[data-n="${nx}"]`, m)?.scrollIntoView({ block: 'center' });
}
const LINKS = {
  chess: [['Lichess practice', 'Short lessons on every pattern', 'https://lichess.org/practice'], ['Lichess puzzles', 'Endless free puzzles', 'https://lichess.org/training'], ['WintrChess', 'Free game review. Load your games by username', 'https://wintrchess.com'], ['Building Habits', 'Watch a master play at your level', 'https://www.youtube.com/watch?v=tKXDFThCqTs']],
  code: [['LearnCpp', 'The best free C++ lessons', 'https://www.learncpp.com'], ['Exercism', 'Free exercises with tests', 'https://exercism.org/tracks/cpp'], ['Open Data Structures', 'Free book about lists and trees', 'https://opendatastructures.org/ods-cpp/'], ['Trinity past papers', 'You need your college login', 'https://www.tcd.ie/academicregistry/exams/past-papers/annual/']],
  zh: [['CLI free course', 'Six lessons with sound', 'https://studycli.org/free-chinese-course/'], ['CLI pinyin chart', 'Hear every syllable', 'https://studycli.org/pinyin-chart/'], ['CLI practice test', '40 questions, HSK 1', 'https://studycli.org/chinese-tools/hsk-1-practice-test/'], ['Lazy Chinese', 'Easy videos in slow Chinese', 'https://www.youtube.com/@Lazy-Chinese']],
};
const kindsZh = [listenWord, readWord, pickWord, typeWord];
const repeatWords = el => { const dw = due(), w = (dw.length ? dw : shuffle(Object.keys(S.words)).map(h => WORD[h]).filter(Boolean)).slice(0, 15); play({ k: 'zh', steps: w.map((x, i) => kindsZh[i % 4](x)), from: el }) };
const doneCode = () => CODE.filter((d, i) => S.done.code[i + 1] && d.quiz);
function practice(m) {
  const dw = due(), known = Object.keys(S.words).length, r = S.pz, H = r.h?.length > 1 ? r.h : [r.r, r.r], lo = Math.min(...H), hi = Math.max(...H, lo + 1), qs = doneCode(), ms = missDue().length, th = ['mateIn1', 'mateIn2', 'fork', 'pin', 'skewer', 'hangingPiece', 'discoveredAttack', 'backRankMate', 'deflection', 'trappedPiece', 'pawnEndgame', 'rookEndgame', 'defensiveMove'];
  const row = (id, ic, t, s, off) => `<button class="tile rowt" id="${id}" ${off ? 'disabled' : ''}><i class="ic">${ic}</i><span class="grow"><b>${t}</b><span>${s}</span></span>${I.fwd}</button>`, cap = s => s[0].toUpperCase() + s.slice(1);
  m.innerHTML = `<header class="top"><h1>Practise</h1></header>
  <section class="chess tiles"><div class="lv"><div><b data-n="${r.r}">${r.r}</b>your puzzle level</div><svg viewBox="-2 -2 104 44" preserveAspectRatio="none" aria-hidden="true"><polyline points="${H.map((v, i) => `${100 * i / (H.length - 1)},${40 - 40 * (v - lo) / (hi - lo)}`).join(' ')}"/></svg></div><button class="btn wide" id="pz">Puzzles at your level</button>
  <div class="chips">${th.map(t => `<button class="chip" data-th="${t}">${cap(TH[t].replace(/^an? /, ''))}</button>`).join('')}</div>
  ${row('pm', I.games, 'Your own mistakes', ms ? `${plural(ms, 'position')} from your games` : 'They come from your reviewed games', !ms)}${row('pf', I.play, 'Play Stockfish', 'Five levels, then a full review')}</section>
  <section class="code tiles"><h2 class="gap">C++</h2>${row('sb', I.code, 'Free editor', 'Write any program and run it')}${row('qz', I.list, 'Quick questions', qs.length ? 'From the days you finished' : 'Finish your first C++ lesson first', !qs.length)}</section>
  <section class="zh tiles"><h2 class="gap">Chinese</h2>${row('rw', I.sync, 'Repeat words', known ? `${plural(dw.length, 'word')} for today, ${known} learned` : 'Finish your first lesson first', !known)}${row('tn', I.sound, 'Tone training', 'Ten sounds. Which tone is it?')}${row('wr', I.star, 'Write characters', 'Draw five of your words')}</section>
  <h2 class="gap">More free sites</h2>${KEYS.map(k => sources(LINKS[k].map(l => [`${l[0]}: ${l[1]}`, l[2]]), T[k].name)).join('')}`;
  countUp($('.lv b', m), r.r, 700); $('#pz').onclick = e => ratedPuzzles(null, e.currentTarget); $$('[data-th]', m).forEach(b => b.onclick = () => ratedPuzzles(b.dataset.th, b)); $('#pm').onclick = e => practiseMistakes(e.currentTarget);
  $('#pf').onclick = e => { const el = e.currentTarget; let l = LS.get('lvl') ?? 1, c = 'w'; const s = sheet(`<div class="chess"><h2>Play Stockfish</h2><h3>Level</h3><div class="pick" id="pl1">${LV.map((x, i) => `<button data-i="${i}" aria-pressed="${i == l}">${x[0]}</button>`).join('')}</div><h3>You play</h3><div class="pick" id="pl2"><button data-c="w" aria-pressed="true">White</button><button data-c="b" aria-pressed="false">Black</button></div><button class="btn wide" id="pg1">Play</button></div>`); const pick = (id, f) => $$(id + ' button', s).forEach(b => b.onclick = () => { sfx('tap'); $$(id + ' button', s).forEach(x => x.setAttribute('aria-pressed', x == b)); f(b) }); pick('#pl1', b => { l = +b.dataset.i; LS.set('lvl', l) }); pick('#pl2', b => { c = b.dataset.c }); $('#pg1').onclick = () => { s.remove(); play({ k: 'chess', from: el, steps: [playStep({ fen: new Chess().fen(), goal: 'free', side: c, t: `Stockfish, ${LV[l][0].toLowerCase()}`, d: `You are ${c == 'w' ? 'white' : 'black'}.` }, l)] }) } };
  $('#rw').onclick = e => repeatWords(e.currentTarget); $('#tn').onclick = e => play({ k: 'zh', steps: shuffle([...new Set(ZH.flatMap(d => d.tn))]).slice(0, 10).map(toneStep), from: e.currentTarget });
  $('#wr').onclick = e => { const w = Object.keys(S.words).map(h => WORD[h]).filter(Boolean); play({ k: 'zh', steps: shuffle(w.length > 4 ? w : ZH.slice(0, 2).flatMap(d => d.w.map(x => WORD[x[0]]))).filter(x => [...x.h].length < 3).slice(0, 5).map(writeStep), from: e.currentTarget }) };
  $('#qz').onclick = e => play({ k: 'code', steps: shuffle(qs.flatMap(d => d.quiz)).slice(0, 10).map(quizStep), from: e.currentTarget }); $('#sb').onclick = () => editorSheet();
}
// ---- settings
const setName = v => { G.list = G.list.filter(g => !/chess\.com/.test(g.url)); LS.set('games', G.list); LS.set('synced', 0); setS({ user: v.trim() }) };
function askName() {
  const s = sheet('<h2>Your Chess.com name</h2><p class="note">Your public games are loaded from there. Stockfish then reviews them on this phone.</p><input class="txt" id="nm1" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="Chess.com name"><button class="btn wide" id="nm2">Load my games</button>');
  $('#nm2').onclick = () => { const v = $('#nm1').value.trim(); if (!v) return shake($('#nm1')); setName(v); s.close(); location.hash = 'games' }; $('#nm1').onkeydown = e => { if (e.key == 'Enter') $('#nm2').click() };
}
const applyTheme = () => { const t = S.set.theme; if (t) document.documentElement.dataset.theme = t; else if (APP) delete document.documentElement.dataset.theme; APP?.theme(t || 'auto') };
function settings(m) {
  const st = S.set, sw = (id, l, on, k = '') => `<div class="sw ${k}">${k ? '<i class="dotc"></i>' : ''}<label for="${id}">${l}</label><input type="checkbox" id="${id}" ${on ? 'checked' : ''}></div>`;
  m.innerHTML = `<header class="top"><a class="icb" href="#today" aria-label="Back">${I.back}</a><h1>Settings</h1></header>
  <section class="box"><h3>Reminders</h3>${KEYS.map(k => `<div class="sw ${k}"><i class="dotc"></i><label for="c-${k}">${T[k].name}</label><input type="time" id="t-${k}" value="${esc(st[k])}" aria-label="${T[k].name} reminder time"><input type="checkbox" id="c-${k}" ${st.off?.[k] ? '' : 'checked'}></div>`).join('')}${APP ? sw('c-late', 'Warn me at 21:00 if my streak is in danger', !st.off?.late) + sw('c-game', 'Tell me when a new game is ready to review', !st.off?.game) : ''}<div id="rmsg" class="note" style="margin-top:8px" role="status"></div></section>
  ${APP?.web ? `<section class="box"><h3>Claude widget</h3><p class="note">Sends your streak, points and next lessons to your Daily Trainer widget. In the list that opens, pick the widget.</p><button class="btn small wide ghost" style="margin-top:12px" data-w="send">Send to widget</button></section>` + (APP.alone() ? '' : `<section class="box"><h3>App</h3><p class="note">Install it to get its own icon, full screen and offline use.</p><button class="btn small wide" style="margin-top:12px" data-w="app">Install the app</button></section>`) : APP ? `<section class="box"><h3>Home screen widgets</h3><p class="note">Tap one to add it. If nothing happens, touch and hold your home screen, then choose Widgets and Daily Trainer.</p><div class="row" style="margin-top:12px"><button class="btn small ghost" data-w="today">Streak and lessons</button><button class="btn small ghost" data-w="puzzle">Puzzle</button></div></section>` : ''}
  <section class="box"><h3>Chess</h3><div class="sw"><label for="us">Chess.com name</label><input class="nm" id="us" value="${esc(st.user)}" autocapitalize="off" autocomplete="off" spellcheck="false"></div>${sw('au', 'Review my newest games without a tap', st.auto)}</section>
  <section class="box"><h3>Look and sound</h3><div class="sw"><label for="th">Colours</label><select id="th">${[['', 'Like my device'], ['light', 'Light'], ['dark', 'Dark']].map(([v, t]) => `<option value="${v}" ${(st.theme || '') == v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>${sw('sx', 'Sounds', st.sfx)}</section>
  <section class="box"><h3>Move your progress</h3><p class="note">Copy it here, then paste it in the trainer on your ${APP ? 'computer' : 'phone'}. Nothing is lost: both are put together.</p><div class="row" style="margin-top:12px"><button class="btn small ghost" id="ex">Copy my progress</button><button class="btn small ghost" id="im">Paste progress</button></div></section>
  ${sources([['Stockfish 19, GPL 3', 'https://github.com/nmrugg/stockfish.js'], ['Puzzles and opening names: Lichess, CC0', 'https://database.lichess.org'], ['chess.js, BSD', 'https://github.com/jhlywa/chess.js'], ['Chess pieces: Colin Burnett, CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces'], ['C++ compiler: Clang through wasm-clang, Apache 2.0', 'https://github.com/binji/wasm-clang'], ['PDF reader: pdf.js, Apache 2.0', 'https://github.com/mozilla/pdf.js'], ['Chinese voices: Yue Tan and Chen Wang, audio-cmn, CC BY-SA 4.0', 'https://github.com/hugolpz/audio-cmn'], ['Stroke data: HanziWriter, MIT, and Arphic', 'https://github.com/chanind/hanzi-writer'], ['Fonts: Onest and JetBrains Mono, OFL', 'https://github.com/simpals/onest'], ['Your reading plan follows D. S. Malik, C++ Programming. The book itself is not included.', '']], 'Made with')}`;
  KEYS.forEach(k => { $('#t-' + k).onchange = e => { if (e.target.value) setS({ [k]: e.target.value }) }; $('#c-' + k).onchange = e => setS({ off: { ...S.set.off, [k]: !e.target.checked } }) });
  if (APP) { for (const k of ['late', 'game']) $('#c-' + k).onchange = e => setS({ off: { ...S.set.off, [k]: !e.target.checked } }); $$('[data-w]', m).forEach(b => b.onclick = () => { if (b.dataset.w == 'send') return APP.toWidget(); if (!APP.pinWidget(b.dataset.w)) toast('Your home screen wants you to add it by hand: touch and hold, then Widgets.') }) }
  $('#us').onchange = e => setName(e.target.value); $('#au').onchange = e => { setS({ auto: e.target.checked }); if (!e.target.checked) G.q = [] }; $('#sx').onchange = e => setS({ sfx: e.target.checked }); $('#th').onchange = e => { setS({ theme: e.target.value }); if (!e.target.value) delete document.documentElement.dataset.theme; applyTheme() };
  $('#ex').onclick = async () => { const t = 'trainer:' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))); try { if (APP) APP.copy(t); else await navigator.clipboard.writeText(t); toast('Copied. Paste it on the other side.') } catch { const s = sheet('<h2>Copy this text</h2><textarea class="txt mono" rows="6" readonly></textarea>'); $('textarea', s).value = t; $('textarea', s).select() } };
  $('#im').onclick = () => { const s = sheet('<h2>Paste your progress</h2><textarea class="txt mono" id="im1" rows="6" aria-label="Copied progress"></textarea><p id="im3" role="status"></p><button class="btn wide" id="im2">Put it together</button>'); $('#im2').onclick = () => { try { const o = JSON.parse(decodeURIComponent(escape(atob($('#im1').value.trim().replace(/^trainer:/, ''))))); if (o?.v != 1) throw 0; S = merge(S, o); save(); s.close(); toast('Done. Your progress is together now.'); render() } catch { $('#im3').textContent = 'This is not a copied progress. Press "Copy my progress" on the other side first.'; shake($('#im1')) } } };
  remMsg();
}
// ---- reminders on the computer. On the phone the Android app does this itself.
let desk = null, deskState = 'unavailable', perm = '';
function remMsg() {
  const e = $('#rmsg'); if (!e) return; const btn = (t, f) => { e.insertAdjacentHTML('beforeend', `<button class="btn small wide ghost" style="margin-top:10px" id="rbtn">${t}</button>`); $('#rbtn').onclick = f };
  if (APP) { const p = APP.notif(); if (p == 'granted') { const b = APP.web ? APP.bell() : 'ok'; e.textContent = b == 'ok' ? 'Notifications are on.' : b == 'old' ? 'You changed your times. Send Claude the new code.' : 'Allowed. One step is left.'; if (b == 'ok') btn('Send a test', () => APP.testNotif()); else btn('Finish', () => APP.code()) } else { e.textContent = 'Notifications are off.'; btn('Turn on', () => APP.askNotif()) } return }
  if (desk?.notification) {
    if (perm == 'granted') { e.textContent = 'On. Keep the app running. You can close it to the tray.'; btn('Send a test', () => desk.notification.show({ body: 'It works. Your reminders come like this.' }).catch(x => { e.textContent = 'It did not work: ' + x.message })) }
    else if (perm == 'denied') { e.textContent = 'Notifications are blocked for this app.'; btn('Open permissions', () => desk.permissions.manage().then(readPerm).catch(() => { })) }
    else { e.textContent = 'Turn on notifications once.'; btn('Turn on', async () => { await desk.permissions.request(['notifications', 'menu-bar']).catch(() => { }); await readPerm(); tray() }) }
  } else if (deskState == 'available') { e.textContent = 'Install this page as an app. Then it can send you notifications.'; btn('Install as app', () => desk.install.request().then(s => { if (s == 'installed') deskState = s; remMsg() }).catch(() => { })) }
  else if (deskState == 'installed') { e.textContent = 'Open the app to get notifications.'; if (desk.install.open) btn('Open the app', () => desk.install.open().catch(() => { })) }
  else e.textContent = 'Notifications need the desktop app. Open this page in the Claude desktop app, then choose Install as app. A browser tab cannot send them.';
}
const readPerm = async () => { perm = await desk.permissions.state('notifications').catch(() => ''); remMsg() };
const logo = size => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256"><rect width="256" height="256" rx="58" fill="#15162b"/><g fill="none" stroke-width="20" stroke-linecap="round" transform="rotate(-90 128 128)"><circle cx="128" cy="128" r="92" stroke="#8b6cff" stroke-dasharray="430 600"/><circle cx="128" cy="128" r="64" stroke="#2ea3ff" stroke-dasharray="270 600"/><circle cx="128" cy="128" r="36" stroke="#ff8a1f" stroke-dasharray="120 600"/></g></svg>`;
const png = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const im = new Image(); return new Promise(ok => { im.onload = () => { c.getContext('2d').drawImage(im, 0, 0); ok(c.toDataURL('image/png')) }; im.onerror = () => ok(null); im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(logo(256)) }) };
async function tray() {
  if (!desk?.tray || await desk.permissions.state('menu-bar').catch(() => '') != 'granted') return;
  const left = KEYS.filter(k => !did(k)), icon = await png(), openAt = h => () => { location.hash = h; desk.window.show().catch(() => { }) };
  desk.tray.set({ icon, iconIsTemplate: false, toolTip: left.length ? `To do: ${left.map(k => T[k].name).join(', ')}` : 'All done today', menu: [{ label: left.length ? `${left.length} of 3 to do` : 'All done today', enabled: false }, { type: 'separator' }, ...KEYS.map(k => ({ label: `${did(k) ? 'Done: ' : ''}${T[k].name}: ${T[k].data[(todayDay(k) || 28) - 1].t}`, click: openAt('go=' + k) })), { type: 'separator' }, { label: 'Open the trainer', click: openAt('today') }] }).catch(() => { });
}
// which reminders are due now. pure, so it can be tested
function dueNow(s, sent, now) { const t = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, d = day(now); return KEYS.filter(k => !s.set.off?.[k] && s.set[k] <= t && !s.days[d]?.[k] && sent?.[d]?.[k] == null) }
let trayKey = '';
async function tick() {
  const tk = day() + KEYS.map(k => did(k)); if (tk != trayKey) { if (trayKey && $('#lesson').hidden) render(); trayKey = tk; tray() }
  if (!desk?.notification || perm != 'granted') return;
  const sent = LS.get('sent') || {}, d = day(), k = dueNow(S, sent, new Date()); if (!k.length) return;
  LS.set('sent', { [d]: { ...sent[d], ...Object.fromEntries(k.map(x => [x, 1])) } }); // mark first, so a failure cannot repeat every 30 seconds
  const parts = k.map(x => { const n = todayDay(x), q = n && T[x].data[n - 1]; return q ? `${T[x].name}, day ${n}: ${q.t}. ${sub(x, q)}.` : `${T[x].name}: practise a little.` });
  desk.notification.show({ body: (streak() ? `Keep your ${streak()}-day streak. ` : '') + parts.join('\n').slice(0, 250) }).catch(() => { });
}
async function desktop() {
  desk = await window.claude?.use?.('desktop').catch(() => null);
  if (desk?.notification) { const i = await png(); if (i) desk.app.dock.setIcon(i).catch(() => { }); await readPerm(); tray() }
  else { deskState = await desk?.install?.state().catch(() => 'unavailable') || 'unavailable'; remMsg() }
}
// ---- start. #go=chess opens today's lesson: the widget and the notifications use it.
let gone = view(); const quiet = () => $('#lesson').hidden && !RD;
function route() {
  const [h, a] = location.hash.slice(1).split('='); if (h == 'go') { history.replaceState(null, '', '#today'); if (!quiet()) return; gone = 'today'; render(); if (T[a]) { const n = next(a); if (n && !did(a)) return start(a, n, $(`[data-card="${a}"]`)); } return }
  if (h == 'do') { history.replaceState(null, '', '#practice'); if (!quiet()) return; gone = 'practice'; render(); return a == 'mistakes' && missDue().length ? practiseMistakes() : a == 'words' && Object.keys(S.words).length ? repeatWords() : ratedPuzzles() }
  if (!quiet()) return; const v = view(), d = depth(v) - depth(gone); gone = v; $$('.sheet').forEach(s => s.close()); stopPlay(); morph(d < 0 ? 'rev' : 'fwd', () => { render(); scrollTo(0, 0) });
}
addEventListener('hashchange', route);
addEventListener('visibilitychange', () => { if (document.hidden) return; widgetXp(); if (quiet() && !['game', 'settings', 'games'].includes(view())) render(); if (S.set.auto && Date.now() - (LS.get('synced') || 0) > 9e5) autoGames() });
// Points from the puzzle widget come in here.
function widgetXp() { const n = APP?.takeXp() || 0; if (n) { addXp(n); save() } }
const autoGames = () => { if (APP || G.list.some(g => g.url)) loadGames().then(() => { if (quiet() && view() == 'today') render() }); else queue() };
// The Android back button. True means: handled here.
window.appBack = () => { const s = $$('.sheet').at(-1); if (s) { s.close(); return true } if (RD) { RD.close(); return true } if (!$('#lesson').hidden) { leave(); return true } const v = view(); if (v != 'today') { location.hash = v == 'game' ? 'games' : 'today'; return true } return false };
window.appEvent = n => { if (n == 'notif') { remMsg(); if (view() == 'today' && quiet()) render() } };
applyTheme(); widgetXp(); if (/^#(go|do)=/.test(location.hash)) route(); else render(); connect(); desktop(); setInterval(tick, 30000); if (APP) save(); setTimeout(autoGames, 2500);
