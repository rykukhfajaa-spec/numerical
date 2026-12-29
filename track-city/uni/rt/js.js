/* The JavaScript side of the lab: runs a student's code, checks it with tests, or walks through it line by line.
   The page's worker, the live pages and the course builder all use this same file, so a printed answer is always what JavaScript really prints. */
import { parse } from './acorn.mjs';

const Async = Object.getPrototypeOf(async function () {}).constructor;
class Stop extends Error { constructor(why) { super(why); this.name = why; } }

/* a value the way the browser's console writes it. It stands on its own, because the live pages carry a copy of its text */
export const show = function show(v, deep = 0, seen = []) {
  const q = s => s.includes("'") && !s.includes('"') ? `"${s}"` : `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`, key = k => /^[A-Za-z_$][\w$]*$/.test(k) ? k : q(k), t = typeof v;
  if (t === 'string') return q(v); if (t === 'bigint') return v + 'n'; if (t === 'number') return Object.is(v, -0) ? '-0' : String(v);
  if (t === 'function') return /^class\b/.test(Function.prototype.toString.call(v)) ? `class ${v.name}` : `ƒ ${v.name}()`; if (v === null || t !== 'object') return String(v);
  if (seen.includes(v)) return '[Circular]'; if (v instanceof Error) return `${v.name}: ${v.message}`; if (v instanceof RegExp) return String(v); if (v instanceof Date) return isNaN(v) ? 'Invalid Date' : v.toISOString(); if (v instanceof Promise) return 'Promise {<pending>}';
  if (v.nodeType === 1) return `<${v.localName}${v.id ? ` id="${v.id}"` : ''}${v.getAttribute('class') ? ` class="${v.getAttribute('class')}"` : ''}>`;
  const more = [...seen, v], go = x => show(x, deep + 1, more), cut = (a, n = 100) => a.length > n ? [...a.slice(0, n), '…'] : a, name = v.constructor && v.constructor !== Object ? v.constructor.name + ' ' : '';
  if (Array.isArray(v)) return deep > 3 ? `Array(${v.length})` : `[${cut(Array.from(v, (x, i) => i in v ? go(x) : 'empty')).join(', ')}]`;
  if (v instanceof Map) return `Map(${v.size}) {${cut([...v].map(([a, b]) => `${go(a)} => ${go(b)}`)).join(', ')}}`; if (v instanceof Set) return `Set(${v.size}) {${cut([...v].map(go)).join(', ')}}`;
  if (deep > 3) return `${name}{…}`; return `${name}{${cut(Object.keys(v).map(k => { const d = Object.getOwnPropertyDescriptor(v, k); return `${key(k)}: ${d && d.get ? '(...)' : go(v[k])}`; })).join(', ')}}`;
};

/* ---- his code with a mark in front of every line. mode 'run' remembers the line, 'walk' records the memory too, 'page' also stops a loop that never ends ---- */
const names = p => !p ? [] : p.type === 'Identifier' ? [p.name] : p.type === 'ObjectPattern' ? p.properties.flatMap(x => names(x.type === 'RestElement' ? x.argument : x.value)) : p.type === 'ArrayPattern' ? p.elements.flatMap(names) : p.type === 'AssignmentPattern' ? names(p.left) : p.type === 'RestElement' ? names(p.argument) : [];
const FN = /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/, LOOP = /^(For|While|DoWhile|ForOf|ForIn)Statement$/;
const kids = n => Object.keys(n).flatMap(k => k === 'loc' ? [] : Array.isArray(n[k]) ? n[k] : [n[k]]).filter(x => x && typeof x.type === 'string');
/* names declared with var anywhere in a function, and the ones a block declares itself */
const vars = n => n.type === 'VariableDeclaration' && n.kind === 'var' ? [...n.declarations.flatMap(d => names(d.id)), ...kids(n).flatMap(vars)] : FN.test(n.type) ? [] : kids(n).flatMap(vars);
const own = body => body.flatMap(s => s.type === 'VariableDeclaration' && s.kind !== 'var' ? s.declarations.flatMap(d => names(d.id)) : /^(Function|Class)Declaration$/.test(s.type) ? [s.id.name] : []);

