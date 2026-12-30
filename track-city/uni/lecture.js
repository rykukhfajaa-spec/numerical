/* One lecture from its door to its summary: who may go in, the slides, the attendance stamp, then the practice. */
import { h, $, rich, icon, full, short, hour, mins, count, num } from './ui.js';
import * as K from './store.js';
import { today } from './engine.js';
import { player, say, noun } from './slides.js';
import { bench } from './editor.js';
import { webBench } from './web.js';
import { apiBench } from './wire.js';
import { panel, whenReady, correct, mended, problem } from './teacher.js';
import { wordsOf } from './tongue-lab.js';
import { accents } from './questions.js';

const STAMP = { on: 'حضر', late: 'متأخر', made: 'تعويض', try: 'تجربة' };
export const stamp = (how, when, cls = '') => h('div', { class: `stamp ${how} ${cls}`, role: 'img', 'aria-label': `${STAMP[how]}${when ? ' ' + full(today(when)) : ''}` }, h('b', {}, STAMP[how]), when ? h('span', {}, `${short(today(when))}، ${hour(when)}`) : null);
const wall = (t, p, ...links) => h('section', { class: 'wall' }, h('div', { class: 'sheet pad' }, h('h1', {}, t), h('p', {}, p), h('div', { class: 'row' }, links.map(([a, b, c]) => h('a', { class: 'btn ' + (c || ''), href: b }, a)))));

export const lecture = async ({ c, n, go }) => {
  const C = K.C(c), S = K.stand(c), key = `${c}:l${n}`, L = S && S.lec[n - 1], home = ['النهارده', `#${c}-today`];
  if (!S && n > 1) return { el: wall('المحاضرة دي للمسجّلين', `سجّل في «${C.name}» والمحاضرات تفتح بالترتيب. أول محاضرة مفتوحة للتجربة.`, ['سجّل', `#${c}-start`, 'main'], ['جرّب أول محاضرة', `#${c}-l1`]) };
  if (L && L.state === 'locked') return { el: L.why === 'mid' ? wall('الميدترم الأول', `محاضرة 8 بتفتح بعد الميدترم، يوم ${full(S.mid.d)}.`, ['الميدترم', `#${c}-mid`, 'main'], home) : wall(`محاضرة ${n - 1} الأول`, `المحاضرات بالترتيب، ومحاضرة ${n - 1} لسه ما حضرتهاش.`, [`ادخل محاضرة ${n - 1}`, `#${c}-l${n - 1}`, 'main'], home) };
  if (L && L.state === 'quiz') return { el: wall(`كويز ${n} على الباب`, `الباب بيفتح بعد الكويز. ${S.quiz[n - 1].late ? 'معاده عدّى، فأعلى درجة 70.' : 'خلّصه وادخل على طول.'}`, [`ادخل كويز ${n}`, `#${c}-q${n}`, 'main'], home) };
  if (L && L.state === 'rest') return { el: wall('كفاية محاضرة واحدة النهارده', `المحاضرة دي معادها ${full(L.d)}. تقدر تاخدها بدري من بكرة، بعد ما تذاكر اللي خدته.`, home, ['الملخص', `#${c}-l${n - 1}`]) };
  const D = await K.course(c); return L && L.done ? summary({ c, n, C, S, D, go }) : hall({ c, n, C, S, D, go, key });
};

const cover = (C, D, n, S) => { const l = D.lec[n - 1], L = S && S.lec[n - 1], w = L ? (today(Date.now()) < L.d ? 'بدري عن معادها، فحضورك كامل.' : L.missed ? 'معادها عدّى، فالحضور بيتحسب تعويض بنص الدرجة.' : Date.now() <= S.quiz[n - 1].shut ? 'في معادها، فحضورك كامل.' : 'عدّى نص ساعة على البداية، فالحضور متأخر.') : 'تجربة من غير تسجيل، فمش هتتحسب.'; return h('article', { class: 'slide cover1' }, h('p', { class: 'no1' }, h('span', {}, 'محاضرة'), h('b', {}, String(n))), h('h1', { tabindex: '-1' }, l.t), h('ul', { class: 'goals' }, l.goal.map(g => h('li', { html: rich(g) }))), h('p', { class: 'mini' }, `${count(l.s.length, 'سلايد', 'سلايدين', 'سلايدات', 'سلايد')}، وبعدهم تطبيق بإيدك. ${w}`), K.spoken(C.id) ? h('p', { class: 'mini' }, 'دوس على أي كلمة أجنبي تسمعها.') : null); };

