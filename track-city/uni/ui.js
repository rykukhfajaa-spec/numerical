/* Small pieces every view uses: building elements, dates in words, course text, bubbles, dialogs, coloured code. */
import { paint, fileOf } from './langs.js';

export const h = (tag, props, ...kids) => {
  const el = tag === 'svg' || tag === 'path' || tag === 'circle' || tag === 'line' ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k]; if (v === null || v === undefined || v === false) continue;
    if (k === 'html') el.innerHTML = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') for (const p in v) el.style.setProperty(p, v[p]);
    else if (k === 'class') el.setAttribute('class', v); else if (k in el && k !== 'list' && k !== 'form' && k !== 'width' && k !== 'height' && typeof v !== 'string') el[k] = v; else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids); return el;
};
const add = (el, kids) => kids.forEach(k => { if (k === null || k === undefined || k === false) return; if (Array.isArray(k)) add(el, k); else el.append(k.nodeType ? k : String(k)); });
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- foreign words. Chinese is written with its reading in brackets, word by word: 我[wǒ] 是[shì] 学生[xuésheng]。 ---- */
const JOIN = /([\u3400-\u9fff\]。，？！、：；“”]) +(?=[\u3400-\u9fff“])/g;
/* as it is shown: the reading over the characters. Takes text that is already escaped */
export const han = s => s.replace(JOIN, '$1').replace(/([\u3400-\u9fff]+)\[([^\]]*)\]/g, '<ruby>$1<rt>$2</rt></ruby>');
/* as it is said or typed: characters only, and the reading only */
export const bare = s => String(s || '').replace(/(^|[^_])__([^_]+)__(?!_)/g, '$1$2').replace(/\[[^\]]*\]/g, '').replace(JOIN, '$1');
export const reading = s => String(s || '').replace(/[\u3400-\u9fff]+\[([^\]]*)\]/g, '$1');
/* the words of an element without the reading over them */
export const spokenText = el => { const c = el.cloneNode(true); c.querySelectorAll('rt').forEach(x => x.remove()); return c.textContent.trim(); };

/* course text: `code`, ‹foreign words›, __underlined__, ___ for a blank, and line breaks; everything else is shown as it is.
   Code is set aside first, so the underscores of `__init__` stay underscores */
