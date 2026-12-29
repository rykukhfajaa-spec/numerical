/* JavaScript in a thread of its own. The page ends this thread if a program never stops. */
import * as JS from './js.js';

postMessage({ ready: true });
onmessage = async e => {
  const { id, name, args } = e.data; postMessage({ id, began: true });
  try { postMessage({ id, value: await JS[name](...args) }); } catch (x) { postMessage({ id, error: String(x && x.message || x) }); }
};
