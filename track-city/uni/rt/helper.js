/* The Python side of the lab: runs a student's code, checks it with tests, walks through it line by line, or lets his web server answer calls.
   The page's worker and the course builder both use this same text, so a printed answer is always what Python really prints. */
export const HELPER = String.raw`
import sys, io, os, re, json, types, builtins, traceback, hashlib, hmac, shutil, asyncio

class Stop(BaseException): pass

class Out(io.StringIO):
    def write(self, s):
        if self.tell() > 20000: raise Stop('out')
        return super().write(s)

def show(v, most=120):
    try: s = repr(v)
    except Exception: s = '?'
    return s if len(s) <= most else s[:most - 1] + '…'

def failure(e, src):
    line = None
    if isinstance(e, SyntaxError): line = e.lineno if e.filename in ('<me>', None) else None
    else:
        for f in traceback.extract_tb(e.__traceback__):
            if f.filename == '<me>': line = f.lineno
    rows = src.split('\n')
    return {'type': type(e).__name__, 'msg': str(e) if not isinstance(e, SyntaxError) else (e.msg or ''), 'line': line,
            'text': rows[line - 1].strip() if line and 0 < line <= len(rows) else ''}

def start(src, feed, echo):
    rows, at = (feed.split('\n') if feed else []), [0]
    out = Out()
    def read(prompt=''):
        if echo: out.write(str(prompt))
        if at[0] >= len(rows): raise EOFError('no more input')
        s = rows[at[0]]; at[0] += 1
        if echo: out.write(s + '\n')
        return s
    g = {'__name__': '__main__', '__builtins__': builtins}
    return g, out, read

class Swap:
    def __init__(self, out, read): self.out, self.read = out, read
    def __enter__(self): self.was = sys.stdout, sys.stderr, builtins.input; sys.stdout = sys.stderr = self.out; builtins.input = self.read
    def __exit__(self, *a): sys.stdout, sys.stderr, builtins.input = self.was; return False

def apart(src):
    """a program of several files: a line '# file: db.py' starts another one. They are put in the folder, and the first stays the program"""
    first, *more = re.split(r'(?m)^# file: (\S+)[ \t]*\n', src)
    for name, text in zip(more[::2], more[1::2]):
        os.makedirs(os.path.dirname(name) or '.', exist_ok=True)
        with open(name, 'w') as f: f.write(text)
        sys.modules.pop(os.path.splitext(name)[0].replace('/', '.'), None)
    if more:
        import importlib; importlib.invalidate_caches()
        if '' not in sys.path: sys.path.insert(0, '')
        sys.dont_write_bytecode = True
    return first

def go(src, feed='', echo=True):
    src = apart(src); g, out, read = start(src, feed, echo); err = None
    with Swap(out, read):
        try: exec(compile(src, '<me>', 'exec'), g)
        except Stop: err = {'type': 'TooMuch', 'msg': '', 'line': None, 'text': ''}
        except SystemExit: pass
        except BaseException as e: err = failure(e, src)
    return g, out, err

def run(src, feed=''):
    g, out, err = go(src, feed)
    return {'out': out.getvalue(), 'err': err}

def same(a, b):
    if isinstance(a, bool) or isinstance(b, bool): return a is b
    if isinstance(a, float) or isinstance(b, float):
        try: return abs(a - b) <= 1e-6 * max(1, abs(b))
        except Exception: return False
    if type(a) is not type(b): return False
    if isinstance(a, (list, tuple)): return len(a) == len(b) and all(same(x, y) for x, y in zip(a, b))
    return a == b

def tidy(s): return '\n'.join(r.rstrip() for r in s.strip().split('\n'))

def wipe():
    """an empty folder, so that a check never meets the files of the run before it"""
    for f in os.listdir('.'): (shutil.rmtree if os.path.isdir(f) else os.remove)(f)

# ---- what this build of Python has no compiled part for ----
def pbkdf2(name, password, salt, iterations, dklen=None):
    out, i, size = b'', 1, hashlib.new(name).digest_size
    while len(out) < (dklen or size):
        u = hmac.digest(password, salt + i.to_bytes(4, 'big'), name); t = int.from_bytes(u, 'big')
        for _ in range(iterations - 1): u = hmac.digest(password, u, name); t ^= int.from_bytes(u, 'big')
        out += t.to_bytes(size, 'big'); i += 1
    return out[:dklen or size]

def scrypt(password, *, salt, n, r, p, maxmem=0, dklen=64):
    from _romix import romix
    b = pbkdf2('sha256', password, salt, 1, p * 128 * r)
    b = b''.join(romix(b[i:i + 128 * r], n, r).to_bytes() for i in range(0, len(b), 128 * r))
    return pbkdf2('sha256', password, b, 1, dklen)

if not hasattr(hashlib, 'pbkdf2_hmac'): hashlib.pbkdf2_hmac, hashlib.scrypt = pbkdf2, scrypt

class Loop(asyncio.BaseEventLoop):
    """an event loop that needs no network: it runs what is ready, and sleeps when everything waits"""
    def __init__(self): super().__init__(); self._selector = self
    def select(self, timeout):
        import time
        if timeout is None: raise RuntimeError('everything waits, and nothing will wake it')
        time.sleep(timeout); return []
    def _process_events(self, events): pass
    def _write_to_self(self): pass

def arun(main, *, debug=None, loop_factory=None):
    loop = Loop(); was = asyncio._get_running_loop(); asyncio._set_running_loop(None)
    try: return loop.run_until_complete(main)
    finally:
        try: loop.run_until_complete(loop.shutdown_asyncgens())
        finally: loop.close(); asyncio._set_running_loop(was)
asyncio.run = arun

# ---- a web server without a network: the app lives here, and the page hands it one call at a time ----
def steps_of(text):
    """'POST /orders <X-Key: 5> {"item": "tea"} ; GET /orders' -> [{'m', 'p', 'h', 'b'}]"""
    rows = []
    for s in text.split(' ; '):
        m = re.match(r'([A-Z]+) (\S+)(?: <(.*?)>)?(?: (.+))?$', s.strip(), re.S)
        if not m: raise ValueError('not a call: ' + s)
        rows.append({'m': m[1], 'p': m[2], 'h': [h.split(': ', 1) for h in m[3].split(', ')] if m[3] else [], 'b': m[4] or ''})
    return rows

class Server:
    def __init__(self, src):
        wipe(); self.fault = None; self.src = src; self.seen = {}
        try:
            import flask; flask.Flask.run = lambda app, *a, **k: print(' * Running on http://127.0.0.1:%s' % k.get('port', 5000))
        except ImportError: flask = None
        self.g, self.out, self.err = go(src, '', False)
        self.app = next((v for k, v in self.g.items() if flask and isinstance(v, flask.Flask)), None) or (self.g.get('app') if callable(self.g.get('app')) else None)
        if not self.err and not self.app: self.err = {'type': 'NoApp', 'msg': '', 'line': None, 'text': ''}
        if self.err: return
        if flask and isinstance(self.app, flask.Flask):
            self.app.log_exception = lambda info: None; flask.got_request_exception.connect(self.broke, self.app, weak=False)
        from werkzeug.test import Client; self.client = Client(self.app)
    def broke(self, sender, exception, **k): self.fault = failure(exception, self.src)
    def routes(self): return [[m, r.rule] for r in self.app.url_map.iter_rules() if r.endpoint != 'static' for m in sorted(r.methods - {'HEAD', 'OPTIONS'})] if self.app and hasattr(self.app, 'url_map') else []
    def send(self, c):
        fill = lambda s: re.sub(r'\{\{(\w+)\}\}', lambda m: str(self.seen.get(m[1], m[0])), s); b = fill(c.get('b') or ''); h = [(k, fill(v)) for k, v in c.get('h') or []]; how = {}
        if b.startswith('form: '): how = {'data': b[6:], 'content_type': 'application/x-www-form-urlencoded'}
        elif b.startswith('text: '): how = {'data': b[6:], 'content_type': 'text/plain'}
        elif b: how = {'data': b[6:] if b.startswith('json: ') else b, 'content_type': 'application/json'}
        self.fault = None; log = Out(); r = None
        with Swap(log, lambda p='': ''):
            try: r = self.client.open(fill(c['p']), method=c['m'], headers=h, **how); body = r.get_data()
            except Stop: self.fault = {'type': 'TooMuch', 'msg': '', 'line': None, 'text': ''}
            except BaseException as e: self.fault = failure(e, self.src)
        if r is None: return {'s': 500, 'r': 'INTERNAL SERVER ERROR', 'h': [], 'b': '', 'log': log.getvalue(), 'err': self.fault}
        kind = r.headers.get('Content-Type', '')
        try: text = body.decode('utf8')
        except UnicodeDecodeError: text = '(%d bytes)' % len(body)
        if 'json' in kind:
            try:
                v = json.loads(text); text = json.dumps(v, ensure_ascii=False)
                if isinstance(v, dict): self.seen.update(v)
            except ValueError: pass
        return {'s': r.status_code, 'r': r.status.split(' ', 1)[-1], 'h': [[k, v] for k, v in r.headers.items()], 'b': text, 'log': log.getvalue(), 'err': self.fault}

LIVE = [None]
def serve(src, calls):
    """calls: texts or ready parts. The app stays alive between two uses with the same code"""
    if LIVE[0] is None or LIVE[0].src != src: LIVE[0] = Server(src)
    S = LIVE[0]; first = {'out': S.out.getvalue(), 'err': S.err, 'routes': S.routes()}
    return {**first, 'res': [] if S.err else [S.send(c) for x in calls for c in (steps_of(x) if isinstance(x, str) else [x])]}

def meets(r, want):
    """want: '200', '200 {json}', '200 ~ words', '200 .path.to value', '200 .list# 3' or '302 Location: /login'"""
    code, _, rest = want.partition(' ')
    if r['s'] != int(code): return False
    if not rest: return True
    if rest.startswith('~ '): return rest[2:] in r['b']
    h = re.match(r'([A-Z][\w-]*): (.*)$', rest)
    if h: return any(k.lower() == h[1].lower() and (v == h[2] or h[2].endswith('…') and v.startswith(h[2][:-1])) for k, v in r['h'])
    try: v = json.loads(r['b'])
    except ValueError: return False
    p = re.match(r'\.([\w.]*)(#?) (.*)$', rest, re.S)
    if p:
        for key in p[1].split('.') if p[1] else []:
            try: v = v[int(key)] if isinstance(v, list) else v[key]
            except (KeyError, IndexError, ValueError, TypeError): return False
        if p[2]: v = len(v)
        rest = p[3]
    return same(v, json.loads(rest))

def asked(src, text, want):
    S = Server(src)
    if S.err: return {'ok': False, 'got': '', 'err': S.err}
    r = [S.send(c) for c in steps_of(text)][-1]; h = re.match(r'\d+ ([A-Z][\w-]*): ', want); said = next((v for k, v in r['h'] if h and k.lower() == h[1].lower()), None)
    got = '%d %s' % (r['s'], (h[1] + ': ' + said if said else '') if h else r['b'] if len(r['b']) < 160 and '<!doctype' not in r['b'].lower() else r['r'])
    return {'ok': not r['err'] and meets(r, want), 'got': got.strip(), 'err': r['err']}

def check(src, tests):
    """tests: ['f', 'add(2, 3)', '5'] for a call, ['io', input, output] for a whole program, or ['h', 'GET /menu', '200 {…}'] for a server."""
    rows = []; base = None; wipe()
    for kind, a, b in tests:
        if kind == 'h': rows.append(asked(src, a, b))
        elif kind == 'io':
            wipe()
            g, out, err = go(src, a, False); got = tidy(out.getvalue())
            rows.append({'ok': err is None and got == tidy(b), 'got': got, 'err': err})
        else:
            if base is None: base = go(src, '', False)
            g, out, err = base
            if err: rows.append({'ok': False, 'got': '', 'err': err}); continue
            o2 = Out()
            with Swap(o2, lambda p='': ''):
                try: v = eval(a, g); rows.append({'ok': same(v, eval(b, {})), 'got': show(v), 'err': None})
                except Stop: rows.append({'ok': False, 'got': '', 'err': {'type': 'TooMuch', 'msg': '', 'line': None, 'text': ''}})
                except BaseException as e: rows.append({'ok': False, 'got': '', 'err': failure(e, src)})
    return rows

def pack(d):
    r = []
    for k, v in d.items():
        if k.startswith('_') or isinstance(v, (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type)): continue
        if isinstance(v, (list, tuple, str)) and len(v) <= 24: r.append([k, 'str' if isinstance(v, str) else type(v).__name__, [show(x, 24) for x in v] if not isinstance(v, str) else v])
        else: r.append([k, type(v).__name__, show(v)])
    return r

def walk(src, feed='', most=300):
    g, out, read = start(src, feed, True); steps = []; err = None; seen = [0]
    def look(frame, event, arg):
        if frame.f_code.co_filename != '<me>': return None
        if event in ('line', 'return'):
            seen[0] += 1
            if len(steps) >= most or seen[0] > most * 20: raise Stop('steps')
            deep = []; f = frame
            while f is not None and f.f_code.co_filename == '<me>':
                deep.append([f.f_code.co_name, pack(dict(g if f.f_code.co_name == '<module>' else f.f_locals))]); f = f.f_back
            if event == 'line' or frame.f_code.co_name != '<module>':
                if not frame.f_code.co_name.startswith('<') or frame.f_code.co_name == '<module>':
                    step = {'l': frame.f_lineno, 'v': deep[::-1], 'o': out.getvalue(), **({'r': show(arg)} if event == 'return' else {})}
                    if not steps or steps[-1] != step: steps.append(step)
        return look
    with Swap(out, read):
        try:
            code = compile(src, '<me>', 'exec'); sys.settrace(look)
            try: exec(code, g)
            finally: sys.settrace(None)
        except Stop as e: err = {'type': 'TooLong' if str(e) == 'steps' else 'TooMuch', 'msg': '', 'line': None, 'text': ''}
        except SystemExit: pass
        except BaseException as e: err = failure(e, src)
    steps.append({'l': None, 'v': [['<module>', pack(g)]], 'o': out.getvalue()})
    return {'steps': steps, 'err': err}

def call(name, args): return json.dumps({'run': run, 'check': check, 'walk': walk, 'serve': serve}[name](*json.loads(args)), ensure_ascii=False)
`;

