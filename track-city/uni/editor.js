/* The code window he types in, the box that runs it, and the walk that goes through a program line by line. */
import { h, $, icon, paint, linesOf, terminal, grid, calm, rich } from './ui.js';
import { langOf, fileOf } from './langs.js';
import { program, query, warm, trouble, explain, onEngine } from './run.js';

/* an editor: numbered, coloured, keeps the indentation, with the keys a phone keyboard hides */
export const editor = ({ lang = 'py', value = '', file, on, label = 'اكتب الكود', rows = 6 }) => {
  const { pad, keys, more } = langOf(lang), deep = pad.length;
  const ta = h('textarea', { class: 'code', dir: 'ltr', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', 'aria-label': label, 'data-gramm': 'false' }), under = h('div', { class: 'under', 'aria-hidden': 'true' }), nums = h('div', { class: 'nums', 'aria-hidden': 'true' });
  const say = h('span', { class: 'state', role: 'status' }), area = h('div', { class: 'area' }, nums, h('div', { class: 'pane' }, under, ta));
  const el = h('div', { class: 'ide edit' }, h('div', { class: 'cap', dir: 'ltr' }, h('i'), h('i'), h('i'), file && file.nodeType ? file : h('span', {}, file || fileOf(lang)), say), area, h('div', { class: 'keys', dir: 'ltr' }, ['⇥', ...keys].map(k => h('button', { type: 'button', tabindex: '-1', 'aria-label': k === '⇥' ? 'مسافة بداية السطر' : k, onpointerdown: e => { e.preventDefault(); ta.focus(); put(k === '⇥' ? pad : k); } }, k))));
  let bad = 0, free = false, least = rows;
  const draw = () => { const t = ta.value, L = linesOf(paint(t, lang)); under.innerHTML = L.map((l, i) => `<div class="${i + 1 === bad ? 'bad' : ''}">${l || ' '}</div>`).join(''); nums.innerHTML = L.map((_, i) => `<div class="${i + 1 === bad ? 'bad' : ''}">${i + 1}</div>`).join(''); ta.rows = Math.max(least, L.length + (least ? 1 : 0)); };
  const put = s => { if (!document.execCommand || !document.execCommand('insertText', false, s)) { ta.setRangeText(s, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); } };
  ta.value = value; draw();
  ta.addEventListener('input', () => { bad = 0; draw(); on && on(ta.value); });
  ta.addEventListener('scroll', () => { under.style.transform = `translateX(${-ta.scrollLeft}px)`; });
  ta.addEventListener('keydown', e => {
    const a = ta.selectionStart, t = ta.value, line = t.slice(t.lastIndexOf('\n', a - 1) + 1, a);
    if (e.key === 'Escape') { free = true; return; }
    if (e.key === 'Tab' && !free && !e.shiftKey) { e.preventDefault(); put(pad); }
    else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); put('\n' + /^\s*/.exec(line)[0] + (more && more.test(line) ? pad : '')); }
    else if (e.key === 'Backspace' && a === ta.selectionEnd && line && !line.trim() && line.length % deep === 0) { e.preventDefault(); ta.setSelectionRange(a - deep, a); put(''); if (ta.selectionStart !== ta.selectionEnd) { ta.setRangeText('', a - deep, a, 'end'); ta.dispatchEvent(new Event('input')); } }
    /* the closing bracket goes back one step, as in his editor */
    else if (e.key === '}' && deep === 2 && a === ta.selectionEnd && line && !line.trim() && line.length >= 2) { e.preventDefault(); ta.setSelectionRange(a - 2, a); put('}'); }
    free = false;
  });
  const words = { waking: lang === 'py' ? 'بايثون بيصحى…' : `${langOf(lang).name} بيجهز…`, ready: '', off: '', dead: 'المشغّل واقف' }; const hear = (k, s) => { if (k === lang) say.textContent = words[s] || ''; }; onEngine(hear);
  ta.addEventListener('focus', () => warm(lang), { once: true });
  return { el, ta, get value() { return ta.value; }, set value(v) { ta.value = v; bad = 0; draw(); on && on(v); }, mark: n => { bad = n || 0; draw(); }, rest: () => { ta.disabled = true; least = 0; el.classList.add('rest'); $('.keys', el).remove(); draw(); } };
};

