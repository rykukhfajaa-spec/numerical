/* Turns the text of a language course into the same shape the other courses have.
   A lecture is written once: its word lists, its rules, a dialogue and about twelve sentences. The sentences become the
   listening, ordering, translating and completing questions, and no sentence serves twice in one bank, so one question
   never gives away the answer of another.

   A sentence:   Ich {heiße} Karim. # Mein Name ist Karim. = اسمي كريم. ~ مع `ich` النهاية `e`.
                 {the blank|another right word}   # another right translation   (words that may be left out)   ~ why
                 "- " in front: it has more than one right order, so it is never an ordering question.   ^Karim keeps its capital letter.
   Chinese:      我 是 学生。 / wǒ shì xuésheng = أنا طالب.      as many words on both sides
   A question:   ? text :: right | wrong | wrong :: why      T text with __this__ :: صح :: why      T … :: غلط = the right word / another :: why
                 H what is said :: right | wrong | wrong :: why      an x after the letter puts it in the exam bank */
import fs from 'node:fs'; import path from 'node:path';

export const TONGUES = ['de', 'fr', 'es', 'it', 'zh', 'en'];
const NAMES = { de: 'الألماني', fr: 'الفرنساوي', es: 'الإسباني', it: 'الإيطالي', zh: 'الصيني', en: 'الإنجليزي' };
const AR = /[\u0600-\u06ff]/, HAN = /[\u3400-\u9fff]/, DUE = [2, 4, 6, 9, 11, 13, 14];
const PUNCT = /[.,!?¿¡…:;«»"。，？！、：；“”]/g;
const cut = (s, by) => { const i = s.indexOf(by); return i < 0 ? [s.trim(), ''] : [s.slice(0, i).trim(), s.slice(i + by.length).trim()]; };
const parts = (s, by) => s.split(by).map(x => x.trim()).filter(Boolean);
const up = s => s.replace(/^([¿¡]?)(\p{Ll})/u, (_, a, b) => a + b.toUpperCase());
/* a repeatable shuffle, so building twice gives the same file */
const dice = seed => { let x = 2166136261; for (const c of seed) x = Math.imul(x ^ c.codePointAt(0), 16777619) >>> 0; return () => { x = (x + 0x6D2B79F5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mix = (a, r) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const steps = (a, b) => { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };

export const tongue = (file, { fail, lessons }) => {
  const src = fs.readFileSync(file, 'utf8'), name = path.basename(file), C = { lec: [], q: [], hw: [] }; let zh = false;
  /* 我 是 学生。 / wǒ shì xuésheng   ->   我[wǒ] 是[shì] 学生[xuésheng]。 */
  const note = (s, at) => {
    if (!zh || !HAN.test(s)) return s; const i = s.lastIndexOf(' / '); if (i < 0) { fail(at, 'no pinyin: ' + s); return s; }
    const H = s.slice(0, i).trim().split(/\s+/), P = s.slice(i + 3).trim().split(/\s+/), put = (h, p) => h.replace(/[\u3400-\u9fff]+/, m => `${m}[${p.replace(/[.,!?]/g, '')}]`);
    if (H.length === 1) return put(H[0], P.join(' ')); if (H.length !== P.length) { fail(at, `${H.length} words and ${P.length} of pinyin: ${s}`); return s; } return H.map((h, k) => HAN.test(h) ? put(h, P[k]) : h).join(' ');
  };
  /* `foreign words` inside an Arabic line */
  const text = (s, at) => s.replace(/`([^`]+)`/g, (_, w) => `‹${note(w, at)}›`);
  const choice = (s, at) => AR.test(s) ? text(s, at) : note(s.replace(/`/g, ''), at);

  const sentence = (raw, at) => {
    const S = { free: false }; let l = raw; if (l.startsWith('- ')) { S.free = true; l = l.slice(2); }
    const [left, rest] = cut(l, ' = '), [ar, why] = cut(rest, ' ~ '), [main, ...more] = parts(left, ' # '); if (!ar || !AR.test(ar)) { fail(at, 'no Arabic: ' + raw); return null; }
    /* Chinese: the marks sit on the characters, and the pinyin follows word by word */
    let form = main, gap = null; if (zh) { const m = /\{([^}]+)\}/.exec(main); form = note(main.replace(/[{}]/g, ''), at); if (m) { const W = form.split(' '), want = m[1].replace(/\s+/g, ''), n = W.findIndex(w => w.replace(/\[[^\]]*\]/g, '').replace(PUNCT, '') === want); if (n < 0) fail(at, 'the blank must be one word: ' + raw); else { gap = [W[n].replace(PUNCT, '')]; S.c = W.map((w, k) => k === n ? '___' + (w.match(PUNCT) || []).join('') : w).join(' '); } } }
    else { const m = [...main.matchAll(/\{([^}]+)\}/g)]; if (m.length > 1) fail(at, 'two blanks: ' + raw); if (m.length) { gap = parts(m[0][1], '|'); S.c = up(main.replace(/\{[^}]+\}/, '___').replace(/\([^)]*\)\s*/g, '').replace(/\^/g, '').trim()); } form = main.replace(/\{([^}|]*)[^}]*\}/g, '$1'); }
    const bare = s => up(s.replace(/\([^)]*\)\s*/g, '').replace(/\^/g, '').replace(/\s+/g, ' ').trim()), full = s => up(s.replace(/[()^]/g, '').replace(/\s+/g, ' ').trim());
    S.fg = bare(form); S.ar = ar; S.why = text(why, at); if (gap) S.a = gap;
    S.ok = [...new Set([form, ...more.map(x => note(x, at))].flatMap(x => [bare(x), full(x)]))];
    const tiles = s => s.replace(/\([^)]*\)\s*/g, '').trim().split(/\s+/).map(w => w.replace(PUNCT, '')).filter(Boolean).map((w, i) => w[0] === '^' ? w.slice(1) : i || /^I\b/.test(w) ? w : w.replace(/^\p{Lu}/u, x => x.toLowerCase()));
    S.w = tiles(form); S.also = more.map(x => tiles(note(x, at))).filter(w => w.slice().sort().join() === S.w.slice().sort().join()).map(w => w.join(' '));
    S.order = !S.free && S.w.length >= 4 && S.w.length <= 9 && new Set(S.w.map(x => x.toLowerCase())).size === S.w.length; return S;
  };
  const asked = (l, at) => {
    const m = /^([?TH])(x?)\s+(.*)$/.exec(l); if (!m) { fail(at, 'not a question: ' + l); return null; }
    const [t, a, e] = m[3].split(' :: ').map(x => x.trim()), q = { k: m[1] === '?' ? 'mcq' : m[1] === 'T' ? 'tf' : 'listen', b: m[2] ? 'x' : 'q' }; if (!a) { fail(at, 'no answer: ' + l); return null; } if (e) q.e = text(e, at);
    if (q.k === 'tf') { q.t = text(t, at); if (!/__.+__/.test(t)) fail(at, 'nothing underlined: ' + l); if (a === 'صح') q.a = true; else { const [v, f] = cut(a, ' = '); if (v !== 'غلط' || !f) fail(at, 'false without a correction: ' + l); q.a = false; q.fix = zh ? [choice(f, at)] : parts(f, ' / '); } }
    else { const o = parts(a, ' | ').map(x => choice(x, at)); if (o.length < 3) fail(at, 'only ' + o.length + ' options: ' + l); if (new Set(o).size !== o.length) fail(at, 'two equal options: ' + l); q.o = o; q.a = 0; if (!o.some(x => AR.test(x) || /^\d/.test(x))) q.of = 1; if (q.k === 'listen') { q.say = note(t, at); q.t = q.of ? 'اسمع. سمعت أنهي واحدة؟' : 'اسمع. معناها إيه؟'; } else q.t = text(t, at); }
    if (!q.e) fail(at, 'no explanation: ' + l); return q;
  };

  /* ---- the text into lectures ---- */
  const L = []; let lec = null, block = null, n = 0; const base = [];
  for (const line of src.split('\n')) {
    n++; const l = line.trim(), at = `${name}:${n}`; if (!l) continue;
    if (l[0] === '@') {
      const [, kind, head] = /^@(\w+)\s*(.*)$/.exec(l);
      if (kind === 'course') { C.id = head; block = { kind }; continue; }
      if (kind === 'lec') { const [t, ids] = cut(head, ' | '); lec = { t, ids: ids.split(/\s+/), goal: [], key: [], do: [], s: [], words: [], lines: [], q: [], n: L.length + 1 }; L.push(lec); block = { kind }; continue; }
      block = { kind, t: head, at, rows: [] }; if (!['lines', 'q', 'essay'].includes(kind)) lec.s.push(block); else if (kind === 'essay') lec.essay = { t: head, text: [], model: [], r: [], at }; continue;
    }
    if (block.kind === 'course') { const [k, v] = cut(l, ':'); if (k === 'rub') { const [t, m] = cut(v, ' | '); base.push([t, +m]); } else C[k] = v; if (k === 'lang') zh = v === 'zh'; }
    else if (block.kind === 'lec') { const [k, v] = cut(l, ':'); if (k === 'goal') lec.goal = parts(v, ' ; ').map(x => text(x, at)); else if (k === 'key' || k === 'do') lec[k].push(text(v, at)); else fail(at, 'unknown line ' + l); }
    else if (block.kind === 'lines') { const S = sentence(l, at); if (S) lec.lines.push(S); }
    else if (block.kind === 'q') { const q = asked(l, at); if (q) lec.q.push(q); }
    else if (block.kind === 'essay') { const E = lec.essay; if (l.startsWith('model: ')) E.model.push(l.slice(7)); else if (l.startsWith('r: ')) { const [t, m] = cut(l.slice(3), ' | '); E.r.push([text(t, at), +m]); } else (E.model.length ? E.model : E.text).push(l); }
    else block.rows.push([l, at]);
  }
  const lang = C.lang; if (!TONGUES.includes(lang)) fail(name, 'unknown language ' + lang);

  /* ---- slides ---- */
  /* "die Kinder = الأطفال *": a plural, or a noun whose article says nothing about its gender, so the article gets no colour */
  const two = (l, at) => { const [a, b] = cut(l, ' = '), odd = b.endsWith(' *'), m = odd ? b.slice(0, -2) : b; if (!m || !AR.test(m)) fail(at, 'no Arabic: ' + l); return odd ? [note(a, at), m, 1] : [note(a, at), m]; };
  const draw = (b, lec) => {
    const s = { k: b.kind, t: text(b.t, b.at) }, plain = []; if (!s.t) fail(b.at, 'no title');
    for (const [l, at] of b.rows) {
      if (b.kind === 'sound') { const x = parts(l, ' | '); if (x.length === 4) (s.x ||= []).push([note(x[0], at), text(x[1], at), note(x[2], at), x[3]]); else plain.push(text(l, at)); }
      else if (b.kind === 'words') { if (l.includes(' = ')) { const w = two(l, at); (s.w ||= []).push(w); lec.words.push(w); } else plain.push(text(l, at)); }
      else if (b.kind === 'rule') { if (l.startsWith('+ ')) (s.x ||= []).push(two(l.slice(2), at)); else plain.push(text(l, at)); }
      else if (b.kind === 'form') { if (l.includes(' | ')) { const head = l.startsWith('! '), c = (head ? l.slice(1) : l).split(' | ').map(x => x.trim()).map(x => x === '·' ? '' : AR.test(x) ? text(x, at) : note(x, at)); if (head) s.h = c; else (s.r ||= []).push(c); } else plain.push(text(l, at)); }
      else if (b.kind === 'talk') { const m = /^([^:]{1,14}):\s+(.*)$/.exec(l); if (!m) { fail(at, 'who says it? ' + l); continue; } const [a, z] = two(m[2], at); (s.d ||= []).push([m[1], a, z]); }
      else if (b.kind === 'vs') { const m = /^([ab]):\s+(.*)$/.exec(l); if (m) s[m[1]] = parts(m[2], ' | ').map(x => text(x, at)); else plain.push(text(l, at)); }
      else if (b.kind === 'list') { if (l.startsWith('- ')) (s.i ||= []).push(text(l.slice(2), at)); else plain.push(text(l, at)); }
      else if (b.kind === 'flow') { if (l.includes(' -> ')) s.f = parts(l, ' -> ').map(x => text(x, at)); else plain.push(text(l, at)); }
      else if (b.kind === 'say') { if (l.startsWith('big: ')) s.big = l.slice(5); else plain.push(text(l, at)); }
      else if (b.kind === 'ask') { const q = asked('? ' + l, at); if (q) { s.q = q.t; s.o = q.o; s.a = 0; s.e = q.e; if (q.of) s.of = 1; } }
      else fail(at, 'unknown slide ' + b.kind);
    }
    if (plain.length) s.p = plain.join('\n'); if (b.kind === 'form' && s.r && s.r.some(r => r.length !== (s.h || s.r[0]).length)) fail(b.at, 'rows of different length');
    if (({ sound: !s.x, words: !s.w, rule: !s.x || !s.p, form: !s.r, talk: !s.d, vs: !s.a || !s.b, list: !s.i, flow: !s.f, say: !s.p, ask: !s.q })[b.kind]) fail(b.at, 'the slide is not complete'); return s;
  };

  /* ---- the banks ---- */
  L.forEach(lec => { lec.slides = lec.s.map(b => draw(b, lec)); });
  const every = L.flatMap(l => l.words), noun = w => /^(der|die|das|le|la|les|l'|el|los|las|il|lo|i|gli|un|una|une|a|an|the)\b|^l'/i.test(w) ? 'n' : /\s/.test(w.replace(/\[[^\]]*\]/g, '')) ? 'p' : 'w';
  const plainWord = w => w.replace(/\[[^\]]*\]/g, '').toLowerCase();
  const others = (w, side, near, pool) => { const wide = [...pool, ...every.filter(x => !pool.includes(x))].filter(x => x[0] !== w[0] && x[1] !== w[1]), seen = new Set([w[side]]), score = x => (noun(x[0]) === noun(w[0]) ? 0 : 20) + (pool.includes(x) ? 0 : near ? 1 : 8) + (near ? steps(plainWord(x[0]), plainWord(w[0])) * 2 : 0); return wide.map((x, i) => [score(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]).filter(x => !seen.has(x[side]) && seen.add(x[side])).slice(0, 3); };
  const make = {
    fill: S => ({ k: 'fill', t: `أكمل: «${S.ar}»`, c: S.c, a: [S.a], say: undefined }),
    order: S => ({ k: 'order', g: 'fg', t: `رتّب: «${S.ar}»`, c: S.w.join('\n'), full: S.fg, ...(S.also.length ? { also: S.also } : {}) }),
    write: S => ({ k: 'write', t: `اكتبها ب${NAMES[lang]}: «${S.ar}»`, a: S.ok }),
    listen: (S, all) => { const mine = new Set(S.w.map(x => x.toLowerCase())), rest = all.filter(x => x !== S && x.ar !== S.ar).map((x, i) => [x.w.filter(w => mine.has(w.toLowerCase())).length, -i, x]).sort((a, b) => b[0] - a[0] || b[1] - a[1]).slice(0, 3).map(x => x[2].ar); return { k: 'listen', t: 'اسمع. معناها إيه؟', say: S.fg, o: [S.ar, ...rest], a: 0 }; }
  };
  const used = {}, put = (q, box, l) => { const id = box === 'h' ? 'h' + C.hw.length : `l${l}${box === 'x' ? 'x' : ''}`; used[id] = (used[id] || 0) + 1; const row = JSON.parse(JSON.stringify({ i: `${id}-${used[id]}`, ...q })); if (box === 'h') C.hw[C.hw.length - 1].q.push(row); else { row.l = l; row.b = box; C.q.push(row); } return row; };
  L.forEach(lec => {
    const at = `${name} lecture ${lec.n}`, r = dice(C.id + lec.n), left = lec.lines.slice(), role = lec.role = new Map();
    const take = test => { const i = left.findIndex(test); return i < 0 ? null : left.splice(i, 1)[0]; }, add = (kind, box, ...tests) => { let S = null; for (const t of tests) S ||= take(t); if (!S) return; role.set(S, kind); put({ ...make[kind](S, lec.lines), e: S.why || `‹${S.fg}› = ${S.ar}` }, box, lec.n); };
    const words = mix(lec.words.filter((w, i, a) => a.findIndex(x => x[1] === w[1]) === i), r), W = words.filter(w => !/[/(]/.test(w[0]));
    lec.q.filter(q => q.b === 'q').forEach(({ b, ...q }) => put(q, 'q', lec.n));
    if (W.length > 9) { const w = W[0]; put({ k: 'mcq', t: `‹${w[0]}› يعني إيه؟`, o: [w[1], ...others(w, 1, false, lec.words).map(x => x[1])], a: 0, e: `‹${w[0]}› = ${w[1]}` }, 'q', lec.n); const v = W[1]; put({ k: 'listen', t: 'اسمع. سمعت أنهي واحدة؟', say: v[0], o: [v[0], ...others(v, 0, true, lec.words).map(x => x[0])], a: 0, of: 1, e: `‹${v[0]}› = ${v[1]}` }, 'q', lec.n); }
    const open = S => !S.a, gap = S => S.a, any = () => true;
    add('order', 'q', S => S.order && !S.a, S => S.order); add('fill', 'q', gap); add('fill', 'q', gap); add('write', 'q', open, any); add('listen', 'q', open, any);
    if (words.length >= 10) put({ k: 'match', t: 'وصّل كل كلمة بمعناها', p: words.slice(0, 5).map(w => w.slice(0, 2)) }, 'q', lec.n);
    lec.q.filter(q => q.b === 'x').forEach(({ b, ...q }) => put(q, 'x', lec.n));
    if (W.length > 9) { const w = W[2]; put({ k: 'mcq', t: `إزاي تقول «${w[1]}» ب${NAMES[lang]}؟`, o: [w[0], ...others(w, 0, false, lec.words).map(x => x[0])], a: 0, of: 1, e: `‹${w[0]}› = ${w[1]}` }, 'x', lec.n); const v = W[3]; put({ k: 'listen', t: 'اسمع. معناها إيه؟', say: v[0], o: [v[1], ...others(v, 1, true, lec.words).map(x => x[1])], a: 0, e: `‹${v[0]}› = ${v[1]}` }, 'x', lec.n); }
    add('order', 'x', S => S.order && !S.a, S => S.order); add('fill', 'x', gap); add('fill', 'x', gap); add('write', 'x', open, any); add('write', 'x', open, any); add('listen', 'x', any); add('write', 'q', any);
    if (words.length >= 10) put({ k: 'match', t: 'وصّل كل كلمة بمعناها', p: words.slice(5, 10).map(w => w.slice(0, 2)) }, 'x', lec.n);
    if (lec.lines.length < 11) fail(at, 'only ' + lec.lines.length + ' sentences'); if (lec.lines.filter(S => S.a).length < 4) fail(at, 'only ' + lec.lines.filter(S => S.a).length + ' with a blank'); if (lec.lines.filter(S => S.order).length < 2) fail(at, 'fewer than two can be put in order'); if (lec.words.length < 10) fail(at, 'only ' + lec.words.length + ' words');
    const seen = new Set(); lec.lines.forEach(S => { if (seen.has(S.ar)) fail(at, 'the same Arabic twice: ' + S.ar); seen.add(S.ar); if (seen.has(S.fg)) fail(at, 'the same sentence twice: ' + S.fg); seen.add(S.fg); });
    if (lec.key.length < 4) fail(at, 'fewer than four points'); if (lec.do.length < 2) fail(at, 'fewer than two tasks'); if (lec.goal.length < 2) fail(at, 'fewer than two goals');
    const v = lec.ids.flatMap(id => { const t = lessons[id]; if (!t) { fail(at, 'no lesson ' + id); return []; } return t.v; }).filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i);
    /* what he says aloud before he leaves the room */
    const aloud = lec.lines.filter(S => S.w.length > 2).slice(0, 5).map(S => [S.fg, S.ar]);
    C.lec.push({ t: lec.t, goal: lec.goal, v, key: lec.key, do: lec.do, s: [...lec.slides, { k: 'drill', t: 'اسمع وكرّر', x: aloud, p: 'اسمع الجملة، وقفها، وقولها بصوت عالي قبل اللي بعدها.' }] });
    const E = lec.essay; if (!E) { fail(at, 'nothing to write'); return; }
    let sum = E.r.reduce((a, x) => a + x[1], 0); const rub = sum === 3 ? [...E.r, ...base] : E.r; sum = rub.reduce((a, x) => a + x[1], 0); if (sum !== 5) fail(E.at, 'the marks add up to ' + sum); if (!E.model.length || !E.text.length) fail(E.at, 'no text or model answer');
    E.q = { k: 'essay', t: text(E.text.join('\n'), E.at), model: (AR.test(E.model[0]) ? text(E.model.join('\n'), E.at) : E.model.map(x => note(x, E.at)).join('\n')), r: rub };
    if (!DUE.includes(lec.n)) put(E.q, 'x', lec.n);
  });

  /* ---- assignments: the sentences come back in another form, and a piece of writing closes each one ---- */
  DUE.forEach((after, k) => {
    const from = k ? DUE[k - 1] + 1 : 1, mine = L.slice(from - 1, after), E = mine[mine.length - 1] && mine[mine.length - 1].essay; if (!E || !E.q) return; if (!E.t) fail(E.at, 'an assignment needs a title');
    C.hw.push({ after, t: text(E.t, E.at), p: `جمل من ${from === after ? `المحاضرة ${after}` : mine.length === 2 ? `المحاضرتين ${from} و${after}` : `المحاضرات من ${from} لـ${after}`}، وبعدها قطعة تكتبها إنت.`, q: [] });
    const per = mine.length > 2 ? 2 : mine.length === 1 ? 5 : 3, next = { fill: 'write', write: 'order', order: 'write', listen: 'write' };
    mine.forEach(lec => { const kinds = {}, pool = mix(lec.lines, dice(C.id + 'h' + lec.n)); let got = 0; for (const strict of [true, false]) for (const S of pool) { if (got >= per || S.done) continue; let to = next[lec.role.get(S)] || 'write'; if (to === 'order' && !S.order) to = S.a ? 'fill' : 'write'; if (to === 'write' && kinds.write && S.a && lec.role.get(S) !== 'fill') to = 'fill'; if (strict && kinds[to]) continue; kinds[to] = 1; S.done = true; got++; put({ ...make[to](S, lec.lines), e: S.why || `‹${S.fg}› = ${S.ar}` }, 'h'); } });
    put(E.q, 'h');
  });
  if (L.length !== 14) fail(name, L.length + ' lectures');
  const { lec: lecs, q, hw, ...meta } = C; return { ...meta, lec: lecs, q, hw };
};
