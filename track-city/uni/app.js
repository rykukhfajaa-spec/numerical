/* Opens the right page for every address, keeps the clock and the tabs, and brings back a paper that is still running. */
import { h, $, $$, far, dropPencil } from './ui.js';
import * as K from './store.js';
import { today, turn, todo } from './engine.js';
import * as V from './views.js';
import { register } from './forms.js';
import { lecture } from './lecture.js';
import { sitting } from './exam.js';

const app = $('#app'), tabs = $$('#tabs a'), CityLink = window.CityLink; let now = null, turnNo = 0, sign = '';
const TAB = { today: 'today', study: 'today', start: 'today', plan: 'plan', move: 'plan', courses: 'courses', marks: 'marks', lab: 'lab', mistakes: 'today', teacher: 'today', rules: 'today' }, LIVE = ['today', 'study', 'plan', 'courses', 'marks'];
const go = (href, again) => { if (location.hash === href || (href === '#today' && !location.hash)) { if (again || href === '#today') render(); } else location.hash = href; };

/* '#cs101-l3' → course, piece; anything else is a page of its own name */
const read = () => { const s = location.hash.slice(1), m = /^([a-z]{2}\d{3})(?:-(.+))?$/.exec(s); if (m && K.C(m[1])) return { page: 'course', c: m[1], k: m[2] || '' }; const p = /^(start|move)-([a-z]{2}\d{3})$/.exec(s); if (p && K.C(p[2])) return { page: p[1], c: p[2] }; return { page: TAB[s] ? s : '', c: '' }; };
const make = async r => {
  const has = K.enrolled().length, redraw = () => render(true);
  if (r.page === 'course') {
    const m = /^(l|q|d|h)(\d+)$/.exec(r.k), lim = { l: 14, q: 14, d: 14, h: K.C(r.c).hw.length }; if (m && +m[2] >= 1 && +m[2] <= lim[m[1]]) return m[1] === 'l' ? lecture({ c: r.c, n: +m[2], go }) : room(sitting({ c: r.c, k: r.k, leave: () => go('#today') }));
    const x = /^(mid|fin)(0|-2)?$/.exec(r.k); if (x) return room(sitting({ c: r.c, k: x[1] + (x[2] === '0' ? '0' : ''), second: x[2] === '-2', leave: () => go('#today') })); if (r.k === 'cert') return V.certificate({ c: r.c }); return V.syllabus({ c: r.c });
  }
  if (r.page === 'start' || (!has && ['', 'today', 'study', 'plan', 'marks'].includes(r.page))) return register({ go, c: r.c }); if (r.page === 'move' && K.en.map[r.c]) return register({ go, edit: r.c });
  return { plan: () => V.timetable({ redraw }), courses: V.courses, marks: V.grades, mistakes: () => V.mistakes({ redraw }), lab: V.lab, teacher: V.office, rules: V.rules }[r.page]?.() ?? V.now1();
};
const room = async p => { const v = await p; return v.el.classList.contains('room') ? { ...v, room: true, stop: v.stop, busy: v.busy } : v; };

const render = async quiet => {
  const id = ++turnNo, r = read(), y = scrollY; let v; if (!quiet) { stopNow(); }
  try { v = await make(r); } catch (e) { v = h('section', { class: 'wall' }, h('div', { class: 'sheet pad' }, h('h1', {}, 'الصفحة ما فتحتش'), h('p', {}, 'غالبًا النت قطع. جرّب تاني.'), h('button', { type: 'button', class: 'btn main', onclick: () => render() }, 'جرّب تاني'))); console.error(e); }
  if (id !== turnNo) { const s = v.stop || (v.el && v.el.stop); if (s) s(); return; } if (quiet) stopNow();
  const el = v.el || v; now = { r, stop: v.stop || el.stop, busy: v.busy }; dropPencil(); document.body.classList.toggle('inroom', !!v.room); app.replaceChildren(el);
  const t = r.page === 'course' ? (r.k ? '' : 'courses') : TAB[r.page || 'today'] || 'today'; tabs.forEach(a => { if (a.dataset.tab === t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (quiet) scrollTo(0, y); else { scrollTo(0, 0); if (r.page === 'study') { const s = $('#study'); if (s) s.scrollIntoView({ block: 'center' }); } else if (location.hash) { const H = $('h1', el); if (H) { H.tabIndex = -1; H.focus({ preventScroll: true }); } } } sign = stamp();
};
const stopNow = () => { if (now && now.stop) now.stop(); now = null; };
/* a change of state worth redrawing for: a lecture became late, an exam opened, a new day began */
const stamp = () => { const A = K.all(), x = turn(A, K.st.map), n = Date.now(); return JSON.stringify([today(n), x && [x.c, x.k, x.n, x.x, x.late, x.at && n >= x.at, x.until && n >= x.until], A.map(S => todo(S, K.st.map).map(y => [y.k, y.n, y.done, y.late, y.shut]))]); };
const live = () => now && (LIVE.includes(now.r.page) || now.r.page === '') && K.enrolled().length;
setInterval(() => { if (document.hidden || !now) return; $$('[data-until]').forEach(b => { const u = +b.dataset.until; if (u) b.textContent = far(u - Date.now()); }); if (live() && stamp() !== sign) render(true); }, 10000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && live() && stamp() !== sign) render(true); });

let news = 0; K.onNews(() => { clearTimeout(news); news = setTimeout(() => { if (!now) return; const form = now.r.page === '' || now.r.page === 'today'; if (live() || (form && K.enrolled().length)) render(true); }, 150); });
addEventListener('hashchange', () => render());
CityLink.onState(ok => { $('#sv').textContent = ok ? 'جدولك ودرجاتك محفوظين في الموقع، وهتلاقيهم على أي جهاز.' : 'جدولك ودرجاتك محفوظين على الجهاز ده بس.'; });

K.open().then(() => { const x = V.live(); if (x && x.end > Date.now() && !location.hash.includes(x.k)) location.replace(`#${x.c}-${x.k}`); K.report(); render(); }, () => { app.replaceChildren(h('section', { class: 'wall' }, h('div', { class: 'sheet pad' }, h('h1', {}, 'الجامعة ما فتحتش'), h('p', {}, 'غالبًا النت قطع.'), h('button', { type: 'button', class: 'btn main', onclick: () => location.reload() }, 'جرّب تاني')))); });
