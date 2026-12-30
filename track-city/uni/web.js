/* Live web pages inside the university: a small browser window that shows what his code draws, and the web bench with its three files. */
import { h, $, $$, icon, rich, files, codeBox } from './ui.js';
import { fileOf } from './langs.js';
import { frame } from './rt/page.js';
import { editor } from './editor.js';
import { explain } from './run.js';

/* a slide or a question that is drawn as a page: its own code and the files given with it */
export const onPage = q => q.g === 'html' || q.g === 'css' || !!(q.w && q.w.html !== undefined), partsOf = (q, code = q.c) => ({ ...q.w, ...(code === undefined ? {} : { [q.g]: code }) }), given = q => q.w ? ['html', 'css', 'js'].filter(l => l !== q.g && q.w[l]).map(l => [l, q.w[l]]) : [];

/* The browser window. The page is laid out at `w` pixels and drawn at whatever size there is room for */
export const pageView = (parts, { w = 420, tall = 200, name = 'index.html', api, dir, strict, hear = {}, grow = true } = {}) => {
  let F = null, W = w, H = tall, kept = {}, css = '', now = parts; const view = h('div', { class: 'view' }), again = h('button', { type: 'button', class: 'again', 'aria-label': 'حمّل الصفحة تاني', onclick: () => load() }, icon('again'));
  const el = h('figure', { class: 'web' }, h('figcaption', { dir: 'ltr' }, h('i'), h('i'), h('i'), h('span', {}, name), again), view);
  const size = () => { el.style.setProperty('--w', W); el.style.setProperty('--t', H); if (view.clientWidth) view.style.setProperty('--z', view.clientWidth / W); };
  const load = () => {
    if (F) F.close(); if (hear.start) hear.start();
    F = frame(now, { mode: 'live', api, dir, strict, store: kept, title: 'الصفحة اللي الكود بيرسمها' }, { h: v => { if (grow && v > H + 3 && v < 1600) { H = v; size(); } if (hear.h) hear.h(v); }, store: v => { kept = v; }, log: x => hear.log && hear.log(x), clear: () => hear.start && hear.start(), err: x => hear.err && hear.err(x), ready: () => { if (css) F.send({ css }); if (hear.ready) hear.ready(); } });
    view.replaceChildren(F.el); if (F.missed.length && hear.missed) hear.missed(F.missed);
  };
  const eye = window.ResizeObserver ? new ResizeObserver(size) : null; if (eye) eye.observe(view); size(); load();
  return { el, load, size: (a, b) => { W = a; H = b; size(); }, set: p => { now = p; load(); }, css: t => { css = t; if (F) F.send({ css }); }, send: m => F && F.send(m), stop: () => { if (eye) eye.disconnect(); if (F) F.close(); } };
};

/* what the console of the page said, under it */
export const consoleBox = () => {
  const list = h('div', { class: 'con', dir: 'ltr', role: 'log', 'aria-label': 'الكونسول' }), add = (c, ...k) => { list.append(h('p', { class: c, dir: 'auto' }, ...k)); list.scrollTop = list.scrollHeight; };
  return { el: list, hear: { start: () => list.replaceChildren(), log: ([c, t]) => add(c, t), err: x => { const e = explain(x); add('e', `${e.t || e.p}${e.line ? `  (line ${e.line})` : ''}`); if (e.p && e.t) list.append(h('p', { class: 'n', dir: 'rtl', html: rich(e.p) })); }, missed: m => m.forEach(f => list.append(h('p', { class: 'n', dir: 'rtl', html: `ملف <code>${f}</code> مش مربوط بالصفحة. ${f === 'style.css' ? 'ضيفه في head بـ' + rich('`<link rel="stylesheet" href="style.css">`') : 'ضيفه آخر body بـ' + rich('`<script src="script.js"></script>`')}` }))) } };
};