export const weave = (src, mode) => {
  const tree = parse(src, { ecmaVersion: 2024, sourceType: 'script', allowAwaitOutsideFunction: mode !== 'page', locations: true, preserveParens: true }), ins = [], walk = mode === 'walk', page = mode === 'page';
  let n = 0; const open = (at, t) => ins.push([at, 1, ++n, t]), shut = (at, t) => ins.push([at, 0, -++n, t]), at = x => x.loc.start.line, look = V => `()=>[${[...V].filter(x => !x.startsWith('__')).map(x => `[${JSON.stringify(x)},()=>${x}]`)}]`;
  /* the mark: in a function it goes in a name of its own, so a line is never mixed up with the line of another call */
  const note = (l, C) => walk ? `__n=${l};__s(__f,${l},${look(C.V)});` : C.top && page ? `__l.n=${l};` : `__n=${l};`;
  const inside = (e, l, C) => { if (!walk) return; open(e.start, `(__s(__f,${l},${look(C.V)}),(`); shut(e.end, '))'); };
  const list = (body, C) => { const V = new Set([...C.V, ...own(body)]), D = { ...C, V }; body.forEach(s => state(s, D)); };
  const state = (s, C) => {
    const l = at(s); if (s.type === 'FunctionDeclaration' || s.directive || s.type === 'EmptyStatement') { visit(s, C); return; } if (s.type === 'BlockStatement') { visit(s, C); return; }
    const own1 = walk && ((s.type === 'ForStatement' && s.test) || /^(Do)?WhileStatement$/.test(s.type)); open(s.start, own1 ? `__n=${l};` : note(l, C)); visit(s, C);
  };
  /* the body of an if or a loop gets its braces when it has none */
  const arm = (s, C, first = '') => { if (!s) return; if (s.type === 'BlockStatement') { if (first) open(s.start + 1, first); visit(s, C); } else { open(s.start, '{' + first); shut(s.end, '}'); state(s, C); } };
  const visit = (x, C, name) => {
    const l = at(x);
    if (FN.test(x.type)) {
      const what = x.id ? x.id.name : name || 'callback', P = x.params.flatMap(names), block = x.body.type === 'BlockStatement', B = block ? x.body.body : [], V = new Set([...P, ...(block ? vars(x.body) : [])]), D = { V, top: false }; x.params.forEach(p => visit(p, C));
      const head = walk ? `const __f=__in(${JSON.stringify(what)});let __n=${l};try{` : `let __n=${l};try{`, tail = `}catch(__x){__e(__x,__n);throw __x}${walk ? 'finally{__out(__f)}' : ''}`;
      if (block && x.body.end - x.body.start === 2) open(x.body.start + 1, head + tail);
      else if (block) { let k = 0; while (B[k] && B[k].directive) k++; open(k ? B[k - 1].end : x.body.start + 1, head); shut(x.body.end - 1, tail); list(B, D); }
      else { open(x.body.start, `{${head}${walk ? `__s(__f,${at(x.body)},${look(V)});return __r(__f,${at(x.body)},(` : 'return ('}`); shut(x.body.end, `${walk ? '),' + look(V) : ''})${tail}}`); visit(x.body, D); } return;
    }
    if (x.type === 'BlockStatement' || x.type === 'StaticBlock') { list(x.body, C); return; }
    if (x.type === 'IfStatement') { visit(x.test, C); arm(x.consequent, C); arm(x.alternate, C); return; }
    if (LOOP.test(x.type)) {
      const h = x.init || x.left, V = new Set([...C.V, ...(h && h.type === 'VariableDeclaration' ? h.declarations.flatMap(d => names(d.id)) : [])]), D = { ...C, V }, g = page ? '__g();' : ''; [x.init, x.left, x.right, x.update].forEach(k => k && visit(k, D));
      if (x.test) { inside(x.test, at(x.test), D); visit(x.test, D); } arm(x.body, D, /^For(Of|In)/.test(x.type) && walk ? `__s(__f,${l},${look(V)});` : g); return;
    }
    if (x.type === 'SwitchCase') { if (x.test) visit(x.test, C); list(x.consequent, C); return; } if (x.type === 'CatchClause') { arm(x.body, { ...C, V: new Set([...C.V, ...names(x.param)]) }); return; }
    if (x.type === 'ReturnStatement' && x.argument && walk) { open(x.argument.start, `__r(__f,${l},(`); shut(x.argument.end, `),${look(C.V)})`); visit(x.argument, C); return; }
    if (x.type === 'LabeledStatement') { visit(x.body, C); return; } if (x.type === 'VariableDeclarator') { if (x.init) visit(x.init, C, x.id.name); return; }
    if (x.type === 'Property' || x.type === 'MethodDefinition' || x.type === 'PropertyDefinition') { if (x.computed) visit(x.key, C); if (x.value) visit(x.value, C, x.key.name || String(x.key.value || '')); return; }
    if (x.type === 'AssignmentExpression') { visit(x.left, C); visit(x.right, C, x.left.name || (x.left.property && x.left.property.name)); return; } kids(x).forEach(k => visit(k, C));
  };
  const V = new Set([...vars(tree)]); if (walk) open(0, `__f.all=${look(new Set([...V, ...own(tree.body)]))};`); list(tree.body, { V, top: true });
  ins.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]); let out = '', from = 0; ins.forEach(([p, , , t]) => { out += src.slice(from, p) + t; from = p; }); return out + src.slice(from);
};
/* the line where the parser stopped, with the words this browser itself uses for the mistake */
export const broken = (e, src) => { let msg = e.message.replace(/\s*\(\d+:\d+\)$/, ''); try { new Async(src); } catch (x) { if (x instanceof SyntaxError) msg = x.message; } return { type: 'SyntaxError', msg, line: e.loc ? Math.min(e.loc.line, src.split('\n').length) : null, js: 1 }; };