const hall = ({ c, n, C, S, D, go, key }) => {
  let P0 = null; const real = !!S, was = K.log.map[key] || {}, save = x => real && K.log.set(key, { ...(K.log.map[key] || {}), ...x }), title = `محاضرة ${n}`; let ended = false;
  const T = panel(C.name, `محاضرة ${n}: ${D.lec[n - 1].t}`, `${c}-l${n}`);
  const finish = score => { const box = h('div', {}); const el = h('article', { class: 'slide last' }, h('h1', { tabindex: '-1' }, 'المحاضرة خلصت'), box); el.fill = () => { const { hits, asked } = score(), H = S && S.hw.find(x => x.after === n), now = real ? K.stand(c) : null, l = now && now.lec[n - 1]; box.replaceChildren(stamp(l ? l.how : 'try', Date.now(), 'hit'), asked ? h('p', { class: 'big1' }, `جاوبت ${hits} من ${asked} صح على الطاير`) : '', H ? h('p', {}, `نزل اسايمنت ${H.n}: ${H.t}. آخر معاد ${full(now.hw[H.n - 1].due)}.`) : '', h('p', {}, real ? 'فاضل تطبق بإيدك: التمارين والفيديوهات في الملخص.' : 'عجبتك؟ سجّل وتكمّل من غير ما تعيدها.')); }; return el; };
  const P = player({ D, n, title, start: was.in && !was.at ? was.s || 0 : 0, cover: cover(C, D, n, S), finish: s => { const f = finish(s); P0 = f; return f; }, teacher: T,
    onSlide: i => { if (i === 0) return; const l = K.log.map[key] || {}; save({ in: l.in || Date.now(), s: i }); }, onDone: r => { if (!ended) { ended = true; save({ at: Date.now(), n: r.hits, of: r.asked }); if (real) { K.report(); K.visit(`${C.short}: محاضرة ${n}`, `${c}-l${n}`); } } P0.fill(); }, close: done => { if (done === true) go(real ? `#${c}-l${n}` : `#${c}-start`, true); else go(real ? `#${c}-today` : `#${c}`); } });
  P.el.append(T.el); whenReady(() => { const b = $('[data-teacher]', P.el); if (b) b.hidden = false; });
  return { el: P.el, room: true, stop: () => { P.stop(); T.stop(); } };
};

