// C++ lessons of the course: ideas you run, questions about code, exercises with tests, book chapters.
const HEADS = ['iostream', 'iomanip', 'string', 'vector', 'map', 'set', 'unordered_map', 'unordered_set', 'queue', 'stack', 'deque', 'list', 'forward_list', 'algorithm', 'numeric', 'memory', 'fstream', 'sstream', 'cmath', 'cctype', 'climits', 'functional', 'utility', 'array', 'bitset'];
// Short code gets the lines around it. Only the headers that it needs are shown.
const NEED = [['iomanip', /setw|setprecision|setfill|fixed|\bhex\b|\boct\b/], ['string', /\bstring\b|stoi|to_string/], ['vector', /\bvector\b/], ['map', /\bmap\b/], ['set', /\bset\b/], ['unordered_map', /unordered_map/], ['unordered_set', /unordered_set/], ['queue', /queue/], ['stack', /\bstack\b/], ['deque', /\bdeque\b/], ['list', /\blist\b/], ['algorithm', /\b(sort|swap|min|max|find|reverse|count|unique|lower_bound|upper_bound|binary_search|fill|max_element|min_element|next_permutation|gcd|remove_if|count_if|transform|all_of|any_of)\s*\(/], ['numeric', /accumulate|\bgcd\b|iota/], ['memory', /_ptr\b|make_unique|make_shared/], ['fstream', /fstream/], ['sstream', /stringstream/], ['cmath', /\b(sqrt|pow|abs|round|floor|ceil|fabs)\s*\(/], ['cctype', /\b(toupper|tolower|isdigit|isalpha|isupper|islower|isspace)\b/], ['functional', /\bfunction</], ['array', /\barray</], ['bitset', /\bbitset</], ['stdexcept', /runtime_error|out_of_range|invalid_argument|\bexception\b/], ['utility', /\bpair</]];
const fullCpp = c => { const h = '#include <iostream>\n' + NEED.filter(([, r]) => r.test(c)).map(([n]) => `#include <${n}>\n`).join('') + 'using namespace std;\n\n'; return h + (/int main\(/.test(c) ? c : `int main() {\n${c.split('\n').map(l => l && '    ' + l).join('\n')}\n}`) + '\n' };
const shown = s => s.replace(/\n$/, '') || '(nothing)';
const inNote = v => v.in ? `<p class="note">The user types: <code>${esc(v.in)}</code></p>` : '';

// First you guess, then the program runs.
const ideaStep = (c, i, n) => ui => {
  ui.html(`<span class="tag">Idea ${i + 1} of ${n}</span><h2>${esc(c.t)}</h2><p>${esc(c.p)}</p>${codeBox(c.c)}${c.i ? inNote({ in: c.i }) : ''}<label class="note">What does it print? Your guess<textarea class="txt mono" id="gs" rows="2" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea></label><div class="screen" hidden><small>On the screen</small><pre></pre></div>`);
  const go = () => {
    const v = $('#gs').value, sc = $('.screen', ui.el); $('pre', sc).textContent = shown(c.o); sc.hidden = false; rise([sc], 0, 10); $('#gs').disabled = true; const ok = tidy(v) == tidy(c.o);
    if (v.trim()) { ui.count(ok); sfx(ok ? 'ok' : 'bad') } else sfx('tap');
    ui.foot([...(/\b(throw|try)\b/.test(c.c) ? [] : [{ t: 'Change it and run it', ghost: 1, fn: () => editorSheet(fullCpp(c.c), c.i || '') }]), { t: 'Continue', fn: () => ui.next() }], v.trim() ? `<b>${ok ? 'Exactly' : 'Compare the two'}</b>` : '', v.trim() ? ok ? 'good' : 'bad' : ''); sc.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }; ui.foot([{ t: 'Run it', fn: go }]);
};
// ---- one question about a piece of code, in five forms
const outChoice = v => choice({ tag: 'Read the code', q: 'What does it print?', body: codeBox(v.c) + inNote(v), o: [v.out, ...v.o].map(shown), a: 0, why: v.w });
const outType = v => ui => {
  ui.html(`<span class="tag">Read the code</span><h2>Type what it prints</h2>${codeBox(v.c)}${inNote(v)}<textarea class="txt mono" id="ot" rows="${Math.min(5, shown(v.out).split('\n').length + 1)}" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="What it prints"></textarea>`);
  const go = () => { const a = $('#ot').value; if (!a.trim()) return $('#ot').focus(); const n = s => tidy(s).replace(/[ \t]+/g, ' '), ok = n(a) == n(v.out); $('#ot').disabled = true; ui.done(ok, `${ok ? '' : `It prints:<pre class="ans1">${esc(shown(v.out))}</pre>`}${esc(v.w)}`) };
  ui.foot([{ t: 'Check', fn: go }]); $('#ot').onkeydown = e => { if (e.key == 'Enter' && (e.ctrlKey || !shown(v.out).includes('\n'))) { e.preventDefault(); e.stopPropagation(); go() } }; if (matchMedia('(min-width:900px)').matches) $('#ot').focus({ preventScroll: true });
};
const gapStep = v => ui => {
  const [a, b, ...o] = v.gap, ord = shuffle(o); let pick_ = null; const code = m => `<pre class="src-code">${paint(a)}<span class="gp ${m ? 'on' : ''}">${m ? esc(m) : '?'}</span>${paint(b)}</pre>`;
  ui.html(`<span class="tag">Fill the gap</span><h2>What is missing?</h2><p>The program must print <code>${esc(shown(v.out).replace(/\n/g, ' ↵ '))}</code></p><div id="gc">${code()}</div><div class="bank mono">${ord.map((x, i) => `<button class="opt" data-i="${i}" aria-pressed="false">${esc(x)}</button>`).join('')}</div>`);
  const bs = $$('.bank .opt', ui.el); bs.forEach((x, i) => x.onclick = () => { sfx('tap'); pick_ = i; $('#gc').innerHTML = code(ord[i]); bs.forEach(y => y.setAttribute('aria-pressed', y == x)); $('#lb0').disabled = false });
  ui.foot([{ t: 'Check', off: 1, fn: () => { const ok = ord[pick_] == o[0]; bs.forEach((x, i) => { x.disabled = true; if (ord[i] == o[0]) x.classList.add('right'); else if (i == pick_) x.classList.add('wrong') }); $('#gc').innerHTML = code(o[0]); ui.done(ok, `${ok ? '' : `The right part is <code>${esc(o[0])}</code>. `}${esc(v.w)}`) } }]);
};
const bugStep = v => ui => {
  const [c, at, fix, out] = v.bug, ls = c.split('\n'); let sel = null;
  ui.html(`<span class="tag">Find the bug</span><h2>Tap the wrong line</h2><p>It should print <code>${esc(shown(v.out).replace(/\n/g, ' ↵ '))}</code>, but it prints <code>${esc(shown(out).replace(/\n/g, ' ↵ '))}</code></p><div class="src-code lines">${ls.map((l, i) => l.trim() ? `<button data-i="${i}" aria-pressed="false">${paint(l)}</button>` : '<div>&nbsp;</div>').join('')}</div>`);
  const bs = $$('.lines button', ui.el); bs.forEach(b => b.onclick = () => { sfx('tap'); sel = +b.dataset.i; bs.forEach(x => x.setAttribute('aria-pressed', x == b)); $('#lb0').disabled = false });
  ui.foot([{ t: 'Check', off: 1, fn: () => { const ok = sel == at; bs.forEach(b => { b.disabled = true; if (+b.dataset.i == at) { b.classList.add('right'); b.innerHTML = paint(ls[at].match(/^ */)[0] + fix.trim()) } else if (+b.dataset.i == sel) b.classList.add('wrong') }); ui.done(ok, `The right line is <code>${esc(fix.trim())}</code>. ${esc(v.w)}`) } }]);
};
const orderStep = v => ui => {
  const ls = v.c.split('\n').filter(x => x.trim()), mix = shuffle(ls.map((_, i) => i)), put = []; if (mix.every((x, i) => x == i)) mix.reverse();
  ui.html(`<span class="tag">Build the program</span><h2>Put the lines in order</h2><p>It must print <code>${esc(shown(v.out).replace(/\n/g, ' ↵ '))}</code></p><div class="ol src-code" id="ol"></div><div class="ob" id="ob"></div>`);
  const draw = () => { $('#ol').innerHTML = put.length ? put.map((i, j) => `<button data-j="${j}">${paint(ls[i])}</button>`).join('') : '<p>Tap a line below. Tap it here to take it out again.</p>'; $('#ob').innerHTML = mix.map(i => `<button class="opt mono ${put.includes(i) ? 'used' : ''}" data-i="${i}" ${put.includes(i) ? 'disabled' : ''}>${esc(ls[i].trim())}</button>`).join(''); $$('#ol button').forEach(b => b.onclick = () => { put.splice(+b.dataset.j, 1); draw() }); $$('#ob button').forEach(b => b.onclick = () => { sfx('tap'); put.push(+b.dataset.i); draw() }); $('#lb0').disabled = put.length < ls.length };
  ui.foot([{ t: 'Check', off: 1, fn: async () => {
    const mine = put.map(i => ls[i]), same_ = mine.join('\n') == ls.join('\n'); let ok = same_; $$('button', ui.el).forEach(b => { b.disabled = true });
    // Another order can be right too: the compiler decides.
    if (!ok) { ui.foot([{ t: 'Running…', off: 1 }], '<b>The compiler tries your order…</b>'); const r = await CPP.run(fullCpp(mine.join('\n')), [v.in || '']).catch(() => null); if (!ui.live()) return; const q = r?.runs?.[0]; ok = !!q && !q.crash && !q.loop && tidy(q.out) == tidy(v.out) }
    if (!ok) $('#ol').innerHTML = ls.map(l => `<div>${paint(l)}</div>`).join(''); ui.done(ok, `${ok ? (same_ ? '' : 'Your order is different, but it works. ') : 'This is the right order. '}${esc(v.w)}`);
  } }]); draw();
};
function codeItem(v, easy) {
  const n = v.c.split('\n').filter(x => x.trim()).length, f = [outChoice]; if (!easy && shown(v.out).length < 24) f.push(outType, outType); if (v.gap?.length > 3) f.push(gapStep, gapStep); if (!easy && v.bug) f.push(bugStep, bugStep); if (!easy && n > 2 && n < 9 && new Set(v.c.split('\n')).size == v.c.split('\n').length && !/int main/.test(v.c)) f.push(orderStep);
  return some(f)(v);
}
// ---- exercise with tests, from the free Exercism C++ track
const MAIN = '\nint main(){int k=0;std::cin>>k;auto&a=trn::all();if(k>=(int)a.size())return 0;a[k].f();std::cout.flush();if(!trn::bad_)std::cout<<"\\x1dP\\n";return 0;}\n';
const exProgram = (shim, sol, test) => shim.replace('//EXTRA', [...new Set((sol + test).match(/^#include <.*>/gm) || [])].join('\n')) + '\n#line 1\n' + sol + '\n#line 1 "test"\n' + test + MAIN;
const testNames = t => [...t.matchAll(/TEST_CASE\(\s*"((?:[^"\\]|\\.)*)"/g)].map(m => m[1].replace(/_/g, ' '));
const exStep = (slug, x, shim) => ui => {
  const key = 'ex.' + slug, names = testNames(x.test); let tries = 0, helped = false, passed = false; CPP.boot().catch(() => { });
  ui.html(`<div class="cols"><div><span class="tag">Exercise, ${plural(x.nt, 'test')}</span><h2>${esc(x.n)}</h2><div class="art small">${x.i}${x.m}</div><div class="row">${x.h ? '<button class="btn ghost small" id="ht">Hints</button>' : ''}<button class="btn ghost small" id="so">Show a solution</button><button class="btn ghost small" id="rs">Reset code</button></div><div id="hx"></div>${sources([[`Exercism, "${x.n}", MIT`, 'https://exercism.org/tracks/cpp/exercises/' + slug]], 'From')}</div><div><textarea class="ed tall" id="ed" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your C++ code"></textarea><div id="rx" role="status"></div></div></div>`, true); artLinks($('.art', ui.el));
  const ed = $('#ed'), rx = $('#rx'); ed.value = LS.get(key) ?? x.stub; ed.oninput = () => LS.set(key, ed.value); keys(ed, () => go());
  if ($('#ht')) $('#ht').onclick = () => { $('#hx').innerHTML = `<div class="box art small"><h3>Hints</h3>${x.h}</div>` };
  $('#so').onclick = () => { helped = true; $('#hx').innerHTML = `<div class="box"><h3>One solution</h3><p class="note">Read it, close it, then write it yourself.</p><div style="margin-top:10px">${codeBox(x.sol)}</div>${x.a ? `<div class="art small">${x.a}</div>` : ''}</div>`; foot() };
  $('#rs').onclick = () => { const old = ed.value; ed.value = x.stub; ed.oninput(); rx.innerHTML = '<button class="link" id="un">Undo reset</button>'; $('#un').onclick = () => { ed.value = old; ed.oninput(); rx.innerHTML = '' } };
  const foot = () => ui.foot([{ t: tries > 1 || helped ? 'Skip' : 'Later', ghost: 1, fn: () => { if (!(tries > 1 || helped)) { toast('Your code is saved.'); return leave() } ui.count(false); ui.next() } }, { t: 'Run the tests', fn: go }]);
  const go = async () => {
    if (passed) return; ui.foot([{ t: 'Running…', off: 1 }], prog()); const f = () => { const m = $('.foot .msg'); if (m && ui.live()) m.innerHTML = prog() }; CPP.subs.add(f);
    const r = await CPP.run(exProgram(shim, ed.value, x.test), Array.from({ length: x.nt }, (_, i) => String(i))).catch(e => ({ error: 'The compiler could not load. Check your internet and try again. (' + e.message + ')' })); CPP.subs.delete(f); if (!ui.live() || !r) return; tries++;
    if (r.error) { const own = r.error.split('\n').filter(l => /^line:\d+/.test(l)).join('\n'), t = r.error.match(/^test:\d+.*error: (.+)/m); rx.innerHTML = `<h3 style="margin-bottom:8px">It does not compile yet</h3>${/error:/.test(own) || !t ? errors(own && /error:/.test(own) ? own : r.error) : `<div class="test no"><b>The tests do not fit your code</b><p>Keep the names, the types and the number of parameters from the start code.</p><p class="note mono">${esc(t[1])}</p></div>`}`; foot(); $('.foot').classList.add('bad'); sfx('bad'); shake(ed); return }
    const R = Array.from({ length: x.nt }, (_, j) => { const q = r.runs[j] || { skip: 1 }, o = q.out || '', i = o.indexOf('\x1d'), kind = i < 0 ? '' : o[i + 1], [ex_, val] = i < 0 ? [] : o.slice(i + 2).trim().split('\x1f'); return { n: names[j] || 'Test ' + (j + 1), ok: kind == 'P' && !q.crash, q, ex_: kind == 'F' ? ex_ : kind == 'T' ? 'Your code throws: ' + ex_ : '', val, pre: i > 0 ? o.slice(0, i) : i < 0 ? o : '' } }), n = R.filter(a => a.ok).length, show = R.filter(a => !a.ok).slice(0, 4);
    rx.innerHTML = `<h3 style="margin-bottom:8px">${n} of ${x.nt} tests pass</h3><div class="tds">${R.map(a => `<i class="${a.ok ? 'ok' : a.q.skip ? '' : 'no'}" title="${esc(a.n)}"></i>`).join('')}</div><div class="opts">${show.map(a => `<div class="test ${a.q.skip ? '' : 'no'}"><b>${esc(a.n)}${a.q.loop ? ': never stops' : a.q.skip ? ': did not run' : ''}</b>${a.ex_ ? `<dl><dt>Must be true</dt><dd>${esc(dec(a.ex_))}</dd>${a.val ? `<dt>You have</dt><dd>${esc(dec(a.val))}</dd>` : ''}</dl>` : a.q.crash ? `<p>The program stopped early: ${esc(a.q.crash)}</p>` : ''}${a.pre.trim() ? `<dl><dt>You print</dt><dd>${esc(dec(a.pre))}</dd></dl>` : ''}</div>`).join('')}</div>`;
    if (n == x.nt) { passed = true; ui.done(!helped, helped ? 'All tests pass. Try it again in a few days without the solution.' : 'All tests pass.', { again: false }) } else { foot(); $('.foot').classList.add('bad'); sfx('bad'); rise($$('.test', rx)) }
  }; foot();
};
// A book chapter, one section for each step, with questions in between.
async function chapterSteps(bk, c, qs = [], sc) {
  const [d, lib] = await Promise.all([J(`lib/${bk}/${c}`), J('lib')]), B = lib.find(x => x.id == bk), n_ = x => x.replace(/<[^>]+>/g, ' ').split(/\s+/).length, cu = bk == 'mcf' ? /(?=<h3[ >])/ : /(?=<h1[ >])/, all = [...(d.h.search(cu) ? [] : ['']), ...d.h.split(cu)], hs = (sc ? sc.map(i => all[i]).filter(Boolean) : all).flatMap(x => n_(x) > 700 ? x.split(bk == 'ods' ? /(?=<h2[ >])/ : /(?=<h[23][ >])/) : [x]).filter(x => x.replace(/<[^>]+>/g, '').trim()), out = []; let q = 0;
  hs.forEach((h, i) => { out.push(ui => { ui.html(`<span class="tag">${esc(BKN[bk] || B.t)}, ${i + 1} of ${hs.length}</span>${i ? '' : `<h1>${esc(d.t)}</h1>`}<article class="art">${h}</article>${i == hs.length - 1 ? sources([[`${B.t}, ${B.a}, ${B.l}`, B.u]], 'From') : ''}`); artLinks($('.art', ui.el), bk); ui.info(i == hs.length - 1 ? 'I read it' : 'Next part') }); if (i % 2 && qs[q]) out.push(qs[q++]) }); return [...out, ...qs.slice(q, q + 3)];
}
async function codeSteps(l) {
  const u = l.u, D = await J('cpp/' + u.n), item = (n, i, easy) => { const v = some((n == u.n ? D : Dn[n]).q[i]); return card(`c:${n}.${i}`, codeItem(v, easy)) }, Dn = {}, all = D.q.map((_, i) => i);
  if (l.y == 'learn') return D.i.flatMap((c, i) => [ideaStep(c, i, D.i.length), ...(D.q[i] ? [item(u.n, i, true)] : [])]);
  if (l.y == 'drill') return [...shuffle(all), ...shuffle(all)].slice(0, 8).map(i => item(u.n, i));
  if (l.y == 'read') return chapterSteps(l.bk, l.c, pick(all, 3).map(i => item(u.n, i)), l.sc);
  if (l.y == 'ex') { const [x, sh] = await Promise.all([J('ex/' + l.ex), txt('shim.txt')]); return [exStep(l.ex, x, sh)] }
  if (l.y == 'test') { const back = [u.n - 1, u.n - 2, u.n - 4].filter(n => n >= 0); await Promise.all(back.map(async n => { Dn[n] = await J('cpp/' + n) })); return shuffle([...pick(all, 5).map(i => item(u.n, i)), ...back.map(n => item(n, Math.floor(Math.random() * Dn[n].q.length)))]) }
}
