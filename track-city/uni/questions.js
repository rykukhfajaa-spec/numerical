/* Every kind of question: how it looks on the paper, what counts as an answer, and how it is marked. */
import { h, $, $$, esc, rich, han, bare, reading, option, count, bubble, fill as setBubble, codeBox, paint, linesOf, grid, terminal, icon, pencil } from './ui.js';
import { dice, shuffle, POINTS } from './engine.js';
import { editor, outcome } from './editor.js';
import { program, query, trouble, explain } from './run.js';
import { TALK as LANGS, fileOf } from './langs.js';
import { test, snap } from './rt/page.js';
import { pageView, consoleBox, codeOf, onPage, partsOf, given, whole } from './web.js';
import { asks, client, readCall } from './wire.js';

export const LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
export const KIND = { mcq: 'اختار إجابة واحدة', listen: 'اسمع واختار', multi: 'اختار كل الصح', tf: 'صح ولا غلط', fill: 'أكمل', out: 'هيطبع إيه؟', bug: 'صلّح السطر الغلط', order: 'رتّب', match: 'وصّل', code: 'اكتب كود', sql: 'اكتب استعلام', essay: 'مقالي', write: 'اكتبها' };
const KEYS = { de: 'äöüß', fr: 'éèêàçùâîôûœ', es: 'áéíóúñü¿¡', it: 'àèéìòù' };
const say = (text, lang, slow) => h('button', { type: 'button', class: 'btn small say', 'data-say': bare(text), 'data-lang': lang, 'data-slow': slow ? '' : null, 'aria-label': slow ? 'اسمع بالراحة' : 'اسمع' }, icon('say'), slow ? 'بالراحة' : 'اسمع');
export const foreign = (s, lang) => h('bdi', { lang, dir: 'ltr', class: 'fg', html: han(esc(s)) });
/* one foreign sentence on a line of its own, with what follows it */
const line = (s, C, ...more) => { const e = h('p', { class: 'fgline', dir: 'ltr', lang: C.lang, html: han(esc(s)) }); more.forEach(x => e.append(' ', x)); return e; };

