// Works offline, and shows the notifications.
const FILES = {"app.css":"bcae9c55a2","app.js":"b7afd11835","app.webmanifest":"0f1505d105","board.js":"7bfb0c4c33","book.js":"04aa9bebee","code.js":"edae7f5e35","core.js":"ce5f963003","data/chess.js":"29c911e2b5","data/code1.js":"c80a18bacd","data/code2.js":"a39130d206","data/learn.js":"1aced9af0e","data/openings.json":"874ecf73b4","data/puzzles.json":"fe3e591e3b","data/strokes.json":"d7b5a479af","data/tones.json":"ca9b32abad","data/words.json":"74fb2374fb","data/zh.js":"61f28dff22","engine/chess.js":"36427bfd7f","engine/clang.wasm":"2a466f0e99","engine/cpp-worker.js":"da5f96cd82","engine/hanzi-writer.min.js":"17b11a1e02","engine/lld.wasm":"36419ed202","engine/memfs.wasm":"2c72ee42bd","engine/pieces.css":"2790f64a21","engine/stockfish-19-lite-single.js":"2ecba87750","engine/stockfish-19-lite-single.wasm":"ee4f115bdb","engine/sysroot.json":"9caed41bcc","engine/wasm-clang.js":"4de0be862b","fonts/JetBrainsMono-latin-ext.woff2":"db5ff4db83","fonts/JetBrainsMono-latin.woff2":"83c005d49d","fonts/Onest-latin-ext.woff2":"14e7d3079b","fonts/Onest-latin.woff2":"052df74533","icons/192.png":"6495e72e5a","icons/512.png":"2c9c5c18e0","icons/badge.png":"5254405698","icons/mask192.png":"7ad8a18efd","icons/mask512.png":"b167d6ba0d","icons/shot1.png":"77ca7bc788","icons/shot2.png":"c48c5d8837","index.html":"694bdf0c38","pdf/fonts/FoxitDingbats.pfb":"845c752392","pdf/fonts/FoxitFixed.pfb":"b6c8fe53f1","pdf/fonts/FoxitFixedBold.pfb":"f1b7159702","pdf/fonts/FoxitFixedBoldItalic.pfb":"8a00094584","pdf/fonts/FoxitFixedItalic.pfb":"5007faf832","pdf/fonts/FoxitSerif.pfb":"4f57d2b9d8","pdf/fonts/FoxitSerifBold.pfb":"0bdf4b04e9","pdf/fonts/FoxitSerifBoldItalic.pfb":"a406cac825","pdf/fonts/FoxitSerifItalic.pfb":"610ae06871","pdf/fonts/FoxitSymbol.pfb":"47967d0555","pdf/fonts/LICENSE_FOXIT":"b578cdd234","pdf/fonts/LICENSE_LIBERATION":"d2c4d5b3e1","pdf/fonts/LiberationSans-Bold.ttf":"361c61b82d","pdf/fonts/LiberationSans-BoldItalic.ttf":"a224075ac1","pdf/fonts/LiberationSans-Italic.ttf":"832b4406db","pdf/fonts/LiberationSans-Regular.ttf":"f8ace1f892","pdf/pdf.min.mjs":"522ad2c83b","pdf/pdf.worker.min.mjs":"b4c8353ded","pdf/wasm/LICENSE_JBIG2":"9e66b7f1b9","pdf/wasm/LICENSE_OPENJPEG":"a6af136f3e","pdf/wasm/LICENSE_PDFJS_JBIG2":"aad3cce098","pdf/wasm/LICENSE_PDFJS_OPENJPEG":"717fc62da0","pdf/wasm/LICENSE_PDFJS_QCMS":"508a77d2e7","pdf/wasm/LICENSE_QCMS":"36d847ae88","pdf/wasm/jbig2.wasm":"466f45c2a6","pdf/wasm/jbig2_nowasm_fallback.js":"7015022339","pdf/wasm/openjpeg.wasm":"7ea4b2b046","pdf/wasm/openjpeg_nowasm_fallback.js":"2855f1590e","pdf/wasm/qcms_bg.wasm":"663d86126d","pwa.js":"1802572ee4","review.js":"c66ad176fd","zh.js":"65fa7bbc1a"}, FIRST = ["app.css","app.js","app.webmanifest","board.js","book.js","code.js","core.js","data/chess.js","data/code1.js","data/code2.js","data/learn.js","data/openings.json","data/puzzles.json","data/zh.js","engine/chess.js","engine/hanzi-writer.min.js","engine/pieces.css","engine/stockfish-19-lite-single.js","engine/stockfish-19-lite-single.wasm","fonts/JetBrainsMono-latin-ext.woff2","fonts/JetBrainsMono-latin.woff2","fonts/Onest-latin-ext.woff2","fonts/Onest-latin.woff2","icons/192.png","icons/badge.png","index.html","pwa.js","review.js","zh.js"], C = 'trainer-files', N = 'trainer-note', base = new URL('./', self.location).pathname;
const key = p => `${base}${p}?v=${FILES[p]}`;
const grab = async (c, p) => { const r = await fetch(key(p), { cache: 'no-cache' }); if (!r.ok) throw Error(p + ' ' + r.status); await c.put(key(p), r.clone()); return r };
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(C); await Promise.all(FIRST.map(async p => await c.match(key(p)) || grab(c, p))); await self.skipWaiting() })()));
self.addEventListener('activate', e => e.waitUntil((async () => { const c = await caches.open(C), ok = new Set(Object.keys(FILES).map(p => new URL(key(p), self.location).href)); for (const r of await c.keys()) if (!ok.has(r.url)) await c.delete(r); await self.clients.claim() })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method != 'GET' || u.origin != self.location.origin || !u.pathname.startsWith(base)) return;
  const p = decodeURIComponent(u.pathname.slice(base.length)) || 'index.html'; if (!(p in FILES)) return;
  e.respondWith((async () => { const c = await caches.open(C), hit = await c.match(key(p)); if (hit) return hit; try { return await grab(c, p) } catch (x) { return fetch(e.request) } })());
});
// ---- notifications
const pad = n => String(n).padStart(2, '0'), day = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const back = (d, n) => { const x = new Date(d); x.setDate(x.getDate() - n); return day(x) };
const read = async (k, f) => { try { const r = await (await caches.open(N)).match(k); return r ? await r.json() : f } catch { return f } };
const write = async (k, v) => (await caches.open(N)).put(k, new Response(JSON.stringify(v)));
// What to say now. No side effects, so it can be tested.
function due(s, sent, now) {
  const d = day(now), t = `${pad(now.getHours())}:${pad(now.getMinutes())}`, on = new Set(s.days), out = []; let n = 0; while (on.has(back(now, n + (on.has(d) ? 0 : 1)))) n++;
  const today = on.has(d), was = sent.d == d ? sent.k : [];
  for (const [k, x] of Object.entries(s.k)) if (!s.off[k] && x.title && x.last != d && x.at <= t && !was.includes(k)) out.push({ k, title: `${x.name}: ${x.title}`, body: `${x.sub}.${n && !today ? ` Keep your ${n}-day streak.` : ''}`, go: '#go=' + k });
  if (!s.off.late && n && !today && t >= '21:00' && !was.includes('late')) out.push({ k: 'late', title: `Your ${n}-day streak ends at midnight`, body: 'One short lesson keeps it.', go: '#today' });
  return { n, today, out, sent: { d, k: [...was, ...out.map(o => o.k)] } };
}
const show = (tag, title, body, go, more) => self.registration.showNotification(title, { body, tag, icon: 'icons/192.png', badge: 'icons/badge.png', data: go, ...more });
async function games(s) {
  if (!s.user || s.off.game) return 0; const seen = await read('seen', 0); if (!seen) return 0;
  const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw 0; return r.json() }, me = s.user.toLowerCase();
  const { archives: a } = await get(`https://api.chess.com/pub/player/${encodeURIComponent(me)}/games/archives`); if (!a?.length) return 0;
  const g = (await get(a.at(-1).replace(/^http:/, 'https:'))).games.filter(x => x.rules == 'chess' && x.end_time * 1000 > seen); if (!g.length) return 0;
  const l = g.at(-1), w = l.white.username.toLowerCase() == me, r = (w ? l.white : l.black).result, o = (w ? l.black : l.white).username; await write('seen', l.end_time * 1000);
  const how = r == 'win' ? 'You won against ' : /checkmated|resigned|timeout|abandoned|lose/.test(r) ? 'You lost against ' : 'You drew against ';
  await show('games', g.length > 1 ? `${g.length} new games to review` : how + o, 'Tap to see your best and worst moves.', '#game=new'); return 1;
}
async function bell(pushed) {
  const s = await read('state', null); if (!s) return pushed ? show('hello', 'Daily Trainer', 'Notifications work now.', '#today') : 0;
  const x = due(s, await read('sent', { d: '', k: [] }), new Date()); await write('sent', x.sent);
  for (const o of x.out) await show(o.k, o.title, o.body, o.go, { actions: [{ action: 'go', title: o.k == 'late' ? 'Open' : 'Start' }] });
  const g = await games(s).catch(() => 0);
  // Chrome wants something to show for each push.
  if (pushed && !x.out.length && !g) await show('ok', x.today ? 'Well done today' : 'Daily Trainer', x.n ? `${x.n} ${x.n == 1 ? 'day' : 'days'} in a row.` : 'A short lesson is waiting.', '#today', { silent: true });
}
self.addEventListener('push', e => { let d = {}; try { d = e.data.json() } catch { } e.waitUntil(d.hello ? show('hello', 'Notifications are on', 'Your reminders come at your times, also when the app is closed.', '#today') : bell(true)) });
self.addEventListener('periodicsync', e => { if (e.tag == 'bell') e.waitUntil(bell(false)) });
self.addEventListener('notificationclick', e => { e.notification.close(); const go = e.notification.data || '#today'; e.waitUntil((async () => { const l = await self.clients.matchAll({ type: 'window' }); if (l[0]) { try { await l[0].focus(); return l[0].postMessage(go) } catch { } } return self.clients.openWindow('./' + go) })()) });
