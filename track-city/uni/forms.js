/* The registration form: he fills bubbles, and the whole term draws itself beside them. Also the same form for changing days later. */
import { h, $, $$, bubble, fill, ask, icon, DAYS, WEEK, full, short, hour, mins, hours, weeks, lects, count, num, calm } from './ui.js';
import * as K from './store.js';
import { term, today, plus, date, sat, look, moved, iso, sessions } from './engine.js';
import { seat, sign } from './exam.js';

const INITIAL = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'], INKS = ['a', 'b', 'c'];
export const inkOf = id => INKS[Math.max(0, K.enrolled().findIndex(c => c.id === id)) % 3];

/* ---- the term as a printed sheet: weeks down, days across. `list` holds {e, S?, ink}; `pick` makes the days buttons ---- */
export const termSheet = (list, { now = Date.now(), pick, small } = {}) => {
  const t = today(now), at = {}; let a = '9999', z = '0';
  list.forEach(({ e, S, ink }) => {
    const slots = S ? S.slots : term(e), first = slots[0].d, last = slots[slots.length - 1].d; if (first < a) a = first; if (last > z) z = last;
    slots.forEach(s => (at[s.d] ||= []).push({ e, S, ink, s, lec: s.k[0] === 'l' ? +s.k.slice(1) : 0 }));
    for (let d = plus(first, 1); d < last; d = plus(d, 1)) { const w = date(d).getDay(), off = (e.off || []).some(([x, y]) => d >= x && d <= y); if (off) (at[d] ||= []).push({ e, ink, off: true }); else if (e.st.includes(w) && !(at[d] || []).some(x => x.e === e)) (at[d] ||= []).push({ e, S, ink, study: true }); }
  });
  const rows = Math.floor((date(z) - date(sat(a))) / 6048e5 + 0.02) + 1, el = h('div', { class: 'term1' + (small ? ' small' : ''), role: pick ? 'group' : 'img', 'aria-label': 'جدول الترم' }, h('div', { class: 'tr hd', 'aria-hidden': 'true' }, h('span'), WEEK.map(d => h('span', {}, INITIAL[d]))));
  for (let r = 0; r < rows; r++) { const s0 = plus(sat(a), r * 7); el.append(h('div', { class: 'tr' }, h('b', { class: 'mark', 'aria-hidden': 'true' }, String(r + 1)), WEEK.map((_, i) => {
    const d = plus(s0, i), X = at[d] || [], main = X.filter(x => x.s), study = X.find(x => x.study), off = X.find(x => x.off), out = d < a || d > z;
    const inner = main.length ? main.slice(0, 2).map(x => { const L = x.S && x.lec ? x.S.lec[x.lec - 1] : null, ex = !x.lec && x.S ? x.S[x.s.k] : null, st = L ? (L.done ? 'done' : L.missed ? 'miss' : '') : ex ? (ex.rec ? 'done' : ex.over ? 'miss' : '') : ''; return h('i', { class: `dot ink-${x.ink} ${x.lec ? 'lec' : 'ex'} ${st}` }, x.lec ? String(x.lec) : x.s.k === 'mid' ? 'م' : 'ف'); }) : off ? h('i', { class: 'dot off' }) : study ? h('i', { class: `dot st ink-${study.ink}` }) : null;
    const name = pick ? `${full(d)}${main.map(x => '، ' + (x.lec ? `محاضرة ${x.lec}` : x.s.k === 'mid' ? 'الميدترم' : 'الفاينل') + ' ' + K.C(x.e.c).short).join('')}${!main.length && study ? '، مذاكرة' : ''}${off && !main.length ? '، اعتذار' : ''}` : null;
    return pick && X.length ? h('button', { type: 'button', class: 'cell' + (d === t ? ' now' : ''), 'data-d': d, 'aria-label': name, onclick: () => pick(d, X) }, inner, small ? null : h('small', {}, String(+d.slice(8)))) : h('span', { class: 'cell' + (d === t ? ' now' : '') + (out ? ' out' : '') }, inner, small || out ? null : h('small', {}, String(+d.slice(8))));
  }))); }
  return el;
};
export const legend = (exam = true) => h('p', { class: 'legend' }, h('span', {}, h('i', { class: 'dot ink-a lec' }, '1'), 'محاضرة'), h('span', {}, h('i', { class: 'dot ink-a st' }), 'مذاكرة'), exam ? h('span', {}, h('i', { class: 'dot ink-a ex' }, 'م'), 'ميدترم') : null, exam ? h('span', {}, h('i', { class: 'dot ink-a ex' }, 'ف'), 'فاينل') : null);

