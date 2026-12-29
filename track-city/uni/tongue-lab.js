/* The language lab: the words of a lecture as cards he turns over, and sentences he hears and writes down. */
import { h, $, han, esc, bubble, fill, icon, count, bare, reading } from './ui.js';
import * as K from './store.js';
import { say, noun, fg } from './slides.js';
import { judge, remark, accents } from './questions.js';
import { shuffle } from './engine.js';

/* what a lecture teaches: its words, and every whole sentence said in it, each once */
export const wordsOf = l => { const seen = new Set(); return l.s.filter(s => s.k === 'words').flatMap(s => s.w).filter(w => !seen.has(w[0]) && seen.add(w[0])); };
export const linesOf = l => { const seen = new Set(); return l.s.flatMap(s => s.k === 'drill' || s.k === 'rule' ? s.x : s.k === 'talk' ? s.d.map(d => d.slice(1)) : []).filter(x => /[.!?。？！…]$/.test(bare(x[0])) && !seen.has(x[0]) && seen.add(x[0])); };

/* the right sentence word by word, each with whether he wrote it: [[word, true], …]. Chinese goes character by character, or by pinyin when he typed pinyin */
const strip = s => s.toLowerCase().normalize('NFC').replace(/[.,!?¿¡…:;«»"“”„'’`´()。，？！、：；-]/g, ''), flat = s => strip(s).normalize('NFD').replace(/[\u0300-\u036f\s]/g, '');
export const compare = (mine, a, lang) => {
  const zh = lang === 'zh', latin = zh && !/[\u3400-\u9fff]/.test(mine), T = a.trim().split(/\s+(?![^[]*\])/), U = T.map(t => latin ? [flat(reading(t) || t)] : zh ? [...strip(bare(t)).replace(/\s/g, '')] : [strip(bare(t))]), R = U.flat();
  const M = latin ? mine.trim().split(/\s+/).map(flat) : zh ? [...strip(mine).replace(/\s/g, '')] : strip(mine).trim().split(/\s+/), t = Array.from({ length: R.length + 1 }, () => Array(M.length + 1).fill(0)), hit = new Set();
  for (let i = R.length - 1; i >= 0; i--) for (let j = M.length - 1; j >= 0; j--) t[i][j] = R[i] === M[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  for (let i = 0, j = 0; i < R.length && j < M.length;) if (R[i] === M[j]) { hit.add(i); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++;
  let k = 0; return T.map((w, n) => { const at = k; k += U[n].length; return [w, U[n].every((_, i) => hit.has(at + i))]; });
};

export const tongueLab = async ({ c }) => {
  const D = await K.course(c), C = K.C(c), S = K.stand(c), lang = C.lang, open = n => S ? S.lec[n - 1].done : n === 1, last = [...Array(14).keys()].map(i => i + 1).filter(open).pop() || 1;
  const box = h('div', { class: 'in narrow' }), kept = K.draft.get('known:' + c, {}), all = D.lec.flatMap(wordsOf); let n = last, mode = K.draft.get('tlab:' + c, 'words'), back = false;
  const know = (w, on) => { if (on) kept[w] = 1; else delete kept[w]; K.draft.set('known:' + c, kept); };

  /* ---- the cards ---- */
  const cards = pane => {
    const list = wordsOf(D.lec[n - 1]); let queue = shuffle(list, Math.random), missed = [], done = 0;
    const end = () => pane.replaceChildren(h('div', { class: 'sheet pad flash' }, h('h2', {}, missed.length ? `فاضل ${count(missed.length, 'كلمة', 'كلمتين', 'كلمات', 'كلمة')} محتاجة مراجعة` : 'عارفهم كلهم'), h('p', {}, `عارف ${Object.keys(kept).filter(w => all.some(x => x[0] === w)).length} من ${all.length} كلمة في السيستم كله.`), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn main', onclick: () => { queue = shuffle(missed.length ? missed : list, Math.random); missed = []; done = 0; next(); } }, missed.length ? 'راجعهم' : 'من الأول'), h('button', { type: 'button', class: 'btn', onclick: () => { back = !back; queue = shuffle(list, Math.random); missed = []; done = 0; next(); } }, back ? 'من اللغة للعربي' : 'اعكسها: من العربي'))));
    const next = () => {
      const w = queue[0]; if (!w) { end(); return; } const face = h('div', { class: 'fc' }, back ? h('b', { class: 'arw' }, w[1]) : [say(w[0], lang), noun(w, lang)]), act = h('div', { class: 'row' });
      const go = ok => { queue.shift(); done++; know(w[0], ok); if (!ok) missed.push(w); next(); };
      const turn = () => { face.append(h('span', { class: 'fback' }, back ? [say(w[0], lang), noun(w, lang)] : w[1])); act.replaceChildren(h('button', { type: 'button', class: 'btn main', onclick: () => go(true) }, 'كنت عارفها'), h('button', { type: 'button', class: 'btn', onclick: () => go(false) }, 'لسه')); $('.btn', act).focus({ preventScroll: true }); if (back) window.CityLink.say(bare(w[0]), lang); };
      act.append(h('button', { type: 'button', class: 'btn main', onclick: turn }, 'اقلب الكارت')); pane.replaceChildren(h('div', { class: 'sheet pad flash' }, h('p', { class: 'mini' }, `${done + 1} من ${done + queue.length}`), face, act)); if (done) $('.btn', act).focus({ preventScroll: true });
    };
    next();
  };

  /* ---- dictation ---- */
  const dictation = pane => {
    let queue = shuffle(linesOf(D.lec[n - 1]), Math.random).slice(0, 8), at = 0, good = 0; const total = queue.length;
    const next = () => {
      if (at === total) { pane.replaceChildren(h('div', { class: 'sheet pad flash' }, h('h2', {}, `كتبت ${good} من ${total} صح`), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn main', onclick: () => dictation(pane) }, 'إملاء جديد')))); return; }
      const [a, ar] = queue[at], t = h('textarea', { class: 'line', rows: '2', dir: 'ltr', lang, 'aria-label': 'اكتب اللي سمعته', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), out = h('div', { 'aria-live': 'polite' }), form = h('div', { class: 'dict' }, t); const keys = accents({ fg: true, lang }, form); if (keys) form.append(keys);
      const b = h('button', { type: 'button', class: 'btn main', onclick: () => {
        if (b._r) { at++; next(); return; } if (!t.value.trim()) { t.focus(); return; } const m = judge(t.value, [bare(a), a], lang); if (m >= 0.9) good++; t.disabled = true; b._r = 1; b.textContent = at === total - 1 ? 'النتيجة' : 'اللي بعدها';
        const W = m >= 0.9 ? [] : compare(t.value, a, lang), right = W.filter(x => x[1]).length;
        out.replaceChildren(h('p', { class: m >= 0.9 ? 'verdict yes' : 'verdict no' }, m >= 0.9 ? 'صح' : right ? `صح ${right} من ${count(W.length, 'كلمة', 'كلمتين', 'كلمات', 'كلمة')}` : 'مش دي'), h('p', { class: 'fgline', dir: 'ltr', lang, html: right ? W.map(([w, ok]) => ok ? han(esc(w)) : `<u class="miss">${han(esc(w))}</u>`).join(' ') : han(esc(a)) }), h('p', {}, ar), remark(m, t.value, a, lang) ? h('p', { class: 'mini', html: remark(m, t.value, a, lang).replace(/‹(.+?)›/g, '<bdi>$1</bdi>') }) : ''); } }, 'صحّح');
      t.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); b.click(); } });
      pane.replaceChildren(h('div', { class: 'sheet pad flash' }, h('p', { class: 'mini' }, `جملة ${at + 1} من ${total}`), h('div', { class: 'fc' }, say(a, lang), say(a, lang, true), h('span', {}, 'اسمع واكتب')), form, out, h('div', { class: 'row' }, b))); if (at) { $('.mic', pane).click(); t.focus({ preventScroll: true }); }
    };
    next();
  };

  const draw = () => {
    K.draft.set('tlab:' + c, mode); const pane = h('div', {}), row = h('div', { class: 'bubrow lecs', role: 'radiogroup', 'aria-label': 'المحاضرة' }, D.lec.map((l, i) => { const b = bubble(String(i + 1), { on: i + 1 === n, role: 'radio', name: `محاضرة ${i + 1}: ${l.t}`, press: () => { n = i + 1; draw(); } }); b.disabled = !open(i + 1); return b; }));
    box.replaceChildren(h('div', { class: 'seg big', role: 'tablist' }, [['words', 'الكلمات'], ['dict', 'الإملاء']].map(([x, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(x === mode), onclick: () => { mode = x; draw(); } }, t))), row, h('p', { class: 'mini' }, `محاضرة ${n}: ${D.lec[n - 1].t}`), pane); (mode === 'words' ? cards : dictation)(pane);
  };
  draw();
  return h('div', {}, h('header', { class: 'field low' }, h('div', { class: 'in' }, h('h1', {}, 'معمل اللغة'), h('p', {}, S ? 'كلمات وجمل المحاضرات اللي حضرتها. كل محاضرة جديدة بتفتح هنا بعد ما تحضرها.' : 'كلمات وجمل أول محاضرة. الباقي بيفتح مع المحاضرات بعد التسجيل.'))), box);
};
