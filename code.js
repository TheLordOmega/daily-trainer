// C++ lessons: read the book, answer, write code, compile and test it here.
const CPP = {
  got: 0, total: 61.2e6, subs: new Set(),
  async load() {
    return this.bins ||= (async () => {
      const get = async (n, t) => {
        const r = await fetch('engine/' + n); if (!r.ok) throw Error(n + ' ' + r.status); const rd = r.body.getReader(), ps = [];
        for (; ;) { const { done, value } = await rd.read(); if (done) break; ps.push(value); this.got += value.length; this.subs.forEach(f => f()) }
        const b = new Blob(ps); return t ? JSON.parse(await b.text()) : b.arrayBuffer();
      };
      const [clang, lld, memfs, sysroot] = await Promise.all([get('clang.wasm'), get('lld.wasm'), get('memfs.wasm'), get('sysroot.json', 1)]); return { clang, lld, memfs, sysroot };
    })().catch(e => { this.bins = null; this.got = 0; throw e });
  },
  boot() {
    return this.up ||= this.load().then(bins => new Promise((ok, no) => {
      const w = this.w = new Worker('engine/cpp-worker.js'); w.onerror = e => no(Error(e.message)); w.onmessage = ({ data }) => data.ready ? ok() : no(Error(data.fail)); w.postMessage({ bins });
    })).catch(e => { this.up = null; throw e });
  },
  async run(code, inputs) {
    await this.boot(); if (this.busy) return null; this.busy = true;
    return new Promise(ok => {
      let t; const fin = r => { clearTimeout(t); this.busy = false; ok(r) };
      const arm = (ms, r) => { clearTimeout(t); t = setTimeout(() => { this.w.terminate(); this.up = null; this.boot().catch(() => { }); fin(r) }, ms) };
      arm(60000, { error: 'The compiler took too long. Press Run again.' });
      this.w.onmessage = ({ data }) => data.started != null ? arm(6000, { runs: Array(data.started + 1).fill({}).map((_, i) => i < data.started ? { skip: 1 } : { loop: 1 }) }) : fin(data);
      this.w.postMessage({ code, inputs });
    });
  },
};
const dec = s => { try { return decodeURIComponent(escape(s)) } catch { return s } };
const tidy = s => dec(s || '').replace(/\r/g, '').split('\n').map(l => l.trimEnd()).join('\n').trim();
const noComments = s => s.replace(/\/\/.*|\/\*[^]*?\*\/|"(?:\\.|[^"\\])*"/g, ' ');
// Clang's words, said simply. The line number is always shown.
const EXPLAIN = [[/expected ';'/, 'A ; is missing at the end of this line.'], [/use of undeclared identifier '(.+?)'/, "C++ does not know the name '$1'. Check the spelling, or declare it first."], [/expected '}'/, 'A closing } is missing.'], [/extraneous closing brace/, 'There is one } too many.'], [/expected '\)'/, 'A closing ) is missing.'], [/no matching function for call to '(.+?)'/, "The call to '$1' does not match its parameters. Check how many there are, and their types."], [/non-void function does not return/, 'This function must return a value.'], [/expected expression/, 'Something is missing here, or there is an extra sign.'], [/redefinition of '(.+?)'/, "'$1' is declared twice."], [/private member/, 'That member is private. Use a public function.'], [/cannot use '(throw|try)'/, 'try and throw do not work in this page. Use your own compiler for them.']];
function errors(t) {
  const L = t.split('\n').filter(l => /error:/.test(l)).slice(0, 3);
  if (!L.length) return /undefined symbol: (.+)/.test(t) ? `<p>You use <code>${esc(t.match(/undefined symbol: (.+)/)[1])}</code> but it has no body. Write the function.</p>` : `<pre>${esc(t.slice(0, 800))}</pre>`;
  return L.map(l => { const m = l.match(/^line:(\d+):\d+: (?:fatal )?error: (.+)/); if (!m) return `<p>${esc(l)}</p>`; const x = EXPLAIN.find(([r]) => r.test(m[2])); return `<div class="test no"><b>Line ${m[1]}</b>${x ? `<p>${esc(m[2].match(x[0])[0].replace(x[0], x[1]))}</p>` : ''}<p class="note mono">${esc(m[2])}</p></div>` }).join('');
}
// Tab and Enter work as in a real editor.
const keys = (ed, run) => { ed.onkeydown = e => {
  if (e.key == 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run() }
  else if (e.key == 'Tab' && !e.shiftKey && !ed.dataset.esc) { e.preventDefault(); ed.setRangeText('    ', ed.selectionStart, ed.selectionEnd, 'end'); ed.oninput?.() }
  else if (e.key == 'Enter') { e.preventDefault(); const l = ed.value.slice(0, ed.selectionStart).split('\n').at(-1), p = l.match(/^ */)[0] + (/\{\s*$/.test(l) ? '    ' : ''); ed.setRangeText('\n' + p, ed.selectionStart, ed.selectionEnd, 'end'); ed.oninput?.() }
  ed.dataset.esc = e.key == 'Escape' ? 1 : '';
} };
const taskStep = (n, ti, t, test) => ui => {
  const key = `code.${n}.${ti}`; let tries = 0, helped = false, passed = false;
  ui.html(`<div class="cols"><div><span class="tag">${test ? `Question, ${t.marks} marks` : 'Write the program'}</span><h2>${esc(t.t)}</h2><p>${esc(t.ask)}</p><h3>It should look like this</h3><pre>${esc(t.show)}</pre><div class="row"><button class="btn ghost small" id="ht">Hint</button><button class="btn ghost small" id="so">Show solution</button><button class="btn ghost small" id="rs">Reset code</button></div><div id="hx"></div></div><div><textarea class="ed" id="ed" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your C++ code"></textarea><div id="rx" role="status"></div></div></div>`, true);
  const ed = $('#ed'), rx = $('#rx'); ed.value = LS.get(key) ?? t.start;
  ed.oninput = () => LS.set(key, ed.value);
  keys(ed, () => go());
  $('#ht').onclick = () => { $('#hx').innerHTML = `<div class="box"><h3>Hint</h3><p class="ans">${esc(t.hint)}</p></div>` };
  $('#so').onclick = () => { helped = true; $('#hx').innerHTML = `<div class="box"><h3>Solution</h3><p class="note">Read it, close it, then write it yourself.</p><pre style="margin-top:10px">${esc(t.sol)}</pre></div>`; foot() };
  $('#rs').onclick = () => { ed.dataset.old = ed.value; ed.value = t.start; ed.oninput(); rx.innerHTML = '<button class="link" id="un">Undo reset</button>'; $('#un').onclick = () => { ed.value = ed.dataset.old; ed.oninput(); rx.innerHTML = '' } };
  const foot = () => ui.foot([...(helped || tries > 2 ? [{ t: 'Skip', ghost: 1, fn: () => { ui.count(false); ui.next() } }] : []), { t: 'Run and test', fn: go }], matchMedia('(hover:hover)').matches ? '<span class="note">Ctrl + Enter also runs it. Press Esc then Tab to leave the editor.</span>' : '');
  const go = async () => {
    if (passed) return; const bad = t.ban?.find(w => new RegExp(`\\b${w}\\b`).test(noComments(ed.value))); if (bad) return ui.foot([{ t: 'Run and test', fn: go }], `<b>No loops today</b>Your code uses ${esc(bad)}. Use recursion.`, 'bad');
    ui.foot([{ t: 'Running…', off: 1 }], prog()); const f = () => { const m = $('.foot .msg'); if (m && ui.live()) m.innerHTML = prog() }; CPP.subs.add(f);
    const r = await CPP.run(ed.value, t.tests.map(x => x[0])).catch(e => ({ error: 'The compiler could not load. Check your internet and try again. (' + e.message + ')' })); CPP.subs.delete(f);
    if (!ui.live() || !r) return; tries++;
    if (r.error) { rx.innerHTML = `<h3 style="margin-bottom:8px">It does not compile yet</h3>${errors(r.error)}`; foot(); $('.foot').classList.add('bad'); sfx('bad'); shake(ed); return }
    const R = t.tests.map(([i, o], j) => { const x = r.runs[j] || { skip: 1 }; return { i, o, x, ok: !x.crash && !x.loop && !x.skip && tidy(x.out) == tidy(o) } }), ok = R.every(x => x.ok), n = R.filter(x => x.ok).length;
    rx.innerHTML = `<h3 style="margin-bottom:8px">${n} of ${R.length} tests pass</h3><div class="opts">${R.map((x, j) => `<div class="test ${x.ok ? 'ok' : x.x.skip ? '' : 'no'}"><b>Test ${j + 1}: ${x.ok ? 'correct' : x.x.loop ? 'never stops' : x.x.skip ? 'did not run' : 'not yet'}</b>${x.x.skip ? '' : `<dl>${x.i ? `<dt>Input</dt><dd>${esc(x.i)}</dd>` : ''}${x.ok ? '' : `<dt>Expected</dt><dd>${esc(x.o) || '(nothing)'}</dd>`}<dt>You print</dt><dd>${x.x.loop ? 'No answer after 6 seconds. Look for a loop that never ends.' : (esc(dec(x.x.out)) || '(nothing)') + (x.x.crash ? `\nThe program stopped early: ${esc(x.x.crash)}` : '')}</dd></dl>`}</div>`).join('')}</div>`;
    if (ok) { passed = true; ui.done(!helped, helped ? 'All tests pass. Try it again tomorrow without the solution.' : 'All tests pass.', { again: false }) } else { foot(); $('.foot').classList.add('bad'); sfx('bad'); rise($$('.test', rx)) }
  };
  foot(); if (matchMedia('(min-width:900px)').matches) ed.focus({ preventScroll: true });
};
const prog = () => CPP.got < CPP.total * .98 ? `<b>Loading the compiler</b>${(CPP.got / 1e6).toFixed(0)} of ${(CPP.total / 1e6).toFixed(0)} MB. This is slow only the first time.` : '<b>Compiling…</b>';
// Light colours for C++ code. Reads the text once, so a word inside a string stays a string.
const paint = c => c.replace(/(\/\/.*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|<\w+>)|\b(int|double|char|bool|void|string|struct|class|public|private|const|virtual|override|new|delete|return|if|else|for|while|do|switch|case|default|break|continue|using|namespace|true|false|nullptr|static_cast)\b|\b(\d+(?:\.\d+)?)\b|(#\w+)|([<>&])/g, (m, a, b, k, n, h) => { const e = esc(m); return a ? `<i class="c">${e}</i>` : b ? `<i class="s">${e}</i>` : k ? `<i class="k">${e}</i>` : n ? `<i class="n">${e}</i>` : h ? `<i class="h">${e}</i>` : e });
const codeBox = c => `<pre class="src-code">${paint(c)}</pre>`;
const bookArt = p => `<svg class="bk" viewBox="0 0 80 96" aria-hidden="true"><rect x="6" y="4" width="66" height="88" rx="7" fill="var(--lip)"/><rect x="12" y="4" width="60" height="82" rx="6" fill="var(--c)"/><rect x="20" y="16" width="42" height="6" rx="3" fill="#fff" opacity=".9"/><rect x="20" y="28" width="28" height="5" rx="2.500" fill="#fff" opacity=".6"/><rect x="20" y="70" width="42" height="6" rx="3" fill="#fff" opacity=".3"/><rect x="20" y="70" width="${42 * p}" height="6" rx="3" fill="#fff"/></svg>`;
// One idea at a time. First you guess the output, then you see it.
const learnCard = (c, i, X) => ui => {
  ui.html(`<span class="tag">Idea ${i + 1} of ${X.cards.length}</span><h2>${esc(c.h)}</h2><p>${esc(c.p)}</p>${c.c ? codeBox(c.c) + (c.i ? `<p class="note">The user types: <code>${esc(c.i)}</code></p>` : '') + '<div class="screen" hidden><small>On the screen</small><pre></pre></div>' : ''}`);
  if (!c.c) return ui.info();
  const full = /int main/.test(c.c) ? c.c : `#include <iostream>\n#include <iomanip>\n#include <string>\nusing namespace std;\n\nint main() {\n${c.c.split('\n').map(l => l && '    ' + l).join('\n')}\n    return 0;\n}\n`;
  let id; ui.foot([{ t: 'What does it print? Show me', fn: () => {
    const s = $('.screen', ui.el), p = $('pre', s); s.hidden = false; rise([s], 0, 10); sfx('tap'); let n = 0; const go = () => { p.textContent = c.o.slice(0, n += Math.max(1, Math.ceil(c.o.length / 24))); if (n >= c.o.length) clearInterval(id) }; if (calm()) p.textContent = c.o; else id = setInterval(go, 28);
    ui.foot([{ t: 'Change it and run it', ghost: 1, fn: () => editorSheet(full, c.i) }, { t: 'I understand', fn: () => ui.next() }]); s.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  } }]); return () => clearInterval(id);
};
// The editor, in a sheet over whatever is open.
function editorSheet(code, input = '') {
  CPP.boot().catch(() => { }); const own = code != null, H0 = '#include <iostream>\n#include <string>\nusing namespace std;\n\n';
  const d = sheet(`<div class="code edsh"><h2>Editor</h2><textarea class="ed" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your C++ code"></textarea><label class="note">What the user types<input class="txt mono" value="${esc(input)}" autocomplete="off" autocapitalize="off"></label><button class="btn wide">Run</button><div class="out" role="status"></div></div>`, () => CPP.subs.delete(f)), ed = $('.ed', d), out = $('.out', d), bt = $('.btn', d);
  ed.value = own ? code : LS.get('sand') || H0 + 'int main() {\n    cout << "Hello" << endl;\n    return 0;\n}\n'; keys(ed, () => bt.click()); ed.oninput = () => { if (!own) LS.set('sand', ed.value) };
  const f = () => { if (bt.disabled) out.innerHTML = prog() }; CPP.subs.add(f);
  bt.onclick = async () => { bt.disabled = true; out.innerHTML = prog(); const r = await CPP.run(ed.value, [$('input', d).value]).catch(e => ({ error: e.message })); bt.disabled = false; if (!r) return; const x = r.runs?.[0] || {}; out.innerHTML = r.error ? errors(r.error) : `<div class="screen"><small>On the screen</small><pre>${x.loop ? 'It never stops. Look for a loop that never ends.' : esc(dec(x.out)) || '(nothing)'}${x.crash ? '\nThe program stopped early: ' + esc(x.crash) : ''}</pre></div>`; rise([...out.children]); sfx(r.error ? 'bad' : 'ok'); out.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) };
}
const quizStep = q => choice({ tag: 'Quick question', q: q.q, body: q.c ? codeBox(q.c) : '', o: q.o, a: q.a, why: q.w });
function codeLesson(n) {
  const d = CODE[n - 1]; CPP.boot().catch(() => { });
  const tasks = d.tasks.map((t, i) => taskStep(n, i, t, d.test));
  if (d.test) return [
    ui => { ui.html(`<span class="tag">Day ${n}</span><h1>${esc(d.t)}</h1><p>This is a test in the style of the Schols paper. Close the book. You have ${d.test} minutes.</p><div class="opts">${d.tasks.map(t => `<div class="box"><b>${esc(t.t)}</b>, ${t.marks} marks</div>`).join('')}${(d.explain || []).map(t => `<div class="box"><b>Explain in words</b>, ${t.marks} marks</div>`).join('')}</div>`); ui.info('Start the clock'); return () => { LS.set('clock', Date.now() + d.test * 6e4) } },
    ...tasks.map(s => ui => { const c = s(ui), e = LS.get('clock'), h = document.createElement('p'); h.className = 'note'; h.style.fontWeight = 900; ui.el.prepend(h); const tick = () => { const m = Math.ceil((e - Date.now()) / 6e4); h.textContent = m > 0 ? `${plural(m, 'minute')} left` : 'Time is over. Finish anyway, and note where you were.' }; tick(); const id = setInterval(tick, 10000); return () => { clearInterval(id); c?.() } }),
    ...(d.explain || []).map(x => explainStep(x)),
  ];
  const X = LEARN.code[n], pg = pageCount(d), rng = d.pages.map(([a, b]) => `${a} to ${b}`).join(' and '), pr = d.pages.map(([a, b]) => `${a - 50} to ${b - 50}`).join(' and ');
  return [
    ui => {
      const P = pagesOf(d), got = P.filter(p => S.read[p]).length;
      ui.html(`<span class="tag">Day ${n}, chapter ${esc(d.ch)}</span><h1>${esc(d.t)}</h1><div class="pages">${bookArt(got / pg)}<div><b>${got ? `${got} of ${pg} pages read` : plural(pg, 'page') + ' to read'}</b><p>PDF pages ${rng}</p><p class="note">Printed page numbers ${pr}</p></div></div><h3>Look for these things</h3><div class="opts">${d.look.map((x, i) => `<div class="box num"><b>${i + 1}</b><span>${esc(x)}</span></div>`).join('')}</div>`);
      ui.foot([{ t: 'I read it on paper', ghost: 1, fn: () => { P.forEach(p => { S.read[p] ||= day() }); save(); ui.next() } }, { t: got == pg ? 'Continue' : got ? 'Go on reading' : 'Read here', fn: () => got == pg ? ui.next() : openBook({ pages: P, title: d.t, look: d.look, done: () => { if (ui.live()) show() } }) }]);
    },
    ...X.cards.map((c, i) => learnCard(c, i, X)),
    ui => { ui.html(`<span class="tag">Be careful</span><h2>A mistake that many people make</h2><div class="box warn"><p>${esc(X.slip)}</p></div><h3>Now type it yourself</h3><p>${esc(d.type)}</p>${sources([[`Malik, C++ Programming, chapter ${d.ch}, PDF pages ${rng}`], ...X.src])}`); ui.foot([{ t: 'Open the editor', ghost: 1, fn: () => editorSheet() }, { t: 'Continue', fn: () => ui.next() }]) },
    ...d.quiz.map(quizStep),
    ...tasks,
    ui => { ui.html(`<span class="tag">Practise with the book</span><h2>Do exercises ${esc(d.book.ex)}</h2><p>They are on PDF page ${d.book.p} (printed page ${d.book.p - 50}). Write your answers on paper, as in the exam.</p>${d.book.ans ? `<p>The answers start on PDF page ${d.book.ans}. Look only when you finish.</p>` : ''}${sources([['Exercism: free C++ exercises with tests', 'https://exercism.org/tracks/cpp']], 'Want more?')}`); ui.foot([{ t: 'Open the page', ghost: 1, fn: () => openBook({ at: d.book.p, title: 'Exercises' }) }, { t: 'Finish', fn: () => ui.next() }]) },
  ];
}
const explainStep = x => ui => {
  ui.html(`<span class="tag">Explain, ${x.marks} marks</span><h2>${esc(x.q)}</h2><textarea class="txt" id="ex" rows="6" aria-label="Your answer"></textarea><div id="ea"></div>`);
  ui.foot([{ t: 'Show the model answer', fn: () => { if (!$('#ex').value.trim()) return $('#ex').focus(); $('#ea').innerHTML = `<div class="box"><h3>Model answer</h3><p>${esc(x.a)}</p></div>`; ui.foot([{ t: 'I missed something', ghost: 1, fn: () => { ui.count(false); ui.next() } }, { t: 'Mine says the same', fn: () => { ui.count(true); ui.next() } }], '<b>Mark yourself</b>Be strict.') } }]);
};
