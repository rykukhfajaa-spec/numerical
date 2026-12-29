/* The university's clock and rule book: when each lecture, quiz and exam falls, what is open right now,
   what the marks come to, and which questions go on a paper. Nothing here touches the page. */

import { spokenLang } from './langs.js';

/* ---- days. A day is 'YYYY-MM-DD' in the student's own time, and it ends at 5 in the morning, not at midnight ---- */
const two = n => String(n).padStart(2, '0'), DAWN = 5 * 36e5, DAY = 864e5, MIN = 6e4;
export const iso = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const date = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const plus = (s, n) => { const d = date(s); d.setDate(d.getDate() + n); return iso(d); };
export const gap = (a, b) => Math.round((date(b) - date(a)) / DAY);
export const at = (s, hm) => { const d = date(s), [h, m] = hm.split(':').map(Number); d.setHours(h, m, 0, 0); return d.getTime(); };
export const today = now => iso(new Date(now - DAWN));
const dawnAfter = s => at(plus(s, 1), '05:00');

/* ---- the rule book ---- */
export const LECTURES = 14, HALF = 7, GRACE = 30 * MIN, NEED = 11, EXCUSES = 2;
export const WEIGHT = { att: 10, quiz: 20, hw: 20, mid: 20, fin: 30 };
export const GRADES = [[85, 'امتياز'], [75, 'جيد جدًا'], [65, 'جيد'], [50, 'مقبول'], [0, 'راسب']];
export const grade = p => GRADES.find(g => p >= g[0])[1];
export const LATE_QUIZ = 70, SECOND = 75;
const SLOTS = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'mid', 'l8', 'l9', 'l10', 'l11', 'l12', 'l13', 'l14', 'fin'];

/* An enrolment: {c: course, from: first day, days: [weekdays of lectures], at: 'HH:MM', len: minutes,
   st: [weekdays of study], sat: 'HH:MM', sl: minutes, off: [[first, last], …] excuses, seed,
   fz: {l1: [day, 'HH:MM', minutes], …} what had already passed when he changed his days} */
export const sat = d => plus(d, -((date(d).getDay() + 1) % 7));
const resting = (e, d) => (e.off || []).some(([a, b]) => d >= a && d <= b);
export const term = e => {
  const out = []; let d = e.from;
  for (const k of SLOTS) {
    const f = (e.fz || {})[k]; if (f) { out.push({ k, d: f[0], start: at(f[0], f[1]), end: at(f[0], f[1]) + f[2] * MIN }); continue; }
    for (let i = 0; i < 900 && (!e.days.includes(date(d).getDay()) || resting(e, d)); i++) d = plus(d, 1);
    out.push({ k, d, start: at(d, e.at), end: at(d, e.at) + e.len * MIN }); d = plus(d, 1);
  }
  /* a week runs from Saturday to Friday; the first one is the week the term opens in */
  const open = sat(out[0].d); out.forEach(s => { s.week = Math.floor(gap(open, s.d) / 7) + 1; }); return out;
};