/* ---- rows of bubbles ---- */
const pickRow = (label, items, now, on, { many = false, max = 9, cls = '' } = {}) => {
  let v = now; const bs = items.map(([x, face, cap, off]) => { const b = bubble(face, { on: many ? v.includes(x) : v === x, role: many ? 'checkbox' : 'radio', name: cap || face, press: () => { if (many) { v = v.includes(x) ? (v.length > 1 ? v.filter(y => y !== x) : v) : [...v, x].slice(-max); } else v = x; draw(); on(v); } }); b._x = x; b.disabled = !!off; return b; });
  const draw = () => bs.forEach(b => fill(b, many ? v.includes(b._x) : v === b._x));
  return h('div', { class: 'bubrow ' + cls, role: many ? 'group' : 'radiogroup', 'aria-label': label }, bs.map((b, i) => h('label', { class: 'bl' }, b, items[i][2] ? h('span', {}, items[i][2]) : null)));
};
const timeRow = (label, v, on) => {
  let [H, M] = v.split(':').map(Number); const send = () => on(`${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`), half = () => H >= 12;
  return h('div', { class: 'time1' }, pickRow(label, Array.from({ length: 12 }, (_, i) => [i + 1, String(i + 1)]), H % 12 || 12, x => { H = x % 12 + (half() ? 12 : 0); send(); }, { cls: 'twelve' }), h('div', { class: 'pair' }, pickRow('صباحًا ولا مساءً', [['am', 'ص', 'الصبح'], ['pm', 'م', 'بالليل']], half() ? 'pm' : 'am', x => { H = H % 12 + (x === 'pm' ? 12 : 0); send(); }), pickRow('الدقايق', [[0, '00', 'بالظبط'], [30, '30', 'ونص']], M, x => { M = x; send(); })));
};
/* a pad to sign on with a finger; the drawing is kept as one short path */
const signPad = (v, on) => {
  let path = v || ''; const line = h('path', { d: path }), svg = h('svg', { viewBox: '0 0 300 110', class: 'sig pad', role: 'img', 'aria-label': 'مكان الإمضاء' }, line); let last = null;
  const at = e => { const r = svg.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 300), Math.round((e.clientY - r.top) / r.height * 110)]; };
  svg.addEventListener('pointerdown', e => { e.preventDefault(); svg.setPointerCapture(e.pointerId); last = at(e); path += `M${last[0]} ${last[1]}`; });
  svg.addEventListener('pointermove', e => { if (!last) return; const p = at(e); if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 3 || path.length > 3600) return; path += `L${p[0]} ${p[1]}`; last = p; line.setAttribute('d', path); });
  const end = () => { if (last) { last = null; line.setAttribute('d', path); on(path); } }; svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  return h('div', { class: 'signbox' }, svg, h('button', { type: 'button', class: 'btn small', onclick: () => { path = ''; line.setAttribute('d', ''); on(''); } }, 'امسح'));
};

const LENS = [60, 75, 90, 120], STUDY = [30, 45, 60, 90];
const fresh = c => { const t = today(Date.now()), taken = K.enrolled().flatMap(x => K.en.map[x.id].days), pairs = [[0, 3], [1, 4], [6, 2]].find(p => !p.some(d => taken.includes(d))) || [0, 3]; return { c, from: plus(sat(t), 7), days: pairs, at: '20:00', len: 75, st: [6, 0, 1, 2, 3, 4].filter(d => !pairs.includes(d)), sat: '21:00', sl: 60, off: [] }; };

