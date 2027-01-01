// Keeps your devices the same. The middle point is one secret gist in your own GitHub account; what stands in it is locked with a key made from your GitHub code.
// Everything that is saved becomes one flat list: place -> [time of the change, value], without a value when it was taken away. For each place the newest change wins.
// Points and lessons of a day are counted instead: each device keeps its own part (place, then "#device"), and the parts are added up.
const SYNC = (() => {
  const API = 'https://api.github.com/gists', FILE = ['daily-trainer.txt', 'daily-trainer-new.txt'], SEP = '\n', NEW = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({ name: 'Daily Trainer sync', description: 'Keeps the Daily Trainer the same on my devices', expires_in: 'none', gists: 'write' });
  const MORE = /^tr\.(lvl|bookpos|sand|lib\..+|sg\..+)$/, COUNT = /\ndays\n[^\n]+\n(xp|chess|code|zh|sg|l|r)$/, HERE = /^tr\.state\nset\ntheme$/;
  const isObj = o => o && typeof o == 'object' && !Array.isArray(o), J = JSON.stringify, dead = e => !e || e.length < 2;
  let far = null, tag = '', msg = '', bad = false, wait = 0, busy = null, again = false, touched = 0, keyP;

  // ---- the list
  function flat(o, at, t, out) {
    for (const [k, v] of Object.entries(o)) {
      if (v === undefined) continue; const p = at + SEP + k, own = typeof v?.t == 'number';
      if (isObj(v) && Object.keys(v).length && (!own || k == 'set')) flat(v, p, own ? v.t : t, out); else if (!HERE.test(p)) out[p] = [v, own ? v.t : /\nsrs$/.test(at) ? v?.[3] : t];
    }
    return out;
  }
  const stores = () => [...new Set(['tr.state', ...Object.keys(localStorage).filter(k => MORE.test(k)), ...(X.stores?.() || [])])];
  function here() { const out = {}, names = new Set(); for (const n of stores()) { let v; try { v = JSON.parse(localStorage.getItem(n)) } catch { } if (v == null) continue; names.add(n); if (isObj(v)) flat(v, n, 0, out); else out[n] = [v] } return { out, names } }
  const rank = e => dead(e) ? '' : (e[1] ? '1' : '0') + String(J(e[1]).length).padStart(9, 0) + J(e[1]), newer = (a, b) => !b || a[0] > b[0] || a[0] == b[0] && rank(a) > rank(b);
  const join = (...l) => { const o = {}; for (const m of l) for (const p in m || {}) if (newer(m[p], o[p])) o[p] = m[p]; return o };
  const sums = M => { const o = {}; for (const p in M) { const i = p.lastIndexOf(SEP + '#'); if (i > 0 && !dead(M[p])) o[p.slice(0, i)] = (o[p.slice(0, i)] || 0) + M[p][1] } return o };
  // Writes what changed on this device into the list. first: this device joins now. Then what it has is old, and never takes anything away.
  function note(M, dev, now, first) {
    const { out, names } = here(), sum = sums(M);
    for (const p in out) {
      const [v, t] = out[p], e = M[p];
      if (COUNT.test(p) && typeof v == 'number') { const d = v - (sum[p] || 0), k = p + SEP + '#' + dev; if (d && (!first || d > 0)) M[k] = [Math.max(now, (M[k]?.[0] || 0) + 1), (dead(M[k]) ? 0 : M[k][1]) + d] }
      else if (first) { const n = [t > 1 ? t : 1, v]; if (newer(n, e)) M[p] = n }
      else if (dead(e) || J(e[1]) != J(v)) M[p] = [Math.max(now, (e?.[0] || 0) + 1), v];
    }
    if (!first) for (const p in M) if (!dead(M[p]) && !(p in out) && !HERE.test(p) && !/\n#[^\n]*$/.test(p) && names.has(p.split(SEP, 1)[0])) M[p] = [Math.max(now, M[p][0] + 1)];
    return M;
  }
  function build(M) {
    const root = {}, put = (p, v) => { const k = p.split(SEP), last = k.pop(); let o = root; for (const x of k) o = isObj(o[x]) ? o[x] : o[x] = {}; if (!(isObj(v) && isObj(o[last]))) o[last] = v };
    for (const p in M) if (!dead(M[p]) && !/\n#[^\n]*$/.test(p)) put(p, M[p][1]);
    for (const [p, n] of Object.entries(sums(M))) if (n) put(p, n); return JSON.parse(J(root));
  }
  // Which saved things look different now? Only the names.
  function changed(M) {
    const a = here().out, b = {}, o = new Set(), root = build(M); for (const [n, v] of Object.entries(root)) if (isObj(v)) flat(v, n, 0, b); else b[n] = [v];
    const have = new Set(Object.keys(root)), z = (x, p) => x[p] ? J(x[p][0]) : COUNT.test(p) ? '0' : ''; for (const p of new Set([...Object.keys(a), ...Object.keys(b)])) { const n = p.split(SEP, 1)[0]; if (have.has(n) && z(a, p) != z(b, p)) o.add(n) }
    return [o, root];
  }

  // ---- GitHub
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s) }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const through = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
  const key = k => keyP ||= crypto.subtle.digest('SHA-256', new TextEncoder().encode('daily-trainer-sync ' + k)).then(h => crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']));
  const seal = async (k, o) => { const iv = crypto.getRandomValues(new Uint8Array(12)), b = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(k), await through(J(o), new CompressionStream('gzip')))), u = new Uint8Array(12 + b.length); u.set(iv); u.set(b, 12); return b64(u) };
  const unseal = async (k, s) => { const u = un64(s.trim()); return JSON.parse(new TextDecoder().decode(await through(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, await key(k), u.slice(12)), new DecompressionStream('gzip')))) };
  const err = (t, hard) => Object.assign(Error(t), { say: 1, hard });
  async function call(k, url, o = {}) {
    let r; try { r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(25000), ...o, headers: { Authorization: 'Bearer ' + k, Accept: 'application/vnd.github+json', ...o.headers } }) } catch { throw err('No internet right now. It goes on by itself.') }
    if (r.status == 401) throw err('GitHub does not know this code any more. Make a new one.', 1); if ((r.status == 403 || r.status == 429) && (r.headers.get('x-ratelimit-remaining') == '0' || r.headers.get('retry-after') || r.status == 429)) { wait = Date.now() + 6e5; throw err('GitHub asks for a break. It goes on in 10 minutes.') }
    if (r.status == 403) throw err('This code may not save. Make a new one with the button here.', 1); if (!r.ok && r.status != 304 && r.status != 404) throw err('GitHub does not answer right now. It goes on by itself.'); return r;
  }
  async function pull(c, twice) {
    if (!c.g) { const l = await (await call(c.k, API + '?per_page=100')).json(); c.g = Array.isArray(l) && l.filter(x => x.files?.[FILE[0]]).sort((a, b) => a.created_at < b.created_at ? -1 : 1)[0]?.id || ''; if (!c.g) return far = [{}, {}] }
    const r = await call(c.k, `${API}/${c.g}`, { headers: tag && far ? { 'If-None-Match': tag } : {} }); if (r.status == 304) return far; if (r.status == 404) { c.g = ''; tag = ''; return twice ? far = [{}, {}] : pull(c, 1) }
    const t = r.headers.get('etag') || '', g = await r.json(), l = []; for (const f of FILE) { const x = g.files?.[f]; if (!x) { l.push({}); continue } const s = x.truncated ? await (await fetch(x.raw_url, { cache: 'no-store' })).text() : x.content; try { l.push(await unseal(c.k, s)) } catch { throw err('The saved progress belongs to another code. Use the same code on all devices.', 1) } }
    tag = t; return far = l;
  }
  // The second file holds only what is newer than the first one, so a save stays small.
  async function push(c, all) {
    let base = far[0], more = {}; for (const p in all) if (J(all[p]) != J(base[p])) more[p] = all[p];
    const big = !c.g || Object.keys(more).length > 400, body = {}; if (big) { base = all; more = {}; body[FILE[0]] = { content: await seal(c.k, base) } } body[FILE[1]] = { content: await seal(c.k, more) };
    const s = J({ files: body, ...(c.g ? {} : { public: false, description: 'Daily Trainer. Locked. Keeps my devices the same.' }) }), r = await call(c.k, c.g ? `${API}/${c.g}` : API, { method: c.g ? 'PATCH' : 'POST', body: s, keepalive: s.length < 6e4 });
    if (r.status == 404) { if (!c.g) throw err('This code may not save. Make a new one with the button here.', 1); c.g = ''; tag = ''; far = [{}, {}]; return push(c, all) } if (!c.g) c.g = (await r.json()).id; far = [base, more];
  }

  // ---- one round: note, get, put together, show, send
  const still = () => $('#lesson').hidden && !$('.sheet') && !$('#gate') && !RD && !$('#apf') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
  async function round(force) {
    const c = LS.get('sync'); if (!c || !X.on || !force && (bad || Date.now() < wait)) return;
    await pull(c); const c1 = LS.get('sync'); if (c1?.k != c.k) return;
    // From here to the end of the next block nothing waits, so nothing can change in between.
    let M = LS.get('syncm'); const first = !M; M = first ? note(join(...far), c.dev, Date.now(), true) : note(M, c.dev, Date.now());
    const all = join(M, ...far), [diff, root] = changed(all), deep = [...diff].some(n => !n.startsWith('tr.')), calmNow = force || still() && (document.hidden || Date.now() - touched > 3000 && !(deep && ['game', 'vid', 'lich', 'open', 'settings'].includes(view())));
    const show = diff.size && calmNow, full = 'This device has no room left.'; if (first && diff.size && !show) return; if (!LS.set('syncm', show || !diff.size ? all : M)) throw err(full);
    if (show) {
      try { for (const n of diff) if (n != 'tr.state') localStorage.setItem(n, J(root[n])) } catch { first ? localStorage.removeItem('tr.syncm') : LS.set('syncm', M); throw err(full) }
      if (diff.has('tr.state')) { const th = S.set.theme; S = merge(root['tr.state'], null); S.set.theme = th; LS.set('state', S); if (APP) toApp(); if (!deep && !['game', 'settings', 'games'].includes(view())) render() }
      // Those pages keep a copy of their own while they are open. So they start again at once, before they write the old one; the rest goes on after that.
      if (deep) { LS.set('sync', c); location.reload(); return new Promise(() => { }) }
    }
    const now = join(...far); let send = !c.g; for (const p in all) if (!now[p] || newer(all[p], now[p])) { send = true; break }
    if (send) await push(c, all); c.at = Date.now(); msg = ''; bad = false; if (LS.get('sync')?.k == c.k) LS.set('sync', c);
  }
  function run(force) {
    if (busy) { again ||= force; return busy } const go = () => round(force).catch(e => { msg = e.say ? e.message : 'Something went wrong. It tries again by itself.'; bad = !!e.hard; if (!e.say) console.warn('sync', e) });
    return busy = (navigator.locks ? navigator.locks.request('trainer-sync', go) : go()).finally(() => { busy = null; line(); if (again) { again = false; run(true) } });
  }
  // Another window of this device saved something: take it over, or this window would write its old copy over it.
  function other() { const o = LS.get('state'); if (o && J(o) != J(S)) { S = merge(o, null); if (still() && !['game', 'settings', 'games'].includes(view())) render() } }
  let stale = false; addEventListener('storage', e => { if (e.key == 'tr.state') other(); else if (X.stores?.().includes(e.key)) stale = true });
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { touched = Date.now() }, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { other(); touched = 0 } run() }); addEventListener('online', () => run());
  setInterval(() => { if (document.hidden) return; if (stale && still() && Date.now() - touched > 3000) return location.reload(); run() }, 20000);
  if (APP?.web) (function begin(n) { if (X.on) return run(); if (n) setTimeout(begin, 500, n - 1) })(1200);

  // ---- the box in Settings
  const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return !t ? 'Not yet.' : m < 1 ? 'Just now.' : m < 60 ? plural(m, 'minute') + ' ago.' : new Date(t).toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' }) + '.' };
  function line() { const e = $('#syl'), c = LS.get('sync'); if (e && c) { e.textContent = msg || 'On. Last time: ' + ago(c.at); e.classList.toggle('bad', !!msg) } }
  const box = () => !APP?.web ? '' : `<section class="box" id="sybox"><h3>Sync your devices</h3>${LS.get('sync') ? `<p class="note" id="syl" role="status"></p><button class="btn small wide" style="margin-top:12px" id="sya">Add another device</button><div class="row" style="margin-top:10px"><button class="btn small ghost" id="syn">Sync now</button><button class="btn small ghost" id="syx">Turn off</button></div>`
    : `<p class="note">Your phone and laptop then keep the same progress, points, plan and ticks. It is free. It uses your own GitHub account, and everything is locked before it leaves this device.</p><button class="btn small wide" style="margin-top:12px" id="sys">Set it up</button><button class="btn small wide ghost" style="margin-top:10px" id="syc">I did it on my other device</button>`}</section>`;
  function wire() {
    line(); const on = (id, f) => { const b = $('#' + id); if (b) b.onclick = f };
    on('sys', () => { const s = sheet(`<h2>Set up sync</h2><ol class="steps"><li><a class="btn small" href="${NEW.replace(/&/g, '&amp;')}" target="_blank" rel="noopener">Open GitHub</a></li><li>Go to the end of that page. Press <b>Generate token</b>, and once more.</li><li>Copy the code. It starts with github_pat_</li><li><label for="syk">Paste it here</label><input class="txt mono" id="syk" type="password" autocomplete="off" spellcheck="false"></li></ol><p id="sym" role="status"></p><button class="btn wide" id="syg">Turn on sync</button>`); $('#syg').onclick = e => connectTo($('#syk').value, s, e.currentTarget) });
    on('syc', scan); on('syn', async () => { const e = $('#syl'); if (e) e.textContent = 'Syncing…'; await run(true); line() }); on('sya', pair);
    on('syx', () => { const s = sheet('<h2>Turn off sync here?</h2><p>Your progress stays on this device. Your other devices go on. The locked copy stays in your GitHub account until you delete it there.</p><button class="btn wide" id="syo">Turn off</button>'); $('#syo').onclick = () => { for (const k of ['tr.sync', 'tr.syncm']) localStorage.removeItem(k); far = null; tag = ''; keyP = null; msg = ''; bad = false; s.close(); render() } });
  }
  async function connectTo(v, s, btn) {
    const m = v.trim().replace(/^.*#sync=/, '').match(/^((?:github_pat|ghp)_\w{30,})(?:\.([0-9a-f]{20,40}))?$/), out = $('#sym'); if (!m) { out.textContent = 'That is not the code. It starts with github_pat_'; return shake(btn) }
    if (btn) btn.disabled = true; out.textContent = 'Connecting…'; await busy; far = null; tag = ''; keyP = null; msg = ''; bad = false; wait = 0; localStorage.removeItem('tr.syncm'); LS.set('sync', { k: m[1], g: m[2] || '', dev: crypto.randomUUID().slice(0, 8) });
    try { const c = LS.get('sync'); await pull(c); if (!c.g) await push(c, {}); LS.set('sync', c) } catch (e) { localStorage.removeItem('tr.sync'); if (!e.say) console.warn('sync', e); out.textContent = e.say ? e.message : 'It did not work. Try again.'; if (btn) btn.disabled = false; return }
    s.close(); render(); toast('Sync is on.'); await run(true); if (!m[2]) pair();
  }
  const link = () => { const c = LS.get('sync'); return `${location.origin}${location.pathname}#sync=${c.k}.${c.g}` };
  async function pair() {
    const s = sheet('<h2>Add another device</h2><p>On the other device open the Daily Trainer. Go to Settings, then press <b>I did it on my other device</b> and point the camera here.</p><div class="qr" id="syq"></div><p class="note">Show this only to your own devices. It opens your progress.</p><button class="btn wide ghost" id="syp">Copy the code instead</button>');
    $('#syp').onclick = async () => { try { await navigator.clipboard.writeText(link()); toast('Copied. Paste it on the other device.') } catch { toast('This browser does not let me copy.') } };
    try { const q = (await import('./qr.mjs')).default(0, 'L'); q.addData(link()); q.make(); if ($('#syq')) $('#syq').innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true, alt: 'Code for the other device' }) } catch { if ($('#syq')) $('#syq').textContent = 'The picture did not load. Copy the code instead.' }
  }
  async function scan() {
    let st, on = true; const s = sheet(`<h2>Connect this device</h2><p>On your other device: Settings, then <b>Add another device</b>. ${window.BarcodeDetector ? 'Point the camera at the picture there.' : 'Scan the picture there with the camera app of this phone, or copy the code there.'}</p><video class="qr" id="syv" playsinline muted hidden></video><label class="note" for="syk">${window.BarcodeDetector ? 'Or paste' : 'Paste'} the code here</label><input class="txt mono" id="syk" type="password" autocomplete="off" spellcheck="false"><p id="sym" role="status"></p><button class="btn wide" id="syg">Turn on sync</button>`, () => { on = false; st?.getTracks().forEach(t => t.stop()) });
    $('#syg').onclick = e => connectTo($('#syk').value, s, e.currentTarget); if (!window.BarcodeDetector || !navigator.mediaDevices) return;
    try { st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); if (!on) return st.getTracks().forEach(t => t.stop()); const v = $('#syv'), d = new BarcodeDetector({ formats: ['qr_code'] }); v.srcObject = st; v.hidden = false; await v.play();
      while (on) { const r = (await d.detect(v).catch(() => []))[0]?.rawValue; if (r?.includes('#sync=')) { on = false; st.getTracks().forEach(t => t.stop()); v.hidden = true; return connectTo(r, s, $('#syg')) } await new Promise(f => setTimeout(f, 250)) }
    } catch { if ($('#sym')) $('#sym').textContent = 'The camera did not open. Paste the code instead.' }
  }
  // The picture can also be opened by the camera app of the phone. Then this page asks first: the link could come from somebody else.
  function fromLink() {
    const m = location.hash.match(/^#sync=(.+)$/); if (!m) return; history.replaceState(null, '', '#settings'); const t = setInterval(() => { if (!X.on || !still()) return; clearInterval(t); if (LS.get('sync')?.k == m[1].split('.')[0]) return toast('This device is connected already.');
      const s = sheet('<h2>Connect this device?</h2><p>Say yes only if you just scanned the picture on your own device. Your progress on both is put together.</p><p id="sym" role="status"></p><button class="btn wide" id="syg">Yes, connect</button>'); $('#syg').onclick = e => connectTo(m[1], s, e.currentTarget) }, 300);
  }
  fromLink(); addEventListener('hashchange', fromLink);
  return { box, wire, run, say: () => msg };
})();
