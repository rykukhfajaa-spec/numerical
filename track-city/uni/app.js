/* Opens the right page for every address, keeps the clock and the bar of the system, and brings back a paper that is still running.
   '#systems' is the hall. '#de101' is the syllabus of one system, and '#de101-today', '#de101-plan', '#de101-l3', '#de101-mid' are its pages. */
import { h, $, $$, far, dropPencil } from './ui.js';
import * as K from './store.js';
import { today, turn, todo } from './engine.js';
import * as V from './views.js';
import { register } from './forms.js';
import { lecture } from './lecture.js';
import { sitting } from './exam.js';

const app = $('#app'), tabs = $$('#tabs a'), CityLink = window.CityLink; let now = null, turnNo = 0, sign = '';
const TAB = { '': 'course', today: 'today', study: 'today', start: 'today', plan: 'plan', move: 'plan', marks: 'marks', cert: 'marks', lab: 'lab', mistakes: 'today', teacher: 'today', rules: 'today' }, LIVE = ['', 'today', 'study', 'plan', 'marks'];
const go = (href, again) => { if (location.hash === href) { if (again) render(); } else location.hash = href; };

const read = () => {
  const s = location.hash.slice(1), m = /^([a-z]{2,4}\d{3})(?:-(.+))?$/.exec(s); if (m && K.C(m[1])) return { c: m[1], k: m[2] || '' };
  const c = K.cur(); return c && s !== 'systems' && K.en.map[c] ? { c, k: s && TAB[s] ? s : 'today' } : { c: '', k: 'systems' };
};
const make = async ({ c, k }) => {
  if (!c) return V.hall(); K.enter(c); const has = !!K.en.map[c], redraw = () => render(true);
  const m = /^(l|q|d|h)(\d+)$/.exec(k), most = { l: 14, q: 14, d: 14, h: K.C(c).hw.length }, leave = () => go(has ? `#${c}-today` : `#${c}`); if (m && +m[2] >= 1 && +m[2] <= most[m[1]]) return m[1] === 'l' ? lecture({ c, n: +m[2], go }) : room(sitting({ c, k, leave }));
  const x = /^(mid|fin)(0|-2)?$/.exec(k); if (x) return room(sitting({ c, k: x[1] + (x[2] === '0' ? '0' : ''), second: x[2] === '-2', leave }));
  if (k === 'cert') return V.certificate({ c }); if (k === 'move' && has) return register({ go, c, edit: c }); if (!has && ['start', 'today', 'study', 'plan', 'marks', 'move'].includes(k)) return register({ go, c });
  return ({ today: V.now1, study: V.now1, start: V.now1, plan: V.timetable, marks: V.grades, mistakes: V.mistakes, lab: V.lab, teacher: V.office, rules: V.rules }[k] || V.syllabus)({ c, redraw });
};
const room = async p => { const v = await p; return v.el.classList.contains('room') ? { ...v, room: true, stop: v.stop, busy: v.busy } : v; };

/* the ink and the bar of the system on the screen; the hall has neither */
const dress = ({ c, k }) => {
  const root = document.documentElement; root.toggleAttribute('data-hall', !c); $('#top').hidden = !c; if (!c) return; const C = K.C(c), has = !!K.en.map[c]; Object.entries(K.ink(c)).forEach(([a, b]) => root.style.setProperty(a, b));
  const who = $('#who'); who.href = `#${c}`; who.replaceChildren(h('b', {}, `سيستم ${C.short}`));
  tabs.forEach(a => { const t = a.dataset.tab; if (t === 'lab') $('path', a).setAttribute('d', K.spoken(c) ? 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H4ZM20 14h-3v6h3Z' : 'M5 6l5 6-5 6M12 18h7'); a.href = `#${c}${t === 'course' ? '' : '-' + t}`; a.hidden = !has && ['plan', 'marks'].includes(t); if (t === 'today') a.lastChild.textContent = has ? 'النهارده' : 'التسجيل'; if (TAB[k] === t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
};
const render = async quiet => {
  const id = ++turnNo, r = read(), y = scrollY; let v; if (!quiet) { stopNow(); }
  try { v = await make(r); } catch (e) { v = h('section', { class: 'wall' }, h('div', { class: 'sheet pad' }, h('h1', {}, 'الصفحة ما فتحتش'), h('p', {}, 'غالبًا النت قطع. جرّب تاني.'), h('button', { type: 'button', class: 'btn main', onclick: () => render() }, 'جرّب تاني'))); console.error(e); }
  if (id !== turnNo) { const s = v.stop || (v.el && v.el.stop); if (s) s(); return; } if (quiet) stopNow();
  const el = v.el || v; now = { r, stop: v.stop || el.stop, busy: v.busy }; dropPencil(); document.body.classList.toggle('inroom', !!v.room); dress(r); app.replaceChildren(el);
  if (quiet) scrollTo(0, y); else { scrollTo(0, 0); if (r.k === 'study') { const s = $('#study'); if (s) s.scrollIntoView({ block: 'center' }); } else if (location.hash) { const H = $('h1', el); if (H) { H.tabIndex = -1; H.focus({ preventScroll: true }); } } } sign = stamp();
};
const stopNow = () => { if (now && now.stop) now.stop(); now = null; };
/* a change of state worth redrawing for: a lecture became late, an exam opened, a new day began */
const stamp = () => { const A = K.all(), n = Date.now(); return JSON.stringify([today(n), A.map(S => { const x = turn([S], K.st.map); return [x && [x.k, x.n, x.x, x.late, x.at && n >= x.at, x.until && n >= x.until], todo(S, K.st.map).map(y => [y.k, y.n, y.done, y.late, y.shut])]; })]); };
const live = () => now && K.enrolled().length && (!now.r.c || (LIVE.includes(now.r.k) && K.en.map[now.r.c]));
setInterval(() => { if (document.hidden || !now) return; $$('[data-until]').forEach(b => { const u = +b.dataset.until; if (u) b.textContent = far(u - Date.now()); }); if (live() && stamp() !== sign) render(true); }, 10000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && live() && stamp() !== sign) render(true); });

let news = 0; K.onNews(() => { clearTimeout(news); news = setTimeout(() => { if (!now) return; if (live() || (!now.r.c && location.hash !== '#systems')) render(true); }, 150); });
addEventListener('hashchange', () => render());
CityLink.onState(ok => { $('#sv').textContent = ok ? 'جداولك ودرجاتك محفوظة في الموقع، وهتلاقيها على أي جهاز.' : 'جداولك ودرجاتك محفوظة على الجهاز ده بس.'; });

K.open().then(() => { const x = V.live(); if (x && x.end > Date.now() && !location.hash.includes(x.k)) location.replace(`#${x.c}-${x.k}`); K.report(); render(); }, () => { app.replaceChildren(h('section', { class: 'wall' }, h('div', { class: 'sheet pad' }, h('h1', {}, 'الجامعة ما فتحتش'), h('p', {}, 'غالبًا النت قطع.'), h('button', { type: 'button', class: 'btn main', onclick: () => location.reload() }, 'جرّب تاني')))); });
