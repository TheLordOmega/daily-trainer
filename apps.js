// Omar's other apps, inside this one. Notes is its own website next to this one. The others are private, so they are locked files (pwa/x) that sw.js opens with the key of this device.
const AIC = {
  note: '<path d="M6 3h9l4 4v14H6zM14.500 3v5H19M9 12h7M9 16h5"/>', cal: '<rect x="3.500" y="5" width="17" height="15.500" rx="4"/><path d="M3.500 10h17M8 2.800v4M16 2.800v4"/><path d="M8 14.500h.01M12 14.500h.01M16 14.500h.01" stroke-width="2.600"/>',
  card: '<rect x="6" y="3" width="12" height="18" rx="2.500"/><path d="M12 7v10M9 12h6"/>', path: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h7"/>', play: '<rect x="3" y="5" width="18" height="14" rx="4"/><path d="m10.500 9.500 4 2.500-4 2.500z"/>',
  quiz: '<path d="M4 6.500 6 8.500 9.500 5M4 16.500l2 2 3.500-3.500M13 7h7M13 17h7"/>', code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.500 5l-3 14"/>', puzzle: '<path d="M5 8h3.500a2.300 2.300 0 1 1 4.500 0H17v4a2.300 2.300 0 1 1 0 4.500V20H5z"/>', term: '<rect x="3" y="4.500" width="18" height="15" rx="3.500"/><path d="m7 9.500 3 2.500-3 2.500M12.500 15H17"/>',
  flag: '<path d="M5 21V4M5 5h13l-3 4 3 4H5"/>', doc: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6M9 12h6M9 16h3"/>', pad: '<rect x="2.500" y="7" width="19" height="10.500" rx="5"/><path d="M8 10v4M6 12h4M15.500 11.200h.01M18 13.400h.01" /><path d="M15.500 11.200h.01M18 13.400h.01" stroke-width="2.600"/>',
  sport: '<circle cx="15" cy="4.500" r="1.800"/><path d="m7 11 4-3 4 2 3.500-2.500M11.500 8.500 10 13.500l4 2.500.5 5M10 13.500 6.500 18"/>', lock: '<rect x="5" y="10.500" width="14" height="10" rx="3"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>',
};
const aic = (k, c) => `<i style="--k:${c}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AIC[k]}</svg></i>`;
const NOTES = { id: 'notes', name: 'Notes', sub: 'Write, draw, mark up PDFs', color: '#e0a100', icon: 'note' }, SPORT = { id: 'sport', name: 'Sport', sub: 'Every exercise as a moving figure', color: '#0b8074', icon: 'sport' };
const appList = async () => LS.get('pack') ? [NOTES, ...await openPack().then(p => { const a = p.apps || []; return [a[0], SPORT, ...a.slice(1)] }, () => [SPORT]).then(l => l.filter(Boolean))] : [NOTES];
const appIcon = a => `<a class="ap" href="#${a.id == 'sport' ? 'sport' : 'app=' + a.id}">${aic(a.icon, a.color)}<b>${a.name}</b><span>${a.sub}</span></a>`;
const LOCKED = () => `<a class="ap" href="#settings">${aic('lock', '#4c6575')}<b>Your private apps</b><span>Paste your code once in Settings</span></a>`;
let opened = null; // the icon that was tapped: the app grows out of it
const wireApps = el => $$('.ap', el).forEach(a => a.onclick = () => { opened = $('i', a).getBoundingClientRect(); sfx('tap') });
function appsPage(m) {
  m.innerHTML = '<header class="top"><h1>Apps</h1></header><div class="aps"></div>';
  appList().then(l => { const b = $('.aps', m); if (!b) return; b.innerHTML = l.map(appIcon).join('') + (LS.get('pack') ? '' : LOCKED()); wireApps(b) });
}
// The row of icons on Today.
const appRow = () => '<nav class="aprow" aria-label="Your apps"></nav>';
const fillRow = m => { const b = $('.aprow', m); if (b) appList().then(l => { b.innerHTML = l.map(appIcon).join('') + (LS.get('pack') ? '' : LOCKED()); wireApps(b) }) };
// The service worker has to be there first: it is the one that opens the locked files.
const swReady = () => { const n = navigator.serviceWorker; return !n ? Promise.reject(Error('sw')) : n.controller ? Promise.resolve() : new Promise((ok, no) => { n.addEventListener('controllerchange', () => ok(), { once: true }); setTimeout(() => n.controller ? ok() : no(Error('sw')), 9000) }) };
const closeApp = () => { const n = window.navigation; n?.canGoBack ? n.back() : location.replace('#apps') };
async function appFrame(m) {
  const id = hashArg(), was = $('#apf'); m.innerHTML = ''; if (was?.dataset.id == id) return; was?.remove();
  const a = (await appList()).find(a => a.id == id); if (view() != 'app' || hashArg() != id) return; if (!a) { location.replace(LS.get('pack') ? '#apps' : '#settings'); return }
  const f = document.createElement('section'); f.id = 'apf'; f.dataset.id = id; f.setAttribute('role', 'dialog'); f.setAttribute('aria-label', a.name);
  f.innerHTML = `<header><button class="icb" aria-label="Back">${I.back}</button><b>${a.name}</b></header><p class="note" role="status">Opening…</p>`; document.body.append(f);
  const o = opened; opened = null; if (o && !calm()) { const w = innerWidth, h = innerHeight; f.animate([{ transform: `translate(${o.left}px,${o.top}px) scale(${o.width / w},${o.height / h})`, opacity: 0, borderRadius: '60px' }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1, borderRadius: '0' }], { duration: 420, easing: 'cubic-bezier(.32,.72,0,1)' }) }
  let start = ''; const fr = document.createElement('iframe'); fr.title = a.name; fr.allow = 'autoplay; fullscreen; clipboard-read; clipboard-write; microphone; camera';
  // In a page further inside, the arrow goes one page back. From the first page it closes the app.
  $('button', f).onclick = () => { let p = start; try { p = fr.contentWindow.location.pathname } catch { } p != start && start ? fr.contentWindow.history.back() : closeApp() };
  fr.onload = () => { try { start ||= fr.contentWindow.location.pathname } catch { } $('p', f).hidden = true };
  try { if (id != 'notes') { await openPack(); await swReady() } } catch { $('p', f).textContent = 'It did not open. Check your internet, close the app and open it again.'; return }
  fr.src = id == 'notes' ? new URL('../notes/', location.href).href : `apps/${a.n}/${a.at || 'index.html'}`; f.append(fr);
}
// What you did in the courses in there counts for the streak here too. Days of: the app course, the GNOME course, the Schols path.
function appDays() {
  const rd = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, on = new Set();
  for (const k of ['app-course.state', 'gnomeext.state']) for (const [d, v] of Object.entries(rd(k)?.days || {})) if (v.xp || v.on) on.add(d);
  for (const v of Object.values(rd('schols-path')?.days || {})) { for (const d of Object.values(v.s || {})) on.add(d); if (v.q) on.add(v.q.d) }
  let ch = 0; for (const d of on) if (!S.days[d]?.ow) { (S.days[d] ||= { xp: 0 }).ow = 1; ch = 1 } if (ch) save();
}
// Today's events of the calendar, for the to-do box. The same rules for repeats as in the calendar (on() in cal.js).
function calToday(d = day()) {
  let ev = {}; try { ev = JSON.parse(localStorage.getItem('cal1'))?.EV || {} } catch { } const dt = s => new Date(s + 'T12:00'), last = x => new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  const on = e => {
    if (!e.date || e.gone || d < e.date || (e.until && d > e.until) || e.skip?.[d]) return false; if (!e.rep) return e.until ? true : d == e.date; if (e.rep == 'day') return true;
    const a = dt(e.date), b = dt(d), same = b.getDate() == Math.min(a.getDate(), last(b)); return e.rep == 'wd' ? b.getDay() % 6 > 0 : e.rep == 'week' ? a.getDay() == b.getDay() : e.rep == '2wk' ? Math.round((b - a) / 864e5) % 14 == 0 : e.rep == 'month' ? same : same && a.getMonth() == b.getMonth();
  };
  return Object.values(ev).filter(on).sort((a, b) => (a.from || '').localeCompare(b.from || ''));
}
const calHtml = () => { const l = LS.get('pack') ? calToday() : []; return l.length ? `<div class="evs">${l.map(e => `<a href="#app=cal" class="${e.done?.[day()] ? 'ok' : ''}"><small>${esc(e.from || 'All day')}</small><b>${esc(e.title)}</b></a>`).join('')}</div>` : '' };