/* the slow part of scrypt (RFC 7914): one block of 128·r bytes, mixed through a table of N copies of it */
export const romix = (bytes, N, r) => {
  const n = 32 * r, u = bytes instanceof Uint8Array ? bytes : bytes.toJs(), X = new Uint32Array(n), V = new Uint32Array(n * N), Y = new Uint32Array(n), T = new Uint32Array(16), d = new DataView(u.buffer, u.byteOffset, u.byteLength); for (let i = 0; i < n; i++) X[i] = d.getUint32(4 * i, true);
  const mix = () => {
    let at = n - 16; for (let i = 0; i < 16; i++) T[i] = X[at + i];
    for (let b = 0; b < 2 * r; b++) {
      for (let i = 0; i < 16; i++) T[i] ^= X[16 * b + i]; let [a0, a1, a2, a3, a4, a5, a6, a7, a8, a9, a10, a11, a12, a13, a14, a15] = T, t;
      for (let k = 0; k < 4; k++) {
        t = a0 + a12; a4 ^= t << 7 | t >>> 25; t = a4 + a0; a8 ^= t << 9 | t >>> 23; t = a8 + a4; a12 ^= t << 13 | t >>> 19; t = a12 + a8; a0 ^= t << 18 | t >>> 14;
        t = a5 + a1; a9 ^= t << 7 | t >>> 25; t = a9 + a5; a13 ^= t << 9 | t >>> 23; t = a13 + a9; a1 ^= t << 13 | t >>> 19; t = a1 + a13; a5 ^= t << 18 | t >>> 14;
        t = a10 + a6; a14 ^= t << 7 | t >>> 25; t = a14 + a10; a2 ^= t << 9 | t >>> 23; t = a2 + a14; a6 ^= t << 13 | t >>> 19; t = a6 + a2; a10 ^= t << 18 | t >>> 14;
        t = a15 + a11; a3 ^= t << 7 | t >>> 25; t = a3 + a15; a7 ^= t << 9 | t >>> 23; t = a7 + a3; a11 ^= t << 13 | t >>> 19; t = a11 + a7; a15 ^= t << 18 | t >>> 14;
        t = a0 + a3; a1 ^= t << 7 | t >>> 25; t = a1 + a0; a2 ^= t << 9 | t >>> 23; t = a2 + a1; a3 ^= t << 13 | t >>> 19; t = a3 + a2; a0 ^= t << 18 | t >>> 14;
        t = a5 + a4; a6 ^= t << 7 | t >>> 25; t = a6 + a5; a7 ^= t << 9 | t >>> 23; t = a7 + a6; a4 ^= t << 13 | t >>> 19; t = a4 + a7; a5 ^= t << 18 | t >>> 14;
        t = a10 + a9; a11 ^= t << 7 | t >>> 25; t = a11 + a10; a8 ^= t << 9 | t >>> 23; t = a8 + a11; a9 ^= t << 13 | t >>> 19; t = a9 + a8; a10 ^= t << 18 | t >>> 14;
        t = a15 + a14; a12 ^= t << 7 | t >>> 25; t = a12 + a15; a13 ^= t << 9 | t >>> 23; t = a13 + a12; a14 ^= t << 13 | t >>> 19; t = a14 + a13; a15 ^= t << 18 | t >>> 14;
      }
      [a0, a1, a2, a3, a4, a5, a6, a7, a8, a9, a10, a11, a12, a13, a14, a15].forEach((v, i) => { T[i] += v; }); Y.set(T, 16 * (b % 2 ? r + (b >> 1) : b >> 1));
    } X.set(Y);
  };
  for (let i = 0; i < N; i++) { V.set(X, i * n); mix(); }
  for (let i = 0; i < N; i++) { const j = (X[n - 16] & (N - 1)) * n; for (let k = 0; k < n; k++) X[k] ^= V[j + k]; mix(); }
  const o = new DataView(new ArrayBuffer(4 * n)); X.forEach((v, i) => o.setUint32(4 * i, v, true)); return new Uint8Array(o.buffer);
};