/* what a run gave: the printed text or the rows, and in plain words what went wrong */
export const outcome = r => {
  const t = trouble(r); if (t) return h('div', { class: 'oops' }, h('b', {}, t.t), h('p', {}, t.p));
  const v = r.value; if (v.cols) return h('div', { class: 'res' }, grid(v, { most: 60 }), v.more ? h('p', { class: 'mini' }, `وفيه ${v.more} صف كمان`) : null);
  if (typeof v.err === 'string') return h('div', { class: 'oops' }, h('b', { dir: 'ltr' }, v.err), h('p', {}, sqlHelp(v.err)));
  const e = explain(v.err); return h('div', { class: 'res' }, terminal(v.out || (e ? '' : 'مفيش حاجة اتطبعت'), { err: e && e.t ? e.t + (e.line ? `  (line ${e.line})` : '') : '' }), e && e.p ? h('p', { class: 'why', html: (e.line ? `سطر ${e.line}: ` : '') + rich(e.p) }) : null);
};
const sqlHelp = m => /no such column/.test(m) ? 'اسم العمود ده مش موجود. لو نص، حطه بين علامتين.' : /no such table/.test(m) ? 'اسم الجدول ده مش موجود.' : /syntax error/.test(m) ? 'فيه حاجة ناقصة أو زيادة حوالين الكلمة دي.' : /misuse of aggregate/.test(m) ? 'دوال التجميع مكانها HAVING أو SELECT، مش WHERE.' : /ambiguous/.test(m) ? 'العمود ده في جدولين. اكتب اسم الجدول قبله.' : 'راجع الاستعلام.';
export const execute = async (lang, code, { make, input = '', api } = {}) => lang === 'sql' ? query(make, code) : program(lang, 'run', code, input, api);

/* ---- the walk: the running line, the memory as boxes, and what was printed so far ---- */
const norm = s => Array.isArray(s) ? { l: s[0], v: s[1], o: s[2], r: s[3] } : s;
const NAME = n => n === '<module>' ? 'البرنامج' : n + '( )';
export const walk = (code, steps, { ptr, at = 0, ended = '', lang = 'py' } = {}) => {
  const S = steps.map(norm), rows = linesOf(paint(code, lang)); let i = 0, timer = 0;
  const lines = rows.map((r, n) => h('div', { class: 'ln', html: `<span class="no">${n + 1}</span><code>${r || ' '}</code>` })), box = h('div', { class: 'rows', tabindex: '0', role: 'group', 'aria-label': 'الكود' }, lines), mem = h('div', { class: 'mem' }), out = h('pre', { dir: 'ltr' });
  const bar = h('input', { type: 'range', min: '0', max: String(S.length - 1), value: '0', dir: 'ltr', 'aria-label': 'الخطوة' }), step = h('output', {}), play = h('button', { type: 'button', class: 'btn small', onclick: () => timer ? halt() : go() });
  const face = () => { play.replaceChildren(timer ? 'وقّف' : i >= S.length - 1 ? 'من الأول' : 'شغّل'); };
  const halt = () => { clearInterval(timer); timer = 0; face(); }, go = () => { if (i >= S.length - 1) show(0); timer = setInterval(() => { if (!el.isConnected || i >= S.length - 1) { halt(); return; } show(i + 1); }, calm() ? 1400 : 850); face(); };
  const val = (k, ty, v, was, vars) => {
    const P = ptr && ptr[0] === k ? ptr[1].map(p => [p, vars.find(x => x[0] === p)]).filter(x => x[1] && x[1][1] === 'int') : [], cells = Array.isArray(v) ? v : P.length ? [...v] : null;
    if (!cells) { const t = ty === 'str' ? JSON.stringify(v) : v; return h('span', { class: 'v' + (was !== undefined && String(was) !== String(v) ? ' new' : '') }, t); }
    return h('span', { class: 'cells' }, cells.length ? cells.map((c, n) => { const here = P.filter(([, x]) => +x[2] === n || (+x[2] < 0 && cells.length + +x[2] === n)).map(x => x[0]); return h('span', { class: 'cell' + (Array.isArray(was) || typeof was === 'string' ? was[n] !== c ? ' new' : '' : '') }, h('i', {}, c), h('small', {}, n), here.length ? h('b', { class: 'p' }, here.join(' ')) : null); }) : h('span', { class: 'v' }, 'فاضية'));
  };
  const show = n => {
    i = Math.max(0, Math.min(S.length - 1, n)); const s = S[i], old = i ? S[i - 1] : { v: [], o: '' };
    lines.forEach((l, k) => l.classList.toggle('run', k + 1 === s.l)); const on = lines[s.l - 1]; if (on) { const a = on.offsetTop, b = box.scrollTop; if (a < b || a + on.offsetHeight > b + box.clientHeight) box.scrollTop = a - box.clientHeight / 2; }
    mem.replaceChildren(...s.v.map((f, d) => { const was = old.v[d] && old.v[d][0] === f[0] ? Object.fromEntries(old.v[d][1].map(x => [x[0], x[2]])) : {}; return f[1].length || s.v.length > 1 ? h('div', { class: 'frame' + (d === s.v.length - 1 ? ' on' : '') }, h('h4', {}, NAME(f[0])), f[1].map(x => h('div', { class: 'var', dir: 'ltr' }, h('b', {}, x[0]), val(x[0], x[1], x[2], k0(was, x[0]), f[1]))), d === s.v.length - 1 && s.r !== undefined && s.r !== 'None' ? h('p', { class: 'ret', dir: 'ltr' }, 'return ', h('b', {}, s.r)) : null) : null; }).filter(Boolean));
    if (!mem.children.length) mem.append(h('p', { class: 'none' }, 'الذاكرة لسه فاضية')); out.textContent = s.o || ' '; if (i === S.length - 1 && ended) out.append(h('b', { class: 'bad' }, '\n' + ended)); bar.value = String(i); step.textContent = `${i + 1} من ${S.length}`; face();
  };
  const k0 = (o, k) => Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
  bar.addEventListener('input', () => { halt(); show(+bar.value); });
  const el = h('div', { class: 'walk' }, h('div', { class: 'ide' }, h('div', { class: 'cap', dir: 'ltr' }, h('i'), h('i'), h('i'), h('span', {}, fileOf(lang))), box), h('div', { class: 'side' }, mem, h('div', { class: 'term' }, h('span', { class: 'lab' }, 'اتطبع'), out)), h('div', { class: 'ctl' }, h('button', { type: 'button', class: 'btn small', 'aria-label': 'الخطوة اللي فاتت', onclick: () => { halt(); show(i - 1); } }, icon('back')), h('button', { type: 'button', class: 'btn small', 'aria-label': 'الخطوة الجاية', onclick: () => { halt(); show(i + 1); } }, icon('next')), bar, step, play));
  show(at); return { el, show, halt, get at() { return i; }, get last() { return S.length - 1; }, next: () => { halt(); if (i < S.length - 1) { show(i + 1); return true; } return false; }, prev: () => { halt(); if (i > 0) { show(i - 1); return true; } return false; } };
};