export const START = {
  html: '<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width">\n  <title>صفحتي</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>أهلًا</h1>\n  <button id="count">دوست 0 مرة</button>\n\n  <script src="script.js"></script>\n</body>\n</html>\n',
  css: 'body {\n  font-family: system-ui, sans-serif;\n  padding: 24px;\n}\n\nbutton {\n  padding: 12px 20px;\n  border: 0;\n  border-radius: 8px;\n  background: #0f6d5f;\n  color: white;\n  font-size: 18px;\n}\n',
  js: 'const button = document.querySelector("#count");\nlet n = 0;\n\nbutton.addEventListener("click", () => {\n  n++;\n  button.textContent = `دوست ${n} مرة`;\n});\n'
};
/* one page out of the three files, to keep or to put on the internet */
export const oneFile = V => { let t = V.html; const put = (re, x, end) => { t = re.test(t) ? t.replace(re, () => x) : t.replace(end, m => x + '\n' + m); }; if (V.css.trim()) put(/<link\b[^>]*style\.css[^>]*>/i, `<style>\n${V.css.trimEnd()}\n</style>`, /<\/head>/i); if (V.js.trim()) put(/<script\b[^>]*script\.js[^>]*>\s*<\/script>/i, `<script>\n${V.js.trimEnd()}\n</script>`, /<\/body>/i); return t; };

const SIZES = [['موبايل', 375, 620], ['تابلت', 768, 900], ['لابتوب', 1280, 800]];
export const webBench = ({ value, on = () => {}, api, first = 'html', save }) => {
  const V = { ...START, ...(value || {}) }, con = consoleBox(), out = h('div', { class: 'wout' }); let P = null, timer = 0, size = 0, open = first;
  const later = () => { clearTimeout(timer); timer = setTimeout(() => P && P.set({ ...V }), 700); }, run = () => { clearTimeout(timer); if (P) P.set({ ...V }); };
  const tabs = h('div', { class: 'wtabs', role: 'tablist', dir: 'ltr' }, ['html', 'css', 'js'].map(l => h('button', { type: 'button', role: 'tab', 'data-l': l, onclick: () => show(l) }, fileOf(l))));
  const E = Object.fromEntries(['html', 'css', 'js'].map(l => [l, editor({ lang: l, value: V[l], label: fileOf(l), rows: 12, on: v => { if (v === V[l]) return; V[l] = v; on({ ...V }); if (l !== 'js') later(); } })]));
  const show = l => { open = l; $$('button', tabs).forEach(b => b.setAttribute('aria-selected', String(b.dataset.l === l))); Object.entries(E).forEach(([k, e]) => { e.el.hidden = k !== l; }); };
  const wide = h('div', { class: 'seg wsize', role: 'group', 'aria-label': 'عرض الشاشة' }, SIZES.map(([t], i) => h('button', { type: 'button', 'aria-pressed': String(!i), onclick: e => { size = i; $$('button', wide).forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); fit(); } }, t))), fit = () => { out.dataset.size = String(size); P.size(SIZES[size][1], SIZES[size][2]); };
  P = pageView({ ...V }, { w: SIZES[0][1], tall: SIZES[0][2], api, strict: true, grow: false, hear: con.hear }); out.append(P.el); show(open); fit();
  const el = h('div', { class: 'webbench' }, h('div', { class: 'wcode' }, tabs, Object.values(E).map(e => e.el), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn main go', onclick: run }, icon('play'), 'شغّل'), h('button', { type: 'button', class: 'btn', onclick: () => { ['html', 'css', 'js'].forEach(l => { E[l].value = START[l]; }); run(); } }, 'ابدأ من جديد'), save ? h('button', { type: 'button', class: 'btn', onclick: () => save(oneFile(V)) }, 'نزّل الصفحة') : null)), h('div', { class: 'wside' }, wide, out, h('div', { class: 'conwrap' }, h('span', { class: 'lab' }, 'الكونسول'), con.el)));
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
  return { el, run, get value() { return { ...V }; }, stop: () => { clearTimeout(timer); P.stop(); } };
};
/* the code of a slide or a question, with the files that go with it behind tabs */
/* the other files of a program that is not a page: [[name, text]] -> what the code box takes, and one text for the runner */
export const beside = q => (q.fs || []).map(([n, c]) => [{ py: 'py', sql: 'sql', html: 'html', json: 'json', txt: 'txt', yml: 'yaml' }[n.split('.').pop()] || 'txt', c, n]);
export const whole = (q, code = q.c) => code + (q.fs || []).map(([n, c]) => `\n# file: ${n}\n${c}`).join('');
export const codeOf = (q, lang, opt) => codeBox(q.c, lang, { ...opt, also: given(q) });
