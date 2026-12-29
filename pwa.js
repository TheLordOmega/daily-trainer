// The installed web app: install button, notifications, back button. It offers the same calls as the Android app (TrainerApp), so the pages need no second version.
(() => {
  const VER = '29 December 2026', KEY = 'BFNzn1C7z4VQCANLQK9vhgCRvffhth2XsWD1qTq_lEcTgC2ISK8FFW5gg_giUS-uM6_rsPEzPehQBkMJVJyUNBc'; // public half of the push key
  const nav = navigator, alone = () => matchMedia('(display-mode: standalone)').matches || nav.standalone === true, say = t => window.toast?.(t);
  let ask = null, reg = null, box = null; const swr = 'serviceWorker' in nav ? nav.serviceWorker.register('sw.js').then(() => nav.serviceWorker.ready).then(r => reg = r).catch(() => null) : Promise.resolve(null);
  const event = () => window.appEvent?.('notif');
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (box?.isConnected) box.ready() });
  addEventListener('appinstalled', () => { ask = null; event() });
  const install = async () => {
    if (ask) { const a = ask; ask = null; a.prompt(); await a.userChoice.catch(() => { }); return event() }
    const s = sheet('<h2>Install the app</h2><p id="in1">Chrome gets the app ready while you look around. This takes about half a minute.</p><button class="btn wide" id="in2" disabled>Getting ready…</button><p class="note">No button after a minute? Open this page in Chrome itself, press the three dots at the top right, then "Add to Home screen" and "Install".</p>');
    box = s; s.ready = () => { const b = $('#in2', s); if (!b) return; b.disabled = false; b.textContent = 'Install'; $('#in1', s).textContent = 'Ready. It gets its own icon, opens full screen and works offline.'; b.onclick = () => { s.close(); install() } };
  };
  // What the notifications need to know when the app is closed. The service worker reads it from this cache.
  const note = async s => {
    const st = JSON.parse(s), o = { days: Object.keys(st.days).filter(d => active(d)).slice(-400), user: st.set.user || '', off: st.set.off || {}, k: {} };
    for (const k of KEYS) { const l = nextL(k); o.k[k] = { name: T[k].name, at: st.set[k], title: l ? l.name : '', sub: l ? l.sub : '', last: Object.keys(st.days).filter(d => st.days[d][k]).sort().at(-1) || '' } }
    await (await caches.open('trainer-note')).put('state', new Response(JSON.stringify(o)));
  };
  const times = () => [...KEYS.filter(k => !S.set.off?.[k]).map(k => S.set[k]), ...(S.set.off?.late ? [] : ['21:00'])].sort().join();
  const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const code = async () => {
    await swr; if (!reg?.pushManager) return say('This browser cannot get notifications. Open the page in Chrome.');
    let sub; try { sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(KEY) }) } catch { return say('Chrome could not turn them on. Check your internet and try again.') }
    reg.periodicSync?.register('bell', { minInterval: 3 * 36e5 }).catch(() => { });
    const t = 'bell:' + btoa(JSON.stringify({ sub, at: times().split(','), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }));
    const s = sheet('<h2>One last step</h2><p>Send this code to Claude in your trainer chat. Claude puts it in the free sender that wakes your phone at your reminder times.</p><button class="btn wide" id="bl">Copy the code</button><p class="note">Only send it to Claude. Whoever has it can see where your notifications go.</p>');
    $('#bl', s).onclick = async () => { try { await nav.clipboard.writeText(t); LS.set('bell', times()); s.close(); say('Copied. Paste it in the trainer chat.') } catch { $('#bl', s).insertAdjacentHTML('afterend', '<textarea class="txt mono" rows="5" readonly></textarea>'); $('textarea', s).value = t; $('textarea', s).select() } event() };
  };
  window.TrainerApp = {
    web: true, alone, install, code, load: () => '', takeXp: () => 0, speak: () => false, hasWidget: alone,
    bell: () => LS.get('bell') === null ? 'none' : LS.get('bell') == times() ? 'ok' : 'old',
    save: s => { note(s).catch(() => { }) },
    seen: t => { caches.open('trainer-note').then(c => c.put('seen', new Response(t))).catch(() => { }) },
    haptic: n => nav.vibrate?.(n == 'bad' ? [30, 40, 30] : n == 'end' ? [15, 50, 15, 50, 40] : n == 'ok' ? 20 : 8),
    theme: t => { const d = t == 'dark' || t == 'auto' && matchMedia('(prefers-color-scheme:dark)').matches; $('meta[name=theme-color]').content = d ? '#000000' : '#eef3f2' },
    about: () => `Version ${VER}. ${/SamsungBrowser/.test(nav.userAgent) ? 'Samsung Internet' : /Firefox/.test(nav.userAgent) ? 'Firefox' : /Chrome/.test(nav.userAgent) ? 'Chrome' : 'Browser'}, ${alone() ? 'installed' : 'in a tab'}.`,
    copy: t => { nav.clipboard.writeText(t) },
    share: t => { if (nav.share) nav.share({ text: t }).catch(() => { }); else nav.clipboard.writeText(t).then(() => say('Copied. Paste it to Claude.')) },
    notif: () => window.Notification?.permission == 'granted' ? 'granted' : 'off',
    askNotif: async () => { if (!window.Notification) return say('Open this page in Chrome for notifications.'); const p = await Notification.requestPermission(); event(); if (p == 'granted') code(); else if (p == 'denied') say('Blocked. Press the icon left of the address, then Permissions.') },
    testNotif: async () => { await swr; reg?.showNotification('It works', { body: 'Your reminders come like this.', icon: 'icons/192.png', badge: 'icons/badge.png', tag: 'test', data: '#today' }) },
    // One short line that the Claude widget reads: day, streak, points, next lesson of each subject, the last 7 days.
    line: () => `Trainer ${day()}: ${streak()} days, ${xpAll()} points, lessons ${KEYS.map(k => next(k) || 29).join('.')}, week ${Array.from({ length: 7 }, (_, i) => +active(addDays(i - 6))).join('')}`,
    toWidget: async () => { const text = window.TrainerApp.line(); try { if (nav.share) await nav.share({ text }); else { await nav.clipboard.writeText(text); say('Copied. Paste it in the widget.') } LS.set('tow', text); event() } catch { } },
    keep: async () => { await swr; if (reg?.active) reg.active.postMessage('all') },
    pinWidget: () => { install(); return true },
  };
  // An installed app stays open for days. So it looks for a new version each time you come back, and loads it when you are not in the middle of something.
  if (nav.serviceWorker?.controller) nav.serviceWorker.addEventListener('controllerchange', () => { const t = setInterval(() => { if (document.hidden || !$('#lesson').hidden || $('.sheet') || RD || $('#sport') || $('#apf') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; clearInterval(t); location.reload() }, 1500) });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reg?.update().catch(() => { }) });
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => applyTheme());
  addEventListener('DOMContentLoaded', () => {
    nav.storage?.persist?.().catch(() => { });
    nav.serviceWorker?.addEventListener('message', e => { if (typeof e.data == 'string' && e.data[0] == '#') location.hash = e.data; else if (e.data?.dl) { const p = $('#dlp'), { dl, of, end } = e.data; if (end) LS.set('dl', dl >= of); if (p) p.textContent = dl >= of ? 'Everything is on this device.' : end ? `Stopped at ${Math.floor(100 * dl / of)}%. Check your internet, then press the button again.` : `${Math.floor(100 * dl / of)}% is on this device.` } });
    // The back button of the phone closes the lesson, the book or a sheet first.
    if (!window.CloseWatcher || !matchMedia('(pointer:coarse)').matches) return; let cw = null;
    const sync = () => { const open = $('.sheet') || RD || !$('#lesson').hidden; if (open && !cw) { cw = new CloseWatcher(); cw.onclose = () => { cw = null; window.appBack(); setTimeout(sync, 500) } } else if (!open && cw) { cw.destroy(); cw = null } };
    new MutationObserver(sync).observe(document.body, { childList: true }); new MutationObserver(sync).observe($('#lesson'), { attributes: true, attributeFilter: ['hidden'] });
  });
})();
