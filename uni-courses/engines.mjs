/* What the course builder runs everything with: the same Python, SQLite and JavaScript as the page itself, a real browser for web pages,
   and a real shell for terminal sessions. Each engine starts when a course first needs it. */
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import http from 'node:http'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module'; import { spawnSync, execSync } from 'node:child_process';
import { LOCK, zip, outfit } from '../track-city/uni/rt/helper.js'; import * as JS from '../track-city/uni/rt/js.js';
export const HERE = path.dirname(fileURLToPath(import.meta.url)), CITY = path.join(HERE, '../track-city/'), RT = path.join(CITY, 'uni/rt/'); const require = createRequire(import.meta.url);
const once = f => { let p = null; return () => p ||= f(); };

/* ---- Python: name is 'run', 'check', 'walk' or 'serve' ---- */
const wake = once(async () => {
  const { loadPyodide } = await import(path.join(RT, 'pyodide.mjs')), lib = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'uni-')), 'stdlib.zip'); fs.writeFileSync(lib, Buffer.from(await zip(JSON.parse(fs.readFileSync(RT + 'stdlib.json', 'utf8'))).arrayBuffer()));
  const py = await loadPyodide({ indexURL: RT, stdLibURL: lib, lockFileContents: LOCK }), stock = outfit(py, async f => fs.readFileSync(RT + f, 'utf8'), async f => new Uint8Array(fs.readFileSync(RT + f))); fs.rmSync(path.dirname(lib), { recursive: true }); return { stock, call: py.globals.get('call'), clean: () => py.runPython('wipe()') };
});
/* every program starts in an empty folder, so that a slide never depends on the one before it */
export const P = async (name, ...args) => { const { stock, call, clean } = await wake(); await stock(args[0]); clean(); return JSON.parse(call(name, JSON.stringify(args))); };

/* ---- SQL: runs `sql` on fresh tables made by `make` ---- */
const db = await require(RT + 'sql-wasm.js')({ locateFile: f => RT + f });
export const Q = (make, sql) => { const d = new db.Database(); try { d.run(make); const r = d.exec(sql).pop(); return r ? { cols: r.columns, rows: r.values } : { cols: [], rows: [] }; } finally { d.close(); } };

/* ---- one way to call Python and JavaScript ---- */
export const run = (g, code, feed, api) => g === 'js' ? JS.run(code, feed || '', api) : P('run', code, feed || '');
export const check = (g, code, tests, api) => g === 'js' ? JS.check(code, tests, api) : P('check', code, tests);
export const walk = (g, code, feed, api) => g === 'js' ? JS.walk(code, feed || '', api) : P('walk', code, feed || '');