/* What stands where at this moment. `C` is the course's line in the catalogue; `R` holds three maps {log, sc, hw} keyed 'course:l3'. */
export const look = (e, C, R, now) => {
  const c = e.c, slots = term(e), slot = k => slots.find(s => s.k === k), t = today(now), get = (m, k) => (R[m] || {})[`${c}:${k}`];
  const exam = k => {
    const s = slot(k), rec = get('sc', k), opens = at(s.d, '05:00'), closes = opens + DAY, last = closes + 7 * DAY;
    const low = rec && rec.p < 50 && !rec.again && now >= closes && now < last;
    return { ...s, rec, opens, closes, last, again: !!low, over: !!rec || now >= closes, cap: now >= closes ? SECOND : 100, state: rec ? 'done' : now < opens ? 'wait' : now < closes ? 'open' : now < last ? 'second' : 'zero' };
  };
  const mid = exam('mid'), lec = [], quiz = [];
  const seenToday = Object.entries(R.log || {}).some(([k, v]) => k.startsWith(c + ':l') && v.at && today(v.at) === t);
  for (let n = 1; n <= LECTURES; n++) {
    const s = slot('l' + n), rec = get('log', 'l' + n), done = !!(rec && rec.at), clear = n === 1 || (n === HALF + 1 ? mid.over : lec[n - 2].done);
    const qr = get('sc', 'q' + n), shut = s.start + GRACE, q = { n, k: 'q' + n, d: s.d, start: s.start, shut, rec: qr, counts: n > 1, late: n > 1 && now > shut, state: qr ? 'done' : clear ? 'open' : 'locked' };
    quiz.push(q);
    const moment = done ? (rec.at - (rec.in || rec.at) < DAY ? rec.in || rec.at : rec.at) : 0, on = done ? today(moment) : '';
    const worth = !done ? 0 : on < s.d ? 1 : on === s.d ? (moment <= shut ? 1 : 0.75) : 0.5;
    lec.push({ ...s, n, rec, done, worth, how: !done ? '' : worth === 1 ? 'on' : worth === 0.75 ? 'late' : 'made', missed: !done && t > s.d,
      state: done ? 'done' : !clear ? 'locked' : !qr ? 'quiz' : t < s.d && seenToday ? 'rest' : 'open', why: !clear ? (n === HALF + 1 ? 'mid' : 'prev') : '' });
  }
  const attended = lec.filter(l => l.done).length, fin = exam('fin'), barred = attended < NEED;
  if (barred && !fin.rec && fin.state !== 'wait' && fin.state !== 'zero') fin.state = 'barred';
  const hw = C.hw.map((h, i) => {
    const l = lec[h.after - 1], rec = get('hw', 'h' + (i + 1)), base = plus(l.d, 6), made = l.done ? plus(today(l.rec.at), 3) : base, due = made > base ? made : base, end = dawnAfter(due), days = Math.max(0, Math.ceil((now - end) / DAY));
    return { n: i + 1, k: 'h' + (i + 1), t: h.t, after: h.after, due, end, days, keep: Math.max(50, 100 - days * 10), rec, state: rec ? 'done' : !l.done ? 'locked' : days ? 'late' : 'open' };
  });
  const S = { e, C, c, t, now, slots, lec, quiz, mid, fin, hw, attended, barred, week: Math.max(1, Math.min(slots[slots.length - 1].week, Math.floor(gap(sat(slots[0].d), t) / 7) + 1)), weeks: slots[slots.length - 1].week, begun: t >= slots[0].d, over: !!fin.rec || now >= fin.last };
  S.marks = marks(S); S.warn = warnings(S); return S;
};

/* ---- marks: every part is a share of its weight, counting only what was due so far ---- */
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const marks = S => {
  const due = S.lec.filter(l => l.done || l.missed), att = { of: due.length, all: LECTURES, avg: mean(due.map(l => l.worth)) * 100 };
  const qs = S.quiz.filter(q => q.counts && (q.rec || S.t > q.d)).map(q => q.rec ? q.rec.p : 0).sort((a, b) => b - a), drop = Math.min(2, Math.floor(qs.length / 5)), quiz = { of: qs.length, all: LECTURES - 1, avg: mean(qs.slice(0, qs.length - drop)), drop };
  const hs = S.hw.filter(h => h.rec || h.state === 'late').map(h => h.rec ? h.rec.p : 0), hw = { of: hs.length, all: S.hw.length, avg: mean(hs) };
  const one = x => ({ of: x.rec || x.state === 'zero' ? 1 : 0, all: 1, avg: x.rec ? x.rec.p : 0 }), parts = { att, quiz, hw, mid: one(S.mid), fin: one(S.fin) };
  let got = 0, of = 0; for (const k in parts) { const p = parts[k]; p.w = WEIGHT[k]; p.part = p.w * p.of / p.all; p.got = p.part * p.avg / 100; got += p.got; of += p.part; }
  return { parts, got, of, now: of ? got / of * 100 : null, total: got, best: got + 100 - of };
};
/* the mark he needs in the final for a total of `want`, if everything before it stays at its present level */
export const needed = (S, want) => { const p = S.marks.parts, before = ['att', 'quiz', 'hw', 'mid'].reduce((a, k) => a + p[k].w * (p[k].of ? p[k].avg : 100) / 100, 0); return (want - before) / WEIGHT.fin * 100; };

