/* The hall that lists the systems, then the pages of one system: today, the timetable, the syllabus, the marks, the notebook of mistakes, the lab, the assistant's office and the rules. */
import { h, $, $$, rich, bubble, fill, ask, icon, scribble, full, short, hour, mins, weeks, ques, marks as mk, count, far, num, DAYS } from './ui.js';
import * as K from './store.js';
import { today, plus, date, turn, todo, sessions, needed, grade, GRADES, WEIGHT, NEED, EXCUSES, GRACE, calendar, again, at, sat } from './engine.js';
import { termSheet, legend, idCard } from './forms.js';
import { nameOf } from './exam.js';

import { view, mark } from './questions.js';
import { bench } from './editor.js';
import { webBench } from './web.js';
import { apiBench } from './wire.js';

import { tongueLab } from './tongue-lab.js';
import * as T from './teacher.js';

const link = (t, href, cls = 'btn') => h('a', { class: cls, href }, t), yt = v => 'https://www.youtube.com/watch?v=' + v[0];
const head = (t, p, low = true, ...more) => h('header', { class: 'field' + (low ? ' low' : '') }, h('div', { class: 'in' }, h('h1', {}, t), p ? h('p', {}, p) : null, more));

/* ---- the hall: every system in its own ink. His own come first, each with the next thing in it ---- */
const NOW = x => x.late || x.k === 'exam' || (x.at && Date.now() >= x.at && !['next', 'nextStudy'].includes(x.k));
/* the next thing in a system, in one short line: [text, when, urgent] */
const nextIn = (S, now = Date.now()) => {
  const x = turn([S], K.st.map), C = S.C; if (!x) return [S.over && S.marks.now !== null ? `خلص: ${num(S.marks.total, 0)}، ${grade(S.marks.total)}` : 'الترم خلص', '', false];
  if (x.k === 'next') return [x.s.k[0] === 'l' ? `محاضرة ${x.s.k.slice(1)}` : LABEL.exam({ x: x.s.k }), `${full(x.s.d)}، ${hour(x.s.start)}`, false]; if (x.k === 'nextStudy') return ['مذاكرة', `${full(x.s.d)}، ${hour(x.s.start)}`, false];
  if (x.late && x.k !== 'exam') return [x.k === 'hw' ? `اسايمنت ${x.n} متأخر` : `فايتك ${x.k === 'quiz' ? 'كويز' : 'محاضرة'} ${x.n}`, x.k === 'hw' ? `أعلى درجة ${x.keep}` : full(S.lec[x.n - 1].d), true];
  return [x.k === 'quiz' ? `كويز ${x.n} ومحاضرة ${x.n}` : x.k === 'lec' ? `محاضرة ${x.n}` : x.k === 'hw' ? `آخر يوم لاسايمنت ${x.n}` : LABEL[x.k](x, C), x.k === 'exam' ? 'اللجنة مفتوحة' : x.at && now < x.at ? `النهارده ${hour(x.at)}` : 'دلوقتي', NOW(x)];
};
const term16 = S => h('span', { class: 't16', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5, 6, 7, 'mid', 8, 9, 10, 11, 12, 13, 14, 'fin'].map(k => h('i', { class: typeof k === 'string' ? 'ex' + (S && S[k].rec ? ' on' : '') : S && S.lec[k - 1].done ? 'on' : S && S.lec[k - 1].missed ? 'x' : '' })));
export const hall = () => {
  const mine = K.all(), own = mine.map(S => S.c), rest = K.cat.filter(C => !own.includes(C.id)), areas = [...new Set(rest.map(C => C.area))];
  const cover = (C, S) => { const [t, w, hot] = S ? nextIn(S) : []; return h('li', {}, h('a', { class: 'cov inked' + (hot ? ' hot' : ''), style: K.ink(C.id), href: S ? `#${C.id}-today` : `#${C.id}` }, h('span', { class: 'cd' }, C.code), h('b', {}, C.name), S ? h('span', { class: 'nx' }, h('b', { class: hot ? 'late' : '' }, t), w ? h('span', {}, w) : null) : h('p', {}, C.gain), term16(S), S ? h('small', {}, S.begun ? `الأسبوع ${S.week} من ${S.weeks}، حضرت ${S.attended} من 14` : `بيبدأ ${full(S.slots[0].d)}`) : h('small', {}, `14 محاضرة، ${ques(C.q)}، ${C.hw.length} اسايمنتات`))); };
  return h('div', { class: 'hallp' }, h('header', { class: 'field' }, h('div', { class: 'in' }, h('h1', {}, own.length ? 'السيستمات' : 'اختار السيستم'), h('p', {}, own.length ? 'كل سيستم بجدوله وامتحاناته ودرجاته لوحده.' : 'كل واحد فيهم ترم كامل لوحده: منهج، وجدول، وكويز قبل كل محاضرة، واسايمنتات، وميدترم وفاينل ودرجات.'))),
    h('div', { class: 'in' }, own.length ? [h('h2', {}, own.length > 1 ? 'اللي إنت فيهم' : 'اللي إنت فيه'), h('ul', { class: 'covers' }, mine.map(S => cover(S.C, S)))] : null, areas.map(a => [h('h2', {}, a), h('ul', { class: 'covers' }, rest.filter(C => C.area === a).map(C => cover(C)))])));
};
/* what is urgent in his other systems, said on this one's first page */
const elsewhere = c => K.all().filter(S => S.c !== c).map(S => { const x = turn([S], K.st.map); if (!x || !NOW(x)) return null; const [t, w] = nextIn(S); return h('a', { class: 'else inked', style: K.ink(S.c), href: `#${S.c}-today` }, h('b', {}, `سيستم ${S.C.short}: ${t}`), h('span', {}, w)); }).filter(Boolean);

