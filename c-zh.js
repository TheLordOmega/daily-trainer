// Chinese lessons of the course: 318 units, HSK 1 to 4.
let GL = {}, wordsUp; // GL: names and small words that are not in the word list
const words = () => wordsUp ||= J('words').then(D => { for (const [h, [p, m, l, u]] of Object.entries(D.W)) if (WORD[h]) Object.assign(WORD[h], { u, l }); else WORD[h] = { h, p, m, l, u }; GL = D.X; return D }).catch(e => { wordsUp = null; throw e });
const HAN = /[\u3400-\u9fff]/, glossOf = t => WORD[t] ? [WORD[t].p, WORD[t].m] : GL[t] || ([...t].length > 1 && [...t].every(c => WORD[c] || GL[c]) ? [[...t].map(c => (WORD[c]?.p || GL[c][0])).join(' '), [...t].map(c => WORD[c]?.m || GL[c][1]).join(' + ')] : null);
// Cuts a text into words, longest first.
const cut = s => { const o = []; for (let i = 0; i < s.length;) { let n = Math.min(6, s.length - i); while (n > 1 && !WORD[s.slice(i, i + n)] && !GL[s.slice(i, i + n)]) n--; o.push(s.slice(i, i + n)); i += n } return o };
// A mark like 。 stays on the line of the word before it.
const zl = (tk, hide) => `<span class="zl han">${tk.map((t, i) => { const w = i === hide ? '<b class="gp">?</b>' : HAN.test(t) ? `<button class="tk" data-t="${esc(t)}">${esc(t)}</button>` : null, n = tk[i + 1]; return w == null ? (i && /^[，。？！、：；”]/.test(t) ? '' : esc(t)) : n && /^[，。？！、：；”]/.test(n) ? `<span class="nb">${w}${esc(n)}</span>` : w }).join('')}</span>`;
const pyOf = tk => tk.map(t => HAN.test(t) ? glossOf(t)?.[0] || '' : t.replace(/[，。？！、：]/g, c => ({ '，': ',', '。': '.', '？': '?', '！': '!', '、': ',', '：': ':' }[c]))).join(' ').replace(/ ([,.?!:])/g, '$1');
// Tap any word in a sentence: sound, pinyin and meaning.
document.addEventListener('click', e => {
  const b = e.target.closest?.('.tk'); $('#tip')?.remove(); if (!b) return; const g = glossOf(b.dataset.t); if (!g) return; e.stopPropagation(); document.body.insertAdjacentHTML('beforeend', `<div id="tip" class="zh" role="status"><b>${esc(g[0])}</b><span>${esc(g[1])}</span></div>`);
  const t = $('#tip'), r = b.getBoundingClientRect(), w = t.offsetWidth, up = r.top > 90; t.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; t.style.top = (up ? r.top - t.offsetHeight - 8 : r.bottom + 8) + 'px'; if (!calm()) t.animate([{ opacity: 0, transform: 'scale(.95)' }, { opacity: 1, transform: 'none' }], { duration: 140, easing: EO }); if (WORD[b.dataset.t]) sayWord(b.dataset.t); setTimeout(() => t.remove(), 4000);
}, true);
const saySent = (u, k) => sound([`@${u}|${k}`]).then(() => { }), bare = s => s.replace(/[^\u3400-\u9fffA-Za-z0-9]/g, '');
const src2 = s => s[3] ? `<p class="note tiny">Sentence: <a href="https://tatoeba.org/en/sentences/show/${s[3]}" target="_blank" rel="noopener">Tatoeba ${s[3]}</a></p>` : '';
const wordKinds = [listenWord, readWord, pickWord, typeWord];
const wordCard = w => { const c = S.srs['w:' + w.h], s = c?.[0] || 0; return some(s < 4 ? [listenWord, readWord, pickWord] : s < 20 ? wordKinds : [listenWord, pickWord, typeWord, typeWord])(w) };