export const register = ({ go, c, edit }) => {
  const mine = K.enrolled().map(x => x.id), open = K.cat.filter(x => !mine.includes(x.id)); if (!edit && !open.length) return { el: h('section', { class: 'wall' }, h('div', { class: 'sheet pad' }, h('h1', {}, 'سجّلت كل المواد'), h('p', {}, 'ركّز في اللي معاك.'), h('a', { class: 'btn main', href: '#today' }, 'النهارده'))) };
  const kept = K.draft.get('form', null), first = c && open.some(x => x.id === c) ? c : (kept && open.some(x => x.id === kept.c) ? kept.c : (open[0] || {}).id);
  let F = edit ? { ...K.en.map[edit] } : { ...(kept && kept.from >= today(Date.now()) ? { ...kept, c: first } : fresh(first)) }, name = K.me.map.name || '', sig = K.me.map.sig || '', vow = !!edit;
  const S0 = edit ? K.stand(edit) : null, side = h('div', { class: 'prev' }), form = h('div', { class: 'form' }), sum = h('p', { class: 'sum' }), quick = h('p', { class: 'quick', role: 'status' });
  const plan = () => edit ? moved(S0, { days: F.days, at: F.at, len: F.len, st: F.st, sat: F.sat, sl: F.sl }) : F;
  const paint = () => {
    const e = plan(), s = term(e), C = K.C(F.c), a = s[0], z = s[15], wk = z.week, load = F.days.length * F.len + F.st.length * F.sl, others = K.enrolled().filter(x => x.id !== edit), clash = others.filter(x => { const o = K.en.map[x.id]; return o.days.some(d => F.days.includes(d)) && Math.abs(+o.at.slice(0, 2) * 60 + +o.at.slice(3) - +F.at.slice(0, 2) * 60 - +F.at.slice(3)) < Math.max(o.len, F.len); });
    if (!edit) K.draft.set('form', F); side.replaceChildren(h('h2', {}, C.name), termSheet([{ e, ink: 'a' }], { small: true }), legend(), h('dl', { class: 'facts' }, [['أول محاضرة', short(a.d)], ['الميدترم', short(s[7].d)], ['الفاينل', short(z.d)]].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))), sum);
    sum.textContent = `${weeks(wk)}، وكل أسبوع حوالي ${num(load / 60)} ساعة: ${lects(F.days.length)} و${count(F.st.length, 'يوم', 'يومين', 'أيام', 'يوم')} مذاكرة.${clash.length ? ` خد بالك: نفس معاد ${clash.map(x => x.short).join(' و')}.` : ''}`;
    quick.textContent = `${weeks(wk)}، والفاينل ${short(z.d)}`;
  };
  const row = (t, hint, ...kids) => h('section', { class: 'fs' }, h('h2', {}, t), hint ? h('p', { class: 'mini' }, hint) : null, kids);
  const draw = () => {
    const days1 = WEEK.map(d => [d, INITIAL[d], DAYS[d]]), days2 = h('div', {}), dayRow = () => days2.replaceChildren(pickRow('أيام المذاكرة', WEEK.map(d => [d, INITIAL[d], DAYS[d], F.days.includes(d)]), F.st, v => { F.st = v; paint(); }, { many: true, cls: 'seven' })); dayRow();
    const t0 = today(Date.now()), next = plus(sat(t0), 7), day = h('input', { type: 'date', id: 'uFrom', value: F.from, min: t0, 'aria-label': 'تاريخ البداية' }); day.addEventListener('change', () => { if (day.value && day.value >= t0) { F.from = day.value; paint(); } });
    const cards = edit ? null : h('div', { class: 'cards', role: 'radiogroup', 'aria-label': 'المادة' }, open.map(C => { const b = bubble(String(K.cat.indexOf(C) + 1), { on: F.c === C.id, role: 'radio', name: C.name }), l = h('label', { class: 'card' + (F.c === C.id ? ' on' : ''), onclick: ev => { ev.preventDefault(); F.c = C.id; $$('.card', form).forEach(x => { x.classList.toggle('on', x === l); fill($('.bub', x), x === l); }); paint(); } }, b, h('span', {}, h('b', {}, C.name), h('small', {}, C.gain))); return l; }));
    const nm = h('input', { type: 'text', id: 'uName', class: 'hand', value: name, maxlength: '40', autocomplete: 'off', placeholder: 'اكتب اسمك' }); nm.addEventListener('input', () => { name = nm.value; });
    form.replaceChildren(...[
      cards ? row('المادة', 'كل مادة 14 محاضرة وميدترم وفاينل.', cards) : null,
      edit ? null : row('تبدأ إمتى؟', null, h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small', onclick: () => { F.from = day.value = plus(t0, 1); paint(); } }, 'من بكرة'), h('button', { type: 'button', class: 'btn small', onclick: () => { F.from = day.value = next; paint(); } }, 'السبت الجاي'), day)),
      row('أيام المحاضرات', 'محاضرة أو محاضرتين في الأسبوع.', pickRow('أيام المحاضرات', days1, F.days, v => { F.days = v.slice().sort(); F.st = F.st.filter(d => !v.includes(d)); if (!F.st.length) F.st = [WEEK.find(d => !v.includes(d))]; dayRow(); paint(); }, { many: true, max: 2, cls: 'seven' })),
      row('المحاضرة الساعة كام؟', null, timeRow('ساعة المحاضرة', F.at, v => { F.at = v; paint(); }), pickRow('مدة المحاضرة', LENS.map(x => [x, String(x), 'دقيقة']), F.len, v => { F.len = v; paint(); }, { cls: 'four' })),
      row('أيام المذاكرة', 'الجدول هيقولك تعمل إيه في كل يوم منهم.', days2, timeRow('ساعة المذاكرة', F.sat, v => { F.sat = v; paint(); }), pickRow('وقت المذاكرة', STUDY.map(x => [x, String(x), 'دقيقة']), F.sl, v => { F.sl = v; paint(); }, { cls: 'four' })),
      edit ? null : row('الاسم والإمضاء', 'بيتكتبوا على ورق الامتحان والشهادة.', h('label', { class: 'fld' }, h('span', {}, 'الاسم'), nm), signPad(sig, v => { sig = v; })),
      edit ? null : h('section', { class: 'fs vow' }, h('label', { class: 'bl long' }, bubble('✓', { on: vow, role: 'checkbox', name: 'أتعهد', press: e => { vow = !vow; fill(e.currentTarget, vow); } }), h('span', {}, 'أتعهد أحضر في معادي، وأسلّم في معادي، وما أفتحش إجابة قبل ما أحاول.'))),
      h('button', { type: 'button', class: 'btn main big', id: 'uGo', onclick: () => save() }, edit ? 'غيّر المواعيد' : 'سجّل الترم')].filter(Boolean)); paint();
  };
  const save = async () => {
    if (edit) { K.en.set(edit, plan()); K.toast('المواعيد اتغيّرت، واللي فات زي ما هو.'); go('#plan'); return; }
    if (!name.trim()) { K.toast('اكتب اسمك الأول.'); $('#uName').focus(); return; } if (!vow) { K.toast('ظلّل التعهد الأول.'); $('.vow').scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); $('.vow .bub').focus({ preventScroll: true }); return; }
    const e = { ...F, days: F.days.slice(), seed: Math.floor(Math.random() * 9e5) + 1e5, on: Date.now() }; K.me.put({ name: name.trim(), sig }); K.en.set(F.c, e); K.draft.set('form', null); K.report(); done(e);
  };
  const done = e => { const C = K.C(e.c), S = K.stand(e.c), s = S.slots; el.replaceChildren(h('div', { class: 'field tall' }, h('div', { class: 'in' }, idCard(e.c), h('h1', {}, 'اتسجّلت'), h('p', {}, `أول محاضرة ${full(s[0].d)} الساعة ${hour(e.at)}. قبلها كويز صغير يعرف مستواك، وتقدر تعمله دلوقتي.`), h('div', { class: 'row' }, h('a', { class: 'btn main big', href: '#today' }, 'يلا نبدأ'), h('a', { class: 'btn big', href: '#plan' }, 'شوف الجدول'))))); scrollTo(0, 0); };
  draw(); const el = h('div', { class: 'reg' }, h('header', { class: 'field low' }, h('div', { class: 'in' }, h('h1', {}, edit ? 'غيّر المواعيد' : 'استمارة تسجيل'), h('p', {}, edit ? 'اللي فات بيفضل زي ما هو، والباقي بيتحرّك على الأيام الجديدة.' : 'ظلّل اختياراتك، والترم كله بيترسم قدامك.'))), h('div', { class: 'in two' }, h('aside', { class: 'sheet pad' }, side), h('div', { class: 'sheet pad marks' }, form)), h('div', { class: 'dock' }, quick, h('button', { type: 'button', class: 'btn main', onclick: () => save() }, edit ? 'غيّر' : 'سجّل')));
  return { el };
};

/* the student card */
export const idCard = c => { const C = K.C(c), S = K.stand(c), e = K.en.map[c]; return h('div', { class: 'idc', role: 'img', 'aria-label': `كارنيه ${K.me.map.name || ''}` }, h('div', { class: 'idh' }, h('b', {}, 'جامعة التراكات'), h('span', {}, 'كارنيه طالب')), h('div', { class: 'idb' }, seat(e.seed), h('div', {}, h('b', { class: 'hand' }, K.me.map.name || ''), h('p', {}, C.name), h('p', {}, `ساري لحد ${short(S.slots[15].d)}`), K.me.map.sig ? sign(K.me.map.sig) : null)), h('div', { class: 'stamp on hit', 'aria-hidden': 'true' }, h('b', {}, 'مقيّد'))); };
