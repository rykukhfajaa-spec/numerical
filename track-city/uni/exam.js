/* The exam room: the cover, the clock, the paper that saves itself, the red pen, and the marked paper afterwards.
   One room serves every sitting: q3 quiz, mid and fin, mid0 and fin0 rehearsals, d3 drill, h2 assignment. */
import { h, $, $$, rich, plain, ask, icon, num, full, short, days, mins, marks as markWord, ques, lects, count, far, calm, dropPencil } from './ui.js';
import * as K from './store.js';
import { paper, score, grade, POINTS, today, again, dice, LATE_QUIZ, SECOND } from './engine.js';
import { view, mark, solution } from './questions.js';
import { warm } from './run.js';
import * as T from './teacher.js';

const kindOf = k => k[0] === 'q' ? 'quiz' : k[0] === 'd' ? 'drill' : k[0] === 'h' ? 'hw' : k.endsWith('0') ? 'mock' : k.slice(0, 3);
export const NAME = { quiz: 'كويز', drill: 'تدريب', hw: 'اسايمنت', mock: 'امتحان تجريبي', mid: 'الميدترم', fin: 'الفاينل' };
export const nameOf = (C, k) => { const t = kindOf(k), n = +k.replace(/\D/g, ''); return t === 'quiz' ? `كويز ${n}` : t === 'drill' ? `تدريب على محاضرة ${n}` : t === 'hw' ? `اسايمنت ${n}: ${C.hw[n - 1].t}` : t === 'mock' ? (k[0] === 'm' ? 'ميدترم تجريبي' : 'فاينل تجريبي') : NAME[t]; };
const clock = s => { s = Math.max(0, Math.ceil(s)); const m = Math.floor(s / 60); return `${m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m}:${String(s % 60).padStart(2, '0')}`; };
const notice = (t, p, links) => h('section', { class: 'wall' }, h('div', { class: 'sheet pad' }, h('h1', {}, t), h('p', { html: rich(p) }), h('div', { class: 'row' }, links.map(([a, b, c]) => h('a', { class: 'btn ' + (c || ''), href: b }, a)))));

/* why this door is shut, if it is */
const shut = (c, k, S) => {
  const t = kindOf(k), n = +k.replace(/\D/g, ''), home = ['النهارده', `#${c}-today`], C = K.C(c);
  if (t === 'mock' || t === 'drill') return null; if (!S) return notice('سجّل الأول', `الكويزات والامتحانات بتفتح بعد التسجيل في «${C.name}».`, [['سجّل', `#${c}-start`, 'main'], ['جرّب امتحان من غير تسجيل', `#${c}-mid0`]]);
  if (t === 'quiz' && S.quiz[n - 1].state === 'locked') return n === 8 && !S.mid.over ? notice('كويز 8 بعد الميدترم', `الميدترم يوم ${full(S.mid.d)}. بعده الكويز يفتح.`, [home]) : notice(`محاضرة ${n - 1} الأول`, `كويز ${n} على محاضرة ${n - 1}، ولسه ما حضرتهاش.`, [[`ادخل محاضرة ${n - 1}`, `#${c}-l${n - 1}`, 'main'], home]);
  if (t === 'hw' && S.hw[n - 1].state === 'locked') return notice('الاسايمنت لسه ما نزلش', `بينزل بعد ما تحضر محاضرة ${S.hw[n - 1].after}.`, [[`محاضرة ${S.hw[n - 1].after}`, `#${c}-l${S.hw[n - 1].after}`, 'main'], home]);
  if (t === 'mid' || t === 'fin') {
    const x = S[t], mock = ['امتحان تجريبي', `#${c}-${t}0`];
    if (x.state === 'wait') return notice(`${NAME[t]} يوم ${full(x.d)}`, `اللجنة بتفتح في اليوم ده من 5 الصبح، وتفضل مفتوحة لحد 5 الصبح اللي بعده. فاضل ${far(x.opens - S.now)}.`, [mock.concat('main'), home]);
    if (x.state === 'barred') return notice('محروم من الفاينل', `حضرت ${lects(S.attended)}، والمطلوب 11 على الأقل. عوّض المحاضرات الناقصة قبل ${full(today(x.last))} واللجنة تفتح لك.`, [['المحاضرات', `#${c}`, 'main'], home]);
    if (x.state === 'zero') return notice(`${NAME[t]} اتقفل`, `المعاد والدور التاني عدّوا، فاتحسب صفر.`, [mock, ['درجاتك', `#${c}-marks`, 'main']]);
  }
  return null;
};