// ---- sentence exercises. s = [words, English, text, Tatoeba id], u = unit
const sMean = (s, u, all) => { const o = pick(all.filter(x => x[1] != s[1]), 2); return choice({ tag: 'Understand', q: 'What does it mean?', body: `<div class="sent"><button class="play sm" id="pl" aria-label="Play the sound again">${I.sound}</button>${zl(s[0])}</div>`, o: [s[1], ...o.map(x => x[1])], a: 0, why: pyOf(s[0]), onShow: () => onPlay(() => saySent(u, s[2])) }) };
const sGap = (s, u, ws, at) => { const w = s[0][at], o = pick(ws.filter(x => x != w && !s[0].includes(x)), 3); return choice({ tag: 'Fill the gap', q: s[1], body: `<div class="sent">${zl(s[0], at)}</div>`, o: [w, ...o], a: 0, two: 1, big: 1, han: 1, why: `${s[2]} ${pyOf(s[0])}`, after: () => saySent(u, s[2]) }) };
const sBuild = (s, u, ws, listen) => ui => {
  const want = s[0].filter(t => bare(t)), extra = pick(ws.filter(x => !want.includes(x)), Math.min(3, Math.max(1, 8 - want.length))), all = shuffle([...want, ...extra]), put = [];
  ui.html(`<span class="tag">${listen ? 'Listen' : 'Build the sentence'}</span><h2>${listen ? 'Put down what you hear' : esc(s[1])}</h2>${listen ? playBtn : ''}<div class="line han" id="ln" aria-label="Your sentence"></div><div class="bank han">${all.map((w, i) => `<button class="opt" data-i="${i}">${esc(w)}</button>`).join('')}</div>`);
  const draw = () => { $('#ln').innerHTML = put.map(i => `<button class="opt" data-i="${i}">${esc(all[i])}</button>`).join(''); $$('.bank .opt').forEach((b, i) => { b.classList.toggle('used', put.includes(i)); b.tabIndex = put.includes(i) ? -1 : 0 }); $$('#ln .opt').forEach((b, j) => b.onclick = () => { put.splice(j, 1); draw() }); $('#lb0').disabled = !put.length };
  const go = () => { const mine = put.map(i => all[i]), ok = mine.join('') == want.join(''), near = !ok && [...mine].sort().join() == [...want].sort().join(); $$('.opt', ui.el).forEach(b => { b.disabled = true }); if (!listen) saySent(u, s[2]); ui.done(ok, `${ok ? '' : `<span class="han">${esc(s[2])}</span><br>`}${esc(pyOf(s[0]))}${listen ? `<br>${esc(s[1])}` : ''}${near ? '<br>You used the right words. The usual order is this one.' : ''}`) };
  ui.foot([{ t: 'Check', off: 1, fn: go }]); $$('.bank .opt').forEach((b, i) => b.onclick = () => { put.push(i); if (WORD[all[i]] && !listen) sayWord(all[i]); else sfx('tap'); draw() }); if (listen) onPlay(() => saySent(u, s[2]));
};
// Say it into the microphone. Chrome turns speech into text, and the two texts are compared.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const lcs = (a, b) => { let p = Array(b.length + 1).fill(0); for (const x of a) { const q = [0]; for (let j = 0; j < b.length; j++) q.push(x == b[j] ? p[j] + 1 : Math.max(p[j + 1], q[j])); p = q } return p.at(-1) };
const sSay = (s, u) => ui => {
  let rec, on = false; ui.html(`<span class="tag">Speak</span><h2>Listen, then say it</h2><div class="sent"><button class="play sm" id="pl" aria-label="Play the sound again">${I.sound}</button>${zl(s[0])}</div><p>${esc(pyOf(s[0]))}</p><p>${esc(s[1])}</p><p id="hd" class="note" role="status"></p>`); onPlay(() => saySent(u, s[2]));
  const skip = { t: "I can't speak now", ghost: 1, fn: () => ui.next() }, foot = () => ui.foot([skip, { t: 'Speak', fn: go }]), go = () => {
    if (on) return; on = true; auRun++; Au.pause(); rec = new SR(); rec.lang = 'zh-CN'; rec.maxAlternatives = 5; ui.foot([{ t: 'Listening…', off: 1 }]); let got = false;
    rec.onresult = e => { got = true; const want = bare(s[2]), l = [...e.results[0]].map(a => bare(a.transcript)).map(x => [x, lcs(x, want) / Math.max(want.length, x.length)]).sort((a, b) => b[1] - a[1])[0]; if (!ui.live()) return; if (l[1] >= .7) ui.done(true, `I heard <span class="han">${esc(l[0])}</span>.`); else { $('#hd').textContent = `I heard: ${l[0]}`; foot() } };
    rec.onerror = e => { if (!ui.live()) return; $('#hd').textContent = e.error == 'not-allowed' ? 'The microphone is blocked. You can allow it next to the address.' : 'I did not hear you. Try again.'; foot() }; rec.onend = () => { on = false; if (!got && ui.live() && $('#lb0')?.disabled) foot() }; try { rec.start() } catch { on = false; foot() }
  }; foot(); return () => { try { rec?.abort() } catch { } };
};
// ---- characters
const charCard = c => ui => {
  const k = ZK[c], [ty, hint, ph, se] = k.e || [], parts = [...(k.d || '')].filter(x => HAN.test(x) || /[\u2e80-\u2fdf]/.test(x)), g = WORD[c] || (GL[c] && { p: GL[c][0], m: GL[c][1] }); let wr;
  const how = ty == 'pictophonetic' && ph && se ? `<span class="han">${esc(se)}</span>${hint ? ` (${esc(hint)})` : ''} gives the meaning. <span class="han">${esc(ph)}</span> gives the sound.` : hint ? (ty == 'pictographic' ? 'It began as a picture: ' : 'The idea: ') + esc(hint) + '.' : '';
  ui.html(`<span class="tag">Character</span><h2>${esc(g ? `${g.p}: ${g.m}` : k.m)}</h2><div class="write" id="wb"></div><div class="opts">${how ? `<div class="box"><h3>How it is made</h3><p>${how}</p></div>` : ''}<div class="box"><p>${k.strokes.length} strokes. ${parts.length > 1 ? `Parts: <span class="han">${parts.map(esc).join(' ')}</span>.` : ''} Radical: <span class="han">${esc(k.r)}</span></p></div></div>`);
  const css = getComputedStyle(document.documentElement); wr = HanziWriter.create($('#wb'), c, { width: 266, height: 266, padding: 16, strokeColor: getComputedStyle(ui.el).color, radicalColor: '#cc4d06', outlineColor: css.colorScheme == 'dark' ? '#3b3f60' : '#d5d7e6', strokeAnimationSpeed: 1.4, delayBetweenStrokes: 90, showCharacter: false, charDataLoader: (ch, ok) => { ok(ZK[ch]) } }); setTimeout(() => { if (ui.live()) wr.animateCharacter() }, 350); $('#wb').onclick = () => wr.animateCharacter(); if (WORD[c]) sayWord(c); ui.info('Now draw it');
};
// ---- grammar
const gramCard = (g, u) => ui => {
  ui.html(`<span class="tag">Grammar</span><h1>${esc(g.t)}</h1><div class="pat han">${esc(g.p)}</div><div class="box"><p>${esc(g.e)}</p></div><h3>Examples</h3><div class="opts">${g.x.map((x, i) => `<div class="word"><button class="play xs" data-i="${i}" aria-label="Play">${I.sound}</button><span>${zl(cut(x[0]))}<br>${esc(x[1])}</span></div>`).join('')}</div>`); $$('.play', ui.el).forEach(b => b.onclick = () => saySent(u, g.x[b.dataset.i][0])); ui.info('Practise it');
};
const gramGap = (g, i) => { const [z, en, a, at] = i == null ? some(g.x) : g.x[i], good = [a, ...g.d.filter(x => x != a)].slice(0, 4), body = `<div class="sent"><span class="zl han">${esc(z.slice(0, at))}<b class="gp">?</b>${esc(z.slice(at + a.length))}</span></div>`; return choice({ tag: g.t, q: en, body, o: good, a: 0, two: 1, big: 1, han: 1, why: `${z} ${g.e.split('. ')[0].replace(/\.$/, '')}.`, after: () => saySent(g.u, z) }) };
// ---- a short story, line by line, then questions
const storyStep = (z, u) => ui => {
  let i = 0, en = false; ui.html(`<span class="tag">Story</span><h1 class="han">${esc(z.z)}</h1><p>${esc(z.t)}. Tap any word for its meaning.</p><div class="stl" id="st"></div>`);
  const add = () => { if (i >= z.s.length) return ui.next(); const [tk, e] = z.s[i], d = document.createElement('div'); d.className = 'stl1'; d.innerHTML = `<button class="play xs" aria-label="Play">${I.sound}</button><div>${zl(tk)}<button class="link sm">Show English</button><p hidden>${esc(e)}</p></div>`; const say_ = () => saySent(u, tk.join('')); $('.play', d).onclick = say_; $('.link', d).onclick = ev => { ev.currentTarget.hidden = true; $('p', d).hidden = false }; $('#st').append(d); rise([d], 0, 12); say_(); i++; d.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); ui.foot([{ t: i < z.s.length ? 'Next line' : 'Answer the questions', fn: add }]) }; add();
};
const storyQ = (z, q) => choice({ tag: z.t, q: q[0], body: `<details class="box"><summary>Look at the story again</summary><p>${z.s.map(([t]) => zl(t)).join('')}</p></details>`, o: q.slice(1), a: 0 });

