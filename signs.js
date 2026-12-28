// Irish road signs: match, learn, flashcards, test. data/c/signs.json = groups { t, d, s: [[id, name, meaning, pictures]] }.
let SG = [];
const SIGN = {}, signs = () => J('signs').then(G => { if (!G.all) { G.forEach((g, n) => { g.l = g.s.map(([h, t, m, i]) => SIGN[h] = { h, t, m, i, g: n }) }); G.all = G.flatMap(g => g.l); SG = G } return G });
const sPic = (s, big) => `<span class="sg ${big ? 'big' : ''}"><img src="${some(s.i)}" alt="Road sign"></span>`;
// Wrong answers come from the same group, so they look like the right one.
const sNear = (s, n = 3) => pick(SG[s.g].l.filter(x => x != s), n);
const signName = s => { const o = [s, ...sNear(s)]; return choice({ tag: 'Road sign', q: 'What is this sign called?', body: sPic(s, 1), o: o.map(x => x.t), a: 0, why: s.m }) };
const signMean = s => { const o = [s, ...sNear(s)]; return choice({ tag: 'Road sign', q: 'What does this sign tell you?', body: sPic(s, 1), o: o.map(x => x.m), a: 0, why: `It is called "${s.t}".` }) };
const signFind = (s, by = 't') => { const o = [s, ...sNear(s)]; return choice({ tag: 'Find the sign', q: by == 't' ? s.t : s.m, o: o.map(x => x.t), pics: o.map(x => some(x.i)), a: 0, two: 1, why: ok => by == 't' ? s.m : ok ? `It is called "${s.t}".` : '' }) };
const signAsk = s => some([signName, signMean, signFind, x => signFind(x, 'm')])(s);
const signShow = l => ui => { ui.html(`<span class="tag">New</span><h2>Look at these signs</h2><div class="opts">${l.map(s => `<div class="word">${sPic(s)}<span><b>${esc(s.t)}</b><br>${esc(s.m)}</span></div>`).join('')}</div>`); ui.info() };
const signPairs = (l, by) => match(l, { a: s => sPic(s), b: s => esc(s[by]), say() { }, q: by == 't' ? 'Match the sign and its name' : 'Match the sign and its meaning', on: h => { const k = 'sg.' + by, m = LS.get(k) || []; if (!m.includes(h)) LS.set(k, [...m, h]) } });
// How long until a card comes back, for each of the four buttons.
const inDays = n => n < 31 ? plural(n, 'day') : n < 365 ? plural(Math.round(n / 30), 'month') : plural(+(n / 365).toFixed(1), 'year');
const flash = s => ui => {
  const key = 's:' + s.h, c = S.srs[key], ago = c ? Math.max(0, dnum() - dnum(new Date(c[3]))) : 0; let open = false;
  const grade = g => { if (!open) return; open = false; rate(key, g); ui.count(g > 1); if (g == 1) L.q.push(flash(s)); sfx(g > 1 ? 'tap' : 'bad'); ui.next() };
  const turn = () => { if (open) return; open = true; sfx('tap'); $('.fback', ui.el).hidden = false; $('.fcard', ui.el).classList.add('on'); rise([$('.fback', ui.el)], 0, 10);
    ui.foot([]); $('.foot>div').innerHTML = `<div class="grades">${['Again', 'Hard', 'Good', 'Easy'].map((t, i) => `<button class="btn g${i + 1}" data-g="${i + 1}">${t}<small>${i ? inDays(Math.max(1, Math.round(FS.step(c?.[0], c?.[1], ago, i + 1)[0]))) : 'soon'}</small></button>`).join('')}</div>`; $$('[data-g]').forEach(b => b.onclick = () => grade(+b.dataset.g)); $('.g3').focus({ preventScroll: true }) };
  ui.html(`<span class="tag">Flashcard</span><h2>What does this sign mean?</h2><button class="fcard" aria-label="Turn the card">${sPic(s, 1)}</button><div class="fback" role="status" hidden><h2>${esc(s.t)}</h2><p>${esc(s.m)}</p></div>`);
  $('.fcard', ui.el).onclick = turn; ui.foot([{ t: 'Show the answer', fn: turn }]); $('#lb0').focus({ preventScroll: true });
  const kd = e => { if (open && e.key >= '1' && e.key <= '4') grade(+e.key) }; addEventListener('keydown', kd); return () => removeEventListener('keydown', kd);
};
const chunk = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));
function signsPage(m) {
  m.className = 'signs'; const a = hashArg();
  const draw = G => {
    const g = G[a], l = g ? g.l : G.all, has = s => S.srs['s:' + s.h], t = dnum(), known = x => x.filter(has).length, due = l.filter(s => has(s)?.[2] <= t), fresh = l.filter(s => !has(s)), left = by => { const d = LS.get('sg.' + by) || []; return l.filter(s => !d.includes(s.h)) };
    const row = (id, ic, a, b) => `<button class="tile rowt" id="${id}"><i class="ic">${ic}</i><span class="grow"><b>${a}</b><span>${b}</span></span>${I.fwd}</button>`, of = by => `${l.length - left(by).length} of ${l.length} done`;
    m.innerHTML = head(g ? g.t : 'Road signs', g ? 'signs' : 'practice') + `<section class="box sgp"><b>${known(l)} of ${plural(l.length, 'sign')} learned</b><div class="bar"><i style="transform:scaleX(${known(l) / l.length})"></i></div><p class="note">${g ? esc(g.d) : 'All the signs from your driving notes: the real picture, the name and what it tells you.'}</p></section>
    <section class="tiles">${row('s1', I.book, 'Learn', fresh.length ? `Next ${Math.min(6, fresh.length)} new signs, step by step` : 'You have seen them all. Do six again')}${row('s2', I.cards, 'Flashcards', `${due.length} to repeat today, ${fresh.length} new`)}${row('s3', I.match, 'Match sign and name', of('t'))}${row('s4', I.match, 'Match sign and meaning', of('m'))}${row('s5', I.flag, 'Test', `${Math.min(20, l.length)} mixed questions`)}</section>` +
      (g ? `<h2 class="gap">All signs in this group</h2><div class="sgrid">${l.map(s => `<button class="tile" data-h="${s.h}">${sPic(s)}<b>${esc(s.t)}</b></button>`).join('')}</div>` : `<h2 class="gap">Groups</h2><div class="tiles">${G.map((x, i) => `<a class="tile rowt" href="#signs=${i}">${sPic(x.l[0])}<span class="grow"><b>${esc(x.t)}</b><span>${known(x.l)} of ${x.l.length} learned</span></span>${I.fwd}</a>`).join('')}</div>`);
    const go = (id, title, steps, end) => { $('#' + id).onclick = e => play({ k: 'signs', title, steps: steps(), from: e.currentTarget, onEnd() { const d = S.days[day()] ||= { xp: 0 }; d.sg = (d.sg || 0) + 1; d.l = (d.l || 0) + 1; return end?.() || '' } }) };
    go('s1', 'Learn', () => { const n = fresh.length ? fresh.slice(0, 6) : pick(l, 6); return [...chunk(n, 3).flatMap(c => [signShow(c), ...shuffle(c).map(s => card('s:' + s.h, signName(s)))]), ...shuffle(n).map(s => signFind(s, 'm')), signPairs(n.slice(0, 5), 't')] });
    go('s2', 'Flashcards', () => { const q = [...due, ...fresh].slice(0, 20); return (q.length ? q : pick(l, 20)).map(flash) }, () => 'Each card comes back on the day that its button showed.');
    // All signs, six rounds at a time. The ones you did not match yet come first.
    for (const [id, by, n] of [['s3', 't', 5], ['s4', 'm', 4]]) { let t0; go(id, 'Match', () => { let q = left(by); if (!q.length) { const d = LS.get('sg.' + by), hs = l.map(s => s.h); LS.set('sg.' + by, d.filter(h => !hs.includes(h))); q = l } t0 = Date.now(); q = shuffle(q).slice(0, n * 6); if (q.length % n == 1) q.push(...pick(l.filter(s => !q.includes(s)), n - 1)); return chunk(q, n).map(c => signPairs(c, by)) }, () => { const s = Math.round((Date.now() - t0) / 1000), r = left(by).length; return `Your time: ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}. ${r ? `${plural(r, 'sign')} still to match.` : 'You matched every sign here.'}` }) }
    go('s5', 'Test', () => pick(l, 20).map(s => card('s:' + s.h, signAsk(s), { only: 1 })), () => `You had ${L.right} of ${L.all} right.`);
    $$('[data-h]', m).forEach(b => b.onclick = () => { const s = SIGN[b.dataset.h]; sheet(`<div class="signs"><span class="sg big">${s.i.map(i => `<img src="${i}" alt="Road sign">`).join('')}</span><h2>${esc(s.t)}</h2><p>${esc(s.m)}</p></div>`) });
  };
  SG.length ? draw(SG) : load(m, signs(), draw);
}