/* ---- today ---- */
const taskOf = (x, c, D) => {
  const C = K.C(c), l = x.n && D ? D.lec[x.n - 1] : null, due = K.dueMiss(c).length;
  return { key: [`اقرا ملخص محاضرة ${x.n}`, `#${c}-l${x.n}`], vid: [l && l.v[x.i] ? l.v[x.i][1] : `درس ${(x.i || 0) + 1}`, l && l.v[x.i] ? yt(l.v[x.i]) : `#${c}-l${x.n}`, true], do: [l ? l.do[x.i] : 'تطبيق', `#${c}-l${x.n}`], hw: [`اشتغل على اسايمنت ${x.n}: ${(C.hw[x.n - 1] || {}).t || ''}`, `#${c}-h${x.n}`], drill: [`تدريب سريع على محاضرة ${x.n}`, `#${c}-d${x.n}`], mock: [x.x === 'mid' ? 'ميدترم تجريبي' : 'فاينل تجريبي', `#${c}-${x.x}0`], after: [x.x === 'mid' ? 'راجع ورقة الميدترم' : 'راجع ورقة الفاينل', `#${c}-${x.x}`], miss: [due ? `دفتر الغلط: ${ques(due)} معادهم النهارده` : 'دفتر الغلط: مفيش حاجة معادها النهارده', `#${c}-mistakes`] }[x.k];
};
const LABEL = { quiz: (x, C) => `كويز ${x.n}`, lec: (x, C) => `محاضرة ${x.n}: ${C.lec[x.n - 1].t}`, exam: x => (x.x === 'mid' ? 'الميدترم' : 'الفاينل') + (x.late ? '، الدور التاني' : ''), hw: (x, C) => `اسايمنت ${x.n}: ${C.hw[x.n - 1].t}`, study: () => 'مذاكرة' };
const HREF = { quiz: x => `#${x.c}-q${x.n}`, lec: x => `#${x.c}-l${x.n}`, exam: x => `#${x.c}-${x.x}${x.again ? '-2' : ''}`, hw: x => `#${x.c}-h${x.n}`, study: x => `#${x.c}-study` };

/* the ticket: the one thing to do now, and how long is left for it */
const ticket = (S, now, running) => {
  const box = (small, t, p, cta, href, when, left, cls = '') => h('article', { class: 'ticket ' + cls }, h('div', { class: 'tm' }, h('small', {}, small), h('h2', {}, t), p ? h('p', {}, p) : null, cta ? link(cta, href, 'btn main big') : null), h('div', { class: 'stub' }, left ? h('b', { class: 'left1', 'data-until': left[1] || '', 'data-word': left[2] || '' }, left[0]) : null, when ? h('span', {}, when) : null));
  const C = S.C;
  if (running) { const left = running.end - now; return box('ورقتك مفتوحة', nameOf(C, running.k), left > 0 ? 'الوقت ماشي، ارجع كمّل.' : 'الوقت خلص. افتحها عشان تتصحّح.', left > 0 ? 'ارجع للجنة' : 'شوف النتيجة', `#${running.c}-${running.k}`, '', left > 0 ? [far(left), running.end] : null, 'hot'); }
  const x = turn([S], K.st.map); if (!x) return box('خلصت', 'الترم خلص', 'كشف الدرجات والشهادة جاهزين.', 'درجاتك', `#${S.c}-marks`, '', null);
  if (x.k === 'next') { const s = x.s, n = +s.k.slice(1), l = s.k[0] === 'l', early = l && ['open', 'quiz'].includes(S.lec[n - 1].state); return box('اللي جاي', l ? `محاضرة ${n}: ${C.lec[n - 1].t}` : LABEL.exam({ x: s.k }), early ? 'مش لازم تستنى، تقدر تاخدها بدري.' : 'خلصت اللي عليك النهارده.', early ? (S.quiz[n - 1].rec ? 'خدها دلوقتي' : `ابدأ بكويز ${n}`) : null, `#${x.c}-${early && !S.quiz[n - 1].rec ? 'q' : 'l'}${n}`, `${full(s.d)}، ${hour(s.start)}`, [far(s.start - now), s.start, 'فاضل']); }
  if (x.k === 'nextStudy') return box('اللي جاي', 'مذاكرة', `خلصت اللي عليك النهارده. الجاي على محاضرة ${x.s.n || ''}`.trim(), null, '', `${full(x.s.d)}، ${hour(x.s.start)}`, [far(x.s.start - now), x.s.start, 'فاضل']);
  if (x.k === 'study') { const on = now >= x.at, rest = x.tasks.filter(y => !y.done).length; return box(on ? 'وقت المذاكرة' : 'النهارده', `مذاكرة${x.n ? ` محاضرة ${x.n}` : ''}`, `${count(rest, 'مهمة', 'مهمتين', 'مهام', 'مهمة')} فاضلة`, 'افتح قايمة المذاكرة', `#${x.c}-study`, `${hour(x.at)} لـ${hour(x.until)}`, on ? null : [far(x.at - now), x.at, 'فاضل']); }
  if (x.k === 'hw') return box(x.late ? 'متأخر' : 'آخر يوم', LABEL.hw(x, C), x.late ? `أعلى درجة دلوقتي ${x.keep}، وبتقل 10 كل يوم.` : `التسليم قبل ${short(S.hw[x.n - 1].due)} ما يخلص.`, 'افتح الاسايمنت', HREF.hw(x), '', x.late ? null : [far(x.until - now), x.until, 'فاضل'], x.late ? 'hot' : '');
  if (x.k === 'exam') return box(x.late ? 'الدور التاني' : 'اللجنة مفتوحة', LABEL.exam(x), C.name, 'ادخل اللجنة', HREF.exam(x), '', [far(x.until - now), x.until, 'بتقفل بعد'], 'hot');
  const q = x.k === 'quiz', l = C.lec[x.n - 1], start = x.at, open = x.at + GRACE, state = x.late ? null : now < start ? [far(start - now), start, 'فاضل'] : now < open ? [far(open - now), open, 'فاضل وتبقى متأخر'] : null;
  return box(x.late ? 'فايتك' : now < start ? 'النهارده' : 'دلوقتي', q ? `كويز ${x.n}` : `محاضرة ${x.n}`, q ? (x.n === 1 ? 'صغير، يعرف مستواك قبل ما نبدأ. مفيش عليه درجات.' : `باب محاضرة ${x.n}: ${l.t}`) : l.t, q ? 'ادخل الكويز' : 'ادخل المحاضرة', HREF[x.k](x), x.late ? `كان ${full(S.lec[x.n - 1].d)}` : `المحاضرة ${hour(x.at)}`, state, x.late || (!state && !x.late) ? 'hot' : '');
};