async function zhSteps(l) {
  const { i, w } = l.u, [D] = await Promise.all([J('zh/' + i), words()]); Object.assign(ZK, D.k); unitAudio(i).catch(() => { });
  const W = w.map(h => WORD[h]).filter(Boolean), sh = shuffle(D.s.filter(s => s[0].filter(bare).length <= 9 && s[0].filter(bare).length > 1)), near = [...new Set([...w, ...(ZPATH.u[i - 1]?.[2] || []), ...(ZPATH.u[i + 1]?.[2] || [])])], short = near.filter(x => x.length < 4);
  const gapAt = s => { const a = s[0].map((t, j) => [t, j]).filter(([t]) => w.includes(t)); return a.length ? some(a)[1] : -1 }, sent = (s, n) => { const g = gapAt(s); return n % 4 == 1 && g >= 0 ? sGap(s, i, near, g) : n % 4 == 2 ? sMean(s, i, D.s) : n % 4 == 3 ? sBuild(s, i, short, true) : sBuild(s, i, short) };
  if (l.y == 'words') { const ws = W.slice(l.a, l.b), mine = sh.filter(s => ws.some(x => s[0].includes(x.h))); const dr = ws.flatMap((x, j) => [wordKinds[j % 2](x), wordKinds[2 + j % 2](x)]); return [...[ws.slice(0, 4), ws.slice(4)].filter(x => x.length).flatMap((x, j, a) => [listWords(x, 'Press each word and say it out loud'), ...shuffle(x.map((y, q) => wordKinds[q % 2](y)))]), ...(ws.length > 2 ? [match(ws.slice(0, 5))] : []), ...shuffle(ws.map((x, j) => wordKinds[2 + j % 2](x))), ...mine.slice(0, 2).map((s, n) => sent(s, n + 1))] }
  if (l.y == 'use') { const a = sh.slice(0, 9); return a.length > 3 ? a.flatMap((s, n) => [sent(s, n), ...(SR && n == 4 && !APP?.noMic ? [sSay(s, i)] : [])]) : [...a.map(sent), ...shuffle(W).slice(0, 6).map((x, n) => wordKinds[n % 4](x))] }
  if (l.y == 'write') { const cs = Object.keys(D.k).slice(0, 4), wr = shuffle(W.filter(x => [...x.h].length < 3)).slice(0, 2); return [...cs.flatMap(c => [charCard(c), writeStep(WORD[c] || { h: c, p: GL[c]?.[0] || '', m: GL[c]?.[1] || D.k[c].m, f: 0, u: i, mute: 1 })]), ...wr.map(writeStep), ...shuffle(W).slice(0, 4).map(typeWord), ...sh.slice(0, 2).map(s => sBuild(s, i, short, true))] }
  if (l.y == 'gram') { const g = { ...D.g[l.g], u: i }; return [gramCard(g, i), ...g.x.flatMap((x, n) => [card('g:' + g.i, gramGap(g, n)), sBuild([cut(x[0]), x[1], x[0]], i, short, n % 2)])] }
  if (l.y == 'story') { const z = D.st[l.st]; return [storyStep(z, i), ...z.q.map(q => storyQ(z, q)), ...pick(z.s.filter(s => s[0].filter(bare).length < 10), 3).map((s, n) => sBuild([s[0], s[1], s[0].join('')], i, short, n % 2))] }
  if (l.y == 'test') return shuffle([...shuffle(W).slice(0, 6).map((x, n) => wordKinds[n % 4](x)), ...sh.slice(0, 5).map(sent), ...D.g.slice(0, 2).map(g => card('g:' + g.i, gramGap({ ...g, u: i })))]);
}