const GAP = '<span class="gap" role="img" aria-label="فراغ"></span>';
/* Arabic words between quotes keep their place in a list that is read from left to right */
const iso = c => /[\u0600-\u06ff]/.test(c) ? c.replace(/(&quot;|&#39;|"|')((?:(?!\1).)*[\u0600-\u06ff](?:(?!\1).)*)\1/g, '$1<bdi>$2</bdi>$1') : c;
export const rich = s => {
  const kept = [], text = esc(s || '').replace(/`([^`]+)`/g, (_, c) => `\u0001${kept.push(`<code dir="ltr" class="${c.length < 24 ? 'nb' : 'lb'}">${iso(c).replace(/(^|[^_])_{3}(?!_)/g, `$1${GAP}`).replace(/ ⏎ |\n/g, '<br>')}</code>`) - 1}\u0001`);
  return text.replace(/‹([^›]+)›/g, (_, w) => `<bdi dir="ltr"${/[\u3400-\u9fff]/.test(w) ? ' lang="zh"' : ''} class="fw${w.length < 24 ? ' nb' : ''}">${han(w)}</bdi>`).replace(/_{3}/g, GAP).replace(/__(.+?)__/g, '<u>$1</u>').replace(/ ⏎ |\n/g, '<br>').replace(/\u0001(\d+)\u0001/g, (_, i) => kept[i]);
};
/* the same text as a plain label, for a screen reader */
export const plain = s => String(s || '').replace(/`([^`]+)`/g, '$1').replace(/[‹›]/g, '').replace(/(^|[^_])__([^_]+)__(?!_)/g, '$1$2');
/* an option that is one printed answer: each line of the output on its own */
export const option = s => /^`[^`]*`$/.test(s) ? `<code dir="ltr" class="lines">${esc(s.slice(1, -1)).replace(/ ⏎ /g, '\n')}</code>` : rich(s);

/* ---- dates and amounts in words ---- */
export const DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'], WEEK = [6, 0, 1, 2, 3, 4, 5];
export const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const parts = s => s.split('-').map(Number);
export const dayName = s => { const [y, m, d] = parts(s); return DAYS[new Date(y, m - 1, d).getDay()]; };
export const short = s => { const [, m, d] = parts(s); return `${d} ${MONTHS[m - 1]}`; };
export const full = s => `${dayName(s)} ${short(s)}`;
export const hour = v => { const [H, M] = typeof v === 'string' ? v.split(':').map(Number) : [new Date(v).getHours(), new Date(v).getMinutes()]; return `${H % 12 || 12}${M ? ':' + String(M).padStart(2, '0') : ''} ${H < 12 ? 'ص' : 'م'}`; };
/* Arabic counts: one, two, 3 to 10, and the rest */
export const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many || one}`;
export const days = n => count(n, 'يوم', 'يومين', 'أيام', 'يوم'), mins = n => count(n, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة'), hours = n => count(n, 'ساعة', 'ساعتين', 'ساعات', 'ساعة'), weeks = n => count(n, 'أسبوع', 'أسبوعين', 'أسابيع', 'أسبوع');
export const ques = n => count(n, 'سؤال', 'سؤالين', 'أسئلة', 'سؤال'), marks = n => count(n, 'درجة', 'درجتين', 'درجات', 'درجة'), lects = n => count(n, 'محاضرة', 'محاضرتين', 'محاضرات', 'محاضرة');
export const far = ms => { const m = Math.max(0, Math.round(ms / 6e4)); if (m < 60) return mins(Math.max(1, m)); const H = Math.floor(m / 60); if (H < 24) return hours(H) + (m % 60 >= 5 && H < 10 ? ` و${mins(m % 60)}` : ''); return days(Math.round(H / 24)); };
export const num = (x, d = 1) => { const r = Math.round(x * 10 ** d) / 10 ** d; return String(r); };

/* ---- the bubble: a printed circle that a pencil fills ---- */
const SCRIBBLE = 'M8 17C15 8 27 6 31 9 24 11 9 19 8 24 16 16 31 12 34 15 27 18 11 25 10 30 18 23 32 19 34 23 28 27 17 31 18 34 24 31 31 28 32 29';
export const scribble = () => { const s = h('svg', { viewBox: '0 0 40 40', class: 'scrib', 'aria-hidden': 'true' }); s.append(h('path', { d: SCRIBBLE, pathLength: '1' })); return s; };
export const bubble = (label, { on = false, press, name = '', cls = '', role = '' } = {}) => {
  const b = h('button', { type: 'button', class: 'bub ' + cls, ...(role ? { role, 'aria-checked': String(on) } : { 'aria-pressed': String(on) }), ...(name ? { 'aria-label': name } : {}) }, h('i', {}, label), scribble());
  if (press) b.addEventListener('click', e => { press(e); pencil(b); }); return b;
};
export const fill = (b, on) => b.setAttribute(b.hasAttribute('aria-checked') ? 'aria-checked' : 'aria-pressed', String(on));
/* one yellow pencil lies on the page and jumps to the bubble that was just filled */
let pen = null;
export const pencil = b => {
  if (calm() || !b.isConnected) return; const at = b.closest('.sheet') || document.body, R = at.getBoundingClientRect(), r = b.getBoundingClientRect();
  if (!pen) { pen = h('span', { class: 'pencil', 'aria-hidden': 'true', html: '<svg viewBox="0 0 120 24"><path d="M2 12 20 4v16Z" fill="#f4d7b0"/><path d="M2 12l7-3.2v6.4Z" fill="#33313a"/><path d="M20 4h76v16H20Z" fill="#ffc62e"/><path d="M20 9.4h76v5.2H20Z" fill="#f0ad0c"/><path d="M96 4h8v16h-8Z" fill="#c9ccd4"/><path d="M104 4h9a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-9Z" fill="#f08aa8"/></svg>' }); }
  if (pen.parentNode !== at) { at.append(pen); pen.style.transition = 'none'; pen.style.transform = `translate(${R.width * 0.5}px,${Math.max(0, r.top - R.top - 90)}px) rotate(-38deg)`; void pen.offsetWidth; pen.style.transition = ''; }
  pen.classList.remove('rub', 'gone'); pen.style.transform = `translate(${r.left - R.left + r.width / 2}px,${r.top - R.top + r.height / 2}px) rotate(-38deg)`; void pen.offsetWidth; pen.classList.add('rub');
  clearTimeout(pen._t); pen._t = setTimeout(() => pen.classList.add('gone'), 1500);
};
export const dropPencil = () => { if (pen) pen.remove(); };

/* ---- a dialog of our own ---- */
export const ask = (title, body, buttons) => new Promise(done => {
  const back = document.activeElement, d = h('dialog', { class: 'box', 'aria-labelledby': 'boxT' }, h('h2', { id: 'boxT' }, title), body && body.nodeType ? body : h('p', { html: rich(body) }), h('div', { class: 'row' }, buttons.map(([t, v, c]) => h('button', { type: 'button', class: 'btn ' + (c || ''), onclick: () => { d.returnValue = ''; d._v = v; d.close(); } }, t))));
  d.addEventListener('close', () => { d.remove(); if (back && back.isConnected) back.focus(); done(d._v); }); d.addEventListener('click', e => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal();
});

/* ---- coloured code ---- */
export { paint };
/* a window that looks like the editor he will use: numbered lines, each one its own row. `also` holds the other files of the same page, each behind a tab of its own */
const sheet = (code, lang, name, marks = {}) => h('div', { class: 'rows', tabindex: '0', role: 'group', 'aria-label': name }, linesOf(paint(code, lang)).map((r, i) => h('div', { class: 'ln' + (marks[i + 1] ? ' ' + marks[i + 1] : ''), 'data-n': i + 1, html: `<span class="no">${i + 1}</span><code>${r || ' '}</code>` })));
/* the tabs above a window: [[file name, what it shows]…] */
export const files = S => {
  if (S.length < 2) return h('span', {}, S[0][0]); S.slice(1).forEach(x => { x[1].hidden = true; });
  const bs = S.map(([n], i) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(!i), onclick: () => { S.forEach((x, j) => { x[1].hidden = i !== j; }); bs.forEach((b, j) => b.setAttribute('aria-selected', String(i === j))); } }, n)); return h('span', { class: 'files', role: 'tablist' }, bs);
};
export const codeBox = (code, lang, { file, cls = '', marks = {}, also = [] } = {}) => {
  const name = file || fileOf(lang), S = [[name, sheet(code, lang, name, marks)], ...also.map(([l, c, n]) => [n || fileOf(l), sheet(c, l, n || fileOf(l))])];
  return h('figure', { class: 'ide ' + cls, dir: 'ltr' }, h('figcaption', {}, h('i'), h('i'), h('i'), files(S)), S.map(x => x[1]));
};
/* splits coloured code at its line breaks, closing and reopening a colour that runs over several lines */
export const linesOf = html => { let open = ''; return html.split('\n').map(l => { const row = open + l, t = [...row.matchAll(/<b class="(\w)">|<\/b>/g)]; let last = ''; t.forEach(x => { last = x[1] ? x[0] : ''; }); open = last; return last ? row + '</b>' : row; }); };
/* a list or an object that is printed keeps its order from left to right even when its words are Arabic */
const said = t => /[\u0600-\u06ff]/.test(t) && /^[^\S\n]*(?:\w+\()?[[{(]/m.test(t) ? t.split(/('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")/).map((x, i) => i % 2 && /[\u0600-\u06ff]/.test(x) ? h('bdi', {}, x) : x) : t;
export const terminal = (text, { err = '', label = 'الناتج', cls = '' } = {}) => h('div', { class: 'term ' + cls }, h('span', { class: 'lab' }, label), h('pre', { dir: 'ltr', tabindex: '0' }, said(text || (err ? '' : ' ')), err ? h('b', { class: 'bad' }, (text ? '\n' : '') + err) : null));
export const grid = (r, { mark, most = 40, cls = '' } = {}) => {
  const c = mark ? r.cols.indexOf(mark[0]) : -1, nums = r.cols.map((_, i) => r.rows.length && r.rows.every(row => row[i] === null || typeof row[i] === 'number'));
  return h('div', { class: 'gridwrap ' + cls, dir: 'ltr', tabindex: '0', role: 'group', 'aria-label': 'جدول النتيجة' }, h('table', { class: 'grid', dir: 'ltr' }, h('thead', {}, h('tr', {}, r.cols.map((x, i) => h('th', { scope: 'col', class: nums[i] ? 'n' : '' }, x.length > 26 ? x.slice(0, 24) + '…' : x)))), h('tbody', {}, r.rows.slice(0, most).map(row => h('tr', { class: c >= 0 && String(row[c]) === mark[1] ? 'hit' : '' }, row.map(v => h('td', { class: v === null ? 'null' : typeof v === 'number' ? 'n' : '' }, v === null ? 'NULL' : h('bdi', {}, String(v)))))))), r.rows.length ? null : h('p', { class: 'none', dir: 'rtl' }, 'مفيش ولا صف'));
};
export const icon = (n, c = '') => { const I = { play: 'M7 4.5v15l12-7.5Z', again: 'M19 8a8 8 0 1 0 1 6M20 4v5h-5', back: 'M9 5l7 7-7 7', next: 'M15 5l-7 7 7 7', ok: 'M4 12.5 9.5 18 20 6.5', no: 'M5 5l14 14M19 5 5 19', clock: 'M12 7v5l3.5 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5Z', flag: 'M6 21V4h12l-3 4.5L18 13H6', say: 'M4 9.5v5h3.5L12 19V5L7.5 9.5ZM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', up: 'M6 14l6-6 6 6', down: 'M6 10l6 6 6-6', x: 'M6 6l12 12M18 6 6 18', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', chat: 'M4 5h16v11H9l-5 4Z', book: 'M4 5c3-1.4 5.500-1 8 1 2.500-2 5-2.400 8-1v14c-3-1.400-5.500-1-8 1-2.500-2-5-2.400-8-1ZM12 6v14', pen: 'M4 20l1-5L16 4l4 4L9 19Z', cal: 'M4 6h16v14H4ZM4 10h16M8 3v5M16 3v5', cup: 'M7 4h10v6a5 5 0 0 1-10 0ZM7 6H3.500c0 3 1.500 5 4 5M17 6h3.500c0 3-1.500 5-4 5M12 15v5M8 20h8', lab: 'M5 6l5 6-5 6M12 18h7', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4Z', save: 'M12 4v11M7 10.500l5 5 5-5M5 20h14' }; return h('span', { class: 'ic ' + c, 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24"><path d="${I[n]}"/></svg>` }); };
