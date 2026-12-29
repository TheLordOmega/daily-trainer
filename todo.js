// The to-do list on Today, and your own courses.
// What and when, from one line in English or French. The same reader as the Reminders widget.
const taskWhen = (() => {
const HOUR = 3600000;
const startOf = (ms, days = 0) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime(); };
const daysTo = (ms, now) => Math.round((startOf(ms) - startOf(now)) / (24 * HOUR));
const WEEK = [["sunday", "sun", "dimanche", "dim"], ["monday", "mon", "lundi", "lun"], ["tuesday", "tues", "tue", "mardi"], ["wednesday", "wed", "mercredi", "mer"], ["thursday", "thurs", "thu", "jeudi", "jeu"], ["friday", "fri", "vendredi", "ven"], ["saturday", "sat", "samedi", "sam"]];
const read = (text, now) => {
  let words = " " + text.trim() + " ", hour = null, minute = 0, days = null, weekday = false;
  const take = (pattern, use) => { const hit = words.match(pattern); if (hit && use(hit) !== false) { words = words.replace(hit[0], " "); return true; } return false; };
  let at = null;
  take(/\s(?:in|dans)\s+(\d{1,3})\s*(minutes?|mins?|m|hours?|heures?|hrs?|h|days?|jours?|d|j)(?=\s)/i, h => { const u = h[2][0].toLowerCase(); at = now + h[1] * (u === "m" ? 60000 : u === "h" ? HOUR : 24 * HOUR); });
  if (at === null) {
    take(/\s(?:at\s+|à\s+|a\s+)?(\d{1,2})[:h.](\d{2})\s?(am|pm)?(?=[\s,])/i, h => set(h[1], h[2], h[3])) || take(/\s(?:at\s+|à\s+)?(\d{1,2})\s?(am|pm|h)(?=[\s,])/i, h => set(h[1], 0, h[2])) || take(/\s(?:at|à)\s+(\d{1,2})(?=[\s,])/i, h => set(h[1], 0));
    take(/\s(?:tonight|ce soir)(?=[\s,])/i, () => { days = 0; hour ??= 20; }) || take(/\s(?:today|aujourd'hui)(?=[\s,])/i, () => { days = 0; }) || take(/\s(?:tomorrow|tmrw|demain)(?=[\s,])/i, () => { days = 1; })
      || take(/\s(?:on\s+|le\s+)?(\d{1,2})\/(\d{1,2})(?=[\s,])/i, h => { const y = new Date(now).getFullYear(), date = new Date(y, h[2] - 1, h[1]); if (date.getDate() !== +h[1] || h[2] > 12) return false; const n = daysTo(date.getTime(), now); days = n >= 0 ? n : daysTo(new Date(y + 1, h[2] - 1, h[1]).getTime(), now); })
      || WEEK.some((names, w) => take(new RegExp("\\s(?:on\\s+|next\\s+)?(?:" + names.join("|") + ")(?=[\\s,])", "i"), () => { days = (w - new Date(now).getDay() + 7) % 7; weekday = true; }));
    const on = n => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, hour ?? 9, minute).getTime(); };
    if (hour === null && days === null) at = new Date(now).setMinutes(60, 0, 0);
    else if (hour === null && days === 0) at = Math.max(on(0), new Date(now).setMinutes(60, 0, 0));
    else { at = on(days ?? 0); if (at <= now) at = days === null ? on(1) : weekday ? on(days + 7) : at; }
  }
  function set(h, m, half) { h = +h; if (/pm/i.test(half ?? "") && h < 12) h += 12; if (/am/i.test(half ?? "") && h === 12) h = 0; if (h > 23 || m > 59) return false; hour = h; minute = +m; }
  words = words.replace(/\s+/g, " ").replace(/^[\s,]+|[\s,]+$/g, "");
  return { words: words || text.trim(), at };
};

return read;
})();