const warnings = S => {
  const out = [];
  S.lec.filter(l => l.missed).forEach(l => out.push({ k: 'lec', n: l.n, days: gap(l.d, S.t) }));
  S.hw.filter(h => h.state === 'late').forEach(h => out.push({ k: 'hw', n: h.n, days: h.days, keep: h.keep }));
  if (S.mid.state === 'second') out.push({ k: 'mid', days: gap(S.t, today(S.mid.last)) });
  if (S.fin.state === 'second') out.push({ k: 'fin', days: gap(S.t, today(S.fin.last)) });
  if (S.fin.state === 'barred') out.push({ k: 'bar', n: NEED - S.attended });
  return out;
};

/* ---- the study plan: what each study day between two lectures is for ---- */
export const sessions = S => {
  const { e, C } = S, out = [], put = (d, slot, n, tasks) => out.push({ d, start: at(d, e.sat), end: at(d, e.sat) + e.sl * MIN, for: slot, n, tasks });
  S.slots.forEach((s, i) => {
    const next = S.slots[i + 1]; if (!next) return;
    const days = []; for (let d = plus(s.d, 1); d < next.d; d = plus(d, 1)) if (e.st.includes(date(d).getDay()) && !resting(e, d) && !e.days.includes(date(d).getDay())) days.push(d);
    if (!days.length) return;
    const n = s.k[0] === 'l' ? +s.k.slice(1) : 0, exam = next.k === 'mid' || next.k === 'fin' ? next.k : '', L = n ? C.lec[n - 1] : null, h = S.hw.find(x => x.after === n), last = days.length - 1;
    if (!n) { days.forEach((d, j) => put(d, s.k, 0, j ? [{ k: 'miss', min: 10 }] : [{ k: 'after', x: s.k, min: 20 }, { k: 'miss', min: 10 }])); return; }
    /* pour the work into the days: the summary and lessons first, then practice, and a rehearsal on the last day */
    const tail = [exam ? { k: 'mock', x: exam, min: exam === 'mid' ? 30 : 45 } : { k: 'drill', n, min: 8 }], plan = days.map((d, j) => ({ d, T: [], left: e.sl - (j === last ? tail[0].min : 0) }));
    const work = [{ k: 'key', n, min: 8 }, ...L.v.map((min, i) => ({ k: 'vid', n, i, min })), ...Array.from({ length: L.do }, (_, i) => ({ k: 'do', n, i, min: 15 })), ...(h ? [{ k: 'hw', n: h.n, min: 40 }] : [])];
    let j = 0; for (const w of work) { let to = j; while (to < last && plan[to].left < w.min) to++; if (w.k === 'vid' && w.i && plan[to].left < w.min) continue; plan[to].T.push(w); plan[to].left -= w.min; j = to; }
    plan.forEach((p, i) => put(p.d, s.k, n, [...p.T, ...(i === last ? tail : []), { k: 'miss', min: 10 }]));
  });
  return out;
};

/* the same term from tomorrow on other days or at another hour: what has passed stays where it was */
export const moved = (S, change) => { const fz = { ...(S.e.fz || {}) }; S.slots.forEach(s => { const rec = s.k[0] === 'l' ? S.lec[+s.k.slice(1) - 1].done : S[s.k].rec; if (s.d <= S.t || rec) fz[s.k] = [s.d, `${two(new Date(s.start).getHours())}:${two(new Date(s.start).getMinutes())}`, Math.round((s.end - s.start) / MIN)]; }); return { ...S.e, ...change, fz, from: plus(S.t, 1) > S.e.from ? plus(S.t, 1) : S.e.from }; };

