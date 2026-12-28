/* Runs the student's Python and SQL in their own threads, and stops a program that never ends. */
const LIMIT = 5000, engines = {};
const HOW = { py: { url: './rt/pyworker.js', type: 'module' }, sql: { url: './rt/sqlworker.js' } };
const heard = []; export const onEngine = f => heard.push(f);
const tell = (kind, state) => { engines[kind] && (engines[kind].state = state); heard.forEach(f => f(kind, state)); };

const wake = kind => {
  const E = engines[kind] ||= { jobs: [], n: 0, state: 'off' }; if (E.w) return E;
  tell(kind, 'waking'); E.w = new Worker(new URL(HOW[kind].url, import.meta.url), HOW[kind].type ? { type: HOW[kind].type } : undefined);
  const dead = why => { E.w && E.w.terminate(); E.w = null; tell(kind, 'dead'); E.jobs.splice(0).forEach(j => { clearTimeout(j.t); j.done({ dead: why }); }); };
  E.w.onerror = e => { e.preventDefault && e.preventDefault(); dead(e.message || 'failed'); };
  E.w.onmessage = e => {
    const m = e.data; if (m.ready) { tell(kind, 'ready'); return; } if (m.dead) { dead(m.dead); return; }
    const j = E.jobs.find(x => x.msg.id === m.id); if (!j) return;
    if (m.began) { j.t = setTimeout(() => stop(kind, j), LIMIT); return; }
    clearTimeout(j.t); E.jobs.splice(E.jobs.indexOf(j), 1); j.done(m.error ? { dead: m.error } : { value: m.value });
  };
  return E;
};
/* ends the thread with the endless program in it; the jobs behind it start again in a new one */
const stop = (kind, j) => { const E = engines[kind]; E.w.terminate(); E.w = null; tell(kind, 'off'); E.jobs.splice(E.jobs.indexOf(j), 1); j.done({ slow: true }); if (E.jobs.length) { const N = wake(kind); E.jobs.forEach(x => N.w.postMessage(x.msg)); } };
const job = (kind, msg) => new Promise(done => { let E; try { E = wake(kind); } catch (e) { done({ dead: String(e.message || e) }); return; } const j = { msg: { ...msg, id: ++E.n }, done }; E.jobs.push(j); E.w.postMessage(j.msg); });

export const python = (name, ...args) => job('py', { name, args });
export const query = (make, sql) => job('sql', { make, sql });
export const warm = kind => { try { wake(kind); } catch { /* the first run will say so */ } };

/* what went wrong, in his words: the line, and what this kind of mistake usually means */
const MEAN = { SyntaxError: 'كتابة الأمر نفسها غلط. راجع القوسين والنقطتين وعلامات التنصيص.', IndentationError: 'المسافات في أول السطر مش مظبوطة.', TabError: 'خلطت Tab مع مسافات.', NameError: 'اسم مش متعرّف. ممكن غلطة إملائية، أو نسيت تعرّفه قبله.', TypeError: 'نوعين ما ينفعوش مع بعض، زي نص ورقم.', ValueError: 'النوع صح بس القيمة ما تنفعش، زي `int("abc")`.', IndexError: 'المكان ده بره القايمة.', KeyError: 'المفتاح ده مش في القاموس.', ZeroDivisionError: 'قسمة على صفر.', AttributeError: 'النوع ده مفيهوش الدالة دي.', EOFError: 'البرنامج مستني مدخل أكتر من اللي كتبته.', ModuleNotFoundError: 'المكتبة دي مش موجودة هنا. المكتبة القياسية بس.', RecursionError: 'الدالة بتنادي نفسها ومش بتقف.', UnboundLocalError: 'المتغيّر ده اتعمل جوه الدالة بعد ما استخدمته.', FileNotFoundError: 'الملف مش موجود.', TooMuch: 'البرنامج طبع كتير جدًا فوقفناه. راجع شرط الحلقة.', TooLong: 'الخطوات كتير جدًا على العرض خطوة خطوة.' };
export const trouble = r => r.slow ? { t: 'البرنامج فضل شغال أكتر من 5 ثواني فوقفناه', p: 'غالبًا حلقة مش بتخلص. راجع شرط الوقوف.' } : r.dead ? { t: 'مشغّل الكود ما قامش', p: 'اتأكد من النت وجرّب تاني.' } : null;
export const explain = err => err ? { t: `${err.type === 'TooMuch' || err.type === 'TooLong' ? '' : err.type + (err.msg ? ': ' + err.msg : '')}`, line: err.line, p: MEAN[err.type] || '' } : null;