/* ---- pages: the site's own page runner, inside a real Chromium ---- */
const TYPE = { '.js': 'text/javascript', '.mjs': 'text/javascript' }; let shut = async () => {};
const web = once(async () => {
  const find = ['playwright', () => path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright')]; let pw; for (const f of find) { try { pw = require(typeof f === 'string' ? f : f()); break; } catch { /* the next place */ } } if (!pw) throw new Error('web pages need Playwright with Chromium');
  const srv = http.createServer((q, r) => { const f = path.join(CITY, decodeURIComponent(q.url.split('?')[0])); if (q.url === '/blank') { r.setHeader('content-type', 'text/html'); r.end('<!DOCTYPE html><meta charset=utf-8><title>x</title>'); } else if (f.startsWith(CITY) && TYPE[path.extname(f)] && fs.existsSync(f)) { r.setHeader('content-type', TYPE[path.extname(f)]); r.end(fs.readFileSync(f)); } else { r.statusCode = 404; r.end(); } }).listen(0, '127.0.0.1');
  await new Promise(ok => srv.once('listening', ok)); const b = await pw.chromium.launch(), page = await b.newPage(); await page.goto(`http://127.0.0.1:${srv.address().port}/blank`); await page.evaluate(async () => { window.P = await import('/uni/rt/page.js'); });
  shut = async () => { await b.close(); srv.close(); }; return page;
});
/* what a page looks like at a width: {list, log, err, h, w} or {slow} */
export const snap = async (parts, o) => (await web()).evaluate(([a, b]) => window.P.snap(a, b), [parts, o]);
export const testPage = async (parts, tests, o) => (await web()).evaluate(([a, b, c]) => window.P.test(a, b, c), [parts, tests, o || {}]);

/* ---- spelling of HTML and CSS: a list of complaints, empty when all is well ---- */
const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' ')), KNOWN = new Set('html head body title meta link style script base h1 h2 h3 h4 h5 h6 p a img ul ol li dl dt dd div span strong em b i u s small mark code pre kbd samp blockquote q cite abbr time sub sup br hr table caption colgroup col thead tbody tfoot tr th td form label input button select option optgroup textarea fieldset legend datalist output progress meter header nav main section article aside footer figure figcaption picture source video audio track iframe canvas details summary dialog address template slot svg path circle rect line g polygon polyline text defs use del ins wbr'.split(' '));
export const htmlWrong = async html => {
  const out = [], S = [], t = html.replace(/<!--[\s\S]*?-->/g, '').replace(/(<(script|style)\b[^>]*>)[\s\S]*?(<\/\2>)/gi, '$1$3'), n = {};
  for (const m of t.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/g)) {
    const T = m[2].toLowerCase(); if (!KNOWN.has(T) && !T.includes('-')) out.push(`unknown <${T}>`); if (m[1]) { if (S[S.length - 1] === T) S.pop(); else out.push(`</${T}> closes <${S[S.length - 1] || 'nothing'}>`); continue; }
    n[T] = (n[T] || 0) + 1; if (!VOID.has(T) && !/\/\s*$/.test(m[3])) S.push(T); if (T === 'img' && !/\salt\s*=/.test(m[3])) out.push('<img> without alt'); const A = [...m[3].matchAll(/([\w:-]+)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+)|([\w:-]+)/g)].map(a => a[1] || a[2]); if (new Set(A).size !== A.length) out.push(`<${T}> has an attribute twice`);
  } if (S.length) out.push('never closed: ' + S.join(', '));
  const real = await (await web()).evaluate(h => { const c = {}; new DOMParser().parseFromString(h, 'text/html').querySelectorAll('*').forEach(e => { c[e.localName] = (c[e.localName] || 0) + 1; }); return c; }, html);
  for (const T in n) if (!['html', 'head', 'body', 'tbody', 'colgroup', 'title'].includes(T) && (real[T] || 0) !== n[T]) out.push(`the browser sees ${real[T] || 0} <${T}> instead of ${n[T]}`); return out;
};
export const cssWrong = async css => {
  const t = css.replace(/\/\*[\s\S]*?\*\//g, ''), D = (t.match(/\{[^{}]*\}/g) || []).flatMap(b => b.slice(1, -1).split(/;(?![^(]*\))/).map(x => x.trim()).filter(Boolean).map(x => { const i = x.indexOf(':'); return [x.slice(0, i).trim(), x.slice(i + 1).trim().replace(/\s*!important$/, ''), i]; }));
  const out = D.filter(d => d[2] < 1).map(d => 'not a declaration: ' + d[1]); if ((t.match(/\{/g) || []).length !== (t.match(/\}/g) || []).length) out.push('braces do not match');
  return out.concat(await (await web()).evaluate(L => L.filter(([p, v]) => !CSS.supports(p, v)).map(([p, v]) => `the browser refuses ${p}: ${v}`), D.filter(d => d[2] > 0 && !d[0].startsWith('--') && !/var\(/.test(d[1])).map(d => d.slice(0, 2))));
};

/* ---- a terminal: real bash in an empty folder, with fixed dates and names so that the output never changes ----
   lines: [command, given output or null]. Returns what each command printed */
const HOME = '/home/student';
export const shell = (before, cmds, files = {}) => {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), 'sh-')), dir = path.join(top, 'site'); fs.mkdirSync(dir); for (const f in files) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), files[f]); }
  const src = 'exec 2>&1\n' + (before ? `{ ${before}\n} >/dev/null 2>&1\n` : '') + cmds.map(c => `${c}\nprintf '\\n\\001\\n'`).join('\n') + '\n';
  const r = spawnSync('bash', ['--noprofile', '--norc', '-c', src], { cwd: dir, encoding: 'utf8', timeout: 20000, env: { PATH: process.env.PATH, HOME: top, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', TZ: 'UTC', TERM: 'dumb', COLUMNS: '80', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_COUNT: '4', GIT_CONFIG_KEY_0: 'user.name', GIT_CONFIG_VALUE_0: 'student', GIT_CONFIG_KEY_1: 'user.email', GIT_CONFIG_VALUE_1: 'student@example.com', GIT_CONFIG_KEY_2: 'init.defaultBranch', GIT_CONFIG_VALUE_2: 'main', GIT_CONFIG_KEY_3: 'advice.detachedHead', GIT_CONFIG_VALUE_3: 'false', GIT_AUTHOR_DATE: '2027-01-10T10:00:00Z', GIT_COMMITTER_DATE: '2027-01-10T10:00:00Z', PYTHONDONTWRITEBYTECODE: '1' } });
  fs.rmSync(top, { recursive: true, force: true }); const real = fs.realpathSync(os.tmpdir()) + '/' + path.basename(top); return (r.stdout || '').split('\n\x01\n').slice(0, cmds.length).map(x => x.split(real).join(HOME).split(top).join(HOME).replace(/\n+$/, ''));
};

export const done = () => shut();