/* ---- what today asks for, in the order to do it. `ticks` holds the study tasks he ticked: 'course:day:task' ---- */
export const taskKey = x => x.k + (x.n || '') + (x.i !== undefined ? '.' + x.i : '') + (x.x || '');
export const todo = (S, ticks = {}) => {
  const out = [], { c, t, now } = S, add = x => out.push({ c, ...x }), sameDay = rec => rec && rec.at && today(rec.at) === t;
  for (const x of [S.mid, S.fin]) {
    if (x.state === 'open') add({ k: 'exam', x: x.k, at: x.start, until: x.closes });
    else if (x.state === 'second' || x.again) add({ k: 'exam', x: x.k, late: true, again: x.again, until: x.last });
    else if (sameDay(x.rec)) add({ k: 'exam', x: x.k, done: true });
  }
  const due = S.lec.filter(l => (!l.done && l.d <= t) || (l.done && sameDay(l.rec)));
  due.slice(0, 3).forEach(l => { const q = S.quiz[l.n - 1], late = l.missed; add({ k: 'quiz', n: l.n, at: late ? 0 : l.start, until: l.start + GRACE, late, done: !!q.rec, shut: q.state === 'locked' }); add({ k: 'lec', n: l.n, at: late ? 0 : l.start, until: l.end, late, done: l.done, shut: !l.done && l.state !== 'open' }); });
  S.hw.forEach(h => { if (sameDay(h.rec)) add({ k: 'hw', n: h.n, done: true }); else if (h.state === 'late' || (h.state === 'open' && gap(t, h.due) <= 1)) add({ k: 'hw', n: h.n, late: h.state === 'late', until: h.end, keep: h.keep }); });
  const day = sessions(S).find(x => x.d === t); if (day) add({ k: 'study', at: day.start, until: day.end, tasks: day.tasks.map(x => ({ ...x, key: `${c}:${t}:${taskKey(x)}`, done: !!ticks[`${c}:${t}:${taskKey(x)}`] })), n: day.n });
  out.forEach(x => { if (x.k === 'study') x.done = x.tasks.every(y => y.done); x.now = !x.done && (!x.at || now >= x.at); }); return out;
};
/* the one thing to do now: late things first, then today's in their order, then a study session, then what is coming */
export const turn = (Ss, ticks = {}) => {
  const L = Ss.flatMap(S => todo(S, ticks)).filter(x => !x.done && !x.shut), rank = x => x.k === 'exam' ? 0 : x.late ? 1 : x.k === 'study' ? 3 : 2;
  L.sort((a, b) => rank(a) - rank(b) || (a.at || 0) - (b.at || 0)); if (L.length) return L[0];
  const ahead = Ss.flatMap(S => [...S.slots.filter(s => s.start > S.now && !(s.k[0] === 'l' && S.lec[+s.k.slice(1) - 1].done) && !(S[s.k] && S[s.k].rec)).slice(0, 1).map(s => ({ c: S.c, k: 'next', s })), ...sessions(S).filter(x => x.start > S.now && x.d > S.t).slice(0, 1).map(x => ({ c: S.c, k: 'nextStudy', s: x }))]).sort((a, b) => a.s.start - b.s.start);
  return ahead[0] || null;
};

/* ---- the notebook of mistakes: a wrong answer comes back after 1, 3, 7 then 16 days, and leaves after four right answers ---- */
const WAIT = [1, 3, 7, 16];
export const again = (old, right, t) => { const box = right ? (old ? old[0] : 0) + 1 : 0; return right && (!old || box > 3) ? null : [box, plus(t, WAIT[box]), (old ? old[2] : 0) + (right ? 0 : 1)]; };

