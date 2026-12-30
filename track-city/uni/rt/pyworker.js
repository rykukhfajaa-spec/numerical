/* Real Python in its own thread. The page ends this thread if a program never stops. */
import { loadPyodide } from './pyodide.mjs';
import { LOCK, zip, outfit, wants } from './helper.js';

const file = async (f, how) => { const r = await fetch(new URL('./' + f, import.meta.url)); if (!r.ok) throw new Error(f + ' ' + r.status); return how === 'text' ? r.text() : new Uint8Array(await r.arrayBuffer()); };
const boot = (async () => {
  const url = URL.createObjectURL(zip(JSON.parse(await file('stdlib.json', 'text'))));
  const py = await loadPyodide({ indexURL: new URL('./', import.meta.url).href, stdLibURL: url, lockFileContents: LOCK });
  URL.revokeObjectURL(url); const stock = outfit(py, f => file(f, 'text'), file); return { stock, call: py.globals.get('call') };
})();
boot.then(() => postMessage({ ready: true }), e => postMessage({ dead: String(e && e.message || e) }));
/* one job after another: a job may have to wait for a library that it is the first to need */
const got = new Set(); let last = Promise.resolve();
onmessage = e => { last = last.then(async () => {
  const { id, name, args } = e.data; let P;
  try { P = await boot; } catch { return; }
  try { const more = wants(args[0]).filter(x => !got.has(x)); if (more.length) { postMessage({ loading: more }); await P.stock(args[0]); more.forEach(x => got.add(x)); postMessage({ ready: true }); } } catch (x) { postMessage({ id, error: String(x && x.message || x) }); return; }
  postMessage({ id, began: true });
  try { postMessage({ id, value: JSON.parse(P.call(name, JSON.stringify(args))) }); } catch (x) { postMessage({ id, error: String(x && x.message || x) }); }
}); };