/* ---- a clock of its own: a wait of two seconds is over at once, and everything still happens in the right order ---- */
export const clock = () => {
  let now = 0, id = 0, turn = 0; const T = new Map(), put = (f, ms, a, every) => { const w = Math.max(every ? 1 : 0, +ms || 0); T.set(++id, { f, a, at: now + w, turn: ++turn, every: every ? w : 0 }); return id; };
  return { set: (f, ms, ...a) => put(f, ms, a), every: (f, ms, ...a) => put(f, ms, a, true), clear: i => { T.delete(i); }, get now() { return now; }, get left() { return T.size; },
    next(until = Infinity) { let k = null, b = null; for (const [i, t] of T) if (!b || t.at < b.at || (t.at === b.at && t.turn < b.turn)) { k = i; b = t; } if (!b || b.at > until) return false; now = b.at; if (b.every) { b.at += b.every; b.turn = ++turn; } else T.delete(k); if (typeof b.f === 'function') b.f(...b.a); return true; } };
};
const breathe = () => new Promise(r => setTimeout(r, 0));

/* ---- the world his program runs in: a console that is read afterwards, the clock, a store, and the course's own small server ---- */
export const shelf = (had, told = () => {}) => { const M = new Map(Object.entries(had || {})), tell = () => told(Object.fromEntries(M)); return { getItem: k => M.has(String(k)) ? M.get(String(k)) : null, setItem: (k, v) => { M.set(String(k), String(v)); tell(); }, removeItem: k => { M.delete(String(k)); tell(); }, clear: () => { M.clear(); tell(); }, key: i => [...M.keys()][i] ?? null, get length() { return M.size; } }; };
/* `api` maps an address to what it answers: any JSON, or {status, body} */
export const server = (api, wait) => (url, opt = {}) => new Promise((done, no) => wait(() => {
  const m = String(opt.method || 'GET').toUpperCase(), u = String(url && url.url || url).replace(/^https?:\/\/[^/]+/, ''), [path, ask = ''] = u.split('?'), key = Object.keys(api || {}).find(k => k === `${m} ${u}`) ?? Object.keys(api || {}).find(k => k === `${m} ${path}`) ?? (m === 'GET' ? Object.keys(api || {}).find(k => k === u || k === path) : undefined);
  if (/^https?:/.test(url) && !/^https?:\/\/(api\.)?[\w-]+\.(test|example)\b/.test(url)) { no(new TypeError('Failed to fetch')); return; } const hit = key === undefined ? { status: 404, body: { error: 'not found' } } : api[key], full = hit && typeof hit === 'object' && 'status' in hit && 'body' in hit ? hit : { status: m === 'POST' ? 201 : 200, body: hit };
  if (full.status === 0) { no(new TypeError('Failed to fetch')); return; } let body = full.body === '$sent' ? { id: 101, ...JSON.parse(opt.body || '{}') } : full.body; if (Array.isArray(body) && ask) { const Q = [...new URLSearchParams(ask)]; body = body.filter(x => Q.every(([a, b]) => !(a in Object(x)) || String(x[a]) === b)); }
  done(new Response(full.status === 204 ? null : JSON.stringify(body), { status: full.status, headers: { 'content-type': 'application/json' } }));
}, 300));