/* ---- papers ---- */
export const POINTS = { mcq: 1, listen: 1, tf: 1, fill: 1, multi: 2, out: 2, order: 2, bug: 2, match: 2, write: 2, code: 4, sql: 4, essay: 5 };
const SECONDS = { mcq: 45, listen: 45, tf: 55, fill: 55, multi: 60, out: 90, order: 90, match: 80, bug: 120, write: 70, sql: 330, code: 450, essay: 420 };
export const dice = seed => { let a = [...String(seed)].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261); return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const shuffle = (a, r) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const HEAVY = ['code', 'sql', 'essay'];
/* takes `n` questions, going round the lectures so no lecture is left out, with the ones he got wrong first */
const spread = (pool, n, r, wrong, taken) => {
  const by = {}; shuffle(pool.filter(q => !taken.has(q.i)), r).sort((a, b) => (wrong(b) - wrong(a))).forEach(q => (by[q.l] ||= []).push(q));
  const keys = shuffle(Object.keys(by), r), out = [];
  while (out.length < n && keys.some(k => by[k].length)) for (const k of keys) if (by[k].length && out.length < n) out.push(by[k].shift());
  out.forEach(q => taken.add(q.i)); return out.sort((a, b) => a.l - b.l);
};
const minutes = (list, slack) => list.reduce((a, q) => a + SECONDS[q.k], 0) * slack / 60;
const total = parts => parts.reduce((a, p) => a + (p.pick || p.q.length) * POINTS[p.q[0].k], 0);

