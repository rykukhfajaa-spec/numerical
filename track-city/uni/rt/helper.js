/* The Python side of the lab: runs a student's code, checks it with tests, or walks through it line by line.
   The page's worker and the course builder both use this same text, so a printed answer is always what Python really prints. */
export const HELPER = String.raw`
import sys, io, json, types, builtins, traceback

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
    if isinstance(e, SyntaxError): line = e.lineno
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

def go(src, feed='', echo=True):
    g, out, read = start(src, feed, echo); err = None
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

def check(src, tests):
    """tests: ['f', 'add(2, 3)', '5'] for a call, or ['io', input, output] for a whole program."""
    rows = []; base = None
    for kind, a, b in tests:
        if kind == 'io':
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

def call(name, args): return json.dumps({'run': run, 'check': check, 'walk': walk}[name](*json.loads(args)), ensure_ascii=False)
`;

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