export const sitting = async ({ c, k, leave, second }) => {
  const C = K.C(c), D = await K.course(c), t = kindOf(k), n = +k.replace(/\D/g, ''), key = `${c}:${k}`; let S = K.stand(c);
  const wall = shut(c, k, S); if (wall) return { el: wall };
  const big2 = t === 'mid' || t === 'fin', free = t === 'drill' || t === 'hw', book = t === 'hw' ? K.hw : K.sc, once = !(t === 'mock' || t === 'drill'), X = { lang: C.lang, make: D.meta.make, api: D.meta.api, hints: free };
  const el = h('section', { class: 'room exam', 'aria-label': nameOf(C, k) }); let A = K.run.map[key] || null, timer = 0, wait = 0, V = [], P = null, over = false;
  /* a failed exam may be sat once more; its paper is kept beside the first */
  const twice = (t === 'mid' || t === 'fin') && S && S[t].again, id = `${c}-${k}${(A && A.two) || (twice && second) ? '-2' : ''}`, isTwo = id.endsWith('-2');

  /* the questions on the paper: the same ones every time the page is opened again before it is handed in */
  const build = seed => {
    if (t === 'hw') { const H = D.hw[n - 1]; return { k, min: 0, of: H.q.reduce((a, q) => a + POINTS[q.k], 0), parts: [{ q: H.q }] }; }
    const used = (K.sc.map[`${c}:${k.slice(0, 3)}0`] || {}).u || [], first = isTwo ? (K.attempt(`${c}-${k}`).map.ids || []) : []; return paper(D, k, seed, t === 'mid' || t === 'fin' ? {} : K.missOf(c), t === 'mock' ? [] : [...used, ...first]);
  };
  const seed = () => `${S ? S.e.seed : 'x'}${isTwo ? 'b' : ''}${once ? '' : '/' + (((K.sc.map[key] || {}).n || 0) + 1)}`;
  const base = { ...X, seed: '' };

  /* ---- before: the cover ---- */
  const cover = () => {
    P = build(seed()); base.seed = seed(); const N = P.parts.reduce((a, p) => a + p.q.length, 0), me = K.me.map, big = t === 'mid' || t === 'fin' || t === 'mock', late = t === 'quiz' && S.quiz[n - 1].late, cap = big && t !== 'mock' ? (isTwo ? SECOND : S[t].cap) : late ? LATE_QUIZ : 100;
    const on = t === 'quiz' ? (n === 1 ? 'مستواك قبل ما نبدأ. مفيش عليه درجات.' : n === 8 ? 'مراجعة على المحاضرات من 1 لـ7.' : `على محاضرة ${n - 1}: ${C.lec[n - 2].t}`) : t === 'drill' ? C.lec[n - 1].t : '';
    const facts = [['الزمن', free ? 'مفتوح' : mins(P.min)], ['الأسئلة', String(N)], ['الدرجة', String(P.of)], ...(big && t !== 'mock' ? [['التاريخ', short(today(Date.now()))]] : [])];
    const go = h('button', { type: 'button', class: 'btn main big', onclick: () => { A = { seed: base.seed, at: Date.now(), ans: {}, fl: [], away: 0, cap, ...(free ? {} : { end: Date.now() + P.min * 6e4 }), ...(isTwo ? { two: 1 } : {}) }; save(true); sit(); } }, t === 'quiz' ? 'ابدأ الكويز' : t === 'drill' ? 'ابدأ التدريب' : 'ابدأ الامتحان');
    el.replaceChildren(bar(leave), h('div', { class: 'xstage' }, h('div', { class: 'paper cover' + (big ? ' big' : '') }, h('div', { class: 'phead' }, h('span', {}, 'جامعة التراكات'), h('span', {}, C.code)), h('h1', {}, isTwo ? `${NAME[t]}، الدور التاني` : nameOf(C, k)), h('p', { class: 'pc' }, C.name), on ? h('p', { class: 'about' }, on) : null,
      h('dl', { class: 'facts' }, facts.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b)))),
      big ? h('div', { class: 'cv' }, seat(S ? S.e.seed : 7), h('div', { class: 'who' }, h('p', {}, h('span', {}, 'الاسم'), h('b', { class: 'hand' }, me.name || '')), me.sig ? h('p', {}, h('span', {}, 'الإمضاء'), sign(me.sig)) : null, h('ol', { class: 'secs' }, P.parts.map(p => h('li', {}, h('b', {}, p.t), h('span', {}, `${p.note || ques(p.q.length)}، ${markWord((p.pick || p.q.length) * POINTS[p.q[0].k])}`)))))) : null,
      h('ul', { class: 'laws' }, (free ? ['خد وقتك، وكل إجابة بتتحفظ لوحدها.'] : ['الوقت بيبدأ أول ما تدوس، ومش بيقف لو خرجت.', 'كل إجابة بتتحفظ أول بأول، ولو الوقت خلص الورقة بتتسلّم لوحدها.', ...(big ? ['في الأقسام الاختيارية، لو جاوبت زيادة بنحسب لك الأحسن.'] : [])]).map(x => h('li', {}, x))),
      cap < 100 ? h('p', { class: 'why' }, t === 'quiz' ? `المعاد عدّى، فأعلى درجة ممكنة ${cap}.` : `ده الدور التاني، فأعلى درجة ممكنة ${cap}.`) : null, h('div', { class: 'row' }, go))));
  };
  const bar = (out, mid) => h('header', { class: 'rbar' }, h('button', { type: 'button', class: 'btn ghost', onclick: out }, icon('x'), 'اخرج'), h('b', {}, h('span', { class: 'wide' }, C.code + ' · '), isTwo ? `${NAME[t]}، الدور التاني` : nameOf(C, k)), mid || h('span'));

  /* ---- during ---- */
  const save = nowIt => { const put = () => { wait = 0; if (A && !over) K.run.set(key, { ...A, ans: { ...A.ans }, fl: [...A.fl] }); }; if (nowIt) { clearTimeout(wait); put(); } else if (!wait) wait = setTimeout(put, 700); };
  const flush = () => { if (wait) { clearTimeout(wait); wait = 0; if (A && !over) K.run.set(key, { ...A, ans: { ...A.ans }, fl: [...A.fl] }); } };
  const hidden = () => { if (document.hidden) { if (A && !over && !free) A.away++; save(true); } }; const unload = () => save(true);
  const sit = () => {
    P = P && base.seed === A.seed ? P : build(A.seed); base.seed = A.seed; V = []; let no = 0; const all = P.parts.flatMap(p => p.q); if (all.some(q => ['out', 'order', 'bug', 'code'].includes(q.k)) && C.lang === 'py') warm('py'); if (all.some(q => q.k === 'sql' || q.g === 'sql')) warm('sql');
    const nav = h('ol', { class: 'qnav', 'aria-label': 'الأسئلة' }), left = h('span', { class: 'left', role: 'status' }), face = h('span', { class: 'clock', role: 'timer' });
    const state = () => { let a = 0; V.forEach((v, i) => { const full = A.ans[v.q.i] !== undefined && A.ans[v.q.i] !== null, b = nav.children[i].firstChild; if (full) a++; b.classList.toggle('full', full); b.classList.toggle('flag', A.fl.includes(v.q.i)); b.setAttribute('aria-label', `سؤال ${i + 1}${full ? '، متجاوب' : ''}${A.fl.includes(v.q.i) ? '، متعلّم للمراجعة' : ''}`); }); left.textContent = `${a} من ${V.length}`; };
    const body = P.parts.map(p => h('section', { class: 'part' }, p.t ? h('h2', {}, p.t, p.note ? h('small', {}, p.note) : null) : null, p.q.map(q => { no++; const v = view(q, base, { value: A.ans[q.i], no: String(no), on: x => { if (x === null || x === undefined) delete A.ans[q.i]; else A.ans[q.i] = x; state(); save(); } }), f = h('button', { type: 'button', class: 'flagb', 'aria-pressed': String(A.fl.includes(q.i)), 'aria-label': 'علّمه للمراجعة', onclick: () => { const i = A.fl.indexOf(q.i); i < 0 ? A.fl.push(q.i) : A.fl.splice(i, 1); f.setAttribute('aria-pressed', String(i < 0)); state(); save(); } }, icon('flag')); if (!free || t === 'hw') $('header', v.el).append(f); V.push(v); return v.el; })));
    V.forEach((v, i) => nav.append(h('li', {}, h('button', { type: 'button', onclick: () => { v.el.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); v.el.focus({ preventScroll: true }); } }, String(i + 1)))));
    const intro = t === 'hw' && D.hw[n - 1].p ? h('p', { class: 'about', html: rich(D.hw[n - 1].p) }) : null, H = t === 'hw' ? S.hw[n - 1] : null;
    el.replaceChildren(bar(async () => { if (free) { save(true); leave(); return; } if (await ask('تخرج من اللجنة؟', 'الوقت هيفضل ماشي، وإجاباتك محفوظة. تقدر ترجع قبل ما الوقت يخلص.', [['كمّل الامتحان', 0, 'main'], ['اخرج', 1]])) leave(); }, free ? null : face), h('div', { class: 'xstage' }, h('div', { class: 'paper sheet' }, h('div', { class: 'phead' }, h('span', {}, 'جامعة التراكات'), h('span', {}, C.code)), h('h1', {}, isTwo ? `${NAME[t]}، الدور التاني` : nameOf(C, k)), H ? h('p', { class: 'pc' }, H.state === 'late' ? `متأخر ${days(H.days)}: أعلى درجة ممكنة ${H.keep}` : `آخر معاد ${full(H.due)}`) : null, intro, body, h('div', { class: 'handin' }, h('p', {}, free ? 'لما تخلص سلّم، والتصحيح في ساعتها.' : 'راجع اللي علّمته قبل ما تسلّم.'), h('button', { type: 'button', class: 'btn main big', onclick: () => hand() }, t === 'drill' ? 'صحّح' : 'سلّم الورقة')))),
      h('footer', { class: 'xfoot' }, left, nav, h('button', { type: 'button', class: 'btn main', onclick: () => hand() }, 'سلّم')));
    state(); if (!free) { let said = {}; const beat = () => { const s = (A.end - Date.now()) / 1000; face.textContent = clock(s); face.classList.toggle('low', s < 300); if (s <= 0) { stop(); submit(true); return; } for (const [at, m] of [[300, 'فاضل 5 دقايق'], [60, 'فاضل دقيقة']]) if (s <= at && s > at - 5 && !said[at]) { said[at] = 1; K.toast(m); } }; clearInterval(timer); timer = setInterval(beat, 500); beat(); }
    document.addEventListener('visibilitychange', hidden); addEventListener('pagehide', unload);
  };
  const hand = async () => {
    const need = P.parts.flatMap(p => p.pick ? [] : p.q).filter(q => A.ans[q.i] === undefined), few = P.parts.filter(p => p.pick && p.q.filter(q => A.ans[q.i] !== undefined).length < p.pick), no = q => V.findIndex(v => v.q === q) + 1;
    const text = [need.length ? `سايب ${ques(need.length)} فاضي: ${need.slice(0, 12).map(no).join('، ')}${need.length > 12 ? '…' : ''}.` : '', ...few.map(p => `«${p.t}» محتاج ${p.pick} إجابات.`), A.fl.length ? `ومعلّم على ${ques(A.fl.length)} للمراجعة.` : ''].filter(Boolean).join(' ') || 'كل الأسئلة متجاوبة.';
    if (await ask(t === 'drill' ? 'نصحّح؟' : 'تسلّم الورقة؟', text, [[t === 'drill' ? 'صحّح' : 'سلّم', 1, 'main'], ['راجع تاني', 0]])) submit(false);
  };

  /* ---- after: the red pen goes down the paper ---- */
  const submit = async forced => {
    if (over) return; stopClock(); if (forced) A.end = Math.min(A.end, Date.now()); save(true); over = true; const Q = P.parts.flatMap(p => p.q), res = {}, dots = h('ol', { class: 'qnav live' }, Q.map((q, i) => h('li', {}, h('span', {}, String(i + 1))))), say = h('p', { role: 'status' }, forced ? 'الوقت خلص، والورقة اتسلّمت.' : 'الورقة اتسلّمت.'); $$('dialog[open]').forEach(d => d.close());
    el.replaceChildren(bar(leave), h('div', { class: 'xstage' }, h('div', { class: 'paper marking' }, h('h1', {}, 'بيتصحّح'), say, dots)));
    for (const [i, q] of Q.entries()) {
      const a = A.ans[q.i]; let r = null; const d = dots.children[i]; d.className = 'at'; if (['code', 'sql'].includes(q.k) || (q.k === 'essay' && a)) say.textContent = q.k === 'essay' ? 'المعيد بيقرا المقالي…' : 'الكود بيتجرّب على كل الحالات…';
      try { r = await mark(q, a, { ...base }); if (r.retry) r = await mark(q, a, { ...base }); if (r.m === null) { await Promise.race([T.ready, new Promise(f => setTimeout(f, 6000))]); r = T.can() ? await T.essay(q, a, C.name, C.lang).catch(() => ({ m: null })) : { m: null }; } else if (r.retry) r = { m: null, stuck: 1 }; } catch { r = { m: null, stuck: 1 }; }
      res[q.i] = r; d.className = r.m === null ? 'wait' : r.m >= 0.99 ? 'yes' : r.m > 0 ? 'half' : 'no'; if (!calm()) await new Promise(f => setTimeout(f, 60));
    }
    const at = Math.min(Date.now(), A.end || Infinity), rec = { seed: A.seed, ids: Q.map(q => q.i), ans: A.ans, res, at, took: Math.round((at - A.at) / 1000), away: A.away || 0, cap: t === 'hw' ? S.hw[n - 1].keep : A.cap || 100, late: t === 'hw' ? S.hw[n - 1].days : 0 };
    K.attempt(id).put(rec); settle(rec); notebook(Q, res); K.run.set(key, null); K.report(); A = null; marked(rec, true);
  };
  /* the mark that goes in the book; a question that still waits for its mark counts as nothing for now */
  const settle = rec => {
    const m = Object.fromEntries(Object.entries(rec.res).map(([i, r]) => [i, r.m || 0])), sum = score(P, m), raw = Math.round(sum.p * 10) / 10, hang = Object.values(rec.res).some(r => r.m === null);
    const p = t === 'hw' ? Math.round(raw * rec.cap) / 100 : Math.min(raw, rec.cap), was = book.map[key], out = { p, raw, got: Math.round(sum.got * 100) / 100, of: sum.of, at: rec.at, ...(rec.cap < 100 ? { cap: rec.cap } : {}), ...(hang ? { hang: 1 } : {}) };
    if (!once) { out.n = ((was || {}).n || 0) + (was && was.at === rec.at ? 0 : 1); out.top = Math.max(p, (was || {}).top || 0); if (t === 'mock') out.u = [...new Set([...((was || {}).u || []), ...P.parts.flatMap(x => x.q).filter(q => q.b === 'x').map(q => q.i)])]; }
    if (isTwo) { const first = was && was.first !== undefined ? was.first : was ? was.p : 0; Object.assign(out, { first, again: 1, p: Math.max(first, p) }); } book.set(key, out); return out;
  };
  const notebook = (Q, res) => { const now = today(Date.now()), put = {}; Q.forEach(q => { const r = res[q.i]; if (q.k === 'essay' || r.m === null) return; const mk = `${c}:${q.i}`, old = K.miss.map[mk], good = r.m >= 0.99; if (good && !old) return; put[mk] = again(old, good, now); }); if (Object.keys(put).length) K.miss.put(put); };

  /* ---- the marked paper ---- */
  const marked = (rec, fresh) => {
    P = build(rec.seed); const ids = P.parts.flatMap(p => p.q).map(q => q.i).join(); if (rec.ids && rec.ids.join() !== ids) { const by = Object.fromEntries([...D.q, ...D.hw.flatMap(x => x.q)].map(q => [q.i, q])); P = { ...P, parts: [{ q: rec.ids.map(i => by[i]).filter(Boolean) }] }; P.of = P.parts[0].q.reduce((a, q) => a + POINTS[q.k], 0); }
    base.seed = rec.seed; const b = book.map[key] || settle(rec), Q = P.parts.flatMap(p => p.q), wrong = Q.filter(q => rec.res[q.i] && rec.res[q.i].m !== null && rec.res[q.i].m < 0.99), head = h('div', { class: 'result' }), list = h('div', {});
    const top = () => {
      const r = book.map[key], by = {}; Q.forEach(q => { if (!q.l || rec.res[q.i].m === null) return; const x = by[q.l] ||= [0, 0]; x[0] += (rec.res[q.i].m || 0) * POINTS[q.k]; x[1] += POINTS[q.k]; }); const weak = Object.entries(by).filter(([, x]) => x[0] / x[1] < 0.6).map(([l]) => +l), hang = Q.filter(q => rec.res[q.i].m === null);
      const nextUp = t === 'quiz' ? [`ادخل محاضرة ${n}`, `#${c}-l${n}`] : ['النهارده', S ? `#${c}-today` : `#${c}`], shown = isTwo ? r.p : r.p;
      head.replaceChildren(h('div', { class: 'score' + (fresh ? ' fresh' : '') }, ring(), h('b', {}, num(shown, 0)), h('span', {}, 'من 100')), h('div', { class: 'rt' }, h('h1', {}, t === 'quiz' && n === 1 ? (r.p >= 70 ? 'بداية قوية' : 'تمام، هنبني من الأول') : once && (r.p >= 50 || big2) ? grade(r.p) : once ? 'محتاج مراجعة' : r.p >= 85 ? 'جاهز' : r.p >= 65 ? 'قرّبت' : 'محتاج مراجعة'), h('p', {}, `${num(r.got, 2)} من ${r.of}${rec.took ? `، في ${mins(Math.max(1, Math.round(rec.took / 60)))}` : ''}${rec.away ? `، وخرجت من الصفحة ${count(rec.away, 'مرة', 'مرتين', 'مرات', 'مرة')}` : ''}`),
        isTwo ? h('p', {}, `الدور الأول كان ${num(r.first, 0)}، وبيتحسب لك الأحسن.`) : r.cap && r.raw > r.p ? h('p', {}, `جبت ${num(r.raw, 0)}، واتحسبت ${num(r.p, 0)} بسبب التأخير.`) : null, hang.length ? h('p', { class: 'why' }, `${hang.length > 1 ? `${ques(hang.length)} لسه ما اتصحّحوش، ومحسوبين صفر لحد ما يتصحّحوا` : 'سؤال لسه ما اتصحّحش، ومحسوب صفر لحد ما يتصحّح'}. هتلاقي${hang.length > 1 ? 'هم' : 'ه'} تحت.`) : null, weak.length && t !== 'hw' && weak.length < 6 ? h('p', {}, 'راجع: ', weak.map((l, i) => [i ? '، ' : '', h('a', { href: `#${c}-l${l}` }, `محاضرة ${l}`)])) : null, wrong.length ? h('p', {}, wrong.length > 1 ? `${ques(wrong.length)} دخلوا دفتر الغلط، وهيرجعوا لك بعد يوم.` : 'سؤال واحد دخل دفتر الغلط، وهيرجع لك بعد يوم.') : null,
        h('div', { class: 'row' }, h('a', { class: 'btn main', href: nextUp[1] }, nextUp[0]), !once ? h('button', { type: 'button', class: 'btn', onclick: () => { over = false; cover(); } }, 'واحد جديد') : null, (t === 'mid' || t === 'fin') && S && K.stand(c)[t].again && !isTwo ? h('a', { class: 'btn', href: `#${c}-${t}-2` }, 'ادخل الدور التاني') : null)));
    };
    let no = 0; list.append(...P.parts.map(p => h('section', { class: 'part' }, p.t ? h('h2', {}, p.t, p.note ? h('small', {}, p.note) : null) : null, p.q.map(q => {
      no++; const v = view(q, base, { value: rec.ans[q.i], no: String(no) }), r = rec.res[q.i], done = x => { rec.res[q.i] = x; K.attempt(id).set('res', { ...rec.res }); settle(rec); top(); }; if (r.m === null) wait2(q, v, rec, done, r); else { v.show(r); if (r.parts) parts(q, v, r); appealable(q, v, rec, done); } return v.el;
    }))));
    top(); el.replaceChildren(bar(leave), h('div', { class: 'xstage' }, h('div', { class: 'paper sheet done' }, h('div', { class: 'phead' }, h('span', {}, 'جامعة التراكات'), h('span', {}, `${C.code} · ${t === 'hw' ? `اسايمنت ${n}` : nameOf(C, k)}`)), head, list))); if (fresh) $('.xstage', el).scrollTop = 0; dropPencil();
  };
  const parts = (q, v, r) => { const li = $$('.rub li', v.el); r.parts.forEach((m, i) => { if (li[i]) $('b', li[i]).textContent = `${num(m)} / ${q.r[i][1]}`; }); const a = $('.after', v.el); a.prepend(h('p', { class: 'mini' }, r.by === 'claude' ? 'صحّحه Claude بمعايير الدرجات.' : 'إنت اللي صحّحته بالإجابة النموذجية.')); if (r.fixed) a.append(T.mended(r.fixed, C.lang)); };
  /* an essay nobody could mark: he compares it with the model answer and marks each line himself; a dead code runner: try again */
  const wait2 = (q, v, rec, done, r) => {
    const a = $('.after', v.el); if (r.stuck || q.k !== 'essay') { const b = h('button', { type: 'button', class: 'btn', onclick: async () => { b.disabled = true; const x = await mark(q, rec.ans[q.i], base); b.disabled = false; if (x.retry || x.m === null) { K.toast('المشغّل لسه واقف. جرّب بعد شوية.'); return; } v.show(x); done(x); } }, 'صحّحه دلوقتي'); a.append(h('p', { class: 'why' }, 'ما اتصحّحش: مشغّل الكود ما قامش.'), b); return; }
    v.show({ m: 0 }); $('.after', v.el).replaceChildren(); v.el.classList.remove('no', 'marked'); const got = q.r.map(() => null), sol = solution(q, base), form = h('div', { class: 'self' }, h('b', {}, 'صحّح لنفسك: قارن إجابتك بالنموذجية'), sol, q.r.map(([x, m], i) => h('div', { class: 'srow' }, h('span', { html: rich(x) }), h('span', { class: 'seg', role: 'radiogroup', 'aria-label': plain(x) }, [[0, 'لأ'], [m / 2, 'نص'], [m, 'كاملة']].map(([val, t2]) => { const b = h('button', { type: 'button', role: 'radio', 'aria-checked': 'false', onclick: () => { got[i] = val; $$('button', b.parentNode).forEach(z => z.setAttribute('aria-checked', String(z === b))); if (got.every(z => z !== null)) { const x2 = { m: got.reduce((s, z) => s + z, 0) / q.r.reduce((s, z) => s + z[1], 0), parts: got.slice(), by: 'self' }; v.show(x2); parts(q, v, x2); done(x2); } } }, t2); return b; }))))); $('.after', v.el).append(form);
    T.whenReady(() => { if (!form.isConnected) return; const b = h('button', { type: 'button', class: 'btn main', onclick: async () => { b.disabled = true; b.textContent = 'بيقرا…'; try { const x = await T.essay(q, rec.ans[q.i], C.name, C.lang); v.show(x); parts(q, v, x); done(x); } catch (e) { K.toast(T.problem(e)); b.disabled = false; b.textContent = 'خلّي المعيد يصحّحه'; } } }, 'خلّي المعيد يصحّحه'); form.prepend(b); });
  };
  /* typed answers can be appealed once: the machine compares letters, the teacher compares meanings */
  const appealable = (q, v, rec, done) => {
    const r = rec.res[q.i], a = rec.ans[q.i]; if (r.m >= 0.99 || r.ap || a === undefined || !['tf', 'fill', 'write', 'out', 'order'].includes(q.k) || (q.k === 'tf' && !r.doubt)) return; if (q.k === 'fill' && q.c && !K.spoken(c)) return; if ((q.k === 'order' && q.g !== 'txt') || q.k === 'out') return;
    T.whenReady(() => { const b = h('button', { type: 'button', class: 'btn small', onclick: async () => {
      b.disabled = true; b.textContent = 'بيتراجع…'; const mine = q.k === 'tf' ? a.f : q.k === 'order' ? a.map(i => q.c.split('\n').filter(x => x.trim())[i]).join(' ثم ') : Array.isArray(a) ? a.join(' | ') : a, right = q.k === 'tf' ? q.fix.join(' أو ') : q.k === 'fill' ? q.a.map(x => x[0]).join(' | ') : q.k === 'order' ? q.c.split('\n').filter(x => x.trim()).join(' ثم ') : q.a.join(' أو ');
      try { const x = await T.appeal(q, mine, right, C.name, K.spoken(c)), z = { ...r, ap: 1, m: x.ok ? 1 : r.m, note: (x.ok ? 'التظلّم اتقبل. ' : 'التظلّم اترفض. ') + x.note }; v.show(z); done(z); } catch (e) { K.toast(T.problem(e)); b.disabled = false; b.textContent = 'قدّم تظلّم'; }
    } }, 'قدّم تظلّم'); $('.after', v.el).append(b); });
  };

  const stopClock = () => { clearInterval(timer); clearTimeout(wait); wait = 0; document.removeEventListener('visibilitychange', hidden); removeEventListener('pagehide', unload); }, stop = () => { flush(); stopClock(); };
  const old = K.attempt(id).map, showOld = once && book.map[key] && !A && !(isTwo && !old.at);
  if (showOld && old.at) marked(old); else if (showOld) { const L = h('div', { class: 'xstage' }, h('p', { class: 'wait' }, 'الورقة بتتجاب…')); el.replaceChildren(bar(leave), L); let shown = false; K.onNews(() => { const m = K.attempt(id).map; if (!shown && m.at && el.isConnected) { shown = true; marked(m); } }); setTimeout(() => { if (!shown && el.isConnected) L.replaceChildren(h('p', { class: 'wait' }, 'الورقة دي مش على الجهاز ده لسه. افتحها والنت شغال.')); }, 9000); }
  else if (A) { if (!free && A.end <= Date.now()) { P = build(A.seed); base.seed = A.seed; el.replaceChildren(bar(leave)); setTimeout(() => submit(true)); } else sit(); } else if (t === 'hw') { A = { seed: 'h', at: Date.now(), ans: {}, fl: [], away: 0 }; sit(); } else cover();
  return { el, stop, busy: () => !!(A && !free && !over) };
};

/* the seat number as the printed grid of digits, one filled in each column */
export const seat = seed => { const r = dice('seat' + seed), D = Array.from({ length: 5 }, () => Math.floor(r() * 10)); return h('figure', { class: 'seat' }, h('figcaption', {}, 'رقم الجلوس'), h('div', { class: 'digits', dir: 'ltr' }, D.map(d => h('b', {}, String(d)))), h('div', { class: 'dots', dir: 'ltr', 'aria-hidden': 'true' }, D.map(d => h('span', {}, Array.from({ length: 10 }, (_, i) => h('i', { class: i === d ? 'on' : '' }, String(i))))))); };
export const sign = path => h('svg', { viewBox: '0 0 300 110', class: 'sig', role: 'img', 'aria-label': 'الإمضاء' }, h('path', { d: /^[ML\d. ]*$/.test(path) ? path : '' }));
const ring = () => h('span', { class: 'hoop red', 'aria-hidden': 'true', html: '<svg viewBox="0 0 200 140" preserveAspectRatio="none"><path pathLength="1" d="M168 24C130 2 60 4 28 34 0 62 14 112 74 128c56 14 118-4 122-54C198 34 150 8 92 14"/></svg>' });
