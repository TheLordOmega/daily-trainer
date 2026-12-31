// Pages that keep their own window inside the page, because they are tools with their own code: Notes (a website of its own next to this one) and the ones of the locked part, which sw.js opens with the key of this device.
// FRAMES[id] = { name, tab, src, back }. An address like #app=notes or #app=cpp.shelf.3: the part after the first dot goes to src.
const FRAMES = { notes: { name: 'Notes', tab: 'today', back: 'today', src: () => new URL('../notes/', location.href).href } };
const frameOf = () => { const [id, ...a] = hashArg().split('.'); return [FRAMES[id], a, id] }, frameTab = () => frameOf()[0]?.tab || 'today';
// The service worker has to be there first: it is the one that opens the locked files.
const swReady = () => { const n = navigator.serviceWorker; return !n ? Promise.reject(Error('sw')) : n.controller ? Promise.resolve() : new Promise((ok, no) => { n.addEventListener('controllerchange', () => ok(), { once: true }); setTimeout(() => n.controller ? ok() : no(Error('sw')), 9000) }) };
// The look of this app, given to the page inside: its font and its colours. look(document) is what the page itself needs on top.
const VARS = 'bg card ink mute line soft code codeink codebg codeon codelip good bad knob'.split(' ');
function dress(fr, f, a) {
  const d = fr.contentDocument; if (!d) return; const s = getComputedStyle(document.documentElement), st = d.getElementById('tr-look') || d.head.appendChild(Object.assign(d.createElement('style'), { id: 'tr-look' }));
  st.textContent = `:root{${VARS.map(v => `--tr-${v}:${s.getPropertyValue('--' + v)}`).join(';')}}${f.css?.(a) || ''}`;
}
async function appFrame(m) {
  const [f, a, id] = frameOf(), was = $('#apf'), h = hashArg(); if (was?.dataset.at == h) return; was?.remove(); m.innerHTML = ''; if (!f) { location.replace('#today'); return }
  const e = document.createElement('section'); e.id = 'apf'; e.dataset.at = h; e.setAttribute('aria-label', f.name);
  e.innerHTML = `<div class="top"><a class="icb" href="#${f.back?.call ? f.back(a) : f.back}" aria-label="Back">${I.back}</a><h1 class="sm">${esc(f.title?.(a) || f.name)}</h1>${f.x?.(a) || ''}</div><div class="skel tall" role="status" aria-label="Opening"></div>`; $('#app').append(e); rise([e], 0, 14);
  // The page inside can have its own steps back. One tap here always leaves it.
  const n = history.length; $('.icb', e).onclick = v => { v.preventDefault(); v.stopPropagation(); if (history.length == n && window.navigation?.canGoBack) history.back(); else location.replace(v.currentTarget.hash) };
  const fr = document.createElement('iframe'); fr.title = f.name; fr.allow = 'autoplay; fullscreen; clipboard-read; clipboard-write; microphone; camera';
  fr.onload = () => { try { dress(fr, f, a) } catch { } $('.skel', e)?.remove(); fr.classList.add('on') };
  try { if (id != 'notes') { await openPack(); await swReady(); f.before?.(a) } } catch { if ($('.skel', e)) $('.skel', e).outerHTML = '<p class="note">It did not open. Check your internet, close the app and open it again.</p>'; return }
  if (!e.isConnected) return; fr.src = f.src(a); e.append(fr);
}
new MutationObserver(() => { const fr = $('#apf iframe'); if (fr) try { const [f, a] = frameOf(); if (f) dress(fr, f, a) } catch { } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