export const now1 = async ({ c }) => {
  const now = Date.now(), S = K.stand(c, now), C = S.C, t = today(now), D = await K.course(c).catch(() => null), run = live(), running = run && run.c === c ? run : null;
  const items = todo(S, K.st.map).sort((a, b) => (a.at || 0) - (b.at || 0)), late = items.filter(x => x.late && !x.done), rest = items.filter(x => !(x.late && !x.done)), other = elsewhere(c), wrong = Object.keys(K.missOf(c)).length;
  const row = x => x.k === 'study' ? study(x, D) : h('li', { class: (x.done ? 'done' : x.shut ? 'shut' : '') + (x.late ? ' late' : '') }, h('span', { class: 'bub' + (x.done ? ' on' : ''), 'aria-hidden': 'true' }, h('i', {}, x.k === 'exam' ? '!' : String(x.n)), scribble()), h('div', {}, x.shut || x.done ? h('b', {}, LABEL[x.k](x, C)) : h('a', { href: HREF[x.k](x) }, LABEL[x.k](x, C)), h('small', {}, x.done ? 'خلصت' : x.shut ? (x.k === 'lec' ? `بعد كويز ${x.n}` : 'بعد اللي قبله') : x.late ? (x.k === 'hw' ? `متأخر، أعلى درجة ${x.keep}` : 'فايت') : x.k === 'hw' ? 'آخر يوم' : x.k === 'exam' ? 'مفتوحة طول اليوم' : hour(x.at))));
  const next = [...S.slots.filter(s => s.d > t && !(s.k[0] === 'l' && S.lec[+s.k.slice(1) - 1].done) && !(S[s.k] && S[s.k].rec)).slice(0, 4).map(s => [s.start, s.k[0] === 'l' ? `محاضرة ${s.k.slice(1)}` : LABEL.exam({ x: s.k }), s.k[0] !== 'l']), ...S.hw.filter(x => x.state === 'open' && x.due >= t).map(x => [x.end - 1, `تسليم اسايمنت ${x.n}`, false, x.due])].sort((a, b) => a[0] - b[0]).slice(0, 5);
  const W = [0, 1, 2, 3, 4, 5, 6].map(i => plus(sat(t), i)), m = S.marks;
  return h('div', { class: 'today' }, h('header', { class: 'field' }, h('div', { class: 'in' }, h('div', { class: 'dayline' }, h('h1', {}, full(t)), h('p', {}, S.begun ? `الأسبوع ${S.week} من ${S.weeks}` : `الترم بيبدأ ${full(S.slots[0].d)}`)), ticket(S, now, running),
    h('ol', { class: 'strip' }, W.map(d => { const E = S.slots.filter(s => s.d === d), st = !E.length && S.e.st.includes(date(d).getDay()) && d >= S.slots[0].d && d <= S.slots[15].d; return h('li', { class: d === t ? 'now' : '' }, h('span', {}, DAYS[date(d).getDay()].replace(/^ال/, '')), E.length ? E.slice(0, 2).map(s => h('i', { class: 'dot ' + (s.k[0] === 'l' ? 'lec' + (S.lec[+s.k.slice(1) - 1].done ? ' done' : '') : 'ex' + (S[s.k].rec ? ' done' : '')) }, s.k[0] === 'l' ? s.k.slice(1) : s.k === 'mid' ? 'م' : 'ف')) : h('i', { class: 'dot' + (st ? ' st' : ' none') })); })))),
    h('div', { class: 'in cols2' }, other.length ? h('section', { class: 'wide2', 'aria-label': 'في سيستماتك التانية' }, other) : null, h('section', { class: 'wide2' }, h('h2', {}, 'جدول النهارده'), rest.length ? h('ol', { class: 'agenda' }, rest.map(row)) : h('p', { class: 'none' }, late.length ? 'مفيش حاجة جديدة النهارده. الحق الفايت.' : 'النهارده إجازة.')), late.length ? h('section', { class: 'wide2 pinned' }, h('h2', {}, 'فايتك'), h('ol', { class: 'agenda' }, late.map(row))) : null,
      h('section', {}, h('h2', {}, 'اللي جاي'), next.length ? h('ul', { class: 'coming' }, next.map(([w, n, ex, due]) => h('li', { class: ex ? 'ex' : '' }, h('b', {}, n), h('span', {}, due ? full(due) : `${full(today(w))}، ${hour(w)}`)))) : h('p', { class: 'none' }, 'مفيش حاجة تانية.')),
      h('section', {}, h('h2', {}, 'موقفك'), h('a', { class: 'stand', href: `#${c}-marks` }, h('div', { class: 'sh' }, h('b', {}, `حضرت ${S.attended} من 14`), m.now === null ? h('span', {}, 'لسه مفيش درجات') : h('span', {}, h('strong', {}, num(m.now, 0)), ` ${grade(m.now)}`)), partsBar(m)), wrong ? h('p', { class: 'hint1' }, link(`دفتر الغلط: ${ques(wrong)}`, `#${c}-mistakes`, '')) : null, h('p', { class: 'hint1' }, link('اللايحة', `#${c}-rules`, ''), ' · ', link('مكتب المعيد', `#${c}-teacher`, '')))));
};
const study = (x, D) => h('li', { class: 'study' + (x.done ? ' done' : '') }, h('span', { class: 'bub' + (x.done ? ' on' : ''), 'aria-hidden': 'true' }, h('i', {}, 'ذ'), scribble()), h('div', {}, h('b', {}, `مذاكرة${x.n ? ` محاضرة ${x.n}` : ''}`), h('small', {}, `${hour(x.at)} لـ${hour(x.until)}`), taskList(x, D)));
const taskList = (x, D) => h('ul', { class: 'tasks', id: 'study' }, x.tasks.map(y => { const [t, href, out] = taskOf(y, x.c, D), b = bubble('', { on: y.done, role: 'checkbox', name: 'خلصت: ' + t, cls: 'mini1', press: () => { const on = !K.st.map[y.key]; K.st.set(y.key, on ? 1 : null); fill(b, on); b.closest('li').classList.toggle('ok', on); } }); return h('li', { class: y.done ? 'ok' : '' }, b, h('a', { href, ...(out && href[0] !== '#' ? { target: '_blank', rel: 'noopener' } : {}) }, h('span', { html: out ? '' : rich(t) }, out ? h('bdi', {}, t) : '')), h('small', {}, mins(y.min))); }));
export const live = () => { const r = Object.entries(K.run.map).filter(([, v]) => v && v.end).sort((a, b) => a[1].at - b[1].at)[0]; return r ? { c: r[0].split(':')[0], k: r[0].split(':')[1], end: r[1].end } : null; };
const partsBar = m => h('span', { class: 'pbar', 'aria-hidden': 'true' }, Object.entries(m.parts).map(([k, p]) => h('i', { style: { 'flex-grow': p.w } }, h('b', { style: { width: (p.of ? p.got / p.w * 100 : 0) + '%' } }))));