const DAYW = 'sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:rs|rsday)?|fri(?:day)?|sat(?:urday)?|dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi';
const daysOn = (at, n) => { const d = new Date(at); d.setDate(d.getDate() + n); return d.getTime() }; // the same hour when the clocks change
function readTask(text, now = Date.now()) {
  let e = 0; const line = ` ${text} `.replace(/\s(?:every\s+day|daily|tous les jours|chaque jour)(?=[\s,])/i, () => { e = 1; return ' ' }).replace(new RegExp(`\\s(?:every|chaque|tous les)\\s+(${DAYW})s?(?=[\\s,])`, 'i'), (_, d) => { e = 7; return ' ' + d });
  const r = taskWhen(line, now); if (e == 1 && r.at - now > 864e5) r.at = daysOn(r.at, -1); return { w: r.words.slice(0, 200), at: r.at, ...(e ? { e } : {}) };
}
// S.todo[id] = { w: words, at: when, e: comes back after e days, d: done, n: the next one, x: taken away, t: last change }. What is taken away stays for a month, so that another device does not bring it back.
const setTask = (id, o) => { S.todo[id] = { ...S.todo[id], ...o, t: Date.now() }; save() };
// Ticking one that repeats puts the next one on the list. Taking the tick away takes it off again.
function tickTask(id, on, now = Date.now()) {
  const k = S.todo[id]; if (!k) return; if (!on) { if (k.n) setTask(k.n, { x: 1 }); return setTask(id, { d: 0, n: '' }) }
  if (!k.e) return setTask(id, { d: 1 }); let at = k.at; do at = daysOn(at, k.e); while (at <= now); const n = `${id.split('.')[0]}.${at}`; setTask(n, { w: k.w, at, e: k.e, d: 0, x: 0 }); setTask(id, { d: 1, n });
}
const tasksNow = () => { const old = Date.now() - 2592e6; for (const [id, k] of Object.entries(S.todo)) if ((k.d || k.x) && k.t < old) delete S.todo[id]; return Object.entries(S.todo).filter(([, k]) => !k.x && !(k.d && day(new Date(k.t)) != day())).sort((a, b) => a[1].at - b[1].at) };
const taskDay = at => { const n = Math.round((new Date(at).setHours(12, 0, 0, 0) - new Date().setHours(12, 0, 0, 0)) / 864e5); return n == 0 ? '' : n == 1 ? 'Tomorrow' : n == -1 ? 'Yesterday' : new Date(at).toLocaleDateString('en-IE', n > 0 && n < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'short' }) };
const taskAt = k => [taskDay(k.at), new Date(k.at).toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit' })].filter(Boolean).join(', ') + (k.e == 1 ? ', every day' : k.e ? ', every week' : '');
const todoHtml = () => `<section class="box todo" id="todo"><h3>To do</h3>${calHtml()}<form class="addt"><input class="txt" id="td" placeholder="Gym tomorrow 18:30" aria-label="What and when" autocomplete="off" maxlength="200" enterkeyhint="done"><button class="btn" aria-label="Add">${I.plus}</button></form><div class="tkl"></div></section>`;
function wireTodo(el) {
  const draw = () => {
    const l = tasksNow(); $('.tkl', el).innerHTML = l.map(([id, k]) => `<div class="tdo ${k.d ? 'ok' : k.at < Date.now() ? 'late' : ''}"><label><input type="checkbox" data-id="${id}" ${k.d ? 'checked' : ''}><span><b>${esc(k.w)}</b><small>${taskAt(k)}</small></span></label><button class="x" data-x="${id}" aria-label="Remove ${esc(k.w)}">${I.x}</button></div>`).join('') || '<p class="note">Write the day and the hour with it. "Gym every Friday 18:30" comes back each week.</p>';
    $$('[data-id]', el).forEach(b => b.onchange = () => { const on = b.checked, at = mid(b); tickTask(b.dataset.id, on); sfx(on ? 'ok' : 'tap'); if (on) burst(...at, 12); draw() }); $$('[data-x]', el).forEach(b => b.onclick = () => { setTask(b.dataset.x, { x: 1 }); draw() });
  };
  $('form', el).onsubmit = e => { e.preventDefault(); const i = $('#td'), v = i.value.trim(); if (!v) return shake(i); setTask('' + Date.now(), readTask(v)); i.value = ''; sfx('tap'); draw() }; draw();
}

// ---- your own courses. S.own[id] = { name, l: [{ t: title, i: [[front, back]] }], n: lessons done, x: taken away, t: last change }
const ASK = t => `Write a short course for one learner. Answer with JSON only: {"name": "1 to 3 words", "lessons": [{"title": "1 to 4 words", "items": [{"a": "term, question or formula, under 60 letters", "b": "its answer, under 80 letters"}]}]}. Up to 6 lessons with 6 items each, from easy to hard. Every "a" and every "b" is different from the others, and no "b" would also be right for another "a". Plain text, no markup. Stay with the material when notes are given. Leave out anything you are not sure of. This is the topic or the notes:\n${t}`;
// From the answer of Claude (JSON), or from lines like "word = meaning". A line without a meaning starts a new lesson. Returns null when it cannot be used.
function readCourse(text) {
  const s = (v, n) => typeof v == 'string' || typeof v == 'number' ? String(v).trim().slice(0, n) : ''; let name = 'My course', l = [], j = null; try { j = JSON.parse(text.match(/\{[\s\S]*\}/)[0]) } catch { }
  if (j) { name = s(j.name, 40) || name; l = (Array.isArray(j.lessons) ? j.lessons : []).map(x => ({ t: s(x?.title, 40) || 'Lesson', i: (Array.isArray(x?.items) ? x.items : []).map(i => [s(i?.a, 90), s(i?.b, 110)]) })) }
  else for (const line of text.split('\n').map(x => x.trim()).filter(Boolean)) { const p = line.match(/^(.+?)(?:\t+|\s*=\s*|\s+[-–—|]\s+|:\s+)(.+)$/); if (!p) l.push({ t: s(line.replace(/^#+\s*/, ''), 40), i: [] }); else { if (!l.length) l.push({ t: 'Lesson', i: [] }); l.at(-1).i.push([s(p[1], 90), s(p[2], 110)]) } }
  const seen = new Set(), ok = i => i[0] && i[1] && !seen.has(i[0]) && seen.add(i[0]);
  l = l.map(x => ({ t: x.t, i: x.i.filter(ok) })).filter(x => x.i.length).flatMap(x => x.i.length > 8 ? chunk(x.i, 6).map((i, n) => ({ t: `${x.t} ${n + 1}`, i })) : [x]).slice(0, 40);
  return new Set(l.flatMap(x => x.i).map(i => i[1])).size >= 4 ? { name, l } : null;
}
const ownItem = key => { const [id, n, i] = key.slice(2).split('.'), c = S.own[id], it = c && !c.x && c.l[n]?.i[i]; return it ? { h: key, id, a: it[0], b: it[1] } : null };
const ownAsk = (x, f = 'a', to = 'b') => ui => { const all = [...new Set(S.own[x.id].l.flatMap(l => l.i).filter(i => i[f == 'a' ? 0 : 1] != x[f]).map(i => i[to == 'b' ? 1 : 0]))].filter(v => v != x[to]); return choice({ tag: S.own[x.id].name, q: x[f], o: [x[to], ...pick(all, 3)], a: 0 })(ui) };
function ownSteps(id, n) {
  const les = S.own[id].l[n], w = les.i.map((_, i) => ownItem(`m:${id}.${n}.${i}`)), uniq = w.filter((x, i) => w.findIndex(y => y.b == x.b) == i).slice(0, 5);
  return [ui => { ui.html(`<span class="tag">New</span><h2>${esc(les.t)}</h2><dl class="ownl">${w.map(x => `<div><dt>${esc(x.a)}</dt><dd>${esc(x.b)}</dd></div>`).join('')}</dl>`); ui.info() }, ...shuffle(w).map(x => card(x.h, ownAsk(x))), ...(uniq.length > 2 ? [match(uniq, { a: x => esc(x.a), b: x => esc(x.b), say() { } })] : []), ...shuffle(uniq).map(x => ownAsk(x, 'b', 'a'))];
}
const setOwn = (id, o) => { S.own[id] = { ...S.own[id], ...o, t: Date.now() }; save() };
function newCourse() {
  const s = sheet(`<div class="mixed"><h2>New course</h2><p>Write one line for each card: word = meaning. Or write only a topic and let Claude make the cards.</p><textarea class="txt" id="nc" rows="6" aria-label="Your lines or a topic" placeholder="mitosis = one cell becomes two"></textarea><p id="nm" class="note" role="status"></p><button class="btn wide" id="nc1">Make the course</button><button class="btn wide ghost" id="nc2">Copy the question for Claude</button></div>`), msg = (t, bad) => { $('#nm').textContent = t; if (bad) shake($('#nc')) };
  $('#nc1').onclick = () => { const c = readCourse($('#nc').value); if (!c) return msg('This needs at least four lines like "word = meaning", or the whole answer from Claude.', 1); const id = Date.now().toString(36); setOwn(id, { ...c, n: 0 }); s.close(); location.hash = 'mine=' + id };
  $('#nc2').onclick = async () => { const v = $('#nc').value.trim(); if (!v) return msg('Write a topic or your notes first.', 1); const t = 'Paste it in any Claude chat. Then paste the answer here and press "Make the course".'; try { await navigator.clipboard.writeText(ASK(v)); $('#nc').value = ''; msg('Copied. ' + t) } catch { $('#nc').value = ASK(v); $('#nc').select(); msg('Copy this text. ' + t) } };
}
function minePage(m) {
  const id = hashArg(), c = S.own[id]; m.className = 'mixed';
  if (!c || c.x) {
    const l = Object.entries(S.own).filter(([, c]) => !c.x); m.innerHTML = head('Your own courses', 'practice') + `${l.length ? `<div class="tiles">${l.map(([k, c]) => tileL(['mine=' + k, I.cards, esc(c.name), `${Math.min(c.n || 0, c.l.length)} of ${plural(c.l.length, 'lesson')} done`, 'mixed'])).join('')}</div>` : '<p class="note">Turn your notes or any topic into short lessons. The cards come back in "Repeat" before you forget them.</p>'}<button class="btn wide" id="nw">New course</button>`;
    $('#nw').onclick = newCourse; return;
  }
  const at = c.n || 0; m.innerHTML = head(c.name, 'mine') + `<div class="tiles">${c.l.map((x, i) => `<button class="tile rowt mixed" data-n="${i}"><i class="ic">${i < at ? I.check : I.star}</i><span class="grow"><b>${esc(x.t)}</b><span>${plural(x.i.length, 'card')}${i < at ? ', done' : i == at ? ', next' : ''}</span></span>${I.fwd}</button>`).join('')}</div><button class="btn ghost" id="rmc">Remove this course</button>`;
  $$('[data-n]', m).forEach(b => b.onclick = () => { const n = +b.dataset.n; play({ k: 'mixed', title: c.l[n].t, steps: ownSteps(id, n), from: b, onEnd() { setOwn(id, { n: Math.max(at, n + 1) }); finished('ow'); save(); return '' } }) });
  $('#rmc').onclick = () => { const w = sheet(`<h2>Remove "${esc(c.name)}"?</h2><p>Its cards go away too.</p><button class="btn wide" id="rm1">Remove</button>`); $('#rm1').onclick = () => { setOwn(id, { x: 1 }); for (const k of Object.keys(S.srs)) if (k.startsWith(`m:${id}.`)) delete S.srs[k]; save(); w.close(); location.replace('#mine') } };
}