/* ---- libraries beside the standard one. Each comes the first time a program imports it ---- */
const PACKS = { flask: ['flask', 'werkzeug', 'jinja2', 'markupsafe', 'itsdangerous', 'click', 'blinker'], numpy: ['numpy'] };
const ASKS = Object.fromEntries(Object.entries(PACKS).map(([p, names]) => [p, new RegExp(`(?:^|[\\n;])[ \\t]*(?:from|import)[ \\t][^\\n]*\\b(?:${names.join('|')})\\b`)]));
export const wants = code => Object.keys(ASKS).filter(p => ASKS[p].test(code));
/* starts Python's own helpers, and gives a function that brings the libraries that a program needs. `text` and `bytes` read a file of this folder */
export const outfit = (py, text, bytes) => {
  py.registerJsModule('_romix', { romix }); py.runPython(HELPER); const have = {}, site = '/lib/python3.14/site-packages/', put = (f, d) => { py.FS.mkdirTree((site + f).replace(/\/[^/]*$/, '')); py.FS.writeFile(site + f, d); };
  const bring = async p => { const { text: T, wasm: W } = JSON.parse(await text(`packs/${p}.json`)); T.forEach(([f, s]) => put(f, s)); await Promise.all(W.map(async ([f, from]) => put(f, await bytes('packs/' + from)))); py.runPython(`import importlib; importlib.invalidate_caches(); import ${PACKS[p][0]}`); };
  return code => Promise.all(wants(code).map(p => have[p] ||= bring(p).catch(e => { delete have[p]; throw e; })));
};

/* The viewer does not serve archives, so the standard library travels as text and is packed into an (uncompressed) zip here. */
const TABLE = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
export const zip = files => {
  const te = new TextEncoder(), body = [], dir = []; let at = 0, size = 0;
  for (const [name, text] of files) {
    const n = te.encode(name), d = te.encode(text), sum = crc(d), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
    const put = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, sum, true); v.setUint32(o + 14, d.length, true); v.setUint32(o + 18, d.length, true); v.setUint16(o + 22, n.length, true); };
    h.setUint32(0, 0x04034b50, true); put(h, 4); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); put(c, 6); c.setUint32(42, at, true);
    body.push(h.buffer, n, d); dir.push(c.buffer, n); at += 30 + n.length + d.length; size += 46 + n.length;
  }
  const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  return new Blob([...body, ...dir, e.buffer], { type: 'application/zip' });
};
export const LOCK = { info: { abi_version: '2026_0', arch: 'wasm32', platform: 'emscripten_5_0_3', python: '3.14.2', version: '314.0.8' }, packages: {} };