const world = ({ feed = '', api = {}, echo = true } = {}) => {
  const W = { text: '', lines: new WeakMap(), last: null, err: null }, C = clock(), rows = feed ? feed.split('\n') : []; let at = 0, deep = 0;
  const put = s => { W.text += s + '\n'; if (W.text.length > 20000) throw new Stop('TooMuch'); }, log = (...a) => put('  '.repeat(deep) + a.map(x => typeof x === 'string' ? x : show(x)).join(' ').replace(/\n/g, '\n' + '  '.repeat(deep)));
  const K = { log, info: log, warn: log, error: log, debug: log, assert: (ok, ...a) => { if (!ok) log('Assertion failed:', ...a); }, group: (...a) => { if (a.length) log(...a); deep++; }, groupEnd: () => { deep = Math.max(0, deep - 1); }, clear: () => { W.text = ''; }, time() {}, timeEnd() {}, count: (() => { const N = {}; return (k = 'default') => log(`${k}: ${N[k] = (N[k] || 0) + 1}`); })(), dir: log,
    table: a => { const R = Object.entries(a), H = [...new Set(R.flatMap(([, r]) => r && typeof r === 'object' ? Object.keys(r) : ['Value']))], rows = [['(index)', ...H], ...R.map(([i, r]) => [i, ...H.map(k => { const v = r && typeof r === 'object' ? r[k] : r; return v === undefined ? '' : typeof v === 'string' ? v : show(v); })])], w = rows[0].map((_, j) => Math.max(...rows.map(r => r[j].length))); rows.forEach(r => put(r.map((x, j) => x.padEnd(w[j])).join('  ').trimEnd())); } };
  const line = e => e !== null && typeof e === 'object' ? W.lines.get(e) : W.last && W.last[0] === e ? W.last[1] : undefined, fail = e => { if (!W.err) W.err = e instanceof Stop ? { type: e.name, msg: '', line: null, js: 1 } : { type: e instanceof Error ? e.name : 'Uncaught', msg: e instanceof Error ? e.message : show(e), line: line(e) ?? null, js: 1 }; };
  const G = { console: K, setTimeout: C.set, setInterval: C.every, clearTimeout: C.clear, clearInterval: C.clear, requestAnimationFrame: f => C.set(() => f(C.now), 16), cancelAnimationFrame: C.clear, fetch: server(api, C.set), localStorage: shelf(), sessionStorage: shelf(),
    prompt: (m = '') => { const s = at < rows.length ? rows[at++] : null; if (echo) put(m + (s ?? '')); return s; }, alert: x => put(String(x)), confirm: () => true, structuredClone: globalThis.structuredClone, __e: (e, n) => { if (e !== null && typeof e === 'object') { if (!W.lines.has(e)) W.lines.set(e, n); } else if (!W.last || W.last[0] !== e) W.last = [e, n]; } };
  return { W, C, G, fail };
};
/* a promise that failed and that nobody caught: told to whichever program is running */
let now = null; const lost = e => { if (now) now.fail(e); };
if (typeof process !== 'undefined' && process.on) process.on('unhandledRejection', e => { if (!now) throw e; lost(e); }); else if (typeof addEventListener === 'function' && typeof window === 'undefined') addEventListener('unhandledrejection', e => { e.preventDefault(); lost(e.reason); });

const start = async (src, U, more = {}, tail = '', mode = 'run') => {
  let code; try { code = weave(src, mode); } catch (e) { if (!e.loc) throw e; U.W.err = broken(e, src); return null; } const G = { ...U.G, ...more }; now = U;
  try { const f = new Async(...Object.keys(G), `"use strict";let __n=0;${mode === 'walk' ? 'const __f=__top;' : ''}try{${code}\n;${tail}}catch(__x){__e(__x,__n);throw __x}`), p = f(...Object.values(G)); let value, over = false; p.then(v => { value = v; over = true; }, e => { U.fail(e); over = true; });
    for (let i = 0; i < 600; i++) { await breathe(); if (U.W.err) break; try { if (!U.C.next(60000)) { if (over || i > 40) break; } } catch (e) { U.fail(e); break; } if (U.C.left && U.C.now > 30000) break; } return value; } catch (e) { U.fail(e); return null; }
};
const tidy = s => s.trim().split('\n').map(r => r.trimEnd()).join('\n');
export const run = async (src, feed, api) => { const U = world({ feed, api }); await start(src, U); now = null; return { out: U.W.text, err: U.W.err }; };