/* ---- the timetable ---- */
const events = c => { const now = Date.now(), out = [], S = K.stand(c, now), C = S.C; S.slots.filter(s => s.end > now).forEach(s => { const n = +s.k.slice(1), l = s.k[0] === 'l'; out.push({ id: `${S.c}-${s.k}-${S.e.seed}`, start: s.start, end: s.end, t: l ? `محاضرة ${n}: ${C.lec[n - 1].t}` : `${LABEL.exam({ x: s.k })}: ${C.name}`, p: l ? `كويز ${n} قبلها. ${C.name}` : 'اللجنة مفتوحة من 5 الصبح لحد 5 الصبح اللي بعده', alarm: l ? [30] : [1440, 60] }); }); sessions(S).filter(x => x.end > now).forEach(x => out.push({ id: `${S.c}-st-${x.d}-${S.e.seed}`, start: x.start, end: x.end, t: `مذاكرة ${C.short}${x.n ? `: محاضرة ${x.n}` : ''}`, p: C.name, alarm: [10] })); S.hw.filter(x => x.state !== 'done' && x.end > now).forEach(x => out.push({ id: `${S.c}-${x.k}-${S.e.seed}`, start: at(x.due, '18:00'), end: at(x.due, '18:30'), t: `آخر يوم لاسايمنت ${x.n}: ${x.t}`, p: C.name, alarm: [60] })); return out.sort((a, b) => a.start - b.start); };
export const timetable = ({ c, redraw }) => {
  const now = Date.now(), S = K.stand(c, now), C = S.C, t = today(now), info = h('div', { class: 'dayinfo', 'aria-live': 'polite' }), save = h('button', { type: 'button', class: 'btn main', hidden: true }, icon('cal'), 'نزّله لتقويم موبايلك');
  K.use('downloads').then(d => { if (!d) return; save.hidden = false; save.onclick = async () => { try { await d.save({ filename: `${c}-timetable.ics`, data: calendar(events(c), Date.now()) }); K.toast('افتح الملف، والتقويم هيضيف المواعيد ومعاها تنبيه.'); } catch { K.toast('الملف ما نزلش.'); } }; });
  const show = d => { const s = S.slots.find(x => x.d === d), ss = sessions(S).find(x => x.d === d), out = []; if (s) { const n = +s.k.slice(1), l = s.k[0] === 'l'; out.push([`${hour(s.start)}`, l ? `كويز ${n}، وبعده محاضرة ${n}: ${C.lec[n - 1].t}` : `${LABEL.exam({ x: s.k })}: ${C.name}`, l ? `#${S.c}-l${n}` : `#${S.c}-${s.k}`]); } if (ss) out.push([hour(ss.start), `مذاكرة${ss.n ? ` محاضرة ${ss.n}` : ''}: ${mins(S.e.sl)}`, '']); S.hw.filter(x => x.due === d).forEach(x => out.push(['آخر اليوم', `تسليم اسايمنت ${x.n}: ${x.t}`, x.state === 'locked' ? '' : `#${S.c}-${x.k}`])); if ((S.e.off || []).some(([a, b]) => d >= a && d <= b)) out.push(['', 'أسبوع اعتذار', '']); info.replaceChildren(h('h2', {}, full(d)), out.length ? h('ul', { class: 'coming' }, out.map(([w, x, href]) => h('li', {}, href ? link(x, href, '') : h('b', {}, x), h('span', {}, w)))) : h('p', { class: 'none' }, 'مفيش حاجة في اليوم ده.')); $$('.cell.sel').forEach(x => x.classList.remove('sel')); const c = $(`.cell[data-d="${d}"]`); if (c) c.classList.add('sel'); };
  const sheet = termSheet([{ e: S.e, S, ink: 'a' }], { now, pick: d => show(d) });
  const card = () => {
    const used = (S.e.off || []).length, next = S.lec.find(l => !l.done && l.d >= t);
    return h('div', { class: 'admin' }, h('h2', {}, 'مواعيدك'), h('p', {}, `${S.e.days.map(d => DAYS[d]).join(' و')} الساعة ${hour(S.e.at)}، ${mins(S.e.len)}`), h('div', { class: 'row' }, link('غيّر المواعيد', `#${c}-move`, 'btn small'),
      used < EXCUSES && next && !S.over ? h('button', { type: 'button', class: 'btn small', onclick: async () => { const from = next.d === t ? t : plus(t, 1) > next.d ? next.d : plus(t, 1); if (await ask('اعتذار عن أسبوع؟', `كل اللي من ${full(from)} لحد ${full(plus(from, 6))} هيترحّل، والفاينل يتأخر معاه. ليك ${EXCUSES} في الترم، واستخدمت ${used}.`, [['اعتذر', 1, 'main'], ['لأ، هكمّل', 0]])) { const e = S.e; K.en.set(S.c, { ...e, off: [...(e.off || []), [from, plus(from, 6)]] }); redraw(); } } }, `اعتذار (${EXCUSES - used} فاضل)`) : null,
      h('button', { type: 'button', class: 'btn small', onclick: async () => { if (await ask(`تنسحب من سيستم ${C.short}؟`, 'الجدول والحضور والدرجات بتاعته هيتمسحوا، ومش هيرجعوا تاني. باقي السيستمات زي ما هي.', [['لأ، هكمّل', 0, 'main'], ['انسحب', 1, 'red']])) { K.drop(c); K.toast(`انسحبت من سيستم ${C.short}.`); location.hash = '#systems'; } } }, 'انسحب من السيستم')));
  };
  setTimeout(() => show(t));
  return h('div', {}, head('الجدول', `${weeks(S.weeks)}، من ${short(S.slots[0].d)} لحد ${short(S.slots[15].d)}`), h('div', { class: 'in two' }, h('div', { class: 'sheet pad' }, sheet, legend(), h('div', { class: 'row' }, save)), h('div', {}, h('div', { class: 'sheet pad' }, info), h('div', { class: 'sheet pad' }, card()))));
};

