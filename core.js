// Shared parts: helpers, icons, saved state, motion, sound, the lesson player.
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (n, d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() + n); return day(x) };
const shuffle = (a, r = Math.random) => { a = [...a]; for (let i = a.length; i-- > 1;) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const plural = (n, w) => n + ' ' + w + (n == 1 ? '' : 's');
const wait = ms => new Promise(r => setTimeout(r, ms));
const APP = window.TrainerApp || null; // the Android app puts this object here
const ico = (d, x = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${d}</svg>`;
// Two tones in one icon: the back shape a is lighter than the front shape b.
const duo = (a, b) => ico(`<g fill="currentColor" stroke="none"><g opacity=".42">${a}</g>${b}</g>`);
const I = {
  home: duo('<path d="M5 10.500V19a2.500 2.500 0 0 0 2.500 2.500h9A2.500 2.500 0 0 0 19 19v-8.500l-7-5.700z"/>', '<path d="M10.400 2.500 2 9.500a1.500 1.500 0 1 0 1.900 2.300L12 5.200l8.100 6.600A1.500 1.500 0 1 0 22 9.500l-8.400-7a2.500 2.500 0 0 0-3.200 0zM10 14.500h4v7h-4z"/>'),
  path: duo('<path d="M6 12.500v4.700c0 1.800 2.700 3.300 6 3.300s6-1.500 6-3.300v-4.700l-6 3z"/>', '<path d="M11.300 4 1.700 8.700a.8.8 0 0 0 0 1.500l9.600 4.700a1.500 1.500 0 0 0 1.400 0l7.600-3.700V16a1 1 0 0 0 2 0V9.400a.8.8 0 0 0-.4-.7L12.700 4a1.500 1.500 0 0 0-1.400 0z"/>'),
  games: duo('<rect x="4" y="18" width="16" height="4" rx="1.500"/>', '<circle cx="12" cy="6.200" r="4.200"/><path d="M8.500 11h7a.8.8 0 0 1 .5 1.400l-.8.7c.3 1.700 1.100 3 2.700 4.400H6.100c1.600-1.400 2.400-2.700 2.700-4.400l-.8-.7A.8.8 0 0 1 8.500 11z"/>'),
  book: duo('<path d="M3.500 4.300c3.500-.4 6 .2 7.800 1.500v15c-1.800-1.200-4.300-1.800-7.700-1.500a1.300 1.300 0 0 1-1.400-1.300V5.600c0-.7.600-1.200 1.300-1.300z"/>', '<path d="M20.500 4.300c-3.500-.4-6 .2-7.800 1.500v15c1.800-1.200 4.300-1.800 7.700-1.500a1.300 1.300 0 0 0 1.400-1.300V5.600c0-.7-.6-1.200-1.300-1.300z"/>'),
  grid: duo('<rect x="13" y="3" width="8" height="8" rx="2.600"/><rect x="3" y="13" width="8" height="8" rx="2.600"/>', '<rect x="3" y="3" width="8" height="8" rx="2.600"/><rect x="13" y="13" width="8" height="8" rx="2.600"/>'),
  gym: duo('<rect x="1.500" y="8.700" width="3.500" height="6.600" rx="1.300"/><rect x="19" y="8.700" width="3.500" height="6.600" rx="1.300"/><rect x="9" y="10.500" width="6" height="3"/>', '<rect x="4.700" y="5" width="4.800" height="14" rx="1.800"/><rect x="14.500" y="5" width="4.800" height="14" rx="1.800"/>'),
  gear: ico('<path d="M4 7h8M20 7h0M4 17h0M12 17h8"/><circle cx="16" cy="7" r="3" fill="currentColor"/><circle cx="8" cy="17" r="3" fill="currentColor"/>'),
  check: ico('<path d="m4.500 12.500 5 5 10-11"/>', 'style="stroke-width:3.400"'),
  x: ico('<path d="M5.500 5.500l13 13M18.500 5.500l-13 13"/>', 'style="stroke-width:3"'),
  back: ico('<path d="M15 5l-7 7 7 7"/>', 'style="stroke-width:3"'), fwd: ico('<path d="M9 5l7 7-7 7"/>', 'style="stroke-width:3"'), first: ico('<path d="M18 5l-7 7 7 7M7 5v14"/>', 'style="stroke-width:3"'), last: ico('<path d="M6 5l7 7-7 7M17 5v14"/>', 'style="stroke-width:3"'),
  play: ico('<path d="M7.500 5v14l11-7z" fill="currentColor"/>'),
  sound: duo('<path d="M15.500 7.800a1.200 1.200 0 0 1 1.700 0 6 6 0 0 1 0 8.400 1.200 1.200 0 0 1-1.700-1.700 3.600 3.600 0 0 0 0-5 1.200 1.200 0 0 1 0-1.700zM18.300 4.800a1.200 1.200 0 0 1 1.700 0 10.200 10.200 0 0 1 0 14.400 1.200 1.200 0 0 1-1.700-1.700 7.800 7.800 0 0 0 0-11 1.200 1.200 0 0 1 0-1.700z"/>', '<path d="M4 8.500h3l4.700-4.200A1 1 0 0 1 13.300 5v14a1 1 0 0 1-1.600.8L7 15.500H4A1.500 1.500 0 0 1 2.500 14v-4A1.500 1.500 0 0 1 4 8.500z"/>'),
  star: ico('<path d="M12 3.200 14.700 8.900 21 9.700 16.400 14 17.600 20.200 12 17.200 6.400 20.200 7.600 14 3 9.700 9.300 8.900z" fill="currentColor"/>'),
  flag: duo('<path d="M6 4h12.300a1 1 0 0 1 .8 1.600L16.600 9l2.500 3.400a1 1 0 0 1-.8 1.600H6z"/>', '<rect x="4" y="2.500" width="2.800" height="19" rx="1.400"/>'),
  list: duo('<rect x="8.500" y="4.500" width="13" height="3" rx="1.500"/><rect x="8.500" y="10.500" width="13" height="3" rx="1.500"/><rect x="8.500" y="16.500" width="13" height="3" rx="1.500"/>', '<circle cx="4.500" cy="6" r="2"/><circle cx="4.500" cy="12" r="2"/><circle cx="4.500" cy="18" r="2"/>'),
  sign: duo('<path d="M10.600 2.100a2 2 0 0 1 2.800 0l8.500 8.500a2 2 0 0 1 0 2.800l-8.500 8.500a2 2 0 0 1-2.800 0l-8.500-8.500a2 2 0 0 1 0-2.800z"/>', '<rect x="10.600" y="6.500" width="2.800" height="7" rx="1.400"/><circle cx="12" cy="16.700" r="1.700"/>'),
  code: ico('<path d="M8 6.500 2.700 12 8 17.500M16 6.500l5.300 5.500-5.300 5.500M13.700 4.500l-3.400 15"/>', 'style="stroke-width:2.600"'), plus: ico('<path d="M12 5v14M5 12h14"/>', 'style="stroke-width:3"'), minus: ico('<path d="M5 12h14"/>', 'style="stroke-width:3"'), flip: ico('<path d="M7 4v14M4 7l3-3 3 3M17 20V6M14 17l3 3 3-3"/>', 'style="stroke-width:2.600"'), sync: ico('<path d="M20 11a8 8 0 0 0-14-4.500L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4.500L20 15M20 20v-5h-5"/>', 'style="stroke-width:2.600"'),
  cards: duo('<rect x="2.500" y="6" width="12" height="15.500" rx="2.500"/>', '<rect x="8.500" y="2.500" width="13" height="16" rx="2.500"/>'),
  match: duo('<circle cx="8.300" cy="12" r="7"/>', '<path d="M15.700 5a7 7 0 1 1 0 14 7 7 0 0 1-3.700-1.100 7 7 0 0 0 0-11.800A7 7 0 0 1 15.700 5z"/>'),
  clock: duo('<circle cx="12" cy="13" r="9"/>', '<rect x="10.700" y="7.500" width="2.600" height="7" rx="1.300"/><rect x="8.500" y="1.300" width="7" height="2.700" rx="1.300"/>'),
  target: duo('<circle cx="12" cy="12" r="10"/>', '<circle cx="12" cy="12" r="4.500"/>'),
  pen: duo('<rect x="3" y="19.500" width="18" height="2.500" rx="1.200"/>', '<path d="M14 3.900a2 2 0 0 1 2.800 0l2.300 2.300a2 2 0 0 1 0 2.800l-8.300 8.300a2 2 0 0 1-1 .5l-3.600.7a.9.9 0 0 1-1-1l.6-3.700a2 2 0 0 1 .6-1.100z"/>'),
  thumb: duo('<rect x="2.500" y="10" width="4.300" height="11" rx="1.500"/>', '<path d="M8.300 10.700 11.700 3a1 1 0 0 1 .9-.6c1.600 0 2.800 1.500 2.500 3.100L14.500 9H19a2.500 2.500 0 0 1 2.500 3l-1.300 6.500A3 3 0 0 1 17.300 21h-6.800a2.200 2.200 0 0 1-2.200-2.200z"/>'),
};
const flame = (n = 1) => `<svg class="flame ${n ? '' : 'cold'}" viewBox="0 0 48 56" aria-hidden="true"><path class="f1" d="M25 2c2 10-13 15-15.500 28C7 43 14 54 25 54s18-8 17-20C41 26 37 22 35 17c-1.500 3.500-3 5-5.500 6C31 14 29 7 25 2z"/><path class="f2" d="M25 26c.5 5-8 8-8 15.500C17 48 20.500 52 25 52s8-4 8-10c0-6-5-8-8-16z"/></svg>`;

// ---- the locked part (pack.bin). It hangs its own subjects, pages and boxes in here once it is open.
const X = { on: false, tabs: [], arcs: () => [], plan: null, cards: () => '', more: () => '', lib: () => '', find: () => [], prac: () => '', set: () => '', wire() { }, left() { }, out: null, join: null };

// ---- tracks
const T = {
  chess: { name: 'Chess', data: CHESS, units: ['Stop losing pieces', 'Pins, skewers and endings', 'Attack and pawns', 'Think deeper'], min: () => 25 },
  code: { name: 'C++', data: CODE, units: ['First steps', 'Arrays and grids', 'Classes, pointers and lists', 'Fast code and the final test'], min: d => d.test || 120 },
  zh: { name: 'Chinese', data: ZH, units: ['Sounds and hello', 'People and daily life', 'Time, food and money', 'Places and descriptions'], min: () => 45 },
};
const KEYS = Object.keys(T);
const pageCount = d => (d.pages || []).reduce((n, [a, b]) => n + b - a + 1, 0);
const pagesOf = d => (d.pages || []).flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i));
const sub = (k, d) => k == 'code' ? (d.test ? `Test, ${d.test} minutes` : `Read ${pageCount(d)} pages, then code`) : k == 'chess' ? `${d.pz.length + d.own.length} puzzles, then beat Stockfish` : d.w.length ? `${d.w.length} new words, a dialogue and writing` : 'Repeat the whole week';

// ---- state. localStorage is the fast copy. The artifact's db, or the Android app's own file, is the lasting one.
const LS = { get: k => { try { return JSON.parse(localStorage.getItem('tr.' + k)) } catch { return null } }, set: (k, v) => { try { localStorage.setItem('tr.' + k, JSON.stringify(v)); return true } catch { return false } } };
const blank = () => ({ v: 1, done: { chess: {}, code: {}, zh: {} }, days: {}, words: {}, les: { chess: {}, code: {}, zh: {} }, srs: {}, todo: {}, own: {}, read: {}, miss: {}, pz: { r: 800, n: 0, t: 0 }, set: { chess: '17:00', code: '18:00', zh: '20:00', off: {}, goal: 3, user: '', auto: true, sfx: true, t: 0 } });
function merge(a, b) {
  const o = blank();
  for (const s of [a, b]) if (s?.v) {
    for (const k of KEYS) for (const f of ['done', 'les']) for (const [n, d] of Object.entries(s[f]?.[k] || {})) o[f][k][n] = o[f][k][n] < d ? o[f][k][n] : d;
    for (const [d, v] of Object.entries(s.days || {})) { const e = o.days[d] ||= { xp: 0 }; e.xp = Math.max(e.xp, v.xp || 0); for (const k of [...KEYS, 'sg', 'ow', 'sp', 'of', 'l', 'r', 'c']) if (v[k]) e[k] = Math.max(e[k] || 0, v[k]) }
    for (const [c, v] of Object.entries(s.srs || {})) if (!o.srs[c] || o.srs[c][3] < v[3]) o.srs[c] = v;
    // words from the first version of the app become cards
    for (const [h, v] of Object.entries(s.words || {})) if (!o.srs['w:' + h]) o.srs['w:' + h] = [[.5, 1, 2, 4, 8, 16][v.s] || .5, 5, Math.round(Date.parse(v.d) / 864e5) || 0, v.t || 0, 1, 0];
    for (const f of ['miss', 'todo', 'own']) for (const [w, v] of Object.entries(s[f] || {})) if (!o[f][w] || o[f][w].t < v.t) o[f][w] = v;
    for (const [p, d] of Object.entries(s.read || {})) o.read[p] = o.read[p] < d ? o.read[p] : d;
    if (s.pz && (s.pz.t || 0) >= o.pz.t) o.pz = { ...o.pz, ...s.pz };
    if (s.set && (s.set.t || 0) >= o.set.t) o.set = { ...o.set, ...s.set };
  }
  return o;
}
let S = merge(LS.get('state'), null), db = null, dbReady = false, dbWait, writing = false, dirty = false;
if (APP) try { S = merge(S, JSON.parse(APP.load() || 'null')) } catch { }
// the next day of the old 28-day plan. The course itself is in course.js
const next = k => { for (let i = 1; i <= 28; i++) if (!S.done[k][i]) return i; return 0 };
const did = (k, d = day()) => !!S.days[d]?.[k];
const active = d => [...KEYS, 'sg', 'ow', 'sp', 'of'].some(k => S.days[d]?.[k]);
function streak() { let n = 0, i = active(day()) ? 0 : -1; while (active(addDays(i - n))) n++; return n }
const xpToday = () => S.days[day()]?.xp || 0, xpAll = () => Object.values(S.days).reduce((n, d) => n + d.xp, 0);
const setS = o => { S.set = { ...S.set, ...o, t: Date.now() }; save() };
function save() { LS.set('state', S); if (APP) toApp(); dirty = true; clearTimeout(dbWait); dbWait = setTimeout(push, 1200) }
let appWait; const toApp = () => { clearTimeout(appWait); appWait = setTimeout(() => APP.save(JSON.stringify(S)), 60) };
// Flat and small on purpose: a widget can use this document as it is.
function widget() {
  const o = { at: new Date().toISOString(), date: day(), streak: streak(), xp: xpToday(), points: xpAll(), doneCount: KEYS.filter(k => did(k)).length, active: Array.from({ length: 7 }, (_, i) => addDays(i - 6)).filter(active) };
  for (const k of KEYS) { const l = nextL(k); o[k + 'Day'] = next(k) || 28; o[k + 'Title'] = l ? l.name : 'Course finished'; o[k + 'Sub'] = l ? l.sub : ''; o[k + 'Done'] = did(k); o[k + 'At'] = S.set.off?.[k] ? '' : S.set[k] }
  const w = ZH[(todayDay('zh') || 28) - 1].w[0] || ZH[0].w[0]; o.word = w[0]; o.pinyin = w[1]; o.meaning = w[2]; o.user = S.set.user || '';
  return o;
}
// the lesson that belongs to today: the one finished today, or else the next one
const todayDay = k => { if (did(k)) { const f = Object.entries(S.done[k]).filter(([, d]) => d == day()).map(([n]) => +n); if (f.length) return Math.max(...f) } return next(k) };
async function push() {
  if (!db || !dbReady || writing || !dirty) return;
  writing = true; dirty = false; let again = 500;
  try { await db.doc('trainer/state').set(JSON.parse(JSON.stringify(S))); await db.doc('widget/today').set(widget()) } catch { dirty = true; again = 30000 }
  writing = false; if (dirty) { clearTimeout(dbWait); dbWait = setTimeout(push, again) }
}
async function connect() {
  db = await window.claude?.use?.('db').catch(() => null);
  if (!db) return;
  db.doc('trainer/state').onSnapshot(s => {
    if (s.metadata?.fromCache) return;
    const before = JSON.stringify(S), srv = s.exists ? s.data() : null;
    S = merge(S, srv); dbReady = true; LS.set('state', S);
    if (JSON.stringify(S) != before && $('#lesson').hidden) render();
    if (JSON.stringify(S) != JSON.stringify(merge(srv, null))) { dirty = true; push() }
  }, () => { });
}
const addXp = n => { const d = S.days[day()] ||= { xp: 0 }; d.xp += n };
const PT = { ok: 10, no: 4, end: 20 };

// ---- motion. Everything uses transform and opacity, and gets out of the way of the next tap.
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const EO = 'cubic-bezier(.23,1,.32,1)', SPRING = 'linear(0,.009,.035 2.1%,.141 4.400%,.723 12.900%,.938 16.700%,1.017,1.077,1.121,1.149 24.300%,1.159,1.163,1.161,1.154 29.900%,1.129 32.800%,1.051 39.600%,1.017 43.100%,.991,.977 51%,.974 53.800%,.975 57.100%,.997 69.800%,1.003 76.900%,1)';
const ease = CSS.supports('transition-timing-function', 'linear(0,1)') ? SPRING : 'cubic-bezier(.34,1.4,.64,1)';
const rise = (els, gap = 45, from = 18) => { if (!calm()) els.forEach((e, i) => e.animate([{ opacity: 0, transform: `translateY(${from}px) scale(.985)` }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(i, 9) * gap, easing: EO, fill: 'backwards' })) };
const pop = (e, s = .8) => { if (e && !calm()) e.animate([{ transform: `scale(${s})` }, { transform: 'none' }], { duration: 520, easing: ease }) };
const shake = e => { if (e && !calm()) e.animate([0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 340, easing: 'ease-out' }) };
// Change the page inside a view transition. kind picks the CSS (page, open, close); el is the thing that grows or shrinks.
function morph(kind, fn, el) {
  if (!document.startViewTransition || calm() || document.hidden) { fn(); return Promise.resolve() }
  document.documentElement.dataset.vt = kind; if (el) el.style.viewTransitionName = 'hero';
  const v = document.startViewTransition(() => { if (el) el.style.viewTransitionName = ''; fn() });
  const end = () => { if (vtNow == v) delete document.documentElement.dataset.vt }; vtNow = v; v.finished.then(end, end); v.ready.catch(() => { }); return v.finished.catch(() => { });
}
let vtNow;
function countUp(e, to, ms = 900, f = x => x) {
  if (calm() || !to) { e.textContent = f(to); return } const t0 = performance.now();
  const st = t => { if (!e.isConnected) return; const p = Math.min(1, (t - t0) / ms); e.textContent = f(Math.round(to * (1 - (1 - p) ** 4))); if (p < 1) requestAnimationFrame(st) }; requestAnimationFrame(st);
}
// One canvas for all bursts. n small near a button, large at the end of a lesson.
function burst(x, y, n = 18, cols = ['#ffb020', '#7b61ff', '#12a5ff', '#ff6a3d', '#3ecf6b'], pow = 1) {
  if (calm()) return; let c = $('#fx'); if (!c) { c = document.createElement('canvas'); c.id = 'fx'; document.body.append(c); c.P = [] }
  const r = Math.min(2, devicePixelRatio), g = c.getContext('2d'); if (c.width != innerWidth * r || c.height != innerHeight * r) { c.width = innerWidth * r; c.height = innerHeight * r }
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (2 + Math.random() * 7) * pow; c.P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4 * pow, s: 4 + Math.random() * 6, a: Math.random() * 6, w: (Math.random() - .5) * .4, l: 1, d: .012 + Math.random() * .014, c: cols[i % cols.length], q: Math.random() < .4 }) }
  if (c.on) return; c.on = 1; let last = performance.now();
  const step = t => {
    const k = Math.min(3, (t - last) / 16.7); last = t; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
    c.P = c.P.filter(p => { p.x += p.vx * k; p.y += p.vy * k; p.vy += .28 * k; p.vx *= .985; p.a += p.w * k; p.l -= p.d * k; if (p.l <= 0) return false; g.save(); g.globalAlpha = Math.min(1, p.l * 2); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; if (p.q) { g.beginPath(); g.arc(0, 0, p.s / 2, 0, 7); g.fill() } else g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); return true });
    if (c.P.length) requestAnimationFrame(step); else { c.on = 0; g.clearRect(0, 0, innerWidth, innerHeight) }
  }; requestAnimationFrame(step);
}
const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] };
// Short sounds, made here. No files.
let AC; const SFX = { ok: [[660, 0], [990, .08]], bad: [[220, 0], [165, .1]], tap: [[520, 0, .03]], move: [[190, 0, .035]], take: [[150, 0, .05], [95, .02, .06]], end: [[523, 0], [659, .1], [784, .2], [1047, .3, .3]] };
function sfx(n) {
  APP?.haptic(n); if (!S.set.sfx) return;
  try { AC ||= new AudioContext(); if (AC.state == 'suspended') AC.resume(); for (const [f, at, len = .13] of SFX[n]) { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + at; o.type = n == 'move' || n == 'take' ? 'triangle' : 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len + .06); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + len + .08) } } catch { }
}
// btn and fn: a button in it, such as Undo.
function toast(t, btn, fn) {
  $('#toast')?.remove(); document.body.insertAdjacentHTML('beforeend', `<div id="toast" role="status">${esc(t)}${btn ? `<button>${esc(btn)}</button>` : ''}</div>`); const e = $('#toast'), out = () => { e.classList.add('out'); setTimeout(() => e.remove(), 250) };
  if (btn) $('button', e).onclick = () => { out(); fn() }; setTimeout(out, btn ? 6000 : 2600);
}
// A sheet from below. Drag it down or tap outside to close.
function sheet(html, onClose) {
  const d = document.createElement('div'); d.className = 'sheet'; d.innerHTML = `<div class="scrim"></div><div class="panel" role="dialog" aria-modal="true"><div class="grab" aria-hidden="true"></div><div class="in">${html}</div></div>`; document.body.append(d); const p = $('.panel', d), was = document.activeElement; requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on')));
  const close = d.close = () => { if (d.gone) return; d.gone = 1; d.classList.remove('on'); p.style.transform = ''; setTimeout(() => d.remove(), 260); onClose?.(); was?.focus?.({ preventScroll: true }) };
  $('.scrim', d).onclick = close; const g = $('.grab', d);
  g.onpointerdown = e => { g.setPointerCapture(e.pointerId); const y0 = e.clientY, t0 = Date.now(); p.style.transition = 'none'; const m = v => { p.style.transform = `translateY(${Math.max(0, v.clientY - y0)}px)` }; g.onpointermove = m; g.onpointerup = g.onpointercancel = v => { g.onpointermove = null; p.style.transition = ''; const dy = v.clientY - y0; if (dy > p.offsetHeight * .3 || dy / (Date.now() - t0 + 1) > .5) close(); else p.style.transform = '' } };
  p.tabIndex = -1; p.focus({ preventScroll: true }); return d;
}
addEventListener('keydown', e => { if (e.key == 'Escape') $$('.sheet').at(-1)?.close() });
const sources = (l, t = 'Sources') => l?.length ? `<div class="src"><h3>${t}</h3>${l.map(([n, u]) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>` : `<span>${esc(n)}</span>`).join('')}</div>` : '';

// ---- lesson player. steps are functions (ui) => optional cleanup.
let L = null;
function play({ k, title, steps, onEnd, key, from, quiet }) {
  const at = LS.get('pos'), i = at && key && at.key == key && at.i < steps.length ? at.i : 0;
  morph('open', () => {
    L = { k, title, q: [...steps], n: steps.length, i, right: at && i ? at.right : 0, all: at && i ? at.all : 0, combo: 0, onEnd, key, quiet, back: $('#app').scrollTop };
    const el = $('#lesson'); el.hidden = false; el.className = k; $('#app').inert = true;
    el.innerHTML = `<div class="ltop"><button class="x" id="lx" aria-label="Leave the lesson">${I.x}</button><div class="bar" role="progressbar" aria-label="Progress"><i></i></div><b id="lxp"></b></div><div class="lbody"></div><div class="foot"><div></div></div>`;
    $('#lx').onclick = () => leave(); show();
  }, from);
}
function leave() {
  if (!L) return; const b = L.back; L.clean?.(); L = null; X.left();
  morph('close', () => { $('#lesson').hidden = true; $('#lesson').innerHTML = ''; $('#app').inert = false; render(); $('#app').scrollTop = b });
}
function show() {
  L.clean?.(); L.clean = null;
  if (L.i >= L.q.length) return end();
  if (L.key) LS.set('pos', { key: L.key, i: Math.min(L.i, L.n - 1), right: L.right, all: L.all });
  $('.ltop .bar i').style.transform = `scaleX(${L.i / L.q.length})`; const xp = $('#lxp'), pts = L.right * PT.ok + (L.all - L.right) * PT.no; if (xp.textContent && xp.textContent != plural(pts, 'point')) pop(xp, 1.35); xp.textContent = plural(pts, 'point');
  const body = $('.lbody'), foot = $('.foot'), st = L.q[L.i], me = L, old = $('.step:not(.off)', body);
  if (old) { $$('.step.off', body).forEach(x => x.remove()); if (calm()) old.remove(); else { old.classList.add('off'); old.inert = true; old.style.top = -body.scrollTop + 'px'; [old, ...$$('[id]', old)].forEach(x => x.removeAttribute('id')); old.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-36px)' }], { duration: 170, easing: 'ease-out', fill: 'forwards' }).onfinish = () => old.remove() } }
  body.scrollTop = 0; const box = document.createElement('div'); box.className = 'step'; body.prepend(box); foot.className = 'foot'; foot.innerHTML = '<div></div>';
  if (!calm() && old) box.animate([{ opacity: 0, transform: 'translateX(44px)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: 60, easing: EO, fill: 'backwards' });
  let closed = false, counted = false;
  const ui = {
    el: box, k: L.k, live: () => L == me && !closed && me.q[me.i] == st,
    html(h, wide) { this.el.innerHTML = h; this.el.classList.toggle('wide', !!wide); rise($$('.opts>*,.word,.bub', this.el), 40, 14) },
    foot(btns, msg = '', cls = '') {
      if (L != me) return; const was = foot.className; foot.className = 'foot ' + cls;
      foot.innerHTML = `<div>${msg ? `<div class="msg" role="status">${msg}</div>` : ''}${btns.map((b, i) => `<button class="btn ${b.ghost ? 'ghost' : ''}" id="lb${i}" ${b.off ? 'disabled' : ''}>${esc(b.t)}</button>`).join('')}</div>`;
      if (cls && was != foot.className && !calm()) foot.firstChild.animate([{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: EO });
      btns.forEach((b, i) => $('#lb' + i).onclick = b.fn);
    },
    next() { if (closed || L != me) return; closed = true; me.i++; show() },
    info(t = 'Continue') { this.foot([{ t, fn: () => { sfx('tap'); this.next() } }]) },
    count(ok) { if (counted) return; counted = true; me.all++; if (ok) { me.right++; me.combo++ } else me.combo = 0; addXp(ok ? PT.ok : PT.no); const d = S.days[day()]; d.c = Math.max(d.c || 0, me.combo); save() },
    // graded result. again: the step comes back near the end of the lesson
    done(ok, msg = '', { again = true, title } = {}) {
      this.count(ok); if (!ok && again && me.q.filter(x => x == st).length < 3) me.q.splice(me.key && me.i < me.q.length - 1 ? me.q.length - 1 : me.q.length, 0, st);
      const good = ok || title; sfx(good ? 'ok' : 'bad');
      this.foot([{ t: 'Continue', fn: () => this.next() }], `<b>${title || (ok ? (me.combo > 2 ? `${me.combo} in a row` : ['Correct', 'Well done', 'Nice', 'Exactly right'][me.i % 4]) : 'Not quite')}</b>${msg}`, good ? 'good' : 'bad');
      const b = $('#lb0'); b?.focus({ preventScroll: true }); if (good) { const m = $('.opt.right', this.el) || $('.bd', this.el) || $('.foot .msg b'); burst(...mid(m), me.combo > 2 ? 34 : 16) } else shake($('.opt.wrong', this.el) || $('.bd', this.el));
    },
  };
  L.clean = st(ui) || null;
}
function end() {
  const { k, right, all, onEnd, quiet } = L; if (L.key) LS.set('pos', null); const was = streak();
  addXp(PT.end); let extra = onEnd?.() || '', own = {}; if (extra.m) { own = extra; extra = esc(own.m) } save(); if (quiet) return leave();
  const s = streak(), left = KEYS.filter(x => !did(x)), pts = right * PT.ok + (all - right) * PT.no + PT.end, up = s > was; $('.ltop .bar i').style.transform = 'scaleX(1)';
  $('.lbody').innerHTML = `<div class="step end"><div class="ringbox">${rings(true)}<div>${flame(s)}<b id="es">${up ? s - 1 : s}</b><span>${s == 1 ? 'day' : 'days'} in a row</span></div></div><h1>${esc(own.t || (up ? (s == 1 ? 'Your streak starts' : `${s} days in a row`) : 'Lesson complete'))}</h1><p>${extra || (left.length ? `Still to do today: ${left.map(x => T[x].name).join(' and ')}.` : 'All three subjects are done for today.')}</p><div class="stats"><div><b id="e1">0</b><small>points</small></div><div><b id="e2">0%</b><small>right first time</small></div></div></div>`;
  $('.foot').className = 'foot'; $('.foot').innerHTML = `<div><button class="btn" id="lb0">Finish</button></div>`; $('#lb0').onclick = leave; $('#lb0').focus({ preventScroll: true });
  sfx(own.calm ? 'tap' : 'end'); drawRings($('.end .ringbox')); rise($$('.end>*'), 90, 26); countUp($('#e1'), pts); countUp($('#e2'), all ? Math.round(100 * right / all) : 100, 1100, x => x + '%');
  setTimeout(() => { const e = $('#es'); if (!e) return; e.textContent = s; pop(e, 1.9); if (!own.calm) burst(...mid(e), 90, undefined, 1.7) }, 650);
}
// One arc for each subject. An arc closes when the daily goal is reached.
const arcs = () => [...KEYS.map(k => [k, T[k].name, Math.min(1, (S.days[day()]?.[k] || 0) / (S.set.goal || 3))]), ...X.arcs()];
const rings = () => { const A = arcs(), w = A.length > 3 ? 12 : 17; return `<svg class="rings ${A.length > 3 ? 'r5' : ''}" viewBox="0 0 220 220" role="img" aria-label="${A.map(([, n, p]) => `${n} ${p >= 1 ? 'done' : p ? 'started' : 'not done'}`).join(', ')}">${A.map(([k, , p], i) => { const r = 100 - i * w, c = 2 * Math.PI * r; return `<g class="${k}" transform="rotate(-90 110 110)"><circle cx="110" cy="110" r="${r}" class="tr"/><circle cx="110" cy="110" r="${r}" class="ar" data-p="${p}" stroke-dasharray="${c}" stroke-dashoffset="${c}"/></g>` }).join('')}</svg>` };
const drawRings = el => requestAnimationFrame(() => requestAnimationFrame(() => $$('.ar', el).forEach((a, i) => { a.style.transitionDelay = i * 110 + 'ms'; const p = +a.dataset.p; a.style.strokeDashoffset = a.getAttribute('stroke-dasharray') * (1 - p); a.style.opacity = p ? 1 : 0 })));
// a multiple-choice step used by all subjects
// pics: a picture for each option, shown in place of its text
function choice({ tag, q, body = '', o, a, why = '', two, big, han, pics, onShow, after }) {
  return ui => {
    const ord = shuffle(o.map((_, i) => i)); let pick = null;
    ui.html(`${tag ? `<span class="tag">${esc(tag)}</span>` : ''}<h2>${esc(q)}</h2>${body}<div class="opts ${two ? 'two' : ''}">${ord.map((i, n) => `<button class="opt ${pics ? 'pic1' : ''} ${big ? 'big' : ''} ${han ? 'han' : ''}" data-i="${i}" aria-pressed="false">${pics ? `<img src="${pics[i]}" alt="Picture ${n + 1}">` : esc(o[i])}</button>`).join('')}</div>`);
    const bs = $$('.opt', ui.el), check = () => {
      if (pick == null) return; const ok = pick == a;
      bs.forEach(b => { b.disabled = true; if (+b.dataset.i == a) { b.classList.add('right'); pop(b, .94) } else if (+b.dataset.i == pick) b.classList.add('wrong') });
      after?.(ok); ui.done(ok, `${ok ? '' : `Right answer: ${esc(o[a].replace(/\.$/, ''))}. `}${esc(why.call ? why(ok) : why)}`);
    };
    ui.foot([{ t: 'Check', off: 1, fn: check }]);
    bs.forEach(b => b.onclick = () => { sfx('tap'); pick = +b.dataset.i; bs.forEach(x => x.setAttribute('aria-pressed', x == b)); $('#lb0').disabled = false });
    const key = e => { const n = +e.key; if (n >= 1 && n <= bs.length && !bs[0].disabled && !/INPUT|TEXTAREA/.test(e.target.tagName)) bs[n - 1].click() };
    addEventListener('keydown', key); onShow?.(ui); return () => removeEventListener('keydown', key);
  };
}
const linkCard = (l, t = 'Go further, free') => `<a class="tile" href="${esc(l[1])}" target="_blank" rel="noopener"><b>${esc(t)}</b><span>${esc(l[0])}</span></a>`;
