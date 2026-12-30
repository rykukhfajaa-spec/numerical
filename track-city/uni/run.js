/* Runs the student's Python, SQL and JavaScript in their own threads, and stops a program that never ends. */
const LIMIT = 5000, engines = {};
const HOW = { py: { url: './rt/pyworker.js', type: 'module' }, sql: { url: './rt/sqlworker.js' }, js: { url: './rt/jsworker.js', type: 'module' } };
const heard = []; export const onEngine = f => heard.push(f);
const tell = (kind, state) => { engines[kind] && (engines[kind].state = state); heard.forEach(f => f(kind, state)); };

const wake = kind => {
  const E = engines[kind] ||= { jobs: [], n: 0, state: 'off' }; if (E.w) return E;
  tell(kind, 'waking'); E.w = new Worker(new URL(HOW[kind].url, import.meta.url), HOW[kind].type ? { type: HOW[kind].type } : undefined);
  const dead = why => { E.w && E.w.terminate(); E.w = null; tell(kind, 'dead'); E.jobs.splice(0).forEach(j => { clearTimeout(j.t); j.done({ dead: why }); }); };
  E.w.onerror = e => { e.preventDefault && e.preventDefault(); dead(e.message || 'failed'); };
  E.w.onmessage = e => {
    const m = e.data; if (m.ready) { tell(kind, 'ready'); return; } if (m.loading) { tell(kind, 'waking'); return; } if (m.dead) { dead(m.dead); return; }
    const j = E.jobs.find(x => x.msg.id === m.id); if (!j) return;
    if (m.began) { j.t = setTimeout(() => stop(kind, j), LIMIT); return; }
    clearTimeout(j.t); E.jobs.splice(E.jobs.indexOf(j), 1); j.done(m.error ? { dead: m.error } : { value: m.value });
  };
  return E;
};
/* ends the thread with the endless program in it; the jobs behind it start again in a new one */
const stop = (kind, j) => { const E = engines[kind]; E.w.terminate(); E.w = null; tell(kind, 'off'); E.jobs.splice(E.jobs.indexOf(j), 1); j.done({ slow: true }); if (E.jobs.length) { const N = wake(kind); E.jobs.forEach(x => N.w.postMessage(x.msg)); } };
const job = (kind, msg) => new Promise(done => { let E; try { E = wake(kind); } catch (e) { done({ dead: String(e.message || e) }); return; } const j = { msg: { ...msg, id: ++E.n }, done }; E.jobs.push(j); E.w.postMessage(j.msg); });

/* name: 'run' (code, input), 'check' (code, tests) or 'walk' (code, input). JavaScript also takes the answers of the server it talks to */
export const program = (lang, name, ...args) => job(lang, { name, args: lang === 'js' ? args : args.slice(0, 2) });
export const query = (make, sql) => job('sql', { make, sql });
/* the libraries that a program needs are fetched the first time, and that is waited for apart from the program's own time */
export const warm = kind => { if (HOW[kind]) try { wake(kind); } catch { /* the first run will say so */ } };

/* what went wrong, in his words: the line, and what this kind of mistake usually means */
const MEAN = { SyntaxError: 'كتابة الأمر نفسها غلط. راجع القوسين والنقطتين وعلامات التنصيص.', IndentationError: 'المسافات في أول السطر مش مظبوطة.', TabError: 'خلطت Tab مع مسافات.', NameError: 'اسم مش متعرّف. ممكن غلطة إملائية، أو نسيت تعرّفه قبله.', TypeError: 'نوعين ما ينفعوش مع بعض، زي نص ورقم.', ValueError: 'النوع صح بس القيمة ما تنفعش، زي `int("abc")`.', IndexError: 'المكان ده بره القايمة.', KeyError: 'المفتاح ده مش في القاموس.', ZeroDivisionError: 'قسمة على صفر.', AttributeError: 'النوع ده مفيهوش الدالة دي.', EOFError: 'البرنامج مستني مدخل أكتر من اللي كتبته.', ModuleNotFoundError: 'المكتبة دي مش موجودة هنا. المكتبة القياسية بس.', NoApp: 'مفيش سيرفر في الكود. لازم يبقى فيه `app = Flask(__name__)`.', IntegrityError: 'قاعدة البيانات رفضت الصف: قيمة متكررة، أو ناقصة، أو بتشاور على صف مش موجود.', OperationalError: 'قاعدة البيانات ما فهمتش الجملة، أو الجدول مش موجود.', RecursionError: 'الدالة بتنادي نفسها ومش بتقف.', UnboundLocalError: 'المتغيّر ده اتعمل جوه الدالة بعد ما استخدمته.', FileNotFoundError: 'الملف مش موجود.', TooMuch: 'البرنامج طبع كتير جدًا فوقفناه. راجع شرط الحلقة.', TooLong: 'الخطوات كتير جدًا على العرض خطوة خطوة.' };
/* JavaScript gives one name to many mistakes, so its words are chosen by the message too; each browser words it a little differently */
const MEANJS = [[/^SyntaxError/, 'كتابة الكود نفسها غلط. راجع الأقواس والفواصل وعلامات التنصيص.'], [/constant variable|readonly|read-only/i, 'المتغيّر ده `const` فما ينفعش يتغيّر. استخدم `let`.'], [/before initialization|uninitialized/i, 'استخدمت الاسم قبل السطر اللي بيعرّفه.'], [/^ReferenceError/, 'اسم مش متعرّف. ممكن غلطة إملائية، أو نسيت تعرّفه قبله.'], [/is not a function/, 'بتنادي حاجة مش دالة. راجع الاسم، أو نوع القيمة.'], [/is not iterable/, 'القيمة دي ما ينفعش تلف عليها. راجع هي مصفوفة ولا لأ.'], [/null/, 'القيمة طلعت `null`. لو من `querySelector` يبقى مفيش عنصر بالاسم ده في الصفحة.'], [/undefined/, 'القيمة اللي قبل النقطة طلعت `undefined`. اطبعها وشوف جاية منين.'], [/Failed to fetch|Load failed|NetworkError/, 'الطلب ما وصلش للسيرفر. راجع العنوان.'], [/^TypeError/, 'القيمة نوعها مش اللي الكود مستنيه.'], [/call stack|recursion/i, 'الدالة بتنادي نفسها ومش بتقف.'], [/^RangeError/, 'رقم بره الحدود المسموحة.'], [/^TooSlow/, 'حلقة مش بتخلص. راجع شرط الوقوف.'], [/^NotFound/, 'العنصر ده مش موجود في الصفحة.']];
const meanjs = e => (MEANJS.find(([re]) => re.test(`${e.type}: ${e.msg}`)) || ['', ''])[1];
export const trouble = r => r.slow ? { t: 'البرنامج فضل شغال أكتر من 5 ثواني فوقفناه', p: 'غالبًا حلقة مش بتخلص. راجع شرط الوقوف.' } : r.dead ? { t: 'مشغّل الكود ما قامش', p: 'اتأكد من النت وجرّب تاني.' } : null;
export const explain = err => err ? { t: `${/^Too/.test(err.type) ? '' : err.type + (err.msg ? ': ' + err.msg : '')}`, line: err.line, p: (err.js && meanjs(err)) || MEAN[err.type] || '' } : null;