/* what stays after the lecture: the points, the lessons that explain it on video, and the practice with a bench under each task */
const summary = ({ c, n, C, S, D, go }) => {
  const l = D.lec[n - 1], L = S.lec[n - 1], H = S.hw.find(x => x.after === n), spoken = K.spoken(c), key = `${c}:l${n}`; let off = null;
  const page = h('div', { class: 'page' }, h('header', { class: 'field low' }, h('div', { class: 'in' }, h('p', {}, h('a', { href: `#${c}` }, C.name)), h('h1', {}, `${n}. ${l.t}`), stamp(L.how, L.rec.in || L.rec.at))), h('div', { class: 'in cols2' },
    h('section', {}, h('h2', {}, 'الملخص'), h('ol', { class: 'keyp' }, l.key.map(k => h('li', { html: rich(k) }))), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => replay() }, icon('play'), 'أعد السلايدات'), h('a', { class: 'btn', href: `#${c}-d${n}` }, 'تدريب على المحاضرة')), H ? h('p', { class: 'hint1' }, h('a', { href: `#${c}-h${H.n}` }, `اسايمنت ${H.n}: ${H.t}`), H.rec ? `، جبت ${num(H.rec.p, 0)}` : `، آخر معاد ${full(H.due)}`) : null),
    l.v.length ? h('section', {}, h('h2', {}, 'الدروس على يوتيوب'), h('ul', { class: 'vids' }, l.v.map(v => h('li', {}, h('a', { href: 'https://www.youtube.com/watch?v=' + v[0], target: '_blank', rel: 'noopener' }, h('b', {}, h('bdi', {}, v[1])), h('span', {}, h('bdi', {}, v[3]), `، ${mins(Math.max(1, Math.round(v[2] / 60)))}`)))))) : null,
    spoken ? lexicon(l, C, c) : null,
    h('section', { class: 'wide2' }, h('h2', {}, 'التطبيق'), l.do.map((x, i) => { const id = `do:${key}:${i}`, d = K.draft.get(id, ''); return h('details', { class: 'task', open: !i }, h('summary', {}, h('span', { html: rich(x) })), spoken ? writer(id, d, C, x) : (l.g || C.lang) === 'web' ? lazy(() => webBench({ value: d || l.w, api: D.meta.api, first: l.f, on: v => K.draft.set(id, v) }).el, !i) : (l.g || C.lang) === 'api' ? lazy(() => apiBench({ value: d || (l.w && l.w.py), on: v => K.draft.set(id, v) }).el, !i) : bench({ lang: l.g || C.lang, make: D.meta.make, api: D.meta.api, value: d, on: v => K.draft.set(id, v) }).el); }))));
  const el = h('div', {}, page);
  const replay = () => { const T = panel(C.name, `محاضرة ${n}: ${l.t}`, `${c}-l${n}`), P = player({ D, n, title: `محاضرة ${n}`, review: true, cover: cover(C, D, n, S), finish: () => h('article', { class: 'slide last' }, h('h1', { tabindex: '-1' }, 'دي آخر حاجة'), h('ol', { class: 'keyp' }, l.key.map(k => h('li', { html: rich(k) })))), teacher: T, close: () => { off(); off = null; document.body.classList.remove('inroom'); el.replaceChildren(page); scrollTo(0, 0); } }); off = () => { P.stop(); T.stop(); }; P.el.append(T.el); whenReady(() => { const b = $('[data-teacher]', P.el); if (b) b.hidden = false; }); document.body.classList.add('inroom'); el.replaceChildren(P.el); };
  return { el, stop: () => off && off() };
};
/* a web bench is three editors and a page, so it is made when its task is opened */
const lazy = (make, open) => { const box = h('div', {}); if (open) box.append(make()); else setTimeout(() => { const d = box.closest('details'); if (d) d.addEventListener('toggle', () => { if (d.open && !box.firstChild) box.append(make()); }); }); return box; };
/* the words of the lecture; he can hide their meanings and test himself */
const lexicon = (l, C, c) => {
  const W = wordsOf(l), box = h('section', { class: 'wide2 lex' }), hide = h('button', { type: 'button', class: 'btn small', 'aria-pressed': 'false', onclick: () => { const on = box.classList.toggle('shy'); hide.setAttribute('aria-pressed', String(on)); hide.textContent = on ? 'بيّن المعاني' : 'خبّي المعاني'; } }, 'خبّي المعاني');
  box.append(h('div', { class: 'lexhead' }, h('h2', {}, 'كلمات المحاضرة'), h('div', { class: 'row' }, hide, h('a', { class: 'btn small', href: `#${c}-lab` }, 'راجعها بالكروت'))), h('ul', { class: 'words' }, W.map(w => h('li', { onclick: e => e.currentTarget.classList.toggle('seen') }, say(w[0], C.lang), noun(w, C.lang), h('span', {}, w[1]))))); return box;
};
const writer = (id, d, C, task) => {
  const t = h('textarea', { class: 'lined', rows: '5', dir: 'auto', 'aria-label': 'اكتب هنا', lang: C.lang, spellcheck: 'false' }), box = h('div', { class: 'pad1' }, t), out = h('div', { 'aria-live': 'polite' }); t.value = d; t.addEventListener('input', () => K.draft.set(id, t.value)); const keys = accents({ fg: true, lang: C.lang }, box); if (keys) box.append(keys); box.append(out);
  whenReady(() => { const b = h('button', { type: 'button', class: 'btn small', onclick: async () => { if (!t.value.trim()) { t.focus(); return; } b.disabled = true; b.textContent = 'بيقرا…'; try { const r = await correct(t.value, task, C); out.replaceChildren(...(r.ok ? [h('p', { class: 'why' }, 'مفيش غلط. كمّل.')] : [mended(r.fixed, C.lang), h('ul', { class: 'mendn' }, r.notes.map(x => h('li', { dir: 'auto', html: rich(x) })))])); } catch (e) { K.toast(problem(e)); } b.disabled = false; b.textContent = 'خلّي المعيد يصلّحه'; } }, 'خلّي المعيد يصلّحه'); out.before(h('div', { class: 'row' }, b)); });
  return box;
};