/* ---- the lab bench: write, give it input, run it, or walk through it ---- */
export const bench = ({ lang = 'py', value = '', make, api, on, tables }) => {
  const steps = lang === 'py' || lang === 'js', E = editor({ lang, value, on, rows: 8 }), out = h('div', { class: 'out', 'aria-live': 'polite' }), feed = lang === 'py' ? h('textarea', { rows: '2', dir: 'auto', placeholder: 'كل مدخل في سطر', 'aria-label': 'المدخلات' }) : null;
  const go = async walkIt => {
    const b = [...el.querySelectorAll('.go')]; b.forEach(x => { x.disabled = true; }); out.replaceChildren(h('p', { class: 'wait' }, 'ثانية واحدة…')); E.mark(0);
    if (walkIt) { const r = await program(lang, 'walk', E.value, feed ? feed.value : '', api), t = trouble(r); if (t) out.replaceChildren(outcome(r)); else { const e = explain(r.value.err); out.replaceChildren(walk(E.value, r.value.steps, { lang, ended: e ? e.t || 'وقفنا بدري: الخطوات كتير' : '' }).el, e && e.p ? h('p', { class: 'why', html: rich(e.p) }) : ''); if (e && e.line) E.mark(e.line); } }
    else { const r = await execute(lang, E.value, { make, api, input: feed ? feed.value : '' }); out.replaceChildren(outcome(r)); if (r.value && r.value.err && r.value.err.line) E.mark(r.value.err.line); }
    b.forEach(x => { x.disabled = false; });
  };
  const el = h('div', { class: 'bench' }, tables || null, E.el, feed ? h('label', { class: 'feed' }, h('span', {}, 'المدخلات'), feed) : null, h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn main go', onclick: () => go(false) }, icon('play'), 'شغّل'), steps ? h('button', { type: 'button', class: 'btn go', onclick: () => go(true) }, 'خطوة خطوة') : null), out);
  return { el, editor: E, run: () => go(false) };
};
