/* Turns the course texts in this folder into track-city/uni/c/*.json.
   Every printed output, every step of a walk-through and every query result comes from really running the code
   with the same Python and SQLite that the page uses, and every model solution must pass its own tests.
   Run: node uni-courses/build.mjs [course …]   (no arguments: all of them) */
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
import { HELPER, LOCK, zip } from '../track-city/uni/rt/helper.js';
const HERE = path.dirname(fileURLToPath(import.meta.url)), CITY = path.join(HERE, '../track-city/'), RT = path.join(CITY, 'uni/rt/'), require = createRequire(import.meta.url);

/* ---- the two engines ---- */
const { loadPyodide } = await import(path.join(RT, 'pyodide.mjs'));
const lib = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'uni-')), 'stdlib.zip'); fs.writeFileSync(lib, Buffer.from(await zip(JSON.parse(fs.readFileSync(RT + 'stdlib.json', 'utf8'))).arrayBuffer()));
const py = await loadPyodide({ indexURL: RT, stdLibURL: lib, lockFileContents: LOCK }); py.runPython(HELPER);
const call = py.globals.get('call'), P = (name, ...args) => JSON.parse(call(name, JSON.stringify(args)));
fs.rmSync(path.dirname(lib), { recursive: true });
const SQL = await require(RT + 'sql-wasm.js')({ locateFile: f => RT + f });
const Q = (make, sql) => { const db = new SQL.Database(); try { db.run(make); const r = db.exec(sql).pop(); return r ? { cols: r.columns, rows: r.values } : { cols: [], rows: [] }; } finally { db.close(); } };

/* ---- lessons already checked for the rest of the city: [id, title, seconds, channel, language] ---- */
const LISTS = {}; for (const f of ['data/videos.json', 'problems/videos.json']) for (const p of JSON.parse(fs.readFileSync(CITY + f, 'utf8'))) LISTS[p[0]] = p;

let bad = 0; const fail = (where, what) => { bad++; console.error('✗', where, '—', what); };
const kv = l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }, un = s => s.replace(/\\n/g, '\n');
const split = (s, by) => s.split(by).map(x => x.trim()).filter(Boolean);

