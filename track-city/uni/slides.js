/* The lecture hall: draws each kind of slide and walks through it piece by piece, the way a lecturer does. */
import { h, $, $$, esc, rich, han, bare, spokenText, codeBox, paint, terminal, grid, scribble, icon, calm } from './ui.js';
import { walk } from './editor.js';
import { view } from './questions.js';
import { spokenLang } from './langs.js';
import { pageView, consoleBox, codeOf, partsOf, beside } from './web.js';
import { calls, hop, readCall } from './wire.js';

const p = (s, b) => s ? h('p', { class: 'sp', html: rich(s), 'data-b': b }) : null;
const arrow = () => h('span', { class: 'arr', 'aria-hidden': 'true', html: '<svg viewBox="0 0 64 24"><path pathLength="1" d="M60 13C44 7 26 7 7 12"/><path pathLength="1" d="M16 4 6 12l11 8"/></svg>' });
const hoop = () => h('span', { class: 'hoop', 'aria-hidden': 'true', html: '<svg viewBox="0 0 200 140" preserveAspectRatio="none"><path pathLength="1" d="M168 24C130 2 60 4 28 34 0 62 14 112 74 128c56 14 118-4 122-54C198 34 150 8 92 14"/></svg>' });
export const say = (text, lang, slow) => h('button', { type: 'button', class: 'mic' + (slow ? ' slow' : ''), 'data-say': bare(text), 'data-lang': lang, 'data-slow': slow ? '' : null, 'aria-label': (slow ? 'اسمع بالراحة ' : 'اسمع ') + bare(text) }, slow ? h('span', { dir: 'ltr' }, '0.5×') : icon('say'));
export const fg = (s, lang) => h('bdi', { lang, dir: 'ltr', class: 'fg', html: han(esc(s)).replace(/__(.+?)__/g, '<u>$1</u>') });
/* the article carries the gender of the noun, so it gets a colour of its own; a plural or an odd one is marked in the list and stays plain */
const GEN = { de: { der: 'm', die: 'f', das: 'n' }, fr: { le: 'm', un: 'm', la: 'f', une: 'f' }, es: { el: 'm', un: 'm', los: 'm', la: 'f', una: 'f', las: 'f' }, it: { il: 'm', lo: 'm', un: 'm', uno: 'm', i: 'm', gli: 'm', la: 'f', una: 'f', le: 'f' } };
export const noun = ([a, , odd], lang) => { const m = /^(\S+)( .+)$/.exec(a), g = m && !odd && (GEN[lang] || {})[m[1]]; if (!g) return fg(a, lang); const e = fg(m[2], lang); e.prepend(h('b', { class: 'g-' + g }, m[1])); return e; };

/* the wrong program and the right one as one list of lines: taken out, put in, or kept */
const diff = (a, b) => {
  const A = a.split('\n'), B = b.split('\n'), T = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0)), out = [];
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  let i = 0, j = 0; while (i < A.length || j < B.length) { if (i < A.length && j < B.length && A[i] === B[j]) { out.push([' ', A[i++]]); j++; } else if (i < A.length && (j >= B.length || T[i + 1][j] >= T[i][j + 1])) out.push(['-', A[i++]]); else out.push(['+', B[j++]]); } return out;
};
const result = s => s.r ? grid(s.r, { most: 12 }) : s.o ? terminal(s.o) : null;

/* Every kind returns {el, n: how many pieces come after the first, at(b): what else happens at piece b, gate(): may he go on,
   k, w, x: how many lines of code stand above each other, how long the longest is, and the pixels that everything else takes} */
const long = (...t) => Math.max(...t.filter(Boolean).flatMap(s => s.split('\n').map(l => l.length))), tall = t => t.split('\n').length;
/* the line that a note talks about lights up, and so does the note */
const light = (box, L, x, i) => { L.forEach(l => l.classList.remove('hot')); const l = x && L[x[0] - 1]; if (l) { l.classList.add('hot'); const R = l.parentNode; if (l.offsetTop < R.scrollTop || l.offsetTop + l.offsetHeight > R.scrollTop + R.clientHeight) R.scrollTop = l.offsetTop - 40; } if (x) $$('.notes li', box.closest('.cs')).forEach((li, j) => li.classList.toggle('now', j === i)); };
const notesOf = (N, from) => N.length ? h('ol', { class: 'notes' }, N.map((x, i) => h('li', { 'data-b': i + from }, h('b', {}, String(x[0])), h('span', { html: rich(x[1]) })))) : null;
/* code that draws a page: its window opens beside it at the second step, then the notes point at the lines that made it */
const sizesOf = s => Array.isArray(s.pg[0]) ? s.pg : [s.pg], pagesOf = (s, X, parts, hear) => sizesOf(s).map(([w, tall]) => pageView(parts, { w, tall, dir: s.dir, api: X.api, hear: hear || undefined }));
/* a page that talks to the console, or a form that is sent, gets its console under it */
const talks = parts => /console\.|<form/.test((parts.js || '') + (parts.html || '')) ? consoleBox() : null;
/* Where the page stands on a wide screen and how large it is drawn: over the notes, under the code, or under both. Every place is tried with real
   measures, and the one where both the page and the code are easiest to read wins. `k` lines of code, the longest `w` letters; `tail` is what stands under the page */
