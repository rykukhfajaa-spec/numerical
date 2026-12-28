/* Real Python in its own thread. The page ends this thread if a program never stops. */
import { loadPyodide } from './pyodide.mjs';
import { HELPER, LOCK, zip } from './helper.js';

const boot = (async () => {
  const files = await (await fetch(new URL('./stdlib.json', import.meta.url))).json(), url = URL.createObjectURL(zip(files));
  const py = await loadPyodide({ indexURL: new URL('./', import.meta.url).href, stdLibURL: url, lockFileContents: LOCK });
  URL.revokeObjectURL(url); py.runPython(HELPER); return py.globals.get('call');
})();
boot.then(() => postMessage({ ready: true }), e => postMessage({ dead: String(e && e.message || e) }));
onmessage = async e => {
  const { id, name, args } = e.data; let call;
  try { call = await boot; } catch { return; }
  postMessage({ id, began: true });
  try { postMessage({ id, value: JSON.parse(call(name, JSON.stringify(args))) }); } catch (x) { postMessage({ id, error: String(x && x.message || x) }); }
};
