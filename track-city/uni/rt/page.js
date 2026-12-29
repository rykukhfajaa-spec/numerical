/* The web side of the lab: puts his HTML, CSS and JavaScript together into one page, opens it in a frame of its own that cannot touch the site,
   and tests it there with real layout and real clicks. The course builder opens the same frames in a real browser. */
import { weave, broken, show, same, clock, shelf, server } from './js.js';
import { PICS } from './pics.js';

const base = s => /^[a-z]:|^file:|\\/i.test(s) ? '' : String(s || '').split(/[?#]/)[0].split('/').pop().replace(/\.(svg|png|jpe?g|webp|gif)$/i, ''), data = {}, pic = s => { const n = base(s); return PICS[n] ? data[n] ||= 'data:image/svg+xml,' + encodeURIComponent(PICS[n]) : ''; };
const lines = s => s.split('\n').length - 1, safe = s => JSON.stringify(s).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
const attr = (t, n) => { const m = new RegExp(`\\s${n}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(t); return m ? m[2] ?? m[3] ?? m[4] : null; };

/* ---- what runs inside the frame before anything of his: the console, the clock of a test, the small server, and the tests themselves ---- */
/* eslint-disable no-undef */
const inside = JOB => {
  const me = document.currentScript, send = (k, v) => parent.postMessage({ uni: JOB.id, k, v }, '*'), live = JOB.mode === 'live', C = clock(), wait = setTimeout.bind(window), seen = new WeakMap(), said = [], bad = []; let last = null, count = 0, tests = null, act = null;
  const hide = (n, v) => Object.defineProperty(window, n, { value: v, configurable: true, writable: true, enumerable: false }); me.remove();
  const line = e => e !== null && typeof e === 'object' ? seen.get(e) ?? null : last && last[0] === e ? last[1] : null, fail = x => { bad.push(x); if (bad.length < 20) send('err', x); };
  hide('__l', { n: 0 }); hide('__e', (e, n) => { if (e !== null && typeof e === 'object') { if (!seen.has(e)) seen.set(e, n); } else if (!last || last[0] !== e) last = [e, n]; }); hide('__bad', fail); hide('__tests', f => { tests = f; }); hide('__act', f => { act = f; });
  let t0 = 0, on = false; hide('__g', () => { if (!on) { on = true; t0 = performance.now(); wait(() => { on = false; }, 0); } else if (performance.now() - t0 > 1500) { const e = new Error(''); e.name = 'TooSlow'; throw e; } });
  const log = kind => (...a) => { const s = a.map(x => typeof x === 'string' ? x : show(x)).join(' '); said.push(s); if (++count < 300) send('log', [kind, s]); }; ['log', 'info', 'debug', 'dir', 'table'].forEach(k => { console[k] = log(''); }); console.warn = log('w'); console.error = log('e'); console.clear = () => { said.length = 0; send('clear'); };
  hide('alert', x => log('')('alert: ' + x)); hide('confirm', () => true); hide('prompt', () => null); hide('fetch', server(JOB.api, live ? wait : C.set)); hide('localStorage', shelf(JOB.store, s => send('store', s))); hide('sessionStorage', shelf());
  if (!live) { hide('setTimeout', C.set); hide('setInterval', C.every); hide('clearTimeout', C.clear); hide('clearInterval', C.clear); hide('requestAnimationFrame', f => C.set(() => f(C.now), 16)); hide('cancelAnimationFrame', C.clear); try { const s = new CSSStyleSheet(); s.replaceSync('*,*::before,*::after{transition:none!important;animation:none!important;scroll-behavior:auto!important}'); document.adoptedStyleSheets = [s]; } catch { /* an old browser: the page simply moves */ } }
  const tell = e => e instanceof Error ? { type: e.name, msg: e.message, line: line(e), js: 1 } : { type: 'Uncaught', msg: show(e), line: line(e), js: 1 };
  addEventListener('error', e => { const t = e.target; if (t && t !== window && t.localName) { if (t.localName === 'img') { const n = String(t.getAttribute('src') || '').split(/[?#]/)[0].split('/').pop().replace(/\.\w+$/, ''); if (JOB.pics[n]) t.src = JOB.pics[n]; } return; } e.preventDefault(); const x = e.error ? tell(e.error) : { type: 'Error', msg: e.message, line: null, js: 1 }; if (x.line === null && window.__l.n) x.line = window.__l.n; fail(x); }, true);
  addEventListener('unhandledrejection', e => { e.preventDefault(); fail(tell(e.reason)); });
  /* a link or a form that would leave the page says where it was going instead */
  addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented) return; const to = a.getAttribute('href'); e.preventDefault(); if (to.startsWith('#')) { const t = to === '#' ? document.body : document.getElementById(to.slice(1)); if (t) t.scrollIntoView({ behavior: live ? 'smooth' : 'auto' }); } else log('n')('اللينك بيفتح: ' + to); });
  addEventListener('submit', e => { if (e.defaultPrevented) return; e.preventDefault(); log('n')('الفورم اتبعت: ' + (new URLSearchParams(new FormData(e.target)).toString() ? [...new FormData(e.target)].map(([k, v]) => `${k}=${v}`).join(' & ') : 'من غير ولا بيان')); });
  addEventListener('message', e => { const m = e.data; if (e.source !== parent || !m || m.uni !== JOB.id) return; if ('css' in m) { let s = document.getElementById('knobs9'); if (!s) { s = document.createElement('style'); s.id = 'knobs9'; document.head.append(s); } s.textContent = m.css; tall(); } if (m.run) { try { new Function(m.run)(); } catch (x) { fail(tell(x)); } } });
  const tall = () => send('h', Math.ceil(document.documentElement.scrollHeight));

  /* what a test may say */
  const el = s => { const e = typeof s === 'string' ? document.querySelector(s) : s; if (!e) { const x = new Error(typeof s === 'string' ? s : ''); x.name = 'NotFound'; throw x; } return e; }, all = s => [...document.querySelectorAll(s)], flush = async () => { for (let i = 0; i < 4; i++) await new Promise(r => wait(r, 0)); };
  const run = async ms => { const end = C.now + ms; await flush(); for (let i = 0; i < 400 && C.next(end); i++) await flush(); }, shade = c => { const d = document.createElement('i'); d.style.color = c; document.body.append(d); const v = getComputedStyle(d).color; d.remove(); return v; };
  const rgb = c => (/rgba?\(([^)]+)\)/.exec(shade(c)) || ['', '0,0,0'])[1].split(/[ ,/]+/).map(Number), lum = ([r, g, b]) => { const f = x => (x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const behind = e => { for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c.length < 4 || c[3] > 0.99) return c; } return [255, 255, 255]; };
  const T = {
    $: s => document.querySelector(s), $$: all, count: s => all(s).length, text: s => el(s).textContent.trim().replace(/\s+/g, ' '), texts: s => all(s).map(e => e.textContent.trim().replace(/\s+/g, ' ')), attr: (s, n) => el(s).getAttribute(n === 'src' && el(s).dataset.file ? 'data-file' : n), value: s => el(s).value,
    css: (s, p) => getComputedStyle(el(s)).getPropertyValue(p) || getComputedStyle(el(s))[p], px: (s, p) => Math.round(parseFloat(getComputedStyle(el(s)).getPropertyValue(p)) * 10) / 10, color: c => shade(c), box: s => { const r = el(s).getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; },
    contrast: s => { const e = el(s), a = lum(rgb(getComputedStyle(e).color)), b = lum(behind(e)); return Math.round((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) * 100) / 100; }, seen: s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && +c.opacity > 0; },
    click: async s => { el(s).click(); await flush(); return true; }, type: async (s, v) => { const e = el(s); e.focus(); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); await flush(); return true; }, check: async (s, v = true) => { const e = el(s); if (e.checked !== v) e.click(); await flush(); return true; },
    submit: async s => { const f = el(s); if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); await flush(); return true; }, press: async (k, s) => { const o = { key: k, code: k.length === 1 ? 'Key' + k.toUpperCase() : k, bubbles: true, cancelable: true }, e = s ? el(s) : document.body; e.dispatchEvent(new KeyboardEvent('keydown', o)); e.dispatchEvent(new KeyboardEvent('keyup', o)); await flush(); return true; },
    after: async ms => { await run(ms); return true; }, logs: () => said.slice(), store: k => { const v = localStorage.getItem(k); try { return JSON.parse(v); } catch { return v; } }, wide: () => document.documentElement.scrollWidth <= innerWidth, whole: () => !!JOB.full
  };
  const settle = async () => { await flush(); for (let i = 0; i < 60 && C.next(1200); i++) await flush(); };
  /* the page as a list, to tell whether two programs draw the same thing */
  const LOOK = ['display', 'color', 'background-color', 'font-size', 'font-weight', 'font-style', 'font-family', 'text-align', 'text-decoration-line', 'line-height', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'box-shadow', 'opacity', 'transform', 'position', 'z-index', 'list-style-type', 'object-fit', 'overflow-x', 'cursor', 'gap', 'justify-content', 'align-items', 'flex-grow', 'flex-wrap', 'direction', 'background-image', 'visibility', 'transition-duration'];
  const list = () => { const out = [], go = (e, d) => { if (/^(script|style|link|meta|title)$/.test(e.localName)) { if (e.localName !== 'style' && e.localName !== 'script') out.push(d + e.localName + [...e.attributes].map(a => `[${a.name}=${a.value}]`).sort().join('') + e.textContent.trim()); return; } const r = e.getBoundingClientRect(), c = getComputedStyle(e); out.push(d + e.localName + [...e.attributes].filter(a => a.name !== 'style').map(a => `[${a.name}=${a.value.trim().replace(/\s+/g, ' ')}]`).sort().join('') + [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim().replace(/\s+/g, ' ')).join('|') + ` ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)} ` + LOOK.map(k => c.getPropertyValue(k)).join(';')); [...e.children].forEach(k => go(k, d + ' ')); }; go(document.documentElement, ''); return out.join('\n'); };
  addEventListener('load', async () => {
    if (live) { tall(); if (window.ResizeObserver) new ResizeObserver(tall).observe(document.documentElement); send('ready'); return; }
    await settle(); if (act) { try { await act(T)(); await settle(); } catch (e) { fail(e && e.name === 'NotFound' ? { type: 'NotFound', msg: e.message, line: null, js: 1 } : tell(e)); } } if (JOB.mode === 'snap') { send('done', { list: list(), log: said, err: bad[0] || null, h: Math.ceil(document.documentElement.scrollHeight), w: document.documentElement.scrollWidth }); return; }
    const rows = [], F = tests ? tests(T) : []; for (const [go, want] of F) { try { const v = await go(), w = await want(); rows.push({ ok: same(v, w) || (typeof v === 'number' && typeof w === 'number' && Math.abs(v - w) <= 1), got: show(v), err: null }); } catch (e) { rows.push({ ok: false, got: '', err: e && e.name === 'NotFound' ? { type: 'NotFound', msg: e.message, line: null, js: 1 } : tell(e) }); } } send('done', { rows, err: bad[0] || null });
  });
};
/* eslint-enable no-undef */

/* ---- the page itself. parts: {html, css, js}; a piece of HTML gets a plain page around it, and a whole page is left as he wrote it ---- */
const FULL = /<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i, PLAIN = 'body{font-family:system-ui,"Segoe UI",Tahoma,sans-serif;margin:12px;line-height:1.5}*{box-sizing:border-box}button,input,select,textarea{font:inherit}';
const script = (code, first = 0) => { try { return weave(code, 'page').replace(/<\/script/gi, '<\\/script'); } catch (e) { if (!e.loc) throw e; const x = broken(e, code); x.line += first; return `__bad(${safe(x)})`; } };
export const assemble = (parts, job) => {
  let { html = '', css = '', js = '' } = parts; const full = FULL.test(html), strict = !!job.strict; let missed = [];
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (all, a, code, i) => { const src = attr(' ' + a, 'src'), type = attr(' ' + a, 'type'); if (src !== null) { if (!/(^|\/)script\.js$/.test(src)) return ''; const t = js; js = ''; return `<script${/\bdefer\b/.test(a) ? ' data-late' : ''}>${script(t)}</script>`; } if (type && !/javascript|module/i.test(type)) return all; return `<script>${script(code, lines(html.slice(0, i)) + lines(all.slice(0, all.indexOf('>') + 1)))}</script>`; });
  html = html.replace(/<link\b[^>]*>/gi, t => { if (!/stylesheet/i.test(attr(t, 'rel') || '')) return t; if (!/(^|\/)style\.css$/.test(attr(t, 'href') || '')) return ''; const c = css; css = ''; return `<style>${c.replace(/<\/style/gi, '')}</style>`; });
  /* a script in the head marked defer runs after the page, as in a real browser */
  const late = []; html = html.replace(/<script data-late>([\s\S]*?)<\/script>/g, (_, c) => { late.push(c); return ''; }); const end = late.map(c => `<script>${c}</script>`).join('');
  html = html.replace(/(<img\b[^>]*?\ssrc\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+)/gi, (all, a, v) => { const n = v.replace(/^["']|["']$/g, ''), d = pic(n); return d ? `${a}"${d}" data-file="${n.replace(/"/g, '')}"` : all; }); const paint = s => s.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (all, _, n) => { const d = pic(n); return d ? `url("${d}")` : all; }); html = html.replace(/<style\b([^>]*)>([\s\S]*?)<\/style\s*>/gi, (_, a, c) => `<style${a}>${paint(c)}</style>`).replace(/(\sstyle\s*=\s*")([^"]*)"/gi, (_, a, c) => `${a}${paint(c).replace(/"/g, "'")}"`);
  if (strict) { if (css.trim()) missed.push('style.css'); if (js.trim()) missed.push('script.js'); css = js = ''; }
  const sheet = css ? `<style>${paint(css).replace(/<\/style/gi, '')}</style>` : '', code = js ? `<script>${script(js)}</script>` : '', J = { id: job.id, mode: job.mode, full, api: job.api || {}, store: job.store || {}, pics: Object.fromEntries(Object.keys(PICS).filter(n => (parts.js || '').includes(n) || /<script/i.test(parts.html || '')).map(n => [n, pic(n)])) };
  const names = '({$,$$,count,text,texts,attr,value,css,px,color,box,contrast,seen,click,type,check,submit,press,after,logs,store,wide,whole})=>', T = job.act ? `<script>document.currentScript.remove();__act(${names}async()=>{${job.act.split(/\s;\s/).map(x => `await (${x});`).join('')}})</script>` : job.tests ? `<script>document.currentScript.remove();__tests(${names}[${job.tests.map(([, , a, b]) => { const S = a.split(/\s;\s/), last = S.pop(); return `[async()=>{${S.map(x => `await (${x});`).join('')}return (${last}\n)},async()=>(${b}\n)]`; }).join(',')}])</script>` : '';
  const boot = `<script>(()=>{const show=${show};const same=${same};const clock=${clock};const shelf=${shelf};const server=${server};(${inside})(${safe(J)})})()</script>`;
  let doc; if (!full) doc = `<!DOCTYPE html><html lang="ar" dir="${job.dir || 'rtl'}"><head><meta charset="utf-8">${boot}<title>صفحة</title><style>${PLAIN}</style>${sheet}</head><body>${html}${code}${end}${T}</body></html>`;
  else { const D = /^\s*<!doctype[^>]*>/i.exec(html), at = D ? D[0].length : 0; doc = html.slice(0, at) + boot + html.slice(at); doc = sheet ? /<\/head\s*>/i.test(doc) ? doc.replace(/<\/head\s*>/i, m => sheet + m) : doc + sheet : doc; const tail = code + end + T; doc = /<\/body\s*>(?![\s\S]*<\/body)/i.test(doc) ? doc.replace(/<\/body\s*>(?![\s\S]*<\/body)/i, m => tail + m) : doc + tail; }
  return { doc, missed };
};

