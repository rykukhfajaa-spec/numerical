/* Reads the text of a course that is typed (programming, data, the web …) and gives its lectures, question bank and assignments.
   Every printed output, every step of a walk-through, every query result and the size of every page come from really running the code,
   and every model solution must pass its own tests. */
import fs from 'node:fs'; import path from 'node:path';
import { HERE, CITY, P, Q, run, check, walk, snap, testPage, htmlWrong, cssWrong, shell } from './engines.mjs';

/* ---- lessons already checked for the rest of the city, and the ones only a course uses: [id, title, seconds, channel, language] ---- */
const LISTS = {}; for (const f of [CITY + 'data/videos.json', CITY + 'problems/videos.json', path.join(HERE, 'videos.json')]) if (fs.existsSync(f)) for (const p of JSON.parse(fs.readFileSync(f, 'utf8'))) LISTS[p[0]] = p;

const kv = l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }, un = s => s.replace(/\\n/g, '\n'), split = (s, by) => s.split(by).map(x => x.trim()).filter(Boolean);

/* a long query laid out clause by clause, the way it is typed in an editor. Gives the new text and where each old line went */
const WIDE = 46, CLAUSE = /^(?:SELECT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|LEFT JOIN|JOIN|UNION ALL|UNION)\b/;
const pieces = (s, at) => { const out = []; let d = 0, q = false, from = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === "'") q = !q; if (q) continue; if (c === '(') d++; else if (c === ')') d--; else if (!d && i > from) { const cut = at(s, i); if (cut >= 0) { out.push(s.slice(from, cut).trim()); from = cut; } } } out.push(s.slice(from).trim()); return out.filter(Boolean); };
const spread = (s, pad, all) => {
  const room = WIDE - pad.length; if (s.length <= room && !all) return [pad + s];
  const C = pieces(s, (t, i) => /\s/.test(t[i - 1]) && CLAUSE.test(t.slice(i)) && !(/^JOIN/.test(t.slice(i)) && /LEFT\s$/.test(t.slice(0, i))) ? i : -1); if (C.length > 1) return C.flatMap(x => spread(x, pad));
  const inner = /\((SELECT|VALUES)\b/.exec(s); if (inner) { let d = 0, q = false, z = inner.index; for (; z < s.length; z++) { if (s[z] === "'") q = !q; if (q) continue; if (s[z] === '(') d++; else if (s[z] === ')' && !--d) break; } const mid = s.slice(inner.index + 1, z), head = s.slice(0, inner.index + 1), rest = s.slice(z + 1).trim();
    const body = inner[1] === 'VALUES' ? pieces(mid.slice(6).trim(), (t, i) => t[i - 1] === ',' ? i : -1).map(x => pad + '  ' + x) : spread(mid, pad + '  '), tail = !rest ? [')'] : /^[,;]/.test(rest) ? [')' + rest] : [')', rest];
    return [pad + head + (inner[1] === 'VALUES' ? 'VALUES' : ''), ...body, pad + tail[0], ...(tail[1] ? spread(tail[1], pad) : [])]; }
  for (const cut of [(t, i) => t[i - 1] === ',' ? i : -1, (t, i) => /\s/.test(t[i - 1]) && /^(AND|OR)\b/.test(t.slice(i)) && !/BETWEEN\s+\S+\s$/.test(t.slice(0, i)) ? i : -1]) { const I = pieces(s, cut); if (I.length > 1) { const rows = [I[0]]; I.slice(1).forEach(x => { const last = rows[rows.length - 1]; if ((last + ' ' + x).length <= room - (rows.length > 1 ? 2 : 0) && !/^(AND|OR)\b/.test(x)) rows[rows.length - 1] = last + ' ' + x; else rows.push(x); }); return rows.map((x, i) => pad + (i ? '  ' : '') + x); } }
  return [pad + s];
};
const isLong = (...t) => t.some(x => x.split('\n').some(l => l.length > WIDE));

/* text -> blocks: [{at:'lec', head:'…', lines:[…], code:{name: '…'}}]. A fence is ```name, and ```+name for a file that stands beside the main one */
const blocks = (src, file) => {
  const out = []; let b = null, code = null;
  src.split('\n').forEach((line, n) => {
    if (code) { if (/^```\s*$/.test(line)) { b.code[code.name] = code.rows.join('\n'); b.order.push(code.name); code = null; } else code.rows.push(line); return; }
    const f = /^```(\+?[\w./]*)/.exec(line); if (f) { code = { name: f[1] || 'py', rows: [] }; return; }
    const m = /^@(\w+)\s*(.*)$/.exec(line); if (m) { b = { at: m[1], head: m[2].trim(), lines: [], code: {}, order: [], n: n + 1, file }; out.push(b); return; }
    if (b && line.trim()) b.lines.push(line.trimEnd());
  });
  return out;
};

/* the languages a block can be in. Some run here; the rest are only shown */
const MAIN = ['py', 'sql', 'js', 'html', 'css', 'sh', 'json', 'yaml', 'docker', 'dart', 'cpp', 'ino', 'txt'], WEB = ['html', 'css', 'js'], RUNS = ['py', 'js'];
const mainOf = b => b.order.find(n => MAIN.includes(n)), besides = b => { const w = {}; WEB.forEach(l => { if (b.code['+' + l] !== undefined) w[l] = b.code['+' + l]; }); return Object.keys(w).length ? w : null; };
/* the files that a Python program finds beside it: a fence named after the file, ```db.py. The runner gets one text with a line "# file: db.py" before each */
const filesOf = b => b.order.filter(n => /\w\.\w+$/.test(n)).map(n => [n, b.code[n]]), whole = (q, code = q.c) => code + (q.fs || []).map(([n, c]) => `\n# file: ${n}\n${c}`).join('');
/* calls to a server: the text of a call, then what the slide says about it and the line of the code that answers */
const CALL = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS) \/\S*(?: <[^>]+>)?(?: [\s\S]+)?$/;
const onPage = q => q.g === 'html' || q.g === 'css' || !!(q.w && q.w.html !== undefined), partsOf = (q, code = q.c) => ({ ...q.w, ...(code === undefined ? {} : { [q.g]: code }) });
const TOLD = /^(location|set-cookie|www-authenticate|retry-after|etag|cache-control|allow|access-control-.*|x-.*)$/i, tallOf = t => t.split('\n').length;
const sizes = v => v.split(',').map(x => x.trim().split('x').map(Number)), errText = e => `${e.type}: ${e.msg}${e.line ? ' (line ' + e.line + ')' : ''}`;

export const course = async (file, fail) => {
  const C = { lec: [], q: [], hw: [] };
  const layout = (sql, where, all) => {
    const at = [], rows = []; sql.split('\n').forEach(l => { at.push(rows.length + 1); rows.push(...spread(l.trim(), /^\s*/.exec(l)[0], all)); }); const text = rows.join('\n');
    if (text !== sql) { const go = q => { try { return JSON.stringify(Q(C.make, q)); } catch (e) { return e.message; } }; if (!sql.includes('___') && go(sql) !== go(text)) fail(where, 'the laid out query gives something else:\n' + text); } return { text, at };
  };
  /* the height a page needs at each width, unless the text gives one */
  const measure = async (parts, S, at, o = {}) => { const out = []; for (const [w, h] of S) { if (h) { out.push([w, h]); continue; } const r = await snap(parts, { w, h: 40, api: C.api, ...o }); if (r.slow) fail(at, 'the page never answers'); out.push([w, Math.max(64, Math.min(900, r.h || 0))]); } return out.length === 1 ? out[0] : out; };
  const spelled = async (parts, at) => { if (parts.html !== undefined) (await htmlWrong(parts.html)).forEach(x => fail(at, x)); if (parts.css !== undefined) (await cssWrong(parts.css)).forEach(x => fail(at, x)); };
  /* two pages, compared at a wide and a narrow width, after the clicks in `act` */
  const alike = async (a, b, act) => { for (const w of [800, 360]) { const [x, y] = [await snap(a, { w, api: C.api, act }), await snap(b, { w, api: C.api, act })]; if (x.err || x.slow || x.list !== y.list || x.log.join('\n') !== y.log.join('\n')) return { same: false, one: x, two: y }; if (w === 360) return { same: true, one: x, two: y }; } };

  const question = async b => {
    const [k, ...flags] = b.head.split(/\s+/), at = `${b.file}:${b.n} ${k}`, q = { k }, text = [], opts = [], right = [];
    for (const l of b.lines) {
      if (/^\* /.test(l)) { right.push(opts.length); opts.push(l.slice(2)); } else if (/^- /.test(l)) opts.push(l.slice(2));
      else if (/^> /.test(l)) q.e = q.e ? q.e + '\n' + l.slice(2) : l.slice(2);
      else if (/^= /.test(l)) (q.a ||= []).push(split(l.slice(2), ' | '));
      else if (/^~ /.test(l)) (q.p ||= []).push(split(l.slice(2), ' = '));
      else if (/^(t|io): /.test(l)) { const io = l[0] === 'i', [a, z] = l.replace(/^\w+: /, '').split(io ? ' -> ' : / => (?!.* => )/); if (z === undefined) fail(at, 'test without an answer: ' + l); (q.x ||= []).push(io ? ['io', un(a === '∅' ? '' : a), un(z)] : ['f', a, z]); }
      else if (/^h: /.test(l)) { const m = /^h: (.*) => (.*)$/.exec(l); if (!m || !m[1].split(' ; ').every(c => CALL.test(c.trim())) || !/^\d{3}\b/.test(m[2])) { fail(at, 'a server test is "h: GET /menu => 200 {json}": ' + l); continue; } (q.x ||= []).push(['h', m[1].trim(), m[2].trim()]); }
      else if (/^call: /.test(l)) l.slice(6).split(' ; ').forEach(c => { if (!CALL.test(c.trim())) fail(at, 'not a call: ' + c); (q.call ||= []).push(c.trim()); });
      else if (/^p(\[\d+\])?: /.test(l)) { const m = /^p(?:\[(\d+)\])?: (.*?) :: (.*) => (.*)$/.exec(l); if (!m) { fail(at, 'a page test is "p: what it means :: expression => value": ' + l); continue; } (q.x ||= []).push(['p', m[2].trim(), m[3].trim(), m[4].trim(), ...(m[1] ? [+m[1]] : [])]); }
      else if (/^r: /.test(l)) { const [t, m] = split(l.slice(3), ' | '); (q.r ||= []).push([t, +m]); }
      else if (/^model: /.test(l)) q.model = l.slice(7); else if (q.model && !q.r && !/^[a-z]+: /.test(l)) q.model += '\n' + l;
      else if (/^fix: /.test(l)) q.fix = b.lines.find(x => x === l).slice(5); else if (/^hint: /.test(l)) q.h = l.slice(6);
      else if (/^page: /.test(l)) q.pg = sizes(l.slice(6)); else if (/^look: /.test(l)) q.look = sizes(l.slice(6)); else if (/^do: /.test(l)) q.do = l.slice(4);
      else text.push(l.trim());
    }
    q.t = text.join('\n'); const name = mainOf(b), code = name && b.code[name]; if (code !== undefined) q.c = code;
    const g = name || flags.find(f => MAIN.includes(f)); if (g && (g !== 'py' || !['py', 'sql'].includes(C.lang))) q.g = g; const w = besides(b); if (w) q.w = w;
    const F = filesOf(b); if (F.length) q.fs = F;
    if (!q.t) fail(at, 'no text'); const G = q.g || 'py', page = onPage(q), runs = RUNS.includes(G) && !page, api = C.api;
    /* a question with calls: its code is a server, and what counts is what comes back. {out: status and body of every answer, err} */
    const go1 = async c => { if (!q.call) return run(G, whole(q, c), '', api); const r = await P('serve', whole(q, c), q.call); return { out: (r.res || []).map(x => `${x.s} ${x.b}`).join('\n'), err: r.err || (flags.includes('err') ? null : (r.res.find(x => x.err) || {}).err) || null, res: r.res }; };
    if (page && code !== undefined && !['bug', 'code'].includes(k) && !code.includes('___') && !flags.includes('free')) await spelled(partsOf(q), at);
    if (q.look) { const r = await snap(partsOf(q), { w: q.look[0][0], api }); if (r.err) fail(at, 'the page says ' + errText(r.err)); q.look = await measure(partsOf(q), q.look, at); if (q.pg) delete q.pg; }
    if (k === 'mcq' || k === 'multi') {
      q.o = opts; q.a = k === 'mcq' ? right[0] : right;
      if (k === 'mcq' ? right.length !== 1 : right.length < 2) fail(at, 'right answers: ' + right.length); if (opts.length < 3) fail(at, 'only ' + opts.length + ' options'); if (new Set(opts).size !== opts.length) fail(at, 'two equal options');
      if (flags.includes('run')) { const o = G === 'sql' ? Q(C.make, code).rows.map(r => r.join(' ')).join('\n') : page ? (r => r.log.join('\n'))(await snap(partsOf(q), { w: 800, api, act: q.do })) : q.call ? (r => { const x = r.res[r.res.length - 1], said = opts[right[0]].replace(/`/g, ''); return said === String(x.s) ? said : /^\d{3} /.test(said) ? `${x.s} ${x.b}` : x.b; })(await go1(code)) : (r => r.err ? r.err.type : r.out.trimEnd())(await go1(code)); if (opts[right[0]].replace(/`/g, '') !== o.replace(/\n/g, ' ⏎ ')) fail(at, `right option ${opts[right[0]]} but it gives ${JSON.stringify(o)}`); }
    } else if (k === 'tf') {
      const [v, ...fix] = q.a[0]; if (!/^(صح|غلط)$/.test(v)) fail(at, 'answer ' + v); q.a = v === 'صح'; if (!q.a) { q.fix = fix; if (!fix.length) fail(at, 'false without a correction'); if (!/__.+__/.test(q.t)) fail(at, 'nothing underlined'); } else if (!/__.+__/.test(q.t)) fail(at, 'nothing underlined');
    } else if (k === 'fill') {
      const n = (q.t + (q.c || '')).split('___').length - 1; if (!q.a || q.a.length !== n) fail(at, `${n} blanks, ${(q.a || []).length} answers`); let i = 0; const whole1 = q.c && q.a ? q.c.replace(/___/g, () => (q.a[i++] || ['?'])[0]) : '';
      if (whole1 && page) { await spelled(partsOf(q, whole1), at); const r = await snap(partsOf(q, whole1), { w: 800, api, act: q.do }); if (r.err && !flags.includes('free')) fail(at, 'filled code fails: ' + errText(r.err)); }
      else if (whole1 && runs) { const r = q.call ? await go1(whole1) : await run(G, whole(q, whole1), flags.includes('in') ? '5' : '', api); if (r.err && !flags.includes('free')) fail(at, 'filled code fails: ' + r.err.type + ' ' + r.err.msg); q.run = r.out.trimEnd(); if (!flags.includes('show')) delete q.run; }
    } else if (k === 'out') {
      const r = runs ? await go1(code) : null; if (r && r.err && !flags.includes('err')) fail(at, 'the code fails: ' + r.err.type + ' ' + r.err.msg); if (page) fail(at, 'a page prints nothing');
      q.a = r ? r.err ? r.err.type : q.call ? r.res[r.res.length - 1].b : r.out.trimEnd() : G === 'sh' ? shell('', [code])[0] : Q(C.make, code).rows.map(x => x.map(v => v === null ? 'NULL' : v).join(' ')).join('\n'); if (!q.a) fail(at, 'prints nothing');
    } else if (k === 'bug') {
      const line = +q.a[0][0], rows = q.c.split('\n'); q.a = line; if (!q.fix || !rows[line - 1]) fail(at, 'no fix or line'); const good = rows.slice(); good[line - 1] = rows[line - 1].match(/^\s*/)[0] + q.fix.trim();
      if (page) { const r = await alike(partsOf(q, good.join('\n')), partsOf(q), q.do); if (r.one.err) fail(at, 'the corrected page fails: ' + errText(r.one.err)); if (r.same) fail(at, 'the "bug" changes nothing on the page'); if (!flags.includes('free')) await spelled(partsOf(q, good.join('\n')), at); }
      else {
        const go = async c => { if (G === 'sql') { try { return { out: JSON.stringify(Q(C.make, c).rows) }; } catch (e) { return { err: { type: 'SQL', msg: e.message } }; } } return go1(c); }, one = await go(q.c), two = await go(good.join('\n'));
        if (two.err) fail(at, 'the corrected code fails: ' + two.err.type + ' ' + two.err.msg); if (!one.err && one.out === two.out) fail(at, 'the "bug" changes nothing'); q.w = one.err ? (G === 'sql' ? one.err.msg : `${one.err.type}: ${one.err.msg}`) : ''; if (G !== 'sql') { q.out = two.out.trimEnd(); if (!one.err) q.was = one.out.trimEnd(); }
      }
    } else if (k === 'order') {
      const rows = q.c.split('\n').filter(x => x.trim()); if (rows.length < 3) fail(at, 'too few lines'); if (new Set(rows).size !== rows.length) fail(at, 'two equal lines');
      if (G === 'sql') Q(C.make, q.c); else if (page) { const r = await snap(partsOf(q), { w: 800, api, act: q.do }); if (r.err) fail(at, errText(r.err)); } else if (runs) { const r = await go1(q.c); if (r.err) fail(at, r.err.type + ' ' + r.err.msg); q.out = r.out.trimEnd(); }
    } else if (k === 'code') {
      q.s = b.code.start || ''; q.sol = b.code.sol; if (!q.sol || !q.x) { fail(at, 'no solution or tests'); return q; }
      const got = async c => page ? (r => r.slow ? q.x.map(() => ({ ok: false, got: 'the page never answers' })) : r.value)(await testPage(partsOf(q, c), q.x, { api })) : check(G, whole(q, c), q.x, api), said = e => e ? ' ' + errText(e) : '';
      (await got(q.sol)).forEach((r, i) => { if (!r.ok) fail(at, `solution fails test ${i + 1}: ${JSON.stringify(q.x[i])} got ${r.got}${said(r.err)}${said(r.page)}`); else if (r.page) fail(at, 'the solution page says' + said(r.page)); });
      const idle = await got(q.s), none = await got(''); if (idle.every(r => r.ok)) fail(at, 'the starter already passes');
      /* tests that pass before he writes anything give no marks */
      const all = q.x.map((_, i) => i), either = all.filter(i => idle[i].ok || none[i].ok), free = either.length < q.x.length ? either : all.filter(i => idle[i].ok); if (free.length) q.z = free; if (page) { if (!flags.includes('free')) await spelled(partsOf(q, q.sol), at); q.pg = await measure(partsOf(q, q.sol), q.pg || [[420]], at); }
      if (page !== q.x.some(x => x[0] === 'p')) fail(at, page ? 'a page needs page tests (p:)' : 'page tests need a page');
    } else if (k === 'sql') { q.s = b.code.start || ''; q.sol = b.code.sol; try { const r = Q(C.make, q.sol); q.a = r; if (!r.rows.length) fail(at, 'empty result'); } catch (e) { fail(at, e.message); } if (flags.includes('ord')) q.ord = 1; }
    else if (k === 'essay') { if (!q.model || !q.r) fail(at, 'no model answer or rubric'); }
    else if (k === 'match') { if (!q.p || q.p.length < 3 || q.p.some(x => x.length !== 2)) fail(at, 'pairs'); }
    else fail(at, 'unknown kind');
    if (q.g === 'sql' && ['mcq', 'multi', 'out', 'fill', 'essay'].includes(k)) q.c = layout(q.c, at).text; if (k === 'sql' && q.sol) q.sol = layout(q.sol, at).text;
    if (!q.e && !['essay', 'code', 'sql'].includes(k)) fail(at, 'no explanation');
    return q;
  };

  const KINDS = ['say', 'code', 'err', 'trace', 'list', 'vs', 'flow', 'boxes', 'table', 'steps', 'cells', 'bars', 'knobs', 'tree', 'seq', 'term', 'serve'];
  const slide = async b => {
    const [head, title] = split(b.head, ' | '), [k, ...flags] = head.split(/\s+/), at = `${b.file}:${b.n} ${k}`, s = { k, t: title || '' }, text = [], name = mainOf(b), code = name && b.code[name], api = C.api;
    if (name && (name !== 'py' || !['py', 'sql'].includes(C.lang))) s.g = name; if (code !== undefined) s.c = code; const w = besides(b), F = filesOf(b); if (F.length) s.fs = F;
    if (k === 'ask') { const q = await question({ ...b, head: 'mcq ' + flags.join(' ') }); return { ...q, k: 'ask', q: q.t, t: title || '' }; }
    let pg = null, given = [];
    for (const l of b.lines) {
      const [a, v] = kv(l);
      if (/^n$/.test(a)) { const [i, t] = split(v, ' | '); (s.n ||= []).push([+i, t]); } else if (/^- /.test(l)) (s.i ||= []).push(l.slice(2));
      else if (a === 'ptr') { const [arr, vars] = split(v, ' | '); s.ptr = [arr, vars.split(/\s+/)]; } else if (a === 'in') s.in = un(v); else if (a === 'a' || a === 'b') s[a] = split(v, ' | ');
      else if (a === 'flow') s.f = split(v, ' -> '); else if (a === 'box') { const i = v.indexOf(' = '); (s.b ||= []).push([v.slice(0, i).trim(), v.slice(i + 3).trim()]); } else if (a === 'cells') s.cells = v; else if (a === 'hi') s.hi = v.split('-').map(Number);
      else if (a === 'bar') { const [n, x, t] = split(v, ' | '); (s.bars ||= []).push([n, +x, t || '']); } else if (a === 'big') s.big = v; else if (a === 'fix') s.fix = un(v); else if (a === 'mark') s.mark = v;
      else if (a === 'call') { const m = /^(.*?)(?: \| (.*?))?(?: \| (\d+))?$/.exec(v); if (!CALL.test(m[1].trim())) fail(at, 'not a call: ' + v); (s.cl ||= []).push({ q: m[1].trim(), n: m[2] || '', l: +m[3] || 0 }); }
      else if (a === 'step') { const [t, sql] = split(v, ' :: '); (s.st ||= []).push([t, sql]); }
      else if (a === 'page') pg = v === 'no' ? 'no' : sizes(v); else if (a === 'dir') s.dir = v; else if (a === 'out') given.push(v); else if (a === 'knob') (s.kn ||= []).push(split(v, ' | ')); else if (a === 'pre') s.pre = v;
      else if (a === 'who') s.who = split(v, ' | '); else if (a === 'msg') { const [d, t, note] = split(v, ' | '), [x, y] = d.split('>').map(Number); (s.m ||= []).push([x, y, t, ...(note ? [note] : [])]); }
      else if (a === 'tree') (s.tr ||= []).push(l.slice(5)); else if (k === 'term' && /^\$ /.test(l)) { const [c, note] = split(l.slice(2), ' :: '); (s.tm ||= []).push([c, null, ...(note ? [note] : [])]); } else if (k === 'term' && /^>( |$)/.test(l)) { const x = s.tm[s.tm.length - 1]; x[1] = x[1] === null ? l.slice(2) : x[1] + '\n' + l.slice(2); }
      else text.push(l.trim());
    }
    if (text.length) s.p = text.join('\n'); if (!s.t) fail(at, 'no title'); if (!KINDS.includes(k)) fail(at, 'unknown slide'); if (b.code.fix !== undefined) s.fix = b.code.fix;
    const G = s.g || 'py', page = pg !== 'no' && (s.g === 'html' || s.g === 'css' || !!(w && w.html !== undefined)); if (w) s.w = w;
    const quiet = b.lines.some(l => /^quiet/.test(l)); if (quiet) s.p = (s.p || '').replace(/^quiet\n?/m, '');
    if ((k === 'code' || k === 'err') && page) {
      if (k === 'code' && !flags.includes('free')) await spelled(partsOf(s), at); const S = pg || [[360]]; s.pg = await measure(partsOf(s), S, at, { dir: s.dir }); const r = await snap(partsOf(s), { w: S[0][0], h: S[0][1], api, dir: s.dir }); if (r.log.length) s.o = r.log.join('\n');
      if (k === 'code') { if (r.err) fail(at, errText(r.err)); } else {
        if (!s.fix) fail(at, 'no fix'); await spelled(partsOf(s, s.fix), at); if (r.err) s.w2 = r.err; else if (!quiet) fail(at, 'no error happens'); const X = await alike(partsOf(s, s.fix), partsOf(s)); if (X.one.err) fail(at, 'the fix fails: ' + errText(X.one.err)); if (X.same) fail(at, 'the fix changes nothing on the page');
        const f = await measure(partsOf(s, s.fix), S, at, { dir: s.dir }); if (!S[0][1] && f[1] !== s.pg[1]) s.pf = f[1];
      }
    } else if (k === 'code' || k === 'err') {
      if (G === 'sql') { try { s.r = Q(C.make, s.c); } catch (e) { if (k === 'code') fail(at, e.message); s.w = e.message; } } else if (RUNS.includes(G) && !flags.includes('show')) { const r = await run(G, whole(s), s.in || '', api); s.o = r.out.trimEnd(); if (r.err) { if (k === 'code') fail(at, r.err.type + ' ' + r.err.msg); s.w = r.err; } else if (k === 'err' && !quiet) fail(at, 'no error happens'); } else { if (G === 'json') { try { JSON.parse(s.c); } catch (e) { fail(at, e.message); } } if (given.length) s.o = given.join('\n'); else if (flags.includes('run')) s.o = shell(s.pre || '', [s.c])[0]; }
      if (k === 'err') { if (!s.fix) fail(at, 'no fix'); if (RUNS.includes(G)) { const r = await run(G, whole(s, s.fix), s.in || '', api); if (r.err) fail(at, 'the fix fails: ' + r.err.msg); s.fo = r.out.trimEnd(); } }
    }
    if (k === 'serve') {
      if (G !== 'py' || !s.cl) { fail(at, 'a server needs py code and "call: GET /…"'); return s; } const r = await P('serve', whole(s), s.cl.map(x => x.q)); if (r.err) { fail(at, errText(r.err)); return s; }
      s.cl = s.cl.map((x, i) => { const a = r.res[i]; if (!a) { fail(at, 'one call on a line: ' + x.q); return x; } if (a.err && !flags.includes('err')) fail(at, `${x.q} says ${errText(a.err)}`); if (x.l > tallOf(s.c)) fail(at, 'a call points at a line that is not there'); return { q: x.q, ...(x.n ? { n: x.n } : {}), ...(x.l ? { l: x.l } : {}), s: a.s, r: a.r, h: a.h.filter(y => TOLD.test(y[0])), b: a.err ? '' : a.b, ...(a.log ? { log: a.log } : {}), ...(a.err ? { err: a.err } : {}) }; });
      if (pg && pg !== 'no') s.pg = pg[0];
    }
    if (k === 'trace') { const r = await walk(G, s.c, s.in || '', api); if (r.err) fail(at, r.err.type + ' ' + r.err.msg); if (r.steps.length > 60) fail(at, r.steps.length + ' steps'); s.x = r.steps.map(x => [x.l, x.v, x.o, ...(x.r !== undefined ? [x.r] : [])]); }
    if (k === 'table') { if (G !== 'sql') fail(at, 'no query'); else s.r = Q(C.make, s.c); }
    if (k === 'steps') { s.st = s.st.map(([t, sql]) => { try { const r = Q(C.make, sql); return [t, sql, r]; } catch (e) { fail(at, e.message + ' in ' + sql); return [t, sql, { cols: [], rows: [] }]; } }); }
    if (k === 'knobs') {
      if (s.g !== 'css' || !s.kn) { fail(at, 'knobs need css and "knob: property | value | value"'); return s; } await spelled(partsOf(s), at); let tpl = s.c;
      s.kn.forEach(([prop, ...vals], i) => { const re = new RegExp(`((?:^|[{;\\s])${prop.replace(/[-]/g, '\\-')}\\s*:\\s*)${vals[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=\\s*[;}])`); if (!re.test(tpl)) { fail(at, `no "${prop}: ${vals[0]}" in the css`); return; } tpl = tpl.replace(re, (_, a) => `${a}‹${i}›`); s.kn[i] = [prop, vals]; });
      s.tpl = tpl; const W = (pg || [[360]])[0]; let tall = W[1] || 0; const fill = p => tpl.replace(/‹(\d)›/g, (_, i) => s.kn[i][1][p[i]]); for (let i = 0; i < s.kn.length; i++) for (let j = 0; j < s.kn[i][1].length; j++) { const css = fill(s.kn.map((_, x) => x === i ? j : 0)); (await cssWrong(css)).forEach(x => fail(at, x)); if (!W[1]) tall = Math.max(tall, (await measure(partsOf(s, css), [[W[0]]], at, { dir: s.dir }))[1]); } s.pg = [W[0], tall]; delete s.c;
    }
    if (k === 'tree') { const top = [], S = []; (s.tr || []).forEach(l => { const m = /^( *)(.*)$/.exec(l.replace(/^ /, '')), d = m[1].length / 2, [n, note] = split(m[2], ' | '), x = [n, note || '', []]; if (d === 0) top.push(x); else if (!S[d - 1]) fail(at, 'a step is missing before ' + n); else S[d - 1][2].push(x); S[d] = x; S.length = d + 1; }); if (top.length !== 1) fail(at, 'a tree has one root'); s.tr = top[0]; }
    if (k === 'seq' && (!s.who || !s.m || s.m.some(m => !(m[0] >= 1 && m[1] >= 1 && m[0] <= s.who.length && m[1] <= s.who.length && m[2])))) fail(at, 'who: a | b and msg: 1>2 | text');
    if (k === 'term') { const real = shell(s.pre || '', s.tm.map(x => x[1] === null ? x[0] : ':'), w ? Object.fromEntries(Object.entries(w).map(([l, c]) => [{ html: 'index.html', css: 'style.css', js: 'script.js' }[l], c + '\n'])) : {}); s.tm.forEach((x, i) => { if (x[1] === null) x[1] = real[i] || ''; if (/command not found|fatal:|syntax error/.test(x[1]) && !quiet) fail(at, x[0] + ' says ' + x[1]); }); delete s.pre; delete s.w; }
    if (G === 'sql' && s.c) { const all = s.fix && isLong(s.c, s.fix), L = layout(s.c, at, all); s.c = L.text; if (s.fix) s.fix = layout(s.fix, at, all).text; if (s.n) s.n = s.n.map(([i, t]) => [L.at[i - 1], t]); } if (s.st) { const all = isLong(...s.st.map(x => x[1])); s.st = s.st.map(([t, sql, r]) => [t, layout(sql, at, all).text, r]); }
    if (s.n && s.c && s.n.some(([i]) => !(i >= 1 && i <= s.c.split('\n').length))) fail(at, 'a note points at a line that is not there');
    if (k === 'vs' && !(s.a && s.b)) fail(at, 'two sides'); if (k === 'list' && !s.i) fail(at, 'no points'); if (k === 'flow' && !s.f) fail(at, 'no flow'); if (k === 'boxes' && !s.b) fail(at, 'no boxes');
    return s;
  };

  const B = blocks(fs.readFileSync(path.join(HERE, file), 'utf8'), file); let L = null, H = null; const used = {};
  for (const b of B) {
    if (b.at === 'course') { C.id = b.head; for (const l of b.lines) { const [k, v] = kv(l); C[k] = v; } if (b.code.make) C.make = b.code.make; if (b.code.api) { try { C.api = JSON.parse(b.code.api); } catch (e) { fail(`${file}:${b.n}`, 'api: ' + e.message); } } }
    else if (b.at === 'lec') {
      H = null; L = { t: b.head, goal: [], v: [], key: [], do: [], s: [] }; C.lec.push(L);
      for (const l of b.lines) {
        const [k, v] = kv(l); if (k === 'goal') L.goal = split(v, ' ; '); else if (k === 'key') L.key.push(v); else if (k === 'do') L.do.push(v); else if (k === 'lab') { const [g, f] = v.split(/\s+/); L.g = g; if (f) L.f = f; }
        else if (k === 'vid') { const [id, ...ns] = v.split(/\s+/), p = LISTS[C[id] || id]; if (!p) { fail(`${file}:${b.n}`, 'no list ' + id); continue; } ns.forEach(n => { const x = p[5][n - 1]; if (!x) fail(`${file}:${b.n}`, `lesson ${n} of ${id}`); else L.v.push([x[0], x[1], x[2], p[2], p[3]]); }); } else fail(`${file}:${b.n}`, 'unknown line ' + l);
      }
      const start = {}; WEB.forEach(l => { if (b.code[l] !== undefined) start[l] = b.code[l]; }); if (Object.keys(start).length) L.w = start;
    } else if (b.at === 's') L.s.push(await slide(b));
    else if (b.at === 'hw') { const [after, title] = split(b.head, ' | '); H = { after: +after, t: title, p: b.lines.join('\n'), q: [] }; C.hw.push(H); }
    else if (b.at === 'q') { const q = await question(b), n = C.lec.length, box = H ? 'h' : b.head.split(/\s+/).includes('x') ? 'x' : 'q', id = `${H ? 'h' + C.hw.length : 'l' + n}${box === 'x' ? 'x' : ''}`; used[id] = (used[id] || 0) + 1; q.i = `${id}-${used[id]}`; if (H) H.q.push(q); else { q.l = n; q.b = box; C.q.push(q); } }
    else fail(`${file}:${b.n}`, 'unknown block ' + b.at);
  }
  return C;
};