/* text -> blocks: [{at:'lec', head:'…', lines:[…], code:{name: '…'}}] */
const blocks = (src, file) => {
  const out = []; let b = null, code = null;
  src.split('\n').forEach((line, n) => {
    if (code) { if (/^```\s*$/.test(line)) { b.code[code.name] = code.rows.join('\n'); b.order.push(code.name); code = null; } else code.rows.push(line); return; }
    const f = /^```(\w*)/.exec(line); if (f) { code = { name: f[1] || 'py', rows: [] }; return; }
    const m = /^@(\w+)\s*(.*)$/.exec(line); if (m) { b = { at: m[1], head: m[2].trim(), lines: [], code: {}, order: [], n: n + 1, file }; out.push(b); return; }
    if (b && line.trim()) b.lines.push(line.trimEnd());
  });
  return out;
};

const question = (b, C) => {
  const [k, ...flags] = b.head.split(/\s+/), at = `${b.file}:${b.n} ${k}`, q = { k }, text = [], opts = [], right = [];
  for (const l of b.lines) {
    if (/^\* /.test(l)) { right.push(opts.length); opts.push(l.slice(2)); } else if (/^- /.test(l)) opts.push(l.slice(2));
    else if (/^> /.test(l)) q.e = q.e ? q.e + '\n' + l.slice(2) : l.slice(2);
    else if (/^= /.test(l)) (q.a ||= []).push(split(l.slice(2), ' | '));
    else if (/^~ /.test(l)) (q.p ||= []).push(split(l.slice(2), ' = '));
    else if (/^(t|io): /.test(l)) { const io = l[0] === 'i', [a, z] = l.replace(/^\w+: /, '').split(io ? ' -> ' : ' => '); if (z === undefined) fail(at, 'test without an answer: ' + l); (q.x ||= []).push(io ? ['io', un(a === '∅' ? '' : a), un(z)] : ['f', a, z]); }
    else if (/^r: /.test(l)) { const [t, m] = split(l.slice(3), ' | '); (q.r ||= []).push([t, +m]); }
    else if (/^model: /.test(l)) q.model = l.slice(7); else if (q.model && !q.r && !/^[a-z]+: /.test(l)) q.model += '\n' + l;
    else if (/^fix: /.test(l)) q.fix = b.lines.find(x => x === l).slice(5); else if (/^hint: /.test(l)) q.h = l.slice(6);
    else text.push(l.trim());
  }
  q.t = text.join('\n'); const code = b.code.py ?? b.code.sql ?? b.code.txt; if (code !== undefined) q.c = code; if (b.code.sql !== undefined) q.g = 'sql'; if (b.code.txt !== undefined) q.g = 'txt';
  if (!q.t) fail(at, 'no text');
  if (k === 'mcq' || k === 'multi') {
    q.o = opts; q.a = k === 'mcq' ? right[0] : right;
    if (k === 'mcq' ? right.length !== 1 : right.length < 2) fail(at, 'right answers: ' + right.length); if (opts.length < 3) fail(at, 'only ' + opts.length + ' options'); if (new Set(opts).size !== opts.length) fail(at, 'two equal options');
    if (flags.includes('run')) { const o = q.g === 'sql' ? Q(C.make, code).rows.map(r => r.join(' ')).join('\n') : (r => r.err ? r.err.type : r.out.trimEnd())(P('run', code)); if (opts[right[0]].replace(/`/g, '') !== o.replace(/\n/g, ' ⏎ ')) fail(at, `right option ${opts[right[0]]} but it gives ${JSON.stringify(o)}`); }
  } else if (k === 'tf') {
    const [v, ...fix] = q.a[0]; if (!/^(صح|غلط)$/.test(v)) fail(at, 'answer ' + v); q.a = v === 'صح'; if (!q.a) { q.fix = fix; if (!fix.length) fail(at, 'false without a correction'); if (!/__.+__/.test(q.t)) fail(at, 'nothing underlined'); } else if (!/__.+__/.test(q.t)) fail(at, 'nothing underlined');
  } else if (k === 'fill') { const n = (q.t + (q.c || '')).split('___').length - 1; if (!q.a || q.a.length !== n) fail(at, `${n} blanks, ${(q.a || []).length} answers`); if (q.c && !q.g && q.a) { let i = 0; const whole = q.c.replace(/___/g, () => q.a[i++][0]), r = P('run', whole, flags.includes('in') ? '5' : ''); if (r.err && !flags.includes('free')) fail(at, 'filled code fails: ' + r.err.type + ' ' + r.err.msg); q.run = r.out.trimEnd(); if (!flags.includes('show')) delete q.run; } }
  else if (k === 'out') { const r = q.g ? null : P('run', code); if (r && r.err && !flags.includes('err')) fail(at, 'the code fails: ' + r.err.type + ' ' + r.err.msg); q.a = q.g ? Q(C.make, code).rows.map(x => x.map(v => v === null ? 'NULL' : v).join(' ')).join('\n') : r.err ? r.err.type : r.out.trimEnd(); if (!q.a) fail(at, 'prints nothing'); }
  else if (k === 'bug') {
    const line = +q.a[0][0], rows = q.c.split('\n'); q.a = line; if (!q.fix || !rows[line - 1]) fail(at, 'no fix or line'); const good = rows.slice(); good[line - 1] = rows[line - 1].match(/^\s*/)[0] + q.fix.trim();
    const one = q.g ? (() => { try { return { out: JSON.stringify(Q(C.make, q.c).rows) }; } catch (e) { return { err: { type: 'SQL', msg: e.message } }; } })() : P('run', q.c), two = q.g ? (() => { try { return { out: JSON.stringify(Q(C.make, good.join('\n')).rows) }; } catch (e) { return { err: { type: 'SQL', msg: e.message } }; } })() : P('run', good.join('\n'));
    if (two.err) fail(at, 'the corrected code fails: ' + two.err.type + ' ' + two.err.msg); if (!one.err && one.out === two.out) fail(at, 'the "bug" changes nothing'); q.w = one.err ? (q.g ? one.err.msg : `${one.err.type}: ${one.err.msg}`) : ''; if (!q.g) { q.out = two.out.trimEnd(); if (!one.err) q.was = one.out.trimEnd(); }
  } else if (k === 'order') { const rows = q.c.split('\n').filter(x => x.trim()); if (rows.length < 3) fail(at, 'too few lines'); if (new Set(rows).size !== rows.length) fail(at, 'two equal lines'); if (q.g === 'sql') Q(C.make, q.c); else if (!q.g) { const r = P('run', q.c); if (r.err) fail(at, r.err.type + ' ' + r.err.msg); q.out = r.out.trimEnd(); } }
  else if (k === 'code') {
    q.s = b.code.start || ''; q.sol = b.code.sol; if (!q.sol || !q.x) { fail(at, 'no solution or tests'); return q; }
    P('check', q.sol, q.x).forEach((r, i) => { if (!r.ok) fail(at, `solution fails test ${i + 1}: ${JSON.stringify(q.x[i])} got ${r.got} ${r.err ? r.err.type + ' ' + r.err.msg : ''}`); });
    if (P('check', q.s, q.x).every(r => r.ok)) fail(at, 'the starter already passes');
  } else if (k === 'sql') { q.s = b.code.start || ''; q.sol = b.code.sol; try { const r = Q(C.make, q.sol); q.a = r; if (!r.rows.length) fail(at, 'empty result'); } catch (e) { fail(at, e.message); } if (flags.includes('ord')) q.ord = 1; }
  else if (k === 'essay') { if (!q.model || !q.r) fail(at, 'no model answer or rubric'); }
  else if (k === 'match') { if (!q.p || q.p.length < 3 || q.p.some(x => x.length !== 2)) fail(at, 'pairs'); }
  else fail(at, 'unknown kind');
  if (!q.e && !['essay', 'code', 'sql'].includes(k)) fail(at, 'no explanation');
  return q;
};

const slide = (b, C) => {
  const [k, title] = split(b.head, ' | '), at = `${b.file}:${b.n} ${k}`, s = { k, t: title || '' }, text = [], code = b.code.py ?? b.code.sql;
  if (b.code.sql !== undefined) s.g = 'sql'; if (code !== undefined) s.c = code;
  if (k === 'ask') { const q = question({ ...b, head: 'mcq' }, C); return { ...q, k: 'ask', q: q.t, t: title || '' }; }
  for (const l of b.lines) {
    const [a, v] = kv(l);
    if (/^n$/.test(a)) { const [i, t] = split(v, ' | '); (s.n ||= []).push([+i, t]); } else if (/^- /.test(l)) (s.i ||= []).push(l.slice(2));
    else if (a === 'ptr') { const [arr, vars] = split(v, ' | '); s.ptr = [arr, vars.split(/\s+/)]; } else if (a === 'in') s.in = un(v); else if (a === 'a' || a === 'b') s[a] = split(v, ' | ');
    else if (a === 'flow') s.f = split(v, ' -> '); else if (a === 'box') (s.b ||= []).push(split(v, ' = ')); else if (a === 'cells') s.cells = v; else if (a === 'hi') s.hi = v.split('-').map(Number);
    else if (a === 'bar') { const [n, x, t] = split(v, ' | '); (s.bars ||= []).push([n, +x, t || '']); } else if (a === 'big') s.big = v; else if (a === 'fix') s.fix = un(v); else if (a === 'mark') s.mark = v;
    else if (a === 'step') { const [t, sql] = split(v, ' :: '); (s.st ||= []).push([t, sql]); } else text.push(l.trim());
  }
  if (text.length) s.p = text.join('\n'); if (!s.t) fail(at, 'no title');
  if (k === 'code' || k === 'err') { if (s.g) { try { s.r = Q(C.make, s.c); } catch (e) { if (k === 'code') fail(at, e.message); s.w = e.message; } } else { const r = P('run', s.c, s.in || ''); s.o = r.out.trimEnd(); if (r.err) { if (k === 'code') fail(at, r.err.type + ' ' + r.err.msg); s.w = r.err; } else if (k === 'err' && !b.lines.some(l => /^quiet/.test(l))) fail(at, 'no error happens'); } if (k === 'err') { if (!s.fix) fail(at, 'no fix'); s.p = (s.p || '').replace(/^quiet\n?/m, ''); if (!s.g) { const r = P('run', s.fix, s.in || ''); if (r.err) fail(at, 'the fix fails: ' + r.err.msg); s.fo = r.out.trimEnd(); } } }
  if (k === 'trace') { const r = P('walk', s.c, s.in || ''); if (r.err) fail(at, r.err.type + ' ' + r.err.msg); if (r.steps.length > 60) fail(at, r.steps.length + ' steps'); s.x = r.steps.map(x => [x.l, x.v, x.o, ...(x.r !== undefined ? [x.r] : [])]); }
  if (k === 'table') { if (!s.g) fail(at, 'no query'); else s.r = Q(C.make, s.c); }
  if (k === 'steps') { s.st = s.st.map(([t, sql]) => { try { const r = Q(C.make, sql); return [t, sql, r]; } catch (e) { fail(at, e.message + ' in ' + sql); return [t, sql, { cols: [], rows: [] }]; } }); }
  if (!['say', 'code', 'err', 'trace', 'list', 'vs', 'flow', 'boxes', 'table', 'steps', 'cells', 'bars'].includes(k)) fail(at, 'unknown slide');
  if (k === 'vs' && !(s.a && s.b)) fail(at, 'two sides'); if (k === 'list' && !s.i) fail(at, 'no points'); if (k === 'flow' && !s.f) fail(at, 'no flow'); if (k === 'boxes' && !s.b) fail(at, 'no boxes');
  return s;
};

const build = file => {
  const B = blocks(fs.readFileSync(path.join(HERE, file), 'utf8'), file), C = { lec: [], q: [], hw: [] }; let L = null, H = null, used = {};
  for (const b of B) {
    if (b.at === 'course') { C.id = b.head; for (const l of b.lines) { const [k, v] = kv(l); C[k] = v; } if (b.code.make) C.make = b.code.make; }
    else if (b.at === 'lec') { H = null; L = { t: b.head, goal: [], v: [], key: [], do: [], s: [] }; C.lec.push(L); for (const l of b.lines) { const [k, v] = kv(l); if (k === 'goal') L.goal = split(v, ' ; '); else if (k === 'key') L.key.push(v); else if (k === 'do') L.do.push(v); else if (k === 'vid') { const [id, ...ns] = v.split(/\s+/), p = LISTS[C[id] || id]; if (!p) { fail(`${file}:${b.n}`, 'no list ' + id); continue; } ns.forEach(n => { const x = p[5][n - 1]; if (!x) fail(`${file}:${b.n}`, `lesson ${n} of ${id}`); else L.v.push([x[0], x[1], x[2], p[2], p[3]]); }); } else fail(`${file}:${b.n}`, 'unknown line ' + l); } }
    else if (b.at === 's') L.s.push(slide(b, C));
    else if (b.at === 'hw') { const [after, title] = split(b.head, ' | '); H = { after: +after, t: title, p: b.lines.join('\n'), q: [] }; C.hw.push(H); }
    else if (b.at === 'q') { const q = question(b, C), n = C.lec.length, box = H ? 'h' : b.head.split(/\s+/).includes('x') ? 'x' : 'q', id = `${H ? 'h' + C.hw.length : 'l' + n}${box === 'x' ? 'x' : ''}`; used[id] = (used[id] || 0) + 1; q.i = `${id}-${used[id]}`; if (H) H.q.push(q); else { q.l = n; q.b = box; C.q.push(q); } }
    else fail(`${file}:${b.n}`, 'unknown block ' + b.at);
  }
  return C;
};
const write = C => {
  const { lec, q, hw, ...meta } = C, row = a => a.map(x => JSON.stringify(x)).join(',\n');
  fs.writeFileSync(`${CITY}uni/c/${C.id}.json`, `{"meta":${JSON.stringify(meta)},\n"lec":[\n${row(lec)}\n],\n"q":[\n${row(q)}\n],\n"hw":[\n${row(hw)}\n]}\n`);
  const kinds = {}; q.forEach(x => { const k = x.b + ':' + x.k; kinds[k] = (kinds[k] || 0) + 1; });
  console.log(C.id, lec.length, 'lectures,', lec.reduce((a, l) => a + l.s.length, 0), 'slides,', q.length, 'questions,', hw.length, 'assignments,', Math.round(fs.statSync(`${CITY}uni/c/${C.id}.json`).size / 1024), 'KB', JSON.stringify(kinds));
  lec.forEach((l, i) => { const n = q.filter(x => x.l === i + 1 && x.b === 'q').length, m = q.filter(x => x.l === i + 1 && x.b === 'x').length, min = Math.round(l.v.reduce((a, v) => a + v[2], 0) / 60); console.log(`  ${i + 1}. ${l.t} — ${l.s.length} slides, ${n} quiz, ${m} exam, ${min} min of video${l.key.length < 4 ? ' KEYS?' : ''}${l.do.length < 2 ? ' DO?' : ''}`); });
};
const want = process.argv.slice(2), files = fs.readdirSync(HERE).filter(f => f.endsWith('.txt') && (!want.length || want.includes(f.slice(0, -4))));
for (const f of files) write(build(f));
if (bad) { console.error(bad + ' problems'); process.exit(1); }