/* ---- a frame, and what it says ---- */
let made = 0;
export const frame = (parts, job, on = {}) => {
  const id = 'w' + ++made + Math.random().toString(36).slice(2, 7), { doc, missed } = assemble(parts, { ...job, id }), el = document.createElement('iframe'); el.setAttribute('sandbox', 'allow-scripts allow-forms'); el.setAttribute('title', job.title || 'الصفحة'); el.srcdoc = doc;
  const hear = e => { const m = e.data; if (e.source !== el.contentWindow || !m || m.uni !== id) return; if (on[m.k]) on[m.k](m.v); }; addEventListener('message', hear);
  return { el, missed, send: m => el.contentWindow && el.contentWindow.postMessage({ ...m, uni: id }, '*'), close: () => { removeEventListener('message', hear); el.remove(); } };
};
/* a hidden one of a given width: resolves with what it found, or {slow} when it never answers */
const hidden = (parts, job, w) => new Promise(done => { const F = frame(parts, job, { done: v => { clearTimeout(t); F.close(); done(v); } }), t = setTimeout(() => { F.close(); done({ slow: true }); }, 6000); F.el.style.cssText = `position:absolute;top:0;left:-12000px;width:${w}px;height:${job.h || 700}px;border:0;visibility:hidden`; F.el.tabIndex = -1; F.el.setAttribute('aria-hidden', 'true'); document.body.append(F.el); });

export const snap = (parts, { w = 800, ...o } = {}) => hidden(parts, { ...o, mode: 'snap' }, w);
/* tests: ['p', what it means, expression, expected, width]. One that does something before it looks gets a fresh page */
export const test = async (parts, tests, o = {}) => {
  const sets = {}, busy = t => /\s;\s|\b(click|type|check|submit|press|after)\(/.test(t[2]); tests.forEach((t, i) => (sets[busy(t) ? 'n' + i : 'w' + (t[4] || 0)] ||= []).push(i)); const out = new Array(tests.length); let slow = false;
  await Promise.all(Object.values(sets).map(async I => { const r = await hidden(parts, { ...o, mode: 'check', tests: I.map(i => tests[i]) }, tests[I[0]][4] || o.w || 800); if (r.slow) { slow = true; return; } I.forEach((i, k) => { out[i] = { ...(r.rows[k] || { ok: false, got: '', err: r.err }), page: r.err }; }); })); return slow ? { slow: true } : { value: out };
};