/* ---- the syllabus ---- */
export const syllabus = ({ c }) => {
  const C = K.C(c), S = K.stand(c), rowL = n => {
    const l = C.lec[n - 1], L = S && S.lec[n - 1], q = S && S.quiz[n - 1], H = C.hw.findIndex(x => x.after === n), hs = S && H >= 0 ? S.hw[H] : null;
    return h('li', { class: L ? L.state + (L.missed ? ' missed' : '') : '' }, h('span', { class: 'bub' + (L && L.done ? ' on' : ''), 'aria-hidden': 'true' }, h('i', {}, String(n)), scribble()), h('div', {}, h('h3', {}, S || n === 1 ? link(l.t, `#${c}-l${n}`, '') : l.t), h('p', {}, l.goal.map((g, i) => [i ? '، ' : '', h('span', { html: rich(g) })])), S ? h('p', { class: 'meta' }, h('span', {}, `${full(L.d)}، ${hour(L.start)}`), L.done ? h('span', {}, { on: 'حضر', late: 'متأخر', made: 'تعويض' }[L.how]) : L.missed ? h('span', { class: 'no' }, 'فايتة') : null, q.rec ? link(`كويز ${n}: ${num(q.rec.p, 0)}`, `#${c}-q${n}`, '') : null, hs ? (hs.rec ? link(`اسايمنت ${hs.n}: ${num(hs.rec.p, 0)}`, `#${c}-h${hs.n}`, '') : hs.state === 'locked' ? h('span', {}, `اسايمنت ${hs.n}`) : link(`اسايمنت ${hs.n}، آخره ${short(hs.due)}`, `#${c}-h${hs.n}`, '')) : null) : H >= 0 ? h('p', { class: 'meta' }, h('span', {}, `اسايمنت: ${C.hw[H].t}`)) : null));
  }, exam = (k, t, p) => h('li', { class: 'exrow' }, h('span', { class: 'bub ex' + (S && S[k].rec ? ' on' : ''), 'aria-hidden': 'true' }, h('i', {}, k === 'mid' ? 'م' : 'ف')), h('div', {}, h('h3', {}, S ? link(t, `#${c}-${k}`, '') : t), h('p', {}, p), h('p', { class: 'meta' }, S ? h('span', {}, `${full(S[k].d)}`) : null, S && S[k].rec ? h('span', {}, `جبت ${num(S[k].rec.p, 0)}`) : null, link('تجريبي', `#${c}-${k}0`, ''))));
  return h('div', {}, h('header', { class: 'field' }, h('div', { class: 'in' }, h('p', {}, C.code), h('h1', {}, C.name), h('dl', { class: 'facts' }, [['هتطلع بإيه', C.gain], ['محتاج إيه قبلها', C.need], ['مشروعك', C.project], ['بعدها', C.after]].map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', { html: rich(b) })))), S ? null : h('div', { class: 'row' }, link('سجّل في السيستم', `#${c}-start`, 'btn main big'), link('جرّب أول محاضرة', `#${c}-l1`, 'btn big')))),
    h('div', { class: 'in' }, h('h2', {}, 'المنهج'), h('ol', { class: 'syl' }, [1, 2, 3, 4, 5, 6, 7].map(rowL), exam('mid', 'الميدترم', 'على المحاضرات من 1 لـ7. اختيار من متعدد، وصح وغلط بالتصحيح، وعملي، ومقالي.'), [8, 9, 10, 11, 12, 13, 14].map(rowL), exam('fin', 'الفاينل', 'على المنهج كله، وأغلبه من النص التاني.'))));
};

/* ---- the marks ---- */
const PART = { att: 'الحضور', quiz: 'الكويزات', hw: 'الاسايمنتات', mid: 'الميدترم', fin: 'الفاينل' };
export const grades = ({ c }) => h('div', {}, head('كشف الدرجات', K.me.map.name || ''), h('div', { class: 'in' }, [K.stand(c)].map(S => {
  const m = S.marks, C = S.C, want = S.fin.rec ? null : GRADES.slice(0, 4).map(([p, g]) => [g, needed(S, p)]), quizzes = S.quiz.filter(q => q.n > 1);
  return h('section', { class: 'sheet pad report' }, h('div', { class: 'rep' }, h('div', {}, h('h2', {}, C.name), h('p', {}, S.over ? 'المجموع النهائي' : m.now === null ? 'لسه مفيش درجات' : 'لحد دلوقتي')), m.now === null ? null : h('div', { class: 'bigmark' }, h('b', {}, num(S.over ? m.total : m.now, 0)), h('span', {}, grade(S.over ? m.total : m.now)))),
    h('ul', { class: 'pars' }, Object.entries(m.parts).map(([k, p]) => h('li', {}, h('b', {}, PART[k], h('small', {}, mk(p.w))), h('span', { class: 'track' }, h('i', { style: { width: p.w / 30 * 100 + '%' } }, h('u', { style: { width: (p.of ? p.got / p.w * 100 : 0) + '%' } }))), h('span', {}, p.of ? `${num(p.avg, 0)}%` : 'لسه')))),
    h('div', { class: 'cols2' }, h('div', {}, h('h3', {}, 'الكويزات'), h('ol', { class: 'qrow' }, quizzes.map(q => h('li', {}, q.rec ? h('a', { href: `#${S.c}-q${q.n}`, class: 'bub on', 'aria-label': `كويز ${q.n}: ${num(q.rec.p, 0)}` }, h('i', {}, num(q.rec.p, 0)), null) : h('span', { class: 'bub', 'aria-label': `كويز ${q.n}` }, h('i', {}, S.t > q.d ? '0' : '')), h('small', {}, String(q.n))))), m.parts.quiz.drop ? h('p', { class: 'mini' }, m.parts.quiz.drop === 1 ? 'أقل كويز اتشال من الحساب.' : 'أقل كويزين اتشالوا من الحساب.') : null),
      h('div', {}, h('h3', {}, 'الاسايمنتات'), h('ol', { class: 'qrow' }, S.hw.map(x => h('li', {}, x.rec ? h('a', { href: `#${S.c}-h${x.n}`, class: 'bub on', 'aria-label': `اسايمنت ${x.n}: ${num(x.rec.p, 0)}` }, h('i', {}, num(x.rec.p, 0))) : h('span', { class: 'bub', 'aria-label': `اسايمنت ${x.n}` }, h('i', {}, '')), h('small', {}, String(x.n)))))),
      h('div', {}, h('h3', {}, 'الحضور'), h('ol', { class: 'qrow' }, S.lec.map(l => h('li', {}, h('span', { class: 'bub' + (l.done ? ' on' : l.missed ? ' x' : ''), 'aria-label': `محاضرة ${l.n}: ${l.done ? { on: 'حضر', late: 'متأخر', made: 'تعويض' }[l.how] : l.missed ? 'غايب' : 'لسه'}` }, h('i', {}, l.done ? { on: 'ح', late: 'ت', made: 'ع' }[l.how] : l.missed ? 'غ' : '')), h('small', {}, String(l.n))))), h('p', { class: 'mini' }, S.barred && S.begun ? `لازم ${NEED} على الأقل عشان تدخل الفاينل. معاك ${S.attended}.` : 'مسموح لك تدخل الفاينل.')),
      want ? h('div', {}, h('h3', {}, 'محتاج كام في الفاينل؟'), h('ul', { class: 'need' }, want.map(([g, p]) => h('li', {}, h('b', {}, g), h('span', {}, p <= 0 ? 'ضمنتها' : p > 100 ? 'صعبت' : `${num(Math.ceil(p), 0)} من 100`))))) : h('div', {}, h('h3', {}, 'الشهادة'), S.over && m.total >= 50 ? link('افتح الشهادة', `#${S.c}-cert`, 'btn main') : h('p', {}, S.over ? 'المجموع أقل من 50. تقدر تنسحب من السيستم وتبدأه من جديد.' : ''))));
})));

/* ---- the notebook of mistakes: one question at a time ---- */
export const mistakes = async ({ c }) => {
  const box = h('div', { class: 'in narrow' }), all = Object.entries(K.miss.map).filter(([k]) => k.startsWith(c + ':')), queue = K.dueMiss(c); let done = 0;
  const show = async () => {
    const key = queue.shift(); if (!key) { box.replaceChildren(h('div', { class: 'sheet pad' }, h('h2', {}, done ? 'خلصت مراجعة النهارده' : all.length ? 'مفيش حاجة معادها النهارده' : 'الدفتر فاضي'), h('p', {}, done ? 'اللي جاوبته صح هيرجع بعد مدة أطول، واللي غلطت فيه هيرجع بكرة.' : all.length ? `فيه ${ques(all.length)}، أقربهم ${full(all.map(x => x[1][1]).sort()[0])}.` : 'أي سؤال تغلط فيه في كويز أو امتحان أو اسايمنت بيدخل هنا لوحده.'), link(K.en.map[c] ? 'النهارده' : 'المنهج', K.en.map[c] ? `#${c}-today` : `#${c}`, 'btn main'))); return; }
    const i = key.split(':')[1], D = await K.course(c), q = [...D.q, ...D.hw.flatMap(x => x.q)].find(x => x.i === i); if (!q) { K.miss.set(key, null); show(); return; }
    const X = { seed: Date.now(), lang: D.meta.lang, make: D.meta.make, api: D.meta.api, hints: true }, V = view(q, X, { points: 0 }), b = h('button', { type: 'button', class: 'btn main', onclick: async () => {
      if (b._r) { show(); return; } b.disabled = true; const r = await mark(q, V.read(), X); b.disabled = false; if (r.retry) { K.toast(r.note); return; } V.show(r); K.miss.set(key, again(K.miss.map[key], r.m >= 0.99, today(Date.now()))); done++; b._r = 1; b.textContent = queue.length ? 'اللي بعده' : 'خلصت'; } }, 'صحّح');
    box.replaceChildren(h('p', { class: 'mini' }, `فاضل ${ques(queue.length + 1)} النهارده`), h('div', { class: 'sheet pad' }, i[0] === 'l' ? h('p', { class: 'mini' }, `محاضرة ${/\d+/.exec(i)[0]}`) : null, V.el, h('div', { class: 'row' }, b)));
  };
  await show(); return h('div', {}, head('دفتر الغلط', 'السؤال اللي بتغلط فيه بيرجع بعد يوم، وبعده 3 أيام، وأسبوع، وأسبوعين. لو جاوبته صح كل مرة بيخرج من الدفتر.'), box);
};

/* ---- the lab ---- */
export const lab = async ({ c }) => {
  if (K.spoken(c)) return tongueLab({ c });
  const box = h('div', { class: 'in' }), D = await K.course(c), own = D.meta.lab || (K.lang(c) === 'js' ? 'web' : K.lang(c)), TABS = [['py', 'Python'], ['api', 'سيرفر'], ['sql', 'SQL'], ['web', 'صفحة ويب'], ['js', 'JavaScript']], had = K.draft.get('labtab:' + c, own), last = TABS.some(t => t[0] === had) ? had : own; let make = null, B = null, save = null;
  const START = { py: 'total = 0\nfor n in [3, 5, 2]:\n    total += n\n    print(n, total)', sql: 'SELECT category, COUNT(*) AS n, AVG(price) AS avg_price\nFROM products\nGROUP BY category\nORDER BY n DESC', js: 'const prices = [30, 50, 20];\nlet total = 0;\n\nfor (const p of prices) {\n  total += p;\n  console.log(p, total);\n}' };
  const TABLES = ['customers', 'products', 'orders', 'items'], down = await K.use('downloads'); if (down) save = async page => { try { await down.save({ filename: 'index.html', data: page }); K.toast('الملف نزل. افتحه في المتصفح.'); } catch { /* he changed his mind */ } };
  const show = async lang => {
    if (B && B.stop) B.stop(); K.draft.set('labtab:' + c, lang); if (lang === 'sql' && !make) make = (await K.course('da101')).meta.make;
    B = lang === 'web' ? webBench({ value: K.draft.get('lab:web', null), api: D.meta.api, on: v => K.draft.set('lab:web', v), save }) : lang === 'api' ? apiBench({ value: K.draft.get('lab:api', null), on: v => K.draft.set('lab:api', v) }) : bench({ lang, make, api: D.meta.api, value: K.draft.get('lab:' + lang, START[lang]), on: v => K.draft.set('lab:' + lang, v), tables: lang === 'sql' ? h('p', { class: 'row' }, 'جداول المتجر:', TABLES.map(t => h('button', { type: 'button', class: 'btn small', dir: 'ltr', onclick: () => { B.editor.value = `SELECT * FROM ${t} LIMIT 10`; B.run(); } }, t))) : null });
    box.replaceChildren(h('div', { class: 'seg big', role: 'tablist' }, TABS.map(([x, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(x === lang), onclick: () => show(x) }, h('bdi', {}, t)))), B.el);
  };
  await show(last); return { el: h('div', {}, head('المعمل', 'اكتب أي كود وشغّله هنا: برنامج، سيرفر، استعلام، أو صفحة ويب كاملة. وتقدر تمشي في البرنامج خطوة خطوة وتشوف الذاكرة.'), box), stop: () => B && B.stop && B.stop() };
};
/* ---- the assistant's office ---- */
export const office = async ({ c }) => {
  const box = h('div', { class: 'in two' }), S0 = K.stand(c), A = S0 ? [S0] : [], body = h('div', { class: 'sheet pad' }, h('p', { class: 'wait' }, 'ثانية واحدة…'));
  const about = () => A.map(S => { const m = S.marks, next = S.slots.find(s => s.start > Date.now()); return `مادة ${S.C.name}: الأسبوع ${S.week} من ${S.weeks}، حضر ${S.attended} من 14، درجته لحد دلوقتي ${m.now === null ? 'مفيش' : num(m.now, 0)}. ${S.warn.length ? 'متأخر في: ' + S.warn.map(w => (w.k === 'lec' ? 'محاضرة ' + w.n : w.k === 'hw' ? 'اسايمنت ' + w.n : w.k)).join('، ') + '.' : 'ماشي في معاده.'} الجاي: ${next ? next.k : 'مفيش'}. آخر محاضرة حضرها: ${(S.lec.filter(l => l.done).pop() || {}).n || 'مفيش'}. عناوين المنهج: ${S.C.lec.map((l, i) => i + 1 + ' ' + l.t).join(' / ')}`; }).join('\n') || `الطالب بيتفرج على مادة «${K.C(c).name}» ولسه ما سجّلش فيها. عناوين المنهج: ${K.C(c).lec.map((l, i) => i + 1 + ' ' + l.t).join(' / ')}`;
  let C1 = null; T.ready.then(s => {
    if (!s) { body.replaceChildren(h('h2', {}, 'المكتب مقفول من هنا'), h('p', {}, 'المعيد هو Claude، وبيشتغل لما تفتح الصفحة من حسابك على claude.ai.')); return; }
    C1 = T.chat({ key: 'office:' + c, about, hello: K.me.map.name ? `أهلًا يا ${K.me.map.name.split(' ')[0]}. محتاج إيه؟` : 'أهلًا. محتاج إيه؟', chips: ['أنا متأخر، أعمل إيه؟', 'امتحنّي في سؤال', 'رتّب لي الأسبوع'] }); body.replaceChildren(h('h2', {}, 'اسأل المعيد'), C1.el);
    const can = A.filter(S => S.attended); if (can.length) box.append(h('div', {}, can.map(S => { const p = h('div', { class: 'sheet pad' }, h('h2', {}, 'امتحان شفوي')); K.course(S.c).then(D => p.append(T.oral(S.C, S.lec.filter(l => l.done).map(l => ({ n: l.n, ...D.lec[l.n - 1] })), v => { const old = K.sc.map[`${S.c}:oral`] || {}; K.sc.set(`${S.c}:oral`, { p: Math.round(v), at: Date.now(), n: (old.n || 0) + 1, top: Math.max(old.top || 0, Math.round(v)) }); }).el)); const o = K.sc.map[`${S.c}:oral`]; if (o) p.append(h('p', { class: 'mini' }, `آخر شفوي ${o.p}، وأعلى واحد ${o.top}`)); return p; })));
  });
  box.append(body); const el = h('div', {}, head('مكتب المعيد', 'بيشرح، وبيصحّح المقالي، وبيمتحنك شفوي.'), box); el.stop = () => C1 && C1.stop(); return el;
};

/* ---- the rules ---- */
export const rules = () => h('div', {}, head('اللايحة', 'اللي بيمشي عليك وعلى درجاتك.'), h('div', { class: 'in' }, h('ul', { class: 'pars' }, Object.entries(WEIGHT).map(([k, w]) => h('li', {}, h('b', {}, PART[k]), h('span', { class: 'track' }, h('i', { style: { width: w / 30 * 100 + '%' } }, h('u', { style: { width: '100%' } }))), h('span', {}, mk(w))))), h('div', { class: 'laws2' }, [
  ['الحضور', ['في المعاد أو قبله: كامل.', 'بعد نص ساعة من البداية في نفس اليوم: تلات أرباع.', 'تعويض بعد يومها: نص.', `أقل من ${NEED} محاضرة من 14: محروم من الفاينل لحد ما تعوّض.`]], ['الكويزات', ['كويز قبل كل محاضرة على اللي قبلها، والباب ما بيفتحش غير بعده.', 'بيقفل بعد نص ساعة من بداية المحاضرة، وبعدها أعلى درجة 70.', 'أول كويز لمعرفة مستواك ومش محسوب.', 'أقل كويزين بيتشالوا في الآخر.']],
  ['الاسايمنتات', ['7 في الترم، وكل واحد قدامه 6 أيام.', 'كل يوم تأخير بيقلل أعلى درجة 10، لحد 50.', 'تسليم مرة واحدة.']], ['الميدترم والفاينل', ['اللجنة بتفتح 5 الصبح لحد 5 الصبح اللي بعده، والوقت بيبدأ لما تدوس.', 'اللي فاته أو جاب أقل من 50 له دور تاني خلال أسبوع، وأعلى درجة 75.', 'في الأقسام الاختيارية بنحسب لك الأحسن.']],
  ['الأعذار', ['أسبوعين اعتذار في الترم، والجدول كله بيترحّل معاهم.', 'اليوم بيخلص 5 الصبح مش 12 بالليل.', 'محاضرة واحدة بس في اليوم قبل معادها.']], ['التقديرات', GRADES.slice(0, 4).map(([p, g]) => `${g}: من ${p}`)]].map(([t, L]) => h('section', {}, h('h2', {}, t), h('ul', {}, L.map(x => h('li', {}, x))))))));

/* ---- the certificate, drawn as a picture he can keep ---- */
export const certificate = async ({ c }) => {
  const S = K.stand(c), C = K.C(c); if (!S || !S.over || S.marks.total < 50) return h('section', { class: 'wall' }, h('div', { class: 'sheet pad' }, h('h1', {}, 'لسه بدري على الشهادة'), h('p', {}, 'بتطلع بعد الفاينل، لو المجموع 50 أو أكتر.'), link('درجاتك', `#${c}-marks`, 'btn main')));
  const W = 1600, H = 1130, cv = h('canvas', { class: 'cert', role: 'img', 'aria-label': `شهادة ${K.me.map.name}، ${C.name}، ${grade(S.marks.total)}` }); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  try { await Promise.all([document.fonts.load('800 60px "Baloo Bhaijaan 2"', 'شهادة'), document.fonts.load('700 60px "Playpen Sans Arabic"', 'شهادة'), document.fonts.load('400 30px Almarai', 'شهادة')]); } catch { /* the fallback font draws it */ }
  const T1 = '"Baloo Bhaijaan 2",Tahoma,sans-serif', B1 = 'Almarai,Tahoma,sans-serif', H1 = '"Playpen Sans Arabic","Baloo Bhaijaan 2",Tahoma,sans-serif', put = (s, y, f, col, x = W / 2) => { g.font = f; g.fillStyle = col; g.fillText(s, x, y); };
  const [hue, k] = C.ink, ok = (l, ch) => `oklch(${l}% ${(ch * k).toFixed(4)} ${hue})`, INK = ok(52.2, .195), PALE = ok(95, .035);
  g.fillStyle = ok(99.2, .004); g.fillRect(0, 0, W, H); g.fillStyle = INK; g.fillRect(0, 0, W, 250); for (let i = 0; i < 28; i++) { g.fillStyle = '#2b2a2f'; g.fillRect(W - 56, 300 + i * 28, 34, 13); } g.strokeStyle = ok(81, .085); g.lineWidth = 3; g.strokeRect(40, 285, W - 130, H - 325);
  g.textAlign = 'center'; g.direction = 'rtl'; put('جامعة التراكات', 120, `800 76px ${T1}`, '#fff'); put('شهادة إتمام', 200, `700 44px ${T1}`, PALE);
  const mid = W / 2 - 25; put('بنشهد إن', 380, `400 34px ${B1}`, '#5b5660', mid); put(K.me.map.name || '', 475, `700 82px ${H1}`, '#1f4fd8', mid); put(`خلّص «${C.name}»`, 565, `800 52px ${T1}`, '#2b2a2f', mid); put(`14 محاضرة، و7 اسايمنتات، وميدترم وفاينل، من ${short(S.slots[0].d)} لـ${short(S.slots[15].d)} ${S.slots[15].d.slice(0, 4)}`, 625, `400 32px ${B1}`, '#5b5660', mid);
  put(`${num(S.marks.total, 0)} من 100، ${grade(S.marks.total)}`, 745, `800 70px ${T1}`, INK, mid); String(S.e.seed).slice(0, 5).split('').forEach((d, i) => { const x = 250 + i * 52; for (let j = 0; j < 10; j++) { const y = 815 + j * 22; g.beginPath(); g.arc(x, y, 8.5, 0, 7); if (+d === j) { g.fillStyle = '#3d3b42'; g.fill(); } else { g.strokeStyle = ok(72, .12); g.lineWidth = 2; g.stroke(); } } });
  if (K.me.map.sig && /^[ML\d. ]*$/.test(K.me.map.sig)) { g.save(); g.translate(1050, 830); g.scale(1.1, 1.1); g.strokeStyle = '#1f4fd8'; g.lineWidth = 3.4; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(K.me.map.sig)); g.restore(); put('إمضاء الطالب', 1000, `400 26px ${B1}`, '#5b5660', 1215); } put('دراسة ذاتية، ومش شهادة معتمدة من جهة رسمية.', 1062, `400 24px ${B1}`, '#5b5660', mid);
  const save = h('button', { type: 'button', class: 'btn main', hidden: true }, icon('save'), 'نزّل الشهادة'); K.use('downloads').then(d => { if (!d) return; save.hidden = false; save.onclick = () => cv.toBlob(async b => { try { await d.save({ filename: `certificate-${c}.png`, data: b }); } catch { K.toast('الصورة ما نزلتش.'); } }); });
  return h('div', {}, head('الشهادة', C.name), h('div', { class: 'in' }, cv, h('div', { class: 'row' }, save, link('كشف الدرجات', `#${c}-marks`))));
};
export { idCard };
