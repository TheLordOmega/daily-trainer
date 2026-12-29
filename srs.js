// Spaced repetition: FSRS-5, the free open algorithm that Anki uses too. One card is [stability, difficulty, due day, last time, reviews, lapses, extra data].
// Kinds of cards: w:你好 word, g:3 grammar, c:unit.question C++, p:id puzzle you missed, o:3 opening line, e:5 endgame, s:stop road sign, m:course.lesson.card your own.
const FS = (() => {
  const w = [.40255, 1.18385, 3.173, 15.69105, 7.1949, .5345, 1.4604, .0046, 1.54575, .1192, 1.01925, 1.9395, .11, .29605, 2.2698, .2315, 2.9898, .51655, .6621], F = 19 / 81, C = -.5;
  const cl = (x, a, b) => Math.min(b, Math.max(a, x)), d0 = g => w[4] - Math.exp(w[5] * (g - 1)) + 1, recall = (days, s) => (1 + F * days / s) ** C;
  // grade: 1 forgot, 2 hard, 3 good, 4 easy. Returns the new [stability, difficulty].
  const step = (s, d, days, g) => {
    if (!s) return [w[g - 1], cl(d0(g), 1, 10)];
    const nd = cl(w[7] * d0(4) + (1 - w[7]) * (d - w[6] * (g - 3) * (10 - d) / 9), 1, 10);
    if (days < 1) return [Math.max(.01, s * Math.exp(w[17] * (g - 3 + w[18]))), nd];
    const r = recall(days, s);
    return [g == 1 ? Math.min(s / Math.exp(w[17] * w[18]), Math.max(.01, w[11] * d ** -w[12] * ((s + 1) ** w[13] - 1) * Math.exp(w[14] * (1 - r)))) : Math.min(36500, s * (1 + Math.exp(w[8]) * (11 - d) * s ** -w[9] * (Math.exp(w[10] * (1 - r)) - 1) * (g == 2 ? w[15] : g == 4 ? w[16] : 1))), nd];
  };
  return { step, recall };
})();
const dnum = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
// ok: true, false, or a grade from 1 to 4.
function rate(key, ok, pay) {
  const g = ok === true ? 3 : +ok || 1; ok = g > 1;
  const c = S.srs[key], now = new Date(), t = dnum(now); (S.days[day()] ||= { xp: 0 }).r = (S.days[day()].r || 0) + (c ? 1 : 0);
  if (c) { const last = dnum(new Date(c[3])); if (ok && last >= t && c[2] > t) return; }
  const [s, d] = FS.step(c?.[0], c?.[1], c ? Math.max(0, t - dnum(new Date(c[3]))) : 0, g), n = [+s.toFixed(3), +d.toFixed(3), t + (ok ? Math.max(1, Math.round(s)) : 1), +now, (c?.[4] || 0) + 1, (c?.[5] || 0) + (c && !ok ? 1 : 0)]; if (pay || c?.[6]) n[6] = pay || c[6];
  // a puzzle that you know for 60 days does not come back
  if (key[0] == 'p' && s > 60) delete S.srs[key]; else S.srs[key] = n; save();
}
// Wraps a lesson step, so that its first answer counts for the card. only: make a new card only after a mistake.
const card = (key, st, { pay, only } = {}) => ui => { let first = true; const c = ui.count; ui.count = function (ok) { if (first) { first = false; if (!only || !ok || S.srs[key]) rate(key, ok, pay) } return c.call(this, ok) }; return st(ui) };
const KINDS = { chess: 'peo', code: 'c', zh: 'wg', signs: 's' };
const dueKeys = (kinds = 'peocwgsm') => { const t = dnum(); return Object.entries(S.srs).filter(([k, c]) => kinds.includes(k[0]) && c[2] <= t).sort((a, b) => a[1][2] - b[1][2] || a[1][0] - b[1][0]).map(([k]) => k) };
