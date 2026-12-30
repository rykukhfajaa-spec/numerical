/* Talking to a web server that lives inside the page: one call with its answer, and the bench where he writes the server and sends it calls himself. */
import { h, $, $$, icon, paint, rich, esc } from './ui.js';
import { program, trouble, explain } from './run.js';
import { editor } from './editor.js';
import { pageView } from './web.js';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
/* 'POST /orders <X-Key: 5> {"item": 1}' -> {m, p, h, b} */
export const readCall = t => { const m = /^([A-Z]+) (\S+)(?: <(.*?)>)?(?: ([\s\S]+))?$/.exec(t.trim()); return { m: m[1], p: m[2], h: m[3] ? m[3].split(', ').map(x => x.split(/: ([\s\S]*)/).slice(0, 2)) : [], b: m[4] || '' }; };

/* JSON laid out for reading: what is short stays on one line, and numbers keep the way the server wrote them */
export const neat = (text, wide = 48) => {
  let i = 0; const skip = () => { while (/\s/.test(text[i] || '')) i++; }, word = () => { const at = i; if (text[i] === '"') { i++; while (i < text.length && text[i] !== '"') i += text[i] === '\\' ? 2 : 1; i++; } else while (i < text.length && !/[\s,:\]}]/.test(text[i])) i++; return text.slice(at, i); };
  const node = () => { skip(); const o = text[i]; if (o !== '{' && o !== '[') return word(); const kids = []; i++; for (;;) { skip(); if (i >= text.length || text[i] === ']' || text[i] === '}') { i++; break; } if (text[i] === ',') { i++; continue; } if (o === '{') { const k = word(); skip(); i++; kids.push([k, node()]); } else kids.push([null, node()]); } return { o, kids }; };
  const flat = n => typeof n === 'string' ? n : n.o + n.kids.map(([k, v]) => (k ? k + ': ' : '') + flat(v)).join(', ') + (n.o === '{' ? '}' : ']');
  const lay = (n, pad) => { const one = flat(n); if (typeof n === 'string' || !n.kids.length || one.length + pad.length <= wide) return one; return n.o + '\n' + n.kids.map(([k, v]) => pad + '  ' + (k ? k + ': ' : '') + lay(v, pad + '  ')).join(',\n') + '\n' + pad + (n.o === '{' ? '}' : ']'); };
  try { JSON.parse(text); return lay(node(), ''); } catch { return text; }
};
const title = r => r.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()), TOLD = /^(location|set-cookie|www-authenticate|retry-after|etag|cache-control|allow|access-control-.*|x-.*)$/i;
const heads = H => H.length ? h('p', { class: 'hd', dir: 'ltr' }, H.map(([k, v]) => h('span', {}, h('b', {}, k + ':'), ' ' + v))) : null;
const pre = (t, cls) => h('pre', { class: cls, dir: 'ltr', html: /^\s*[[{"]/.test(t) ? paint(neat(t), 'json') : /^\s*</.test(t) ? paint(t.trim(), 'html') : esc(t.replace(/^(form|text|json): /, '')) });

/* one call, and the answer when there is one. `r`: {s, r, h, b, err, log}; `page` = [width, height] draws an answer that is a web page */
export const hop = (c, r, { note, page, b } = {}) => {
  const e = r && r.err && explain(r.err), web = r && page && /^\s*</.test(r.b);
  return h('li', { class: 'hopx', 'data-b': b }, h('p', { class: 'call', dir: 'ltr' }, h('b', { class: 'm m' + c.m[0] + c.m[1] }, c.m), h('span', {}, c.p), r ? h('em', { class: 's' + String(r.s)[0] }, `${r.s} ${title(r.r)}`) : null), heads(c.h), c.b ? pre(c.b, 'sent') : null,
    r ? [heads(r.h.filter(x => TOLD.test(x[0]))), r.b && !(e && /^\s*</.test(r.b)) ? web ? pageView({ html: r.b }, { w: page[0], tall: page[1], name: c.p }).el : pre(r.b, 'got') : null, r.log ? h('pre', { class: 'logd', dir: 'ltr' }, r.log.trimEnd()) : null, e ? h('p', { class: 'burst' }, h('b', { dir: 'ltr' }, e.t + (e.line ? `  (line ${e.line})` : '')), e.p ? h('span', { html: rich(e.p) }) : null) : null] : null,
    note ? h('p', { class: 'said', html: rich(note) }) : null);
};
const pane = (name, ...k) => h('div', { class: 'wire' }, h('div', { class: 'cap', dir: 'ltr' }, h('i'), h('i'), h('i'), h('span', {}, name)), ...k);
export const calls = (L, name = 'Client') => pane(name, h('ol', {}, L));
/* the call of a question, before its answer */
export const asks = C => calls(C.map(t => hop(readCall(t))));

/* The client: he picks a method and an address, writes a body, and sends. `code()` gives the server's text; it starts again when that text changes */
export const client = (code, { mark = () => {} } = {}) => {
  let m = 'GET', ran = null, busy = false; const list = h('ol', { 'aria-live': 'polite' }), ways = h('div', { class: 'ways', dir: 'ltr' }), state = h('p', { class: 'mini', role: 'status' });
  const path = h('input', { type: 'text', dir: 'ltr', value: '/', 'aria-label': 'العنوان', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'send' }), body = h('textarea', { rows: '3', dir: 'ltr', placeholder: '{"name": "tea"}', 'aria-label': 'جسم الطلب', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }), head = h('input', { type: 'text', dir: 'ltr', placeholder: 'Authorization: Bearer abc', 'aria-label': 'الهيدرز', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false' });
  const pick = h('select', { 'aria-label': 'نوع الطلب', dir: 'ltr', onchange: () => set(pick.value) }, METHODS.map(x => h('option', { value: x }, x))), bodyRow = h('label', { class: 'bodyrow', hidden: true }, h('span', {}, 'جسم الطلب'), body), set = x => { m = x; pick.value = x; pick.dataset.m = x; bodyRow.hidden = x === 'GET' || x === 'DELETE'; }; set('GET');
  const bad = r => { const t = trouble(r); list.replaceChildren(h('li', { class: 'hopx' }, h('p', { class: 'burst' }, h('b', {}, t.t), h('span', {}, t.p)))); ran = null; };
  const start = async () => {
    const text = code(); if (ran === text) return true; mark(0); state.textContent = 'السيرفر بيقوم…'; const r = await program('py', 'serve', text, []); state.textContent = ''; if (trouble(r)) { bad(r); return false; }
    const e = r.value.err && explain(r.value.err); list.replaceChildren(...(r.value.out.trim() ? [h('li', { class: 'hopx' }, h('pre', { class: 'logd', dir: 'ltr' }, r.value.out.trimEnd()))] : [])); if (e) { list.append(h('li', { class: 'hopx' }, h('p', { class: 'burst' }, e.t && r.value.err.type !== 'NoApp' ? h('b', { dir: 'ltr' }, e.t + (e.line ? `  (line ${e.line})` : '')) : null, h('span', { html: rich(e.p) })))); mark(e.line); ways.replaceChildren(); ran = null; return false; }
    ran = text; state.textContent = 'السيرفر شغال. دوس على مسار، أو اكتب العنوان وابعت.'; ways.replaceChildren(...r.value.routes.map(([a, p]) => h('button', { type: 'button', onclick: () => { set(a); path.value = p; if (/<|\{/.test(p) || (a !== 'GET' && a !== 'DELETE')) (/</.test(p) ? path : body).focus(); else send(); } }, h('b', { class: 'm m' + a[0] + a[1] }, a), ' ' + p))); return true;
  };
  const send = async () => {
    if (busy) return; busy = true; go.disabled = true; if (await start()) {
      const c = { m, p: path.value.trim().startsWith('/') ? path.value.trim() : '/' + path.value.trim(), h: head.value.split(/,\s+(?=[\w-]+: )/).map(x => x.split(/: ([\s\S]*)/).slice(0, 2)).filter(x => x.length === 2 && x[0].trim()), b: bodyRow.hidden || !body.value.trim() ? '' : /^(form|text|json): /.test(body.value) ? body.value : 'json: ' + body.value.trim() };
      const r = await program('py', 'serve', ran, [c]); if (trouble(r)) bad(r); else if (r.value.res[0]) { const x = r.value.res[0]; list.append(hop({ ...c, b: c.b.replace(/^json: /, '') }, x, { page: /html/.test((x.h.find(y => y[0] === 'Content-Type') || [])[1] || '') && x.s < 400 ? [360, 120] : null })); while (list.children.length > 12) list.firstChild.remove(); if (x.err && x.err.line) mark(x.err.line); list.scrollTop = list.scrollHeight; }
    } go.disabled = false; busy = false;
  };
  const go = h('button', { type: 'submit', class: 'btn main' }, 'ابعت');
  const el = h('div', { class: 'cli' }, h('form', { onsubmit: e => { e.preventDefault(); send(); } }, h('div', { class: 'bar1', dir: 'ltr' }, pick, path, go), bodyRow, h('details', { class: 'hint' }, h('summary', {}, 'هيدرز'), head)), ways, state, pane('Client', list));
  return { el, start, send };
};

export const SERVER = 'from flask import Flask, request\n\napp = Flask(__name__)\nmenu = {"tea": 15, "cake": 45}\n\n\n@app.get("/menu")\ndef show_menu():\n    return menu\n\n\n@app.post("/menu")\ndef add_item():\n    data = request.get_json()\n    menu[data["name"]] = data["price"]\n    return data, 201\n';
export const apiBench = ({ value, on = () => {} }) => {
  const E = editor({ lang: 'py', value: value || SERVER, on, rows: 12, file: 'app.py' }), C = client(() => E.value, { mark: E.mark });
  const el = h('div', { class: 'webbench api' }, h('div', { class: 'wcode' }, E.el, h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn main go', onclick: () => C.start() }, icon('play'), 'شغّل السيرفر'), h('button', { type: 'button', class: 'btn', onclick: () => { E.value = SERVER; } }, 'ابدأ من جديد'))), h('div', { class: 'wside' }, C.el));
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); C.start(); } });
  return { el, editor: E, run: C.start, stop: () => {} };
};