export const same = (a, b) => {
  if (typeof a === 'number' && typeof b === 'number') return Object.is(a, b) || a === b || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)); if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return a === b;
  if (Array.isArray(a) !== Array.isArray(b)) return false; if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => same(x, b[i])); if (a instanceof Map || a instanceof Set || a instanceof Date) return show(a) === show(b);
  const A = Object.keys(a), B = Object.keys(b); return A.length === B.length && B.every(k => k in a && same(a[k], b[k]));
};
/* tests: ['f', 'add(2, 3)', '5'] for a value, ['io', '', output] for everything a program prints */
export const check = async (src, tests, api) => {
  const F = tests.filter(t => t[0] === 'f'), got = new Map();
  if (F.length) { const U = world({ api }), T = await start(src, U, {}, `return [${F.map(t => `async()=>{return (${t[1]}\n)}`)}]`), err = U.W.err; now = U;
    for (let i = 0; i < F.length; i++) { if (err || !T) { got.set(F[i], { ok: false, got: '', err: err || { type: 'Error', msg: '', line: null, js: 1 } }); continue; } U.W.err = null; let r = null, over = false; T[i]().then(v => { r = { v }; over = true; }, e => { U.fail(e); over = true; }); for (let k = 0; k < 600 && !over; k++) { await breathe(); try { U.C.next(1e9); } catch (e) { U.fail(e); break; } }
      if (!r) { got.set(F[i], { ok: false, got: '', err: U.W.err || { type: 'Error', msg: 'never finished', line: null, js: 1 } }); continue; } const want = new Function(`return (${F[i][2]}\n)`)(); got.set(F[i], { ok: same(r.v, want), got: show(r.v), err: null }); } now = null; }
  for (const t of tests) if (t[0] === 'io') { const U = world({ feed: t[1], api, echo: false }); await start(src, U); now = null; const out = tidy(U.W.text); got.set(t, { ok: !U.W.err && out === tidy(t[2]), got: out, err: U.W.err }); }
  return tests.map(t => got.get(t));
};

const pack = look => look().flatMap(([k, get]) => {
  let v; try { v = get(); } catch { return []; } if (typeof v === 'function') return []; if (Array.isArray(v) && v.length <= 24) return [[k, 'list', v.map(x => show(x, 2))]]; if (typeof v === 'string') return [[k, 'str', v.length > 120 ? v.slice(0, 119) + '…' : v]];
  const s = show(v); return [[k, typeof v === 'number' ? 'int' : typeof v, s.length > 120 ? s.slice(0, 119) + '…' : s]];
});
export const walk = async (src, feed, api, most = 300) => {
  const U = world({ feed, api }), steps = [], top = { name: '<module>', up: null, look: () => [] }; let cur = top;
  const chain = f => { const F = []; for (let x = f; x; x = x.up) if (!x.done) F.unshift(x); if (F[0] !== top) F.unshift(top); return F.map(x => [x.name, pack(x.look)]); };
  const add = (f, l, look, more) => { f.look = look; cur = f; if (steps.length >= most) throw new Stop('TooLong'); const s = { l, v: chain(f), o: U.W.text, ...more }; if (!steps.length || JSON.stringify(steps[steps.length - 1]) !== JSON.stringify(s)) steps.push(s); };
  await start(src, U, { __top: top, __in: name => cur = { name, up: cur, look: () => [] }, __out: f => { f.done = true; cur = f.up; }, __s: add, __r: (f, l, v, look) => { add(f, l, look, { r: v === undefined ? 'None' : show(v) }); return v; } }, '', 'walk'); now = null;
  steps.push({ l: null, v: [['<module>', pack(top.all || top.look)]], o: U.W.text }); return { steps, err: U.W.err };
};