const seat = (cs, { k, w, sizes, tail = 0 }) => room => {
  const webs = $$('.web', cs), text = $('.cr', cs), cap = $('figcaption', cs), set = o => Object.entries(o).forEach(([n, v]) => cs.style.setProperty(n, v)); if (innerWidth < 900) { webs.forEach(x => { x.style.width = ''; }); cs.removeAttribute('data-at'); cs.removeAttribute('data-pile'); cs.style.cssText = ''; return; }
  const n = sizes.length, full = cs.clientWidth, all = sizes.reduce((a, x) => a + x[0], 0), T = Math.max(...sizes.map(x => x[1])), wide = Math.max(...sizes.map(x => x[0])), high = sizes.reduce((a, x) => a + x[1], 0); let best = { v: -9, z: 0.72, fs: 14, share: 0.5, at: 'side', pile: n > 1 }; cs.dataset.at = 'side';
  for (const share of [0.44, 0.5, 0.56, 0.62]) {
    set({ '--ra': share + 'fr', '--rb': 1 - share + 'fr' }); const C = (full - 32) * share, words = text.childElementCount ? text.offsetHeight + 14 : 0, most = (C - 66) / (w * 0.605);
    for (let fs = Math.min(20, Math.max(14, most)); fs >= 14; fs = fs > 14 ? Math.max(14, fs - 1) : 0) {
      const code = cap.offsetHeight + 24 + k * fs * 1.7, seats = { side: [full - 32 - C, code <= room ? room - words : -1], under: [C, words <= room + 14 ? room - code - 14 : -1], below: [full, room - Math.max(code + 14, words)] };
      /* two windows stand beside each other, or one under the other */
      for (const at in seats) for (const pile of n > 1 ? [false, true] : [false]) { const [W, H] = seats[at], z = pile ? Math.min((W - 5) / wide, (H - 47 * n - 12 * (n - 1) - tail) / high, 1.35) : Math.min((W - 18 * (n - 1) - 5 * n) / all, (H - 47 - tail) / T, 1.35), v = Math.min(z, 1.2) + Math.min(z, 0.95) * 0.8 + Math.min(fs, 18) * 0.055 - (most < 13.9 ? 0.4 : 0); if (z >= 0.5 && v > best.v) best = { v, z, fs, share, at, pile }; }
    }
  }
  const { z, fs, share, at, pile } = best, own = 24 + k * fs * 1.7; set({ '--ra': share + 'fr', '--rb': 1 - share + 'fr', '--fs': fs + 'px', '--rows': Math.ceil(at === 'side' ? Math.max(own, room - cap.offsetHeight) : own) + 2 + 'px' }); cs.dataset.at = at; cs.dataset.pile = pile ? 'on' : 'off'; webs.forEach((x, i) => { x.style.width = sizes[i][0] * z + 5 + 'px'; });
};
const under = s => s.o ? 34 + tall(s.o) * 26 : 0;
const drawn = (s, X) => {
  const con = talks(partsOf(s)), box = codeOf(s, s.g), N = s.n || [], L = $$('.ln', $('.rows', box)), S = sizesOf(s), V = pagesOf(s, X, partsOf(s), con && con.hear);
  const el = h('div', { class: 'cs drawn' }, h('div', { class: 'cl' }, box), h('div', { class: 'cp', 'data-b': 1 }, h('div', { class: 'pages' }, V.map(v => v.el)), con && con.el), h('div', { class: 'cr' }, p(s.p), notesOf(N, 2)));
  return { el, fit: seat(el, { k: L.length, w: long(s.c), sizes: S, tail: under(s) }), n: N.length + 1, at: b => light(box, L, N[b - 2], b - 2), quit: () => V.forEach(v => v.stop()) };
};
/* the program with the mistake and the one without it, each above the page it draws */
const mended2 = (s, X) => {
  const D = diff(s.c, s.fix), g = s.g, CA = s.w2 ? null : talks(partsOf(s)), CB = talks(partsOf(s, s.fix)), S = sizesOf(s), A = pagesOf(s, X, partsOf(s), CA && CA.hear), B = pagesOf(s.pf ? { ...s, pg: [S[0][0], s.pf] } : s, X, partsOf(s, s.fix), CB && CB.hear), rows = D.map(([k, t]) => h('div', { class: 'ln ' + (k === '-' ? 'del' : k === '+' ? 'ins' : ''), html: `<span class="no">${k}</span><code>${paint(t, g) || ' '}</code>` })), marks = s.w2 && s.w2.line ? { [s.w2.line]: 'bad' } : {};
  const fixed = h('figure', { class: 'ide', dir: 'ltr' }, h('figcaption', {}, h('i'), h('i'), h('i'), h('span', {}, 'بعد التصليح')), h('div', { class: 'rows', tabindex: '0', role: 'group', 'aria-label': 'الكود بعد التصليح' }, rows)), why = s.w2 ? terminal('', { label: 'الكونسول', err: `${s.w2.type}: ${s.w2.msg}` + (s.w2.line ? `  (line ${s.w2.line})` : '') }) : null, told = p(s.p, 1);
  const el = h('div', { class: 'errs drawn2' }, h('div', { class: 'ea' }, codeOf(s, g, { marks }), h('div', { class: 'pages' }, A.map(v => v.el)), CA && CA.el, why), told, h('div', { class: 'eb', 'data-b': 2 }, fixed, h('div', { class: 'pages' }, B.map(v => v.el)), CB && CB.el)), most = Math.max(tall(s.c), D.length), w = long(s.c, s.fix), all = S.reduce((a, x) => a + x[0] + 5, 13), T = Math.max(s.pf || 0, ...S.map(x => x[1]));
  const fit = room => {
    const webs = $$('.web', el); if (innerWidth < 900) { webs.forEach(x => { x.style.width = ''; }); el.style.cssText = ''; return; } const C = (el.clientWidth - 24) / 2, left = room - (told ? told.offsetHeight + 16 : 0) - (why ? why.offsetHeight + 12 : 0) - under(s) - 60, at = fs => $('figcaption', el).offsetHeight + 24 + most * fs * 1.7; let best = { v: -1, z: 0.6, fs: 14 };
    for (let fs = Math.min(20, Math.max(14, (C - 66) / (w * 0.605))); fs >= 14; fs = fs > 14 ? Math.max(14, fs - 1) : 0) { const z = Math.min(C / all, (left - at(fs)) / T, 1.25), v = Math.min(z, 1.2) + Math.min(fs, 19) * 0.055; if (z >= 0.4 && v > best.v) best = { v, z, fs }; }
    el.style.setProperty('--fs', best.fs + 'px'); webs.forEach((x, i) => { x.style.width = S[i % S.length][0] * best.z + 5 + 'px'; });
  };
  return { el, fit, n: 2, quit: () => [...A, ...B].forEach(v => v.stop()) };
};
const kinds = {
  say: s => ({ el: h('div', { class: 'say' + (s.big ? ' has' : '') }, s.big ? h('div', { class: 'glyph', style: { '--n': [...s.big].length } }, hoop(), h('b', { dir: 'auto' }, s.big)) : null, s.p ? h('p', { html: rich(s.p) }) : null), n: 0 }),
  flow: s => ({ el: h('div', {}, h('ol', { class: 'flow' + (s.f.length > 4 ? ' many' : '') }, s.f.map((x, i) => h('li', { 'data-b': i }, i ? arrow() : null, h('span', { html: rich(x) })))), p(s.p, s.f.length)), n: s.f.length - 1 + (s.p ? 1 : 0) }),
  code: (s, X) => {
    if (s.pg) return drawn(s, X); const box = codeBox(s.c, s.g || 'py', { also: beside(s) }), N = s.n || [], L = $$('.ln', box), out = result(s), n = N.length + (out ? 1 : 0);
    /* the result goes under the code or under the notes, wherever the code can be larger */
    const cl = h('div', { class: 'cl' }, box, s.in ? h('p', { class: 'mini' }, 'المدخل: ', h('code', { dir: 'ltr' }, s.in.replace(/\n/g, ' ⏎ '))) : null), cr = N.length || s.p ? h('div', { class: 'cr' }, p(s.p), notesOf(N, 1)) : null;
    if (out) { out.dataset.b = n; cl.append(out); }
    return { put: out && cr ? [() => cl.append(out), () => cr.append(out)] : null, el: h('div', { class: 'cs' + (cr ? '' : ' solo') }, cl, cr), n, at: b => { if (N[b - 1]) light(box, L, N[b - 1], b - 1); else { L.forEach(l => l.classList.remove('hot')); $$('.notes li', box.closest('.cs')).forEach(li => li.classList.remove('now')); } } };
  },
  /* a web server, the calls that reach it one after another, and what it answers */
  serve: s => {
    const box = codeBox(s.c, 'py', { file: 'app.py', also: beside(s) }), L = $$('.ln', $('.rows', box)), C = s.cl.map((x, i) => hop(readCall(x.q), x, { note: x.n, page: s.pg, b: i + 1 }));
    return { el: h('div', { class: 'cs served' }, h('div', { class: 'cl' }, box), h('div', { class: 'cr' }, p(s.p), calls(C))), n: C.length, at: b => { L.forEach(l => l.classList.remove('hot')); const x = s.cl[b - 1], l = x && x.l && L[x.l - 1]; if (l) { l.classList.add('hot'); const R = l.parentNode; if (l.offsetTop < R.scrollTop || l.offsetTop + l.offsetHeight > R.scrollTop + R.clientHeight) R.scrollTop = l.offsetTop - 40; } C.forEach((c, i) => c.classList.toggle('now', i === b - 1)); } };
  },
  trace: s => { const W = walk(s.c, s.x, { ptr: s.ptr, lang: s.g || 'py' }), auto = $('.ctl .btn:last-child', W.el); let ran = false; /* the memory beside it can be the taller one: a list with its indexes takes the room of nearly three lines */
    const pt = s.ptr ? s.ptr[0] : '', mem = Math.max(...s.x.map(x => (Array.isArray(x) ? x[1] : x.v).reduce((a, f) => a + 1.3 + f[1].reduce((b, v) => b + (Array.isArray(v[2]) || v[0] === pt ? v[0] === pt ? 3.6 : 2.5 : 1.55), 0), 0))) + Math.max(1, ...s.x.map(x => tall(String((Array.isArray(x) ? x[2] : x.o) || '')))) + 1.4;
    return { k: Math.max(tall(s.c), mem), x: 86 + (s.p ? 62 : 0), w: long(s.c), el: h('div', {}, p(s.p), W.el), n: 0, more: () => { if (W.at >= W.last) return false; if (!ran) { ran = true; auto.click(); return true; } W.halt(); W.show(W.last); return true; }, all: () => W.show(W.last), stop: () => W.halt(), hint: () => W.at >= W.last ? '' : ran ? 'لآخر خطوة' : 'شغّل الكود' }; },
  err: (s, X) => {
    if (s.pg) return mended2(s, X); const sql = s.g === 'sql', w = s.w, line = w && !sql ? w.line : 0, box = codeBox(s.c, s.g || 'py', { marks: line ? { [line]: 'bad' } : {} }), D = diff(s.c, s.fix);
    const rows = D.map(([k, t]) => h('div', { class: 'ln ' + (k === '-' ? 'del' : k === '+' ? 'ins' : ''), html: `<span class="no">${k}</span><code>${paint(t, s.g || 'py') || ' '}</code>` }));
    const fixed = h('figure', { class: 'ide', dir: 'ltr' }, h('figcaption', {}, h('i'), h('i'), h('i'), h('span', {}, 'بعد التصليح')), h('div', { class: 'rows', tabindex: '0', role: 'group', 'aria-label': 'الكود بعد التصليح' }, rows)), after = s.fo ? terminal(s.fo) : null;
    return { el: h('div', { class: 'errs' }, h('div', { class: 'ea' }, box, w ? terminal(s.o || '', { err: sql ? w : `${w.type}: ${w.msg}` + (w.line ? `  (line ${w.line})` : '') }) : result(s)), p(s.p, 1), h('div', { class: 'eb', 'data-b': 2 }, fixed, after)), n: 2 };
  },
  list: s => ({ el: h('div', {}, h('ol', { class: 'ticks' }, s.i.map((x, i) => h('li', { 'data-b': i }, h('span', { class: 'bub on', 'aria-hidden': 'true' }, h('i', {}, String(i + 1)), scribble()), h('span', { html: rich(x) })))), p(s.p, s.i.length)), n: s.i.length - 1 + (s.p ? 1 : 0) }),
  vs: s => ({ el: h('div', {}, h('div', { class: 'vs' }, [s.a, s.b].map((L, j) => h('section', { class: j ? 'vb' : 'va', 'data-b': j }, h('h3', { html: rich(L[0]) }), h('ul', {}, L.slice(1).map(x => h('li', { html: rich(x) })))))), p(s.p, 2)), n: s.p ? 2 : 1 }),
  boxes: s => ({ el: h('div', {}, h('div', { class: 'crates' }, s.b.map((x, i) => h('div', { class: 'crate' + (/[\u0600-\u06ff]/.test(x[1]) ? ' ar' : '') + (/[\u0600-\u06ff]/.test(x[0]) ? '' : ' lat') + (x[0].length > 18 ? ' longer' : ''), 'data-b': i, style: { '--l': x[0].length } }, h('b', { dir: 'auto' }, x[0]), h('span', { dir: 'auto', html: x[1].includes('`') ? rich(x[1]) : esc(x[1]) })))), p(s.p, s.b.length)), n: s.b.length - 1 + (s.p ? 1 : 0) }),
  cells: s => { const C = /\s/.test(s.cells) ? s.cells.split(/\s+/) : [...s.cells], H = s.hi; return { el: h('div', {}, h('div', { class: 'tape', dir: 'ltr' }, C.map((c, i) => h('span', { class: 'tc' + (H && i >= H[0] && i <= H[1] ? ' hi' : '') }, h('i', {}, c), h('small', {}, String(i))))), p(s.p, 1)), n: s.p ? 1 : 0 }; },
  table: s => { const m = s.mark && s.mark.split(/\s*=\s*/), two = s.c && tall(s.c) > 5; return { el: h('div', { class: two ? 'pairup' : '' }, s.c ? codeBox(s.c, 'sql', { cls: 'tiny' }) : null, grid(s.r, { mark: m, most: 14 }), p(s.p, 1)), n: s.p ? 1 : 0 }; },
  steps: s => {
    const tabs = s.st.map((x, i) => h('li', {}, h('b', {}, String(i + 1)), x[0])), pane = h('div', { class: 'pane2' });
    return { k: Math.max(...s.st.map(x => tall(x[1]) + Math.min(10, x[2].rows.length) * 1.1)) + 1.1, x: 92 + (s.p ? 62 : 0), w: long(...s.st.map(x => x[1])), el: h('div', { class: 'stg' }, h('ol', { class: 'tabs2' }, tabs), pane, p(s.p, s.st.length)), n: s.st.length - 1 + (s.p ? 1 : 0), at: b => { const i = Math.min(b, s.st.length - 1); tabs.forEach((t, j) => { t.classList.toggle('on', j === i); t.classList.toggle('past', j < i); }); if (pane.dataset.i === String(i)) return; pane.dataset.i = i; const x = s.st[i]; pane.replaceChildren(codeBox(x[1], 'sql', { cls: 'tiny' }), grid(x[2], { most: 10, cls: 'pour' })); } };
  },
  bars: s => { const top = Math.max(...s.bars.map(b => +b[1])) || 1; return { el: h('div', {}, h('div', { class: 'cols' }, s.bars.map((b, i) => h('div', { class: 'col', 'data-b': i }, h('span', { html: rich(b[0]) }), h('i', {}, h('b', { style: { width: Math.max(1.5, b[1] / top * 100) + '%' } })), h('em', {}, h('bdi', {}, b[2] || String(b[1])))))), p(s.p, s.bars.length)), n: s.bars.length - 1 + (s.p ? 1 : 0) }; },
  ask: (s, X) => {
    let done = false; const V = view({ k: 'mcq', t: s.q, o: s.o, a: s.a, e: s.e, i: X.id, of: s.of, c: s.c, g: s.g, w: s.w, look: s.look }, { seed: 1, lang: X.lang, api: X.api }, { points: 0, on: v => { if (done || v === null) return; done = true; V.show({ m: v === s.a ? 1 : 0 }); X.answered(v === s.a); $('.after', V.el).scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); } });
    return { el: V.el, n: 0, gate: () => done || X.review, nudge: () => { const o = $('.opts', V.el); o.classList.remove('shake'); void o.offsetWidth; o.classList.add('shake'); }, hint: () => done || X.review ? '' : 'جاوب الأول' };
  },
  /* a page with switches: he changes a value and sees what it does. `tpl` is the CSS with ‹0› where the first switch goes */
  knobs: (s, X) => {
    const pick = s.kn.map(() => 0), text = () => s.tpl.replace(/‹(\d)›/g, (_, i) => s.kn[i][1][pick[i]]), at = s.kn.map((_, i) => s.tpl.slice(0, s.tpl.indexOf(`‹${i}›`)).split('\n').length), V = pageView({ ...s.w, css: text() }, { w: s.pg[0], tall: s.pg[1], dir: s.dir, api: X.api }), code = h('div', { class: 'kcode' }); let hot = -1;
    const draw = () => code.replaceChildren(codeBox(text(), 'css', { marks: hot < 0 ? {} : { [at[hot]]: 'hot' } })); draw();
    const sets = s.kn.map(([prop, vals], i) => { const bs = vals.map((v, j) => h('button', { type: 'button', 'aria-pressed': String(!j), onclick: () => { pick[i] = j; hot = i; bs.forEach((b, x) => b.setAttribute('aria-pressed', String(x === j))); draw(); V.css(text()); } }, v)); return h('div', { class: 'knob' }, h('code', { dir: 'ltr' }, prop), h('div', { class: 'chips', dir: 'ltr', role: 'group', 'aria-label': prop }, bs)); });
    const el = h('div', { class: 'cs drawn' }, h('div', { class: 'cl' }, code), h('div', { class: 'cp' }, h('div', { class: 'pages' }, V.el)), h('div', { class: 'cr' }, p(s.p), h('div', { class: 'knobs' }, sets)));
    return { el, fit: seat(el, { k: tall(s.tpl), w: long(text()), sizes: [s.pg] }), n: 0, quit: () => V.stop() };
  },
  /* a terminal session, command after command, each with what it means */
  term: s => {
    const said = (cmd, out) => /^git (diff|show)\b/.test(cmd) ? out.split('\n').map(l => ['\n', /^-(?!-- )/.test(l) ? h('s', {}, l) : /^\+(?!\+\+ )/.test(l) ? h('u', {}, l) : l]) : '\n' + out;
    const rows = s.tm.map(([cmd, out, note], i) => h('li', { 'data-b': i }, h('pre', { dir: 'ltr' }, h('b', { html: '<i>$</i> ' + paint(cmd, 'sh') }), out ? said(cmd, out) : ''), note ? h('p', { html: rich(note) }) : null));
    return { el: h('div', {}, h('ol', { class: 'sess ide' }, rows), p(s.p, s.tm.length)), n: s.tm.length - 1 + (s.p ? 1 : 0) };
  },
  /* one thing and what is inside it, level after level */
  tree: s => {
    let deep = 0, leaves = 0; const node = (x, d) => { deep = Math.max(deep, d); if (!x[2].length) leaves++; return h('li', { 'data-b': d }, h('span', { class: 'leaf' }, h('b', { dir: 'auto' }, x[0]), x[1] ? h('small', { html: rich(x[1]) }) : null), x[2].length ? h('ul', {}, x[2].map(k => node(k, d + 1))) : null); }, root = node(s.tr, 0);
    return { el: h('div', {}, h('div', { class: 'treewrap', dir: 'ltr' }, h('ul', { class: 'tree' + (leaves > 6 ? ' tight' : '') }, root)), p(s.p, deep + 1)), n: deep + (s.p ? 1 : 0) };
  },
  /* who sends what to whom, in order */
  seq: s => {
    const n = s.who.length, rows = s.m.map(([a, b, t, note], i) => h('li', { 'data-b': i, class: a === b ? 'own1' : (b < a ? 'back' : 'go') + ((a + b - 1) / 2 / n < 0.42 ? ' lft' : (a + b - 1) / 2 / n > 0.58 ? ' rgt' : ''), style: { '--a': Math.min(a, b) - 1, '--l': Math.max(1, Math.abs(a - b)) } }, h('div', { class: 'hop' }, h('span', { dir: 'auto', html: rich(t) }), note ? h('small', { html: rich(note) }) : null, h('i', { 'aria-hidden': 'true' }))));
    return { el: h('div', {}, h('div', { class: 'seq', dir: 'ltr', style: { '--n': n } }, h('div', { class: 'who1' }, s.who.map(w => h('b', { dir: 'auto', html: rich(w) }))), h('div', { class: 'lanes', 'aria-hidden': 'true' }, s.who.map((_, i) => h('i', { style: { left: `${(i + 0.5) * 100 / n}%` } }))), h('ol', {}, rows)), p(s.p, s.m.length)), n: s.m.length - 1 + (s.p ? 1 : 0) };
  },
  /* the language courses */
  sound: (s, X) => ({ el: h('div', {}, h('ul', { class: 'sounds' }, s.x.map(([a, how, w, m], i) => h('li', { 'data-b': i }, h('b', { lang: X.lang, dir: 'ltr', class: a.length > 5 ? 'long' : '' }, a), h('span', { html: rich(how) }), h('em', {}, say(w, X.lang), fg(w, X.lang), h('small', {}, m))))), p(s.p, s.x.length)), n: s.x.length - 1 + (s.p ? 1 : 0) }),
  words: (s, X) => ({ el: h('div', {}, h('ul', { class: 'words' }, s.w.map((w, i) => h('li', { 'data-b': Math.floor(i / 2) }, say(w[0], X.lang), noun(w, X.lang), h('span', {}, w[1])))), p(s.p, Math.ceil(s.w.length / 2))), n: Math.ceil(s.w.length / 2) - 1 + (s.p ? 1 : 0) }),
  rule: (s, X) => ({ el: h('div', { class: 'ruled' }, h('p', { class: 'law', html: rich(s.p) }), h('ul', { class: 'egs' }, s.x.map(([a, m], i) => h('li', { 'data-b': i + 1 }, say(a, X.lang), h('div', {}, fg(a, X.lang), h('small', {}, m)))))), n: s.x.length }),
  form: (s, X) => ({ el: h('div', {}, h('div', { class: 'gridwrap' }, h('table', { class: 'forms' }, s.h ? h('thead', {}, h('tr', {}, s.h.map(x => h('th', { scope: 'col' }, /[\u0600-\u06ff]/.test(x) ? x : fg(x, X.lang))))) : null, h('tbody', {}, s.r.map((r, i) => h('tr', { 'data-b': i }, r.map((c, j) => h(j ? 'td' : 'th', j ? {} : { scope: 'row' }, /[\u0600-\u06ff]/.test(c) ? c : fg(c, X.lang)))))))), p(s.p, s.r.length)), n: s.r.length - 1 + (s.p ? 1 : 0) }),
  talk: (s, X) => ({ el: h('div', { class: 'chat2' }, s.d.map(([who, a, m], i) => h('div', { class: 'line2 ' + (who === s.d[0][0] ? 'one' : 'two'), 'data-b': i }, s.d.findIndex(x => x[0] === who) === i ? h('b', {}, h('bdi', {}, who)) : null, h('div', {}, h('p', {}, say(a, X.lang), fg(a, X.lang)), h('small', {}, m))))), n: s.d.length - 1 }),
  /* he says each sentence aloud before he leaves the hall */
  drill: (s, X) => ({ k: s.x.length * 2, x: 56, w: 30, el: h('div', {}, p(s.p), h('ol', { class: 'drill' }, s.x.map(([a, m], i) => h('li', { 'data-b': i }, h('div', {}, fg(a, X.lang), h('small', {}, m)), h('span', { class: 'ears' }, say(a, X.lang), say(a, X.lang, true)))))), n: s.x.length - 1 })
};