/* A paper: {k, min, of: full mark, parts: [{t, note, pick, q: [questions]}]}; `misses` maps question ids to his past mistakes */
export const paper = (data, k, seed, misses = {}, avoid = []) => {
  const r = dice(seed + '/' + data.meta.id + '/' + k), wrong = q => misses[q.i] ? 1 : 0, taken = new Set(), old = new Set(avoid), all = data.q;
  if (/^(q|d)\d+$/.test(k)) {
    const n = +k.slice(1), lone = n === 1 || k[0] === 'd', from = lone ? [n] : n === HALF + 1 ? [1, 2, 3, 4, 5, 6, 7] : [n - 1], pool = all.filter(q => q.b === 'q' && from.includes(q.l)), light = pool.filter(q => !HEAVY.includes(q.k));
    let list = n === HALF + 1 && !lone ? spread(light, 7, r, wrong, taken) : null;
    if (!list) {
      const heavy = shuffle(pool.filter(q => HEAVY.includes(q.k) && q.k !== 'essay'), r).slice(0, lone && n === 1 ? 0 : 1), kinds = new Set(); list = heavy.slice();
      for (const q of shuffle(light, r).sort((a, b) => wrong(b) - wrong(a))) if (list.length < 6 && !kinds.has(q.k)) { kinds.add(q.k); list.push(q); }
      for (const q of shuffle(light, r)) if (list.length < 6 && !list.includes(q)) list.push(q);
      const back = !lone && n > 2 ? shuffle(all.filter(q => q.b === 'q' && q.l < n - 1 && q.k !== 'essay' && !HEAVY.includes(q.k)), r).sort((a, b) => wrong(b) - wrong(a)).slice(0, 1) : [];
      list = [...list.filter(q => !HEAVY.includes(q.k)), ...back, ...heavy];
    }
    return { k, min: Math.min(20, Math.max(10, Math.ceil(minutes(list, 1.3) / 5) * 5)), of: list.reduce((a, q) => a + POINTS[q.k], 0), parts: [{ q: list }] };
  }
  const half = k.startsWith('mid'), mock = k.endsWith('0'), range = q => half ? q.l <= HALF : true, X = all.filter(q => range(q) && q.b === 'x'), B = all.filter(q => range(q) && q.b === 'q');
  /* three fifths of the final come from the second half of the term; the quiz bank fills what the exam bank is short of,
     and a rehearsal uses the quiz bank (with a few programs from the exam bank, which the caller then names in `avoid`). Questions in `avoid` come only when nothing else is left */
  const take = (kinds, n) => {
    const out = [], fill = (test, m) => { for (const seen of [false, true]) for (const P of !mock ? [X, B] : kinds.includes('code') ? [B, X] : [B]) if (m > 0) { const got = spread(P.filter(q => kinds.includes(q.k) && old.has(q.i) === seen && test(q)), m, r, wrong, taken); out.push(...got); m -= got.length; } };
    if (half) fill(() => true, n); else { fill(q => q.l > HALF, Math.round(n * 0.62)); fill(q => q.l <= HALF, n - Math.round(n * 0.62)); fill(() => true, n - out.length); }
    return out.sort((a, b) => a.l - b.l);
  };
  const parts = [], add = (t, kinds, n, pick, note) => { const q = take(kinds, n); if (q.length) parts.push({ t, note: note || '', pick: pick && pick < q.length ? pick : 0, q }); };
  const spoken = spokenLang(data.meta.lang), S = mock ? 0.6 : 1, num = n => Math.max(1, Math.round(n * S));
  add('اختيار من متعدد', ['mcq'], num(half ? 10 : 18)); if (spoken) add('اسمع واختار', ['listen'], num(half ? 5 : 8));
  add('صح ولا غلط، وصحّح الغلط', ['tf'], num(half ? 5 : 8));
  if (spoken) { add('أكمل', ['fill'], num(half ? 6 : 10)); add('رتّب ووصّل', ['order', 'match'], num(half ? 3 : 5)); add('ترجم واكتب', ['write'], num(half ? 4 : 7)); }
  else { add('الناتج إيه؟ صلّح ورتّب', ['out', 'bug', 'order', 'match'], num(half ? 4 : 8)); add('عملي: اكتب واشتغل', ['code', 'sql'], half ? 3 : 4, half ? 2 : 3, half ? 'اختار 2 من 3' : 'اختار 3 من 4'); }
  if (!mock) add('مقالي', ['essay'], half ? 2 : 3, half ? 1 : 2, half ? 'اختار 1 من 2' : 'اختار 2 من 3');
  parts.forEach(p => { if (p.pick) p.note = `اختار ${p.pick} من ${p.q.length}`; });
  const work = parts.flatMap(p => p.q.slice(0, p.pick || p.q.length));
  return { k, min: Math.max(mock ? 20 : half ? 45 : 90, Math.ceil(minutes(work, 1.35) / (mock ? 5 : 15)) * (mock ? 5 : 15)), of: total(parts), parts };
};
/* marks: {id: 0…1}; optional sections count his best `pick` answers */
export const score = (P, m) => { let got = 0; for (const p of P.parts) { const row = p.q.map(q => (m[q.i] || 0) * POINTS[q.k]).sort((a, b) => b - a); got += row.slice(0, p.pick || row.length).reduce((a, b) => a + b, 0); } return { got, of: P.of, p: P.of ? got / P.of * 100 : 0 }; };

/* ---- the calendar file ---- */
const stamp = ms => { const d = new Date(ms); return `${d.getUTCFullYear()}${two(d.getUTCMonth() + 1)}${two(d.getUTCDate())}T${two(d.getUTCHours())}${two(d.getUTCMinutes())}00Z`; };
export const calendar = (rows, now) => {
  const clean = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), fold = l => { const b = new TextEncoder().encode(l); if (b.length < 74) return l; const out = []; let s = ''; for (const ch of l) { if (new TextEncoder().encode(s + ch).length > 72) { out.push(s); s = ' '; } s += ch; } out.push(s); return out.join('\r\n'); };
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Track City//University//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  rows.forEach(r => { L.push('BEGIN:VEVENT', `UID:${r.id}@track-city`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(r.start)}`, `DTEND:${stamp(r.end)}`, 'SUMMARY:' + clean(r.t), 'DESCRIPTION:' + clean(r.p || '')); (r.alarm || [30]).forEach(m => L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + clean(r.t), `TRIGGER:-PT${m}M`, 'END:VALARM')); L.push('END:VEVENT'); });
  return [...L, 'END:VCALENDAR', ''].map(fold).join('\r\n');
};