/* ---- typed answers: how near is near enough ---- */
const tashkeel = /[\u064b-\u0652\u0640]/g;
export const arabic = s => String(s || '').toLowerCase().replace(tashkeel, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[`"'«».,،؛:!؟?()]/g, ' ').replace(/(^|\s)ال(?=\S{3})/g, '$1').replace(/\s+/g, ' ').trim();
const steps = (a, b) => { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };
export const near = (mine, right) => { const a = arabic(mine), b = arabic(right); if (!a) return false; if (a === b) return true; if (/\d/.test(b) || b.length < 4) return a.split(' ').includes(b) && a.length <= b.length + 14 && !/\b(مش|ليس|not)\b/.test(a); return steps(a, b) <= (b.length > 7 ? 2 : 1) || (` ${a} `.includes(` ${b} `) && a.length <= b.length + 18 && !/(^| )(مش|ليس|not)( |$)/.test(a.replace(b, ''))); };
const tidy = s => String(s || '').toLowerCase().replace(/[’`´ʼ]/g, "'").replace(/[.,!?¿¡…。，？！:;"«»]/g, ' ').replace(/\s+/g, ' ').trim(), plain = s => tidy(s).replace(/ß/g, 'ss').replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/* English says the same thing long and short: I'm = I am */
const long = s => tidy(s).replace(/\b(can't|cannot)\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not').replace(/\bi'm\b/g, 'i am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/\b(i|you|he|she|it|we|they)'d\b/g, '$1 would').replace(/\b(he|she|it|that|what|where|who|how|when|there|here)'s\b/g, '$1 is');
/* German on a keyboard without its letters: ae for ä, ss for ß */
const spelt = s => tidy(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
/* Chinese in characters, or in pinyin with its tones; v stands for ü */
const signs = s => bare(s).replace(/[^\u3400-\u9fff]/g, ''), tones = s => tidy(reading(s)).replace(/v|u:/g, 'ü').normalize('NFD').replace(/[\s'’-]/g, ''), flat = s => tones(s).replace(/[\u0300\u0301\u0304\u030c]/g, '');
const chinese = (mine, rights) => {
  if (/[\u3400-\u9fff]/.test(mine)) { const a = signs(mine); return rights.some(r => signs(r) === a) ? 1 : rights.some(r => signs(r).length > 4 && steps(signs(r), a) === 1) ? 0.5 : 0; }
  const a = tones(mine), b = flat(mine); if (!b) return 0; if (rights.some(r => tones(r) === a)) return 1; if (rights.some(r => flat(r) === b)) return a === b ? 0.9 : 0.75; return rights.some(r => flat(r).length > 6 && steps(flat(r), b) === 1) ? 0.5 : 0;
};
/* 1 exact, 0.9 an accent or the tones are missing, 0.75 a wrong tone, 0.5 one letter off, 0 otherwise. In a single word a different ending is another word, not a slip */
export const judge = (mine, rights, lang, word) => {
  if (lang === 'zh') return chinese(mine, rights); const f = lang === 'en' ? long : tidy, a = f(mine), b = plain(mine); if (!a) return 0;
  if (rights.some(r => f(r) === a)) return 1; if (rights.some(r => plain(r) === b || (lang === 'de' && spelt(r) === spelt(mine)))) return 0.9;
  return rights.some(r => { const p = plain(r); return p.length > 4 && steps(p, b) === 1 && (!word || p.slice(-2) === b.slice(-2)); }) ? 0.5 : 0;
};
export const remark = (m, mine, right, lang) => m === 0.9 ? { de: 'صح، بس خد بالك من النقط وحرف ß.', zh: `الحروف صح، فاضل النغمات: ‹${tidy(reading(right))}›` }[lang] || 'صح، بس خد بالك من العلامة اللي على الحرف.' : m === 0.75 ? `الكلام صح، وفيه نغمة غلط: ‹${tidy(reading(right))}›` : m === 0.5 ? 'قريب جدًا: حرف واحد غلط.' : m === 1 && lang === 'de' && mine.trim().replace(/[.!?]+$/, '').split(/\s+/).slice(1).join(' ') !== right.trim().replace(/[.!?]+$/, '').split(/\s+/).slice(1).join(' ') && mine.toLowerCase().trim().replace(/[.!?]+$/, '') === right.toLowerCase().trim().replace(/[.!?]+$/, '') ? 'صح. وافتكر إن كل اسم في الألماني أوله حرف كبير.' : '';
const lineup = s => String(s || '').replace(/\r/g, '').split('\n').map(x => x.trim().replace(/\s+/g, ' ')).join('\n').trim();
const loose = s => lineup(s).toLowerCase().replace(/[\s'"،,()[\]]/g, '');

/* ---- on the paper. A view is {el, read(): his answer, show(result)} ---- */
const optionRows = (q, C, many, v, on) => {
  const order = shuffle(q.o.map((_, i) => i), dice(C.seed + q.i)), picked = new Set(many ? v || [] : v === undefined || v === null ? [] : [v]), fg = C.fg && q.of;
  const rows = order.map((i, n) => { const b = bubble(LETTERS[n], { on: picked.has(i), role: many ? 'checkbox' : 'radio', name: LETTERS[n] }), r = h('label', { class: 'opt', 'data-i': i }, b, h('span', { class: 'ot' }, fg ? foreign(q.o[i], C.lang) : h('span', { html: option(q.o[i]) })));
    const press = () => { if (el.classList.contains('shut')) return; if (many) picked.has(i) ? picked.delete(i) : picked.add(i); else { picked.clear(); picked.add(i); } rows.forEach(x => setBubble($('.bub', x), picked.has(+x.dataset.i))); on(); };
    r.addEventListener('click', e => { e.preventDefault(); press(); pencil(b); }); return r; });
  const el = h('div', { class: 'opts', role: many ? 'group' : 'radiogroup', 'aria-label': 'الاختيارات' }, rows);
  el.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const B = $$('.bub', el), i = B.indexOf(document.activeElement); B[(i + d + B.length) % B.length].focus(); });
  const right = new Set(many ? q.a : [q.a]);
  return { el, read: () => many ? [...picked] : picked.size ? [...picked][0] : null, show: () => { el.classList.add('shut'); rows.forEach(r => { const i = +r.dataset.i; if (right.has(i)) r.classList.add('right'); else if (picked.has(i)) r.classList.add('wrong'); if (many && right.has(i) && !picked.has(i)) r.classList.add('missed'); $('.bub', r).disabled = true; }); } };
};
/* wo3 becomes wǒ: the mark goes on a or e, then on the o of ou, else on the last vowel */
const TONE = ['\u0304', '\u0301', '\u030c', '\u0300'], toned = (s, n) => s.replace(/([a-zü\u0300-\u036f]*)$/i, w => { const q = w.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').replace(/v/g, 'u\u0308'), m = /[aeiou\u0308]+(?=(?:ng?|r)?$)/i.exec(q); if (!m) return w; const g = m[0], k = (x => x >= 0 ? x : /ou/i.test(g) ? g.search(/o/i) : g.replace(/\u0308$/, '').length - 1)(g.search(/[ae]/i)), at = m.index + k + (q[m.index + k + 1] === '\u0308' ? 2 : 1); return (q.slice(0, at) + TONE[n - 1] + q.slice(at)).normalize('NFC'); });
const tone = (i, n) => { const k = i.selectionStart, was = i.value.slice(0, k), now = toned(was, n); if (now === was) return; i.value = now + i.value.slice(k); i.setSelectionRange(now.length, now.length); };
const field = (label, v, on, { ltr = false, lang, w, any } = {}) => { const i = h('input', { type: 'text', class: 'line', value: v || '', dir: any ? 'auto' : ltr ? 'ltr' : 'rtl', lang, 'aria-label': label, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' }); if (w) i.style.width = w; if (lang === 'zh') i.addEventListener('input', e => { const k = i.selectionStart, m = /[a-zü\u0300-\u036f]([1-4])$/i.exec(i.value.slice(0, k).normalize('NFC')); if (!m || e.isComposing) return; i.setRangeText('', k - 1, k, 'end'); tone(i, +m[1]); }); i.addEventListener('input', on); return i; };
export const accents = (C, box) => {
  const zh = C.lang === 'zh', K = zh ? ['ā', 'á', 'ǎ', 'à'] : KEYS[C.lang] && [...KEYS[C.lang]]; if (!C.fg || !K) return null; let last = null; box.addEventListener('focusin', e => { if (e.target.matches('input,textarea')) last = e.target; });
  const put = (e, k, n) => { e.preventDefault(); const i = last && last.isConnected ? last : $('input,textarea', box); if (!i || i.disabled) return; i.focus(); if (zh) tone(i, n + 1); else i.setRangeText(k, i.selectionStart, i.selectionEnd, 'end'); i.dispatchEvent(new Event('input')); };
  return h('div', { class: 'akeys', dir: 'ltr', role: 'group', 'aria-label': zh ? 'النغمات' : 'حروف مش على الكيبورد' }, K.map((k, n) => h('button', { type: 'button', tabindex: '-1', ...(zh ? { 'aria-label': `نغمة ${n + 1}` } : {}), onpointerdown: e => put(e, k, n) }, k)), zh ? h('p', { class: 'mini', dir: 'rtl' }, 'اكتب بالحروف الصيني أو بالبينيين. للنغمة اكتب رقمها بعد المقطع: ', h('bdi', { dir: 'ltr' }, 'wo3'), ' تبقى ', h('bdi', { dir: 'ltr' }, 'wǒ'), '.') : null);
};
const blanks = (q, C, v, on) => {
  const n = q.a.length, ins = q.a.map((a, i) => { const code = !!q.c && !C.fg, long = Math.max(...a.map(x => x.length)); return field(`الفراغ ${i + 1}`, (v || [])[i], on, { ltr: code || C.fg, lang: C.fg ? C.lang : null, w: `${Math.min(16, Math.max(C.lang === 'zh' ? 8 : 4, long + 3))}ch` }); });
  let k = 0; const put = (html, el) => { el.innerHTML = html.replace(/BLANK9Q/g, () => `<span data-b="${k++}"></span>`); return el; };
  const box = h('div', { class: 'fills' }), t = h('p', { class: 'qt' }); const inText = q.t.includes('___'); if (inText) put(rich(q.t.replace(/___/g, 'BLANK9Q')), t); else t.innerHTML = rich(q.t); box.append(t);
  if (q.c) { if (C.fg) box.append(put(han(esc(q.c.replace(/___/g, 'BLANK9Q'))), h('p', { class: 'fgline', dir: 'ltr', lang: C.lang })), ...(q.say ? [h('div', { class: 'row' }, say(q.say, C.lang))] : [])); else { const g = q.g || 'py', c = codeBox(' ', g, { also: given(q) }), L = linesOf(paint(q.c.replace(/___/g, 'BLANK9Q'), g)), rows = $('.rows', c); rows.innerHTML = L.map((l, i) => `<div class="ln"><span class="no">${i + 1}</span><code></code></div>`).join(''); $$('code', rows).forEach((e, i) => put(L[i] || ' ', e)); box.append(c); } }
  $$('[data-b]', box).forEach(s => s.replaceWith(ins[+s.dataset.b])); const K = accents(C, box); if (K) box.append(K);
  return { el: box, own: true, read: () => ins.some(i => i.value.trim()) ? ins.map(i => i.value) : null, show: r => ins.forEach((i, x) => { i.disabled = true; i.classList.add(r && r.each && r.each[x] ? 'yes' : 'no'); }) };
};
/* lines he puts in order: drag by the handle, or the two arrows */
const sorter = (q, C, v, on) => {
  const L = q.c.split('\n').filter(x => x.trim()), n = L.length, start = (() => { const r = dice(C.seed + q.i); let p; do p = shuffle(L.map((_, i) => i), r); while (p.every((x, i) => x === i)); return p; })(); let now = v || start, touched = !!v;
  const html = q.g === 'txt' ? L.map(esc) : linesOf(paint(L.join('\n'), q.g || 'py')), list = h('ol', { class: 'sorter' + (q.g === 'txt' ? ' words' : '') });
  const move = (i, d) => { const j = i + d; if (j < 0 || j >= n) return; now = now.slice(); [now[i], now[j]] = [now[j], now[i]]; touched = true; draw(); on(); const b = $$(d < 0 ? '.u' : '.d', list)[j]; if (b && !b.disabled) b.focus(); };
  const draw = () => list.replaceChildren(...now.map((x, i) => h('li', { 'data-x': x }, h('button', { type: 'button', class: 'grip', 'aria-hidden': 'true', tabindex: '-1' }, '⋮⋮'), h('code', { html: html[x], dir: q.g === 'txt' ? 'rtl' : 'ltr' }), h('span', { class: 'ud' }, h('button', { type: 'button', class: 'u', 'aria-label': 'فوق', disabled: !i, onclick: () => move(i, -1) }, icon('up')), h('button', { type: 'button', class: 'd', 'aria-label': 'تحت', disabled: i === n - 1, onclick: () => move(i, 1) }, icon('down'))))));
  list.addEventListener('pointerdown', e => { const g = e.target.closest('.grip'); if (!g || list.classList.contains('shut')) return; e.preventDefault(); const li = g.closest('li'), y0 = e.clientY; li.classList.add('drag'); list.setPointerCapture(e.pointerId); let base = y0;
    const mv = ev => { li.style.transform = `translateY(${ev.clientY - base}px)`; const r = li.getBoundingClientRect(), mid = r.top + r.height / 2; for (const o of $$('li', list)) { if (o === li) continue; const b = o.getBoundingClientRect(), m = b.top + b.height / 2, up = !!(o.compareDocumentPosition(li) & 4); if ((up && mid < m) || (!up && mid > m)) { const was = li.offsetTop; up ? o.before(li) : o.after(li); base += li.offsetTop - was; li.style.transform = `translateY(${ev.clientY - base}px)`; break; } } };
    const end = () => { list.removeEventListener('pointermove', mv); list.removeEventListener('pointerup', end); list.removeEventListener('pointercancel', end); now = $$('li', list).map(x => +x.dataset.x); touched = true; draw(); on(); };
    list.addEventListener('pointermove', mv); list.addEventListener('pointerup', end); list.addEventListener('pointercancel', end); });
  draw(); return { el: list, read: () => touched ? now : null, show: r => { list.classList.add('shut'); $$('button', list).forEach(b => { b.disabled = true; }); if (!r || r.m < 1) $$('li', list).forEach((li, i) => li.classList.add(L[+li.dataset.x] === L[i] ? 'yes' : 'no')); else $$('li', list).forEach(li => li.classList.add('yes')); } };
};
/* foreign words he taps in order to build a sentence */
const builder = (q, C, v, on) => {
  const W = q.c.split('\n'), order = shuffle(W.map((_, i) => i), dice(C.seed + q.i)); let now = v || []; const line = h('div', { class: 'built', dir: 'ltr', lang: C.lang }), bank = h('div', { class: 'bank', dir: 'ltr', lang: C.lang }), el = h('div', { class: 'builder' }, line, bank);
  const draw = () => { line.replaceChildren(...(now.length ? now.map((x, i) => h('button', { type: 'button', class: 'word', html: han(esc(W[x])), onclick: () => { now = now.filter((_, j) => j !== i); draw(); on(); } })) : [h('span', { class: 'ph', dir: 'rtl', lang: 'ar' }, 'دوس على الكلمات بالترتيب')])); bank.replaceChildren(...order.map(x => h('button', { type: 'button', class: 'word', disabled: now.includes(x), html: han(esc(W[x])), onclick: () => { now = [...now, x]; draw(); on(); } }))); if (el.classList.contains('shut')) $$('button', el).forEach(b => { b.disabled = true; }); };
  draw(); return { el, read: () => now.length ? now : null, show: r => { el.classList.add('shut', r && r.m === 1 ? 'yes' : 'no'); draw(); } };
};
const pairs = (q, C, v, on) => {
  const n = q.p.length, order = (() => { const r = dice(C.seed + q.i); let p; do p = shuffle(q.p.map((_, i) => i), r); while (n > 2 && p.every((x, i) => x === i)); return p; })(), now = v ? v.slice() : q.p.map(() => null), side = s => C.fg ? null : h('span', { html: rich(s) });
  const rows = q.p.map((p, i) => { const bs = order.map((x, k) => bubble(LETTERS[k], { on: now[i] === x, role: 'radio', name: `${LETTERS[k]}`, press: () => { if (el.classList.contains('shut')) return; now[i] = now[i] === x ? null : x; bs.forEach((b, j) => setBubble(b, now[i] === order[j])); on(); } })); return h('li', {}, h('span', { class: 'pt' }, C.fg ? foreign(p[0], C.lang) : side(p[0])), h('span', { class: 'bubs', role: 'radiogroup', 'aria-label': bare(p[0]) }, bs)); });
  const el = h('div', { class: 'pairs' }, h('ol', { class: 'left' }, rows), h('ol', { class: 'keys2' }, order.map((x, k) => h('li', {}, h('b', {}, LETTERS[k]), h('span', { html: rich(q.p[x][1]) })))));
  return { el, read: () => now.some(x => x !== null) ? now : null, show: () => { el.classList.add('shut'); rows.forEach((r, i) => { r.classList.add(now[i] !== null && q.p[now[i]][1] === q.p[i][1] ? 'yes' : 'no'); $$('.bub', r).forEach((b, k) => { b.disabled = true; if (order[k] === i) b.classList.add('key'); }); }); } };
};
const LINES = { essay: 8 };
const views = {
  mcq: (q, C, v, on) => optionRows(q, C, false, v, on), listen: (q, C, v, on) => optionRows(q, C, false, v, on), multi: (q, C, v, on) => optionRows(q, C, true, v, on), fill: blanks,
  order: (q, C, v, on) => q.g === 'fg' ? builder(q, C, v, on) : sorter(q, C, v, on), match: pairs,
  tf: (q, C, v, on) => {
    let pick = v ? v.v : null; const fix = field('التصحيح', v && v.f, () => on(), { any: C.fg, lang: C.fg ? C.lang : null }), row = h('div', { class: 'fixrow', hidden: pick !== false }, h('span', {}, 'اللي تحته خط المفروض يبقى:'), fix), K = accents(C, row); if (K) row.append(K);
    const bs = [[true, 'صح'], [false, 'غلط']].map(([x, t]) => { const b = bubble(x ? 'ص' : 'غ', { on: pick === x, role: 'radio', name: t }); return h('label', { class: 'opt', 'data-x': String(x), onclick: e => { e.preventDefault(); if (el.classList.contains('shut')) return; pick = x; bs.forEach(l => setBubble($('.bub', l), l === lab(x))); row.hidden = x; pencil(b); on(); if (!x) fix.focus({ preventScroll: true }); } }, b, h('span', { class: 'ot' }, t)); }), lab = x => bs[x ? 0 : 1];
    const el = h('div', { class: 'tf' }, h('div', { class: 'opts two', role: 'radiogroup', 'aria-label': 'صح ولا غلط' }, bs), row);
    return { el, read: () => pick === null ? null : { v: pick, ...(pick === false ? { f: fix.value } : {}) }, show: r => { el.classList.add('shut'); fix.disabled = true; lab(q.a).classList.add('right'); if (pick !== null && pick !== q.a) lab(pick).classList.add('wrong'); if (!q.a && pick === false) fix.classList.add(r && r.m >= 1 ? 'yes' : 'no'); } };
  },
  out: (q, C, v, on) => { const t = h('textarea', { class: 'typed', dir: 'ltr', rows: '3', 'aria-label': 'الناتج', placeholder: q.call ? 'اكتب جسم الرد بالظبط' : 'اكتب اللي هيتطبع بالظبط', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }); t.value = v || ''; t.addEventListener('input', on); return { el: t, read: () => t.value.trim() ? t.value : null, show: r => { t.disabled = true; t.classList.add(r && r.m === 1 ? 'yes' : 'no'); } }; },
  bug: (q, C, v, on) => {
    let line = v ? v.n : 0; const L = q.c.split('\n'), rows = linesOf(paint(q.c, q.g || 'py')), fix = field('السطر بعد التصليح', v && v.f, () => on(), { ltr: true }), row = h('div', { class: 'fixrow', hidden: !line }, h('span', {}, 'اكتبه صح:'), fix);
    const bs = rows.map((r, i) => h('button', { type: 'button', class: 'ln pick', role: 'radio', 'aria-checked': String(line === i + 1), 'aria-label': `سطر ${i + 1}: ${L[i]}`, html: `<span class="no">${i + 1}</span><code>${r || ' '}</code>`, onclick: () => { line = i + 1; bs.forEach((b, j) => b.setAttribute('aria-checked', String(j === i))); fix.value = L[i].trim(); row.hidden = false; on(); } }));
    const more = given(q), el = h('div', {}, h('div', { class: 'ide picks', dir: 'ltr' }, h('div', { class: 'cap' }, h('i'), h('i'), h('i'), h('span', {}, fileOf(q.g || 'py'))), h('div', { class: 'rows', role: 'radiogroup', 'aria-label': 'دوس على السطر الغلط' }, bs)), row, more.length ? h('details', { class: 'hint' }, h('summary', {}, 'الملفات اللي معاه'), more.map(([l, c]) => codeBox(c, l, { cls: 'tiny' }))) : null);
    return { el, own: true, code: false, read: () => line ? { n: line, f: fix.value } : null, show: r => { bs.forEach((b, i) => { b.disabled = true; if (i + 1 === q.a) b.classList.add('right'); else if (i + 1 === line) b.classList.add('wrong'); }); fix.disabled = true; row.hidden = !line; fix.classList.add(r && r.m === 1 ? 'yes' : 'no'); } };
  },
  code: (q, C, v, on) => coder(q, C, v, on), sql: (q, C, v, on) => coder(q, C, v, on),
  essay: (q, C, v, on) => { const t = h('textarea', { class: 'lined', rows: String(LINES.essay), dir: C.fg ? 'auto' : 'rtl', 'aria-label': 'إجابتك', placeholder: 'اكتب إجابتك هنا' }), n = h('span', { class: 'mini' }), c = () => { const k = t.value.trim() ? t.value.trim().split(/\s+/).length : 0; n.textContent = k ? count(k, 'كلمة', 'كلمتين', 'كلمات', 'كلمة') : ''; t.style.height = 'auto'; t.style.height = Math.max(256, t.scrollHeight + 4) + 'px'; }; t.value = v || ''; t.addEventListener('input', () => { c(); on(); }); const el = h('div', { class: 'essay' }, h('ul', { class: 'rub' }, q.r.map(([x, m]) => h('li', {}, h('span', { html: rich(x) }), h('b', {}, String(m))))), t, n); setTimeout(c); const K = accents(C, el); if (K) t.after(K); return { el, area: t, read: () => t.value.trim() ? t.value : null, show: () => { t.disabled = true; } }; },
  write: (q, C, v, on) => { const i = field('الترجمة', v, on, { ltr: true, lang: C.lang }), el = h('div', { class: 'fills' }, i); i.classList.add('wide'); const K = accents(C, el); if (K) el.append(K); return { el, read: () => i.value.trim() ? i.value : null, show: r => { i.disabled = true; i.classList.add(r && r.m >= 0.9 ? 'yes' : r && r.m ? 'half' : 'no'); } }; }
};
/* a program, a query or a page: an editor, a try button, and the first tests to check himself against */
/* the calls of a server's test, one on a line, and what must come back from the last */
const line1 = t => { const c = readCall(t); return [h('b', { class: 'm m' + c.m[0] + c.m[1] }, c.m), ` ${c.p}${c.h.length ? ' <' + c.h.map(x => x.join(': ')).join(', ') + '>' : ''}${c.b ? ' ' + c.b.replace(/^json: /, '') : ''}`]; };
const asked = (r, t) => h('li', { class: r ? r.ok ? 'yes' : 'no' : '' }, r ? icon(r.ok ? 'ok' : 'no') : h('i', { class: 'todo' }), t[0] === 'h' ? h('span', { dir: 'ltr', class: 'http' }, t[1].split(' ; ').map(x => h('code', {}, line1(x))), h('span', {}, '→ ', h('code', {}, r && !r.ok ? r.err ? r.err.type : r.got : t[2].replace(/^(\d+) ~ /, '$1 … ')))) : t[0] === 'p' ? h('span', { html: rich(t[1]) + (r && !r.ok ? ` <small>${r.err ? rich(explain(r.err).p) : 'طلع <code dir="ltr">' + esc(r.got) + '</code>'}</small>` : '') }) : h('span', { dir: 'ltr' }, h('code', {}, t[1]), ' → ', h('code', {}, r ? r.err ? r.err.type : r.got : t[2])));
const coder = (q, C, v, on) => {
  const lang = q.k === 'sql' ? 'sql' : q.g || 'py', page = onPage(q), more = given(q), out = h('div', { class: 'out', 'aria-live': 'polite' }); let work = v ?? q.s ?? '', V = null;
  const shown = lang === 'sql' ? [] : q.x.slice(0, 2), io = lang !== 'sql' && q.x[0][0] === 'io', E = editor({ lang, value: work, on: x => { work = x; on(); }, rows: lang === 'sql' ? 5 : 7 });
  const web = lang === 'py' && q.x.some(t => t[0] === 'h'), samples = page || web ? h('ul', { class: 'tests' }, shown.map(t => asked(null, t))) : h('div', { class: 'samples' }, shown.map(([k, a, b]) => k === 'io' ? h('div', { class: 'sample' }, a ? terminal(a, { label: 'المدخل' }) : lang === 'js' ? null : terminal('(من غير مدخلات)', { label: 'المدخل' }), terminal(b, { label: 'المطلوب' })) : h('p', { class: 'sample', dir: 'ltr' }, h('code', {}, a), ' → ', h('code', {}, b))));
  const wrong = err => { const e = explain(err); if (e.line) E.mark(e.line); return h('p', { class: 'why', html: `${e.line ? `سطر ${e.line}: ` : ''}${rich(e.p || e.t)}` }); };
  const draw = async () => { const con = consoleBox(), P = partsOf(q, E.value); if (V) V.stop(); V = pageView(P, { w: q.pg ? q.pg[0] : 420, tall: q.pg ? q.pg[1] : 200, api: C.api, name: fileOf('html'), hear: con.hear }); out.replaceChildren(V.el, con.el); const r = await test(P, shown, { api: C.api }), t = trouble(r); if (t) { out.append(outcome(r)); return; } const first = r.value.find(x => x.page); samples.replaceChildren(...shown.map((s, i) => asked(r.value[i], s))); if (first && first.page.line) E.mark(first.page.line); };
  const go = h('button', { type: 'button', class: 'btn main', onclick: async () => {
    go.disabled = true; E.mark(0); if (page) { await draw(); go.disabled = false; return; } out.replaceChildren(h('p', { class: 'wait' }, 'ثانية واحدة…')); const r = lang === 'sql' ? await query(C.make, E.value) : io ? await program(lang, 'run', whole(q, E.value), shown[0][1], C.api) : await program(lang, 'check', whole(q, E.value), shown, C.api); go.disabled = false;
    if (lang === 'sql' || io || trouble(r)) { out.replaceChildren(outcome(r)); const e = r.value && r.value.err; if (e && e.line) E.mark(e.line); return; }
    const err = r.value.find(x => x.err); if (web) samples.replaceChildren(...r.value.map((x, i) => asked(x, shown[i]))); out.replaceChildren(web ? '' : h('ul', { class: 'tests' }, r.value.map((x, i) => asked(x, shown[i]))), err ? wrong(err.err) : h('p', { class: 'mini' }, 'التصحيح النهائي فيه حالات تانية غير دول.'));
  } }, icon('play'), lang === 'sql' ? 'شغّل' : 'جرّب');
  const el = h('div', { class: 'coder' }, shown.length ? samples : null, more.length ? h('details', { class: 'hint', open: !!q.w }, h('summary', {}, more.length > 1 ? 'الملفات اللي معاك' : `معاك ${fileOf(more[0][0])}`), codeBox(more[0][1], more[0][0], { cls: 'tiny', also: more.slice(1) })) : null, E.el, h('div', { class: 'row' }, go, q.h && C.hints ? h('details', { class: 'hint' }, h('summary', {}, 'تلميح'), h('p', { html: rich(q.h) })) : null), out, web ? h('details', { class: 'hint own2' }, h('summary', {}, 'ابعت طلبات بنفسك'), client(() => whole(q, E.value), { mark: E.mark }).el) : null);
  return { el, editor: E, read: () => work.trim() && work.trim() !== (q.s || '').trim() ? work : null, show: () => { E.rest(); go.remove(); const o = $('.own2', el); if (o) o.remove(); } };
};
/* the whole question. `C`: {seed, lang, make, fg, hints}; `on` hears every change */
export const view = (q, C, { value, on = () => {}, no = '', points = POINTS[q.k] } = {}) => {
  C = { ...C, fg: LANGS.includes(C.lang) }; const V = views[q.k](q, C, value, () => on(V.read())), text = q.t && !(V.own && q.k === 'fill');
  const el = h('article', { class: 'q k-' + q.k, id: 'Q-' + q.i, tabindex: '-1' }, h('header', {}, no ? h('span', { class: 'qn' }, no) : null, h('span', { class: 'kind' }, q.call && q.k === 'out' ? 'الرد إيه؟' : KIND[q.k]), points ? h('span', { class: 'pts' }, points === 1 ? 'درجة' : points === 2 ? 'درجتين' : `${points} درجات`) : null),
    text ? h('p', { class: 'qt', html: rich(q.t) }) : null, q.say && q.k !== 'fill' ? h('div', { class: 'heard' }, q.k === 'listen' ? h('div', { class: 'row' }, say(q.say, C.lang), say(q.say, C.lang, true)) : line(q.say, C, say(q.say, C.lang))) : null,
    q.look ? pageView(partsOf(q), { w: q.look[0], tall: q.look[1], api: C.api, name: 'النتيجة' }).el : q.c && !['fill', 'order', 'bug'].includes(q.k) ? codeOf(q, q.g || C.lang) : null, q.call && !['order', 'fill', 'bug'].includes(q.k) ? asks(q.call) : null, V.el, q.call && ['order', 'fill', 'bug'].includes(q.k) ? asks(q.call) : null, h('div', { class: 'after' }));
  return { el, q, C, read: V.read, area: V.area, editor: V.editor, show: r => { V.show(r); el.classList.add('marked', r.m >= 0.99 ? 'yes' : r.m > 0 ? 'half' : 'no'); const a = $('.after', el); a.replaceChildren(...[verdict(r, points), r.note ? h('p', { class: 'note', html: rich(r.note) }) : null, r.m < 0.99 || q.k === 'listen' ? solution(q, C) : null, q.e ? h('p', { class: 'why', html: rich(q.e) }) : null].filter(Boolean)); } };
};
const verdict = (r, pts) => h('p', { class: 'verdict' }, h('span', { class: 'pen ' + (r.m >= 0.99 ? 'ok' : r.m > 0 ? 'mid' : 'no'), html: r.m >= 0.99 ? '<svg viewBox="0 0 60 44"><path pathLength="1" d="M5 25c5 4 9 9 12 15C26 24 39 11 56 4"/></svg>' : r.m > 0 ? '<svg viewBox="0 0 60 44"><path pathLength="1" d="M5 25c5 4 9 9 12 15C26 24 39 11 56 4M30 26c8-1 15-1 22 0"/></svg>' : '<svg viewBox="0 0 60 44"><path pathLength="1" d="M9 6c13 10 25 21 38 33"/><path pathLength="1" d="M47 5C35 16 22 27 9 39"/></svg>' }), pts ? h('b', {}, `${Math.round(r.m * pts * 100) / 100} من ${pts}`) : null);

/* the right answer, written out */
export const solution = (q, C) => {
  const box = (...k) => h('div', { class: 'sol' }, h('b', { class: 'solh' }, 'الإجابة'), ...k), fg = LANGS.includes(C.lang);
  if (q.k === 'listen') return box(line(q.say, C, say(q.say, C.lang))); if (['mcq', 'multi', 'match', 'essay'].includes(q.k) && q.k !== 'essay') return q.k === 'match' ? box(h('ul', { class: 'plain' }, q.p.map(p => h('li', {}, fg ? foreign(p[0], C.lang) : h('span', { html: rich(p[0]) }), ' ← ', h('span', { html: rich(p[1]) }))))) : null;
  if (q.k === 'tf') return box(h('p', { html: q.a ? 'الجملة صح زي ما هي.' : `غلط. الصح: <strong>${rich(q.fix[0])}</strong>` })); if (q.k === 'fill') return box(h('p', { dir: fg || q.c ? 'ltr' : 'rtl' }, q.a.map((a, i) => [i ? ' · ' : '', fg ? foreign(a[0], C.lang) : h('code', {}, a[0])]))); if (q.k === 'out') return box(terminal(q.a, { label: 'المطبوع' }));
  if (q.k === 'bug') { const L = q.c.split('\n'); return box(h('p', {}, `سطر ${q.a}:`), codeBox((/^\s*/.exec(L[q.a - 1])[0] + q.fix.trim()).trim(), q.g || 'py', { cls: 'tiny' })); }
  if (q.k === 'order') return box(q.g === 'fg' ? line(q.full || q.c.replace(/\n/g, ' '), C, say(q.full || q.c.replace(/\n/g, ' '), C.lang)) : q.g === 'txt' ? h('ol', { class: 'plain' }, q.c.split('\n').filter(x => x.trim()).map(x => h('li', {}, x))) : codeBox(q.c, q.g || 'py'));
  if (q.k === 'code' || q.k === 'sql') return box(codeBox(q.sol, q.k === 'sql' ? 'sql' : q.g || 'py'), q.k === 'sql' ? grid(q.a, { most: 12 }) : onPage(q) ? pageView(partsOf(q, q.sol), { w: q.pg ? q.pg[0] : 420, tall: q.pg ? q.pg[1] : 200, api: C.api }).el : null); if (q.k === 'essay') return h('details', { class: 'sol', open: true }, h('summary', { class: 'solh' }, 'إجابة نموذجية'), h('p', { html: rich(q.model), dir: 'auto' })); if (q.k === 'write') return box(line(q.a[0], C, say(q.a[0], C.lang)));
  return null;
};

/* ---- marking. The result is {m: 0…1, note?, each?, doubt?}; an essay comes back as {m: null} for the teacher ---- */
const tick = s => '`' + (String(s).replace(/`/g, "'").replace(/\s*\n\s*/g, ' / ').trim().slice(0, 110) || 'فاضي') + '`';
const cell = v => v === null ? '∅' : typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !isNaN(v) && !/^0\d/.test(v)) ? String(Math.round(+v * 1e4) / 1e4) : String(v).trim();
export const sameRows = (a, b, ordered) => { const f = r => r.map(cell).join('\u0001'), x = a.rows.map(f), y = b.rows.map(f); if (!ordered) { x.sort(); y.sort(); } return x.length === y.length && x.every((r, i) => r === y[i]); };
export const mark = async (q, v, C) => {
  if (v === null || v === undefined) return { m: 0, note: 'سبتها فاضية.', empty: true };
  switch (q.k) {
    case 'mcq': case 'listen': return { m: v === q.a ? 1 : 0 };
    case 'multi': { const right = v.filter(x => q.a.includes(x)).length, wrong = v.length - right; return { m: Math.max(0, (right - wrong) / q.a.length), note: right < q.a.length && !wrong ? 'فاضل إجابة صح ما اخترتهاش.' : wrong ? 'فيه اختيار زيادة غلط، وبيخصم.' : '' }; }
    case 'tf': if (q.a) return { m: v.v === true ? 1 : 0 }; if (v.v !== false) return { m: 0 }; return q.fix.some(f => LANGS.includes(C.lang) && !/[\u0600-\u06ff]/.test(f) ? judge(v.f, [f], C.lang, true) >= 0.9 : near(v.f, f)) ? { m: 1 } : { m: 0.5, note: v.f && v.f.trim() ? 'عرفت إنها غلط، بس التصحيح مش مطابق.' : 'عرفت إنها غلط، وما كتبتش التصحيح.', doubt: !!(v.f && v.f.trim()) };
    case 'fill': { const fg = LANGS.includes(C.lang), each = q.a.map((a, i) => fg ? judge(v[i], a, C.lang, true) : q.c ? (a.some(x => x.replace(/\s+/g, ' ').trim() === String(v[i] || '').replace(/\s+/g, ' ').trim()) ? 1 : 0) : a.some(x => near(v[i], x)) ? 1 : 0); return { m: each.reduce((a, b) => a + b, 0) / each.length, each: each.map(x => x >= 0.9), note: fg ? remark(each[0], String(v[0] || ''), q.a[0][0], C.lang) : '' }; }
    case 'write': { const m = judge(v, q.a, C.lang), best = q.a.find(r => judge(v, [r], C.lang) === m) || q.a[0]; return { m, note: remark(m, v, best, C.lang), doubt: !m }; }
    case 'out': return lineup(v) === lineup(q.a) ? { m: 1 } : loose(v) === loose(q.a) ? { m: 0.75, note: 'الفكرة صح، بس المسافات أو العلامات مختلفة. المطبوع لازم يبقى حرف بحرف.' } : { m: 0 };
    case 'match': { const n = v.filter((x, i) => x !== null && q.p[x][1] === q.p[i][1]).length; return { m: n / q.p.length }; }
    case 'order': {
      const L = q.c.split('\n').filter(x => x.trim()), mine = v.map(i => (q.g === 'fg' ? q.c.split('\n') : L)[i]); if (q.g === 'fg') { const all = [q.c.replace(/\n/g, ' '), ...(q.also || [])].map(tidy); return { m: all.includes(tidy(mine.join(' '))) ? 1 : 0 }; }
      if (mine.join('\n') === L.join('\n')) return { m: 1 }; const moved = L.length - longest(v); if (runs(q)) { const same = await runsSame(q, mine.join('\n'), C); if (same) return { m: 1, note: 'ترتيب مختلف، وبيطلّع نفس الناتج.' }; } return { m: moved === 1 && L.length > 3 ? 0.5 : 0, note: moved === 1 && L.length > 3 ? 'سطر واحد بس مش في مكانه.' : '' };
    }
    case 'bug': { if (v.n !== q.a) return { m: 0 }; const L = q.c.split('\n'), put = f => { const R = L.slice(); R[q.a - 1] = /^\s*/.exec(L[q.a - 1])[0] + f.trim(); return R.join('\n'); }; if (v.f.trim() === q.fix.trim()) return { m: 1 }; const ok = v.f.trim() !== L[q.a - 1].trim() && runs(q) && await runsSame({ ...q, c: put(q.fix) }, put(v.f), C); return ok ? { m: 1 } : { m: 0.5, note: 'السطر صح، بس التصليح ما ظبطش الناتج.' }; }
    case 'code': {
      if (onPage(q)) { const r = await test(partsOf(q, v), q.x, { api: C.api }), t = trouble(r); if (t) return { m: 0, note: `${t.t}. ${t.p}` }; const { m, said } = tally(q, r.value), i = r.value.findIndex(x => !x.ok), b = r.value[i], E = b && (b.page || b.err), e = E && explain(E); return { m, note: m === 1 ? '' : `${said}أول واحدة ناقصة: ${q.x[i][1]}. ` + (e ? `${e.line ? `سطر ${e.line}: ` : ''}${E.type === 'NotFound' ? tick(E.msg) + ' ' : ''}${e.p}` : `طلعت ${tick(b.got)}`) }; }
      const r = await program(q.g || 'py', 'check', whole(q, v), q.x, C.api), t = trouble(r); if (t) return { m: 0, note: `${t.t}. ${t.p}`, retry: !!r.dead }; const { m, said } = tally(q, r.value), bad = r.value.findIndex(x => !x.ok), b = r.value[bad], e = b && b.err && explain(b.err); return { m, note: m === 1 ? '' : said + (e ? `${e.line ? `سطر ${e.line}: ` : ''}${tick(e.t)} ${e.p}` : q.x[bad][0] === 'h' ? `مع الطلب ${tick(q.x[bad][1])} الرد طلع ${tick(b.got)} والمطلوب ${tick(q.x[bad][2])}` : q.x[bad][0] === 'f' ? `مثلًا ${tick(q.x[bad][1])} رجّعت ${tick(b.got)} والمطلوب ${tick(q.x[bad][2])}` : `مع المدخل ${tick(q.x[bad][1])} طبعت ${tick(b.got)}`) }; }
    case 'sql': { const r = await query(C.make, v), t = trouble(r); if (t) return { m: 0, note: `${t.t}. ${t.p}`, retry: !!r.dead }; if (r.value.err) return { m: 0, note: tick(r.value.err) }; if (sameRows(r.value, q.a, q.ord)) return { m: 1 }; if (q.ord && sameRows(r.value, q.a, false)) return { m: 0.75, note: 'الصفوف صح، والترتيب لأ.' }; const c = q.a.cols.length; return { m: r.value.cols.length !== c && r.value.rows.length === q.a.rows.length ? 0.25 : 0, note: r.value.cols.length !== c ? `المطلوب ${c} أعمدة، وإنت رجّعت ${r.value.cols.length}.` : `المطلوب ${q.a.rows.length} صف بالظبط بالقيم دي، وإنت رجّعت ${r.value.rows.length}.` }; }
    case 'essay': return { m: null };
  }
  return { m: 0 };
};
/* the marks of a code answer. `z` = the tests that pass before anything is written: they give nothing, and breaking one costs half a test */
const tally = (q, R) => { const n = R.length, z = q.z || [], ok = R.filter(x => x.ok).length, own = R.filter((x, i) => x.ok && !z.includes(i)).length, broke = z.filter(i => !R[i].ok).length, m = ok === n ? 1 : Math.max(0, (own - broke / 2) / (n - z.length)); return { m, said: `عدّت ${ok} من ${n}${ok && !own ? '، ودي بتعدّي من غير ما تكتب حاجة' : ''}. ` }; };
const longest = v => { const d = v.map(() => 1); v.forEach((x, i) => { for (let j = 0; j < i; j++) if (v[j] < x) d[i] = Math.max(d[i], d[j] + 1); }); return Math.max(...d); };
const runs = q => ['py', 'sql', 'js'].includes(q.g || 'py') || onPage(q), runsSame = async (q, mine, C) => { if (q.g === 'sql') { const [a, b] = [await query(C.make, mine), await query(C.make, q.c)]; return !!(a.value && b.value && !a.value.err && a.value.cols && sameRows(a.value, b.value, true)); }
  if (onPage(q)) { for (const w of [800, 360]) { const o = { w, api: C.api, act: q.do }, [a, b] = await Promise.all([snap(partsOf(q, mine), o), snap(partsOf(q, q.c), o)]); if (a.slow || b.slow || a.err || a.list !== b.list || a.log.join('\n') !== b.log.join('\n')) return false; } return true; }
  if (q.call) { const [a, b] = [await program('py', 'serve', whole(q, mine), q.call), await program('py', 'serve', whole(q), q.call)], S = r => JSON.stringify(r.value.res.map(x => [x.s, x.b])); return !!(a.value && b.value && !a.value.err && S(a) === S(b)); }
  const g = q.g || 'py', [a, b] = [await program(g, 'run', whole(q, mine), '', C.api), await program(g, 'run', whole(q), '', C.api)]; return !!(a.value && b.value && !a.value.err && a.value.out === b.value.out && a.value.out.trim()); };