/* The player. `D` is the course, `n` the lecture; `sheets` may add pages of the caller's own before and after the slides */
export const player = ({ D, n, title, start = 0, review = false, cover, finish, onSlide = () => {}, onDone = () => {}, close, teacher }) => {
  const S = D.lec[n - 1].s, X = { lang: D.meta.lang, api: D.meta.api, review }, made = [], total = S.length + 2; let i = -1, b = 0, hits = 0, asked = 0, far = start, resume = !review && start > 0;
  const marks = h('ol', { class: 'timing', 'aria-label': 'السلايدات' }, Array.from({ length: total }, (_, k) => h('li', {}, h('button', { type: 'button', 'aria-label': k === 0 ? 'الغلاف' : k === total - 1 ? 'النهاية' : `سلايد ${k}: ${S[k - 1].t || ''}`, onclick: () => { if (review || k <= far) go(k, 9999); } })))), stage = h('div', { class: 'stage' }), next = h('button', { type: 'button', class: 'btn main big', onclick: () => fwd() }), prev = h('button', { type: 'button', class: 'btn big', 'aria-label': 'اللي قبله', onclick: () => bwd() }, icon('back')), where = h('span', { class: 'where' });
  const el = h('section', { class: 'room hall', 'aria-label': title }, h('header', { class: 'rbar' }, h('button', { type: 'button', class: 'btn ghost', onclick: close }, icon('x'), 'اخرج'), h('b', {}, title), teacher ? h('button', { type: 'button', class: 'btn ghost', hidden: true, 'data-teacher': '', onclick: () => teacher.open(context()) }, icon('chat'), 'اسأل المعيد') : h('span')), marks, stage, h('footer', { class: 'rctl' }, prev, where, next));
  const context = () => i > 0 && i < total - 1 ? S[i - 1] : { k: 'say', t: D.lec[n - 1].t, p: D.lec[n - 1].goal.join(' ') };
  const make = k => made[k] ||= (() => {
    if (k === 0) return { el: cover, n: 0 }; if (k === total - 1) return { el: finish(() => ({ hits, asked })), n: 0, end: true };
    const s = S[k - 1], m = kinds[s.k](s, { ...X, id: `${D.meta.id}-${n}-${k}`, answered: ok => { asked++; if (ok) hits++; label(); next.focus({ preventScroll: true }); } });
    m.el = h('article', { class: 'slide k-' + s.k + (s.pg ? Array.isArray(s.pg[0]) && s.pg.length > 1 ? ' pgs' : ' pg' : '') }, s.t ? h('h2', { tabindex: '-1' }, h('span', { html: rich(s.t) })) : null, m.el); if (m.k) { m.el.style.cssText = `--k:${m.k.toFixed(1)};--w:${m.w};--x:${m.x}px`; m.el.classList.toggle('dense', m.k * 30 + m.x + 462 > innerHeight); } if (m.fit) m.el.classList.add('dense'); return m;
  })();
  /* letters as large as the room lets them be, tried with real measures: the airy setting of a slide first, then the tight one. Slides whose content
     changes from step to step come with `k`, their most lines, and take their size from it */
  const grow = m => {
    const E = m.el, C = $('.ide,.term,.gridwrap', E), set = v => { if (C) E.style.setProperty('--fs', v + 'px'); }; if (innerWidth < 900) { E.style.removeProperty('--fs'); E.classList.remove('dense'); return; }
    const over = () => E.offsetHeight > stage.clientHeight + 1 || $$('.rows,.gridwrap', E).some(x => x.scrollWidth > x.clientWidth + 1), top = Math.floor(innerWidth * 0.0165), has = v => { set(v); return !over(); }; let best = null;
    for (const tight of [false, true]) {
      E.classList.toggle('dense', tight);
      for (const put of m.put || [null]) { if (put) put(); let lo = 14, hi = top, v = 0; if (has(hi)) v = hi; else if (C && has(lo)) { v = lo; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (has(mid)) v = lo = mid; else hi = mid; } } if (v && (!best || v - (tight ? 3 : 0) > best.s)) best = { s: v - (tight ? 3 : 0), v, tight, put }; }
    }
    const { v, tight, put } = best || { v: 14, tight: true, put: m.put && m.put[0] }; E.classList.toggle('dense', tight); if (put) put(); set(v);
  };
  /* the height that is left for a page and its code under the title */
  const fit = m => { if (!m || m.k || i === 0 || i === total - 1) return; if (!m.fit) { grow(m); return; } const c = getComputedStyle(m.el), T = $('h2', m.el); m.fit(stage.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) - (T ? T.offsetHeight + parseFloat(c.rowGap) : 0)); };
  const label = () => { const m = made[i], hint = m.hint ? m.hint() : ''; next.replaceChildren(i === total - 1 ? 'الملخص والتطبيق' : i === 0 ? (resume ? 'كمّل' : 'ابدأ') : hint || 'التالي', icon('next')); next.classList.toggle('wait', !!(m.gate && !m.gate())); prev.disabled = i === 0 && b === 0; };
  const paintB = () => { const m = made[i]; let hot = null; $$('[data-b]', m.el).forEach(x => { const on = +x.dataset.b <= b; if (on && !x.classList.contains('on') && x.classList.contains('off')) hot = x; x.classList.toggle('on', on); x.classList.toggle('off', !on); }); m.at && m.at(b); if (hot) hot.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); label(); };
  const go = (k, piece) => {
    const back = k < i, old = made[i]; if (old && old.stop) old.stop(); i = Math.max(0, Math.min(total - 1, k)); const m = make(i); b = Math.min(piece || 0, m.n); if (piece && m.all && review) m.all();
    m.el.classList.remove('from', 'fromback'); $$('[data-b]', m.el).forEach(x => x.classList.remove('off')); stage.replaceChildren(m.el); stage.scrollTop = 0; fit(m); void m.el.offsetWidth; m.el.classList.add(back ? 'fromback' : 'from'); paintB();
    far = Math.max(far, i); $$('button', marks).forEach((x, j) => { x.classList.toggle('past', j < i || (review && j !== i)); x.classList.toggle('on', j === i); x.disabled = !review && j > far; }); where.textContent = i === 0 || i === total - 1 ? '' : `${i} من ${total - 2}`; const T = $('h1,h2', m.el); if (T && i) { T.tabIndex = -1; T.focus({ preventScroll: true }); }
    onSlide(i); if (m.end) onDone({ hits, asked });
  };
  const fwd = () => { const m = made[i]; if (i === 0 && resume) { resume = false; go(start); return; } if (i === total - 1) { close(true); return; } if (m.gate && !m.gate()) { m.nudge(); return; } if (m.more && m.more()) { label(); clearInterval(tick); tick = setInterval(() => { label(); if (!m.hint()) clearInterval(tick); }, 400); return; } if (b < m.n) { b++; paintB(); } else go(i + 1); };
  const bwd = () => { if (b > 0) { b--; paintB(); } else if (i > 0) go(i - 1, 9999); };
  /* any foreign word on the board can be heard by touching it */
  if (spokenLang(D.meta.lang)) { stage.classList.add('tongue'); stage.addEventListener('click', e => { const w = e.target.closest('.fw,.fg'); if (w && !e.target.closest('button,a,.opt')) window.CityLink.say(spokenText(w), D.meta.lang); }); }
  let tick = 0, x0 = null; const own = t => t.closest && t.closest('input,textarea,select,.rows,.gridwrap,.web,.chips,dialog,.panel');
  const keys = e => { if (e.altKey || e.ctrlKey || e.metaKey || own(e.target) || document.querySelector('dialog[open]')) return; const K = e.key; if (K === 'ArrowLeft' || K === 'PageDown' || (K === ' ' && !(e.target.closest && e.target.closest('button')))) { e.preventDefault(); fwd(); } else if (K === 'ArrowRight' || K === 'PageUp') { e.preventDefault(); bwd(); } };
  document.addEventListener('keydown', keys); let turn = 0; const turned = () => { cancelAnimationFrame(turn); turn = requestAnimationFrame(() => fit(made[i])); }; addEventListener('resize', turned); if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(turned);
  stage.addEventListener('pointerdown', e => { x0 = e.pointerType !== 'mouse' && !own(e.target) ? [e.clientX, e.clientY] : null; }); stage.addEventListener('pointerup', e => { if (!x0) return; const dx = e.clientX - x0[0], dy = e.clientY - x0[1]; x0 = null; if (Math.abs(dx) > 64 && Math.abs(dy) < 50) (dx > 0 ? fwd : bwd)(); }); stage.addEventListener('pointercancel', () => { x0 = null; });
  go(review ? 1 : 0, review ? 9999 : 0);
  return { el, go, stop: () => { document.removeEventListener('keydown', keys); removeEventListener('resize', turned); clearInterval(tick); made.forEach(m => { if (m && m.stop) m.stop(); if (m && m.quit) m.quit(); }); }, get at() { return i; } };
};
export const KINDS = Object.keys(kinds);
