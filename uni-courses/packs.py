"""Packs the Python libraries that the courses use, so that the page can load them beside its Python.
Usage: packs.py <python_stdlib.zip from the pyodide package> <folder with one unpacked package per sub-folder> <folder with <pack>.txt lists>
The lists hold one file a line, as `sys.modules` gave them after a program that uses the library. Python files travel as text in one JSON file,
and the compiled parts, which are WebAssembly modules, beside it."""
import json, os, sys, zipfile
ZIP, SITE, LISTS = sys.argv[1:4]; RT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'track-city', 'uni', 'rt')
dump = lambda f, rows: open(f, 'w', encoding='utf8').write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')

# the standard library: what the page already has, and the modules asked for
F = os.path.join(RT, 'stdlib.json'); have = dict(json.load(open(F, encoding='utf8'))); z = zipfile.ZipFile(ZIP)
for name in open(os.path.join(LISTS, 'stdlib.txt')).read().split():
    for n in [x for x in z.namelist() if (x.startswith(name) if name.endswith('/') else x == name) and x.endswith('.py')] or sys.exit('no ' + name): have[n] = z.read(n).decode('utf8')
dump(F, sorted(have.items())); print('stdlib', len(have), 'files', os.path.getsize(F))

os.makedirs(os.path.join(RT, 'packs'), exist_ok=True)
for f in sorted(os.listdir(LISTS)):
    pack = f[:-4]
    if pack == 'stdlib' or not f.endswith('.txt'): continue
    text, wasm = [], []
    for name in open(os.path.join(LISTS, f)).read().split():
        top = next(d for d in sorted(os.listdir(SITE)) if os.path.exists(os.path.join(SITE, d, name))); data = open(os.path.join(SITE, top, name), 'rb').read()
        if name.endswith('.so'):
            flat = os.path.basename(name).split('.')[0] + '.wasm'; os.makedirs(os.path.join(RT, 'packs', pack), exist_ok=True); open(os.path.join(RT, 'packs', pack, flat), 'wb').write(data); wasm.append([name, f'{pack}/{flat}'])
        else: text.append([name, data.decode('utf8')])
    out = os.path.join(RT, 'packs', pack + '.json'); open(out, 'w', encoding='utf8').write(json.dumps({'text': text, 'wasm': wasm}, ensure_ascii=False, separators=(',', ':'))); print(pack, len(text), 'files', os.path.getsize(out), [os.path.getsize(os.path.join(RT, 'packs', w[1])) for w in wasm])
