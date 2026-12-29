/* Shared by every page of the city: the way back to the map, the owner's logo, saved progress and the voice. */
window.CityLink = (() => {
  'use strict';
  const LS = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };
  const use = n => { try { return window.claude && claude.use ? Promise.resolve(claude.use(n)).catch(() => null) : Promise.resolve(null); } catch { return Promise.resolve(null); } };
  const root = document.currentScript.src.replace(/city\/bar\.js.*$/, '');
  const dbReady = use('db');
  let saved = null; const listeners = [];
  const state = ok => { if (saved === ok) return; saved = ok; listeners.forEach(f => f(ok)); };
  const onState = f => { listeners.push(f); if (saved !== null) f(saved); };
  const same = (x, y) => { if (x === y) return true; if (!x || !y || typeof x !== 'object' || typeof y !== 'object') return false; const a = Object.keys(x); return a.length === Object.keys(y).length && a.every(k => same(x[k], y[k])); };

  /* A box is one stored document that holds a map {key: value}. The page works on its copy on this device at once.
     Every change also stays in `out` until the site has stored it, and is laid over what the site holds,
     so a slow connection or a second device never wipes older progress. */
  const boxes = {};
  const box = (path, apply) => {
    if (boxes[path]) { if (apply) { boxes[path].fns.push(apply); if (boxes[path].base) apply(boxes[path].map); } return boxes[path]; }
    const K = 'city:' + path, kept = LS.get(K, {}) || {};
    const b = boxes[path] = { map: kept.v || {}, out: kept.o || {}, base: null, busy: false, fns: apply ? [apply] : [] };
    const lay = () => { const m = { ...b.base }; for (const k in b.out) { if (b.out[k] === null) delete m[k]; else m[k] = b.out[k]; } return m; };
    const keep = () => LS.set(K, { v: b.map, o: b.out });
    const send = async () => {
      if (b.busy || !b.base || !Object.keys(b.out).length) return;
      const m = lay(), out = { ...b.out };
      if (same(m, b.base)) { b.out = {}; keep(); return; }
      b.busy = true;
      try { await (await dbReady).doc(path).set({ v: m }); b.base = m; for (const k in out) if (b.out[k] === out[k]) delete b.out[k]; keep(); state(true); b.busy = false; send(); } catch { b.busy = false; state(false); }
    };
    b.put = more => { for (const k in more) { if (more[k] === null) delete b.map[k]; else b.map[k] = more[k]; b.out[k] = more[k]; } keep(); clearTimeout(b.wait); b.wait = setTimeout(send, 300); };
    b.set = (k, v) => b.put({ [k]: v });
    /* takes the page's whole state (or the part `mine` names) and stores only what differs */
    b.match = (now, mine = () => true) => { const d = {}; for (const k in b.map) if (mine(k) && !(k in now)) d[k] = null; for (const k in now) if (!same(b.map[k], now[k])) d[k] = now[k]; if (Object.keys(d).length) b.put(d); };
    b.has = k => Object.prototype.hasOwnProperty.call(b.map, k);
    dbReady.then(db => {
      if (!db) { state(false); return; }
      try {
        db.doc(path).onSnapshot(s => {
          if (s.metadata && s.metadata.fromCache) return;
          const d = s.exists ? s.data() : null; state(true); if (b.busy && s.metadata && s.metadata.hasPendingWrites) return;
          b.base = d && d.v && typeof d.v === 'object' ? { ...d.v } : {}; const m = lay(), news = !same(m, b.map); b.map = m; keep();
          if (news) b.fns.forEach(f => f(b.map)); send();
        }, () => state(false));
      } catch { state(false); }
    });
    return b;
  };
  /* changes another page could not store before it was closed */
  const leftovers = () => { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('city:') && !boxes[k.slice(5)] && Object.keys((LS.get(k, {}) || {}).o || {}).length) box(k.slice(5)); } } catch { /* private window */ } };

  /* how much of each district is done, where the reader was last, and the logo */
  const share = box('site/share'), place = box('site/place'), look = box('site/look');
  const shareFns = [], tell = () => shareFns.forEach(f => f(share.map, place.map.at || null));
  share.fns.push(tell); place.fns.push(tell); look.fns.push(m => applyLogo(m.logo ? '/_blob/' + m.logo : ''));
  const report = (id, done, total) => { const v = { done, total }; if (same(share.map[id], v) || (!share.map[id] && !done)) return; share.set(id, v); tell(); };
  const here = (id, title, hash) => { const v = { id, title, hash: hash || '' }; if (same(place.map.at, v)) return; place.set('at', v); tell(); };
  const onShare = f => { shareFns.push(f); f(share.map, place.map.at || null); };

  /* the logo: an uploaded picture once there is one, the drawn letter until then */
  const MARK = '<svg viewBox="0 0 64 50" aria-hidden="true"><path d="M58 9v16c0 11-6 16-17 16H22C10 41 6 35 6 25" fill="none" stroke="var(--mark,#e5412d)" stroke-width="10" stroke-linecap="round"/><path d="M58 9v16c0 11-6 16-17 16H22C10 41 6 35 6 25" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="3.4 4.4"/><circle cx="25" cy="14" r="5.6" fill="var(--mark,#e5412d)"/><circle cx="39" cy="14" r="5.6" fill="var(--mark,#e5412d)"/></svg>';
  let logo = look.map.logo ? '/_blob/' + look.map.logo : ''; const logoFns = [];
  const paintLogo = () => document.querySelectorAll('[data-logo]').forEach(el => {
    if (!logo) { el.innerHTML = MARK; return; }
    const im = new Image(); im.alt = ''; im.onerror = () => { el.innerHTML = MARK; }; im.onload = () => { el.replaceChildren(im); }; im.src = logo;
  });
  const applyLogo = url => { if (url === logo) return; logo = url; paintLogo(); logoFns.forEach(f => f(logo)); };
  const onLogo = f => { logoFns.push(f); f(logo); };
  const setLogo = async file => {
    const a = await Promise.race([use('assets'), new Promise(r => setTimeout(r, 15000, null))]); if (!a) return { error: 'off' };
    try { const r = await a.upload(file); look.set('logo', r.id); applyLogo('/_blob/' + r.id); return { ok: true }; } catch (e) { return { error: (e && e.code) || 'failed', message: (e && e.message) || '' }; }
  };
  const clearLogo = () => { look.set('logo', null); applyLogo(''); };

  /* reading aloud: the device's own voice when it has one for the language, the viewer's otherwise */
  const TAG = { de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it-IT', zh: 'zh-CN', en: 'en-US' };
  let ttsReady = null;
  const voices = () => { try { return speechSynthesis.getVoices(); } catch { return []; } }; voices();
  /* true once the device's voice has really started; some browsers list voices and stay silent */
  const aloud = (text, v, slow) => new Promise(done => {
    try {
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text), t = setTimeout(done, 2500, false); u.voice = v; u.lang = v.lang; u.rate = slow ? 0.65 : 0.92;
      u.onstart = () => { clearTimeout(t); done(true); }; u.onerror = e => { clearTimeout(t); done(e.error === 'canceled' || e.error === 'interrupted'); }; speechSynthesis.speak(u);
    } catch { done(false); }
  });
  let turn = 0;
  const say = async (text, lang, slow) => {
    const mine = ++turn, all = voices().filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(lang)), v = all.find(x => x.lang.replace('_', '-') === TAG[lang]) || all[0];
    if (v && await aloud(text, v, slow)) return true; if (mine !== turn) return true;
    ttsReady = ttsReady || use('tts'); const t = await Promise.race([ttsReady, new Promise(r => setTimeout(r, 6000, null))]); if (!t || mine !== turn) return !!v || mine !== turn;
    if (v) speechSynthesis.cancel();
    try { await t.speak(text, { language: lang, rate: slow ? 0.7 : 0.92 }); return true; } catch { return mine !== turn; }
  };
  const toast = msg => { let t = document.getElementById('cityToast'); if (!t) { t = document.createElement('p'); t.id = 'cityToast'; t.setAttribute('role', 'status'); document.body.append(t); } t.textContent = msg; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 3600); };
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-say]'); if (!b) return; e.preventDefault();
    b.classList.add('speaking'); const ok = await say(b.dataset.say, b.dataset.lang, b.hasAttribute('data-slow')); setTimeout(() => b.classList.remove('speaking'), 900);
    if (!ok) toast('الجهاز ده مفيهوش صوت للغة دي. جرّب من متصفح تاني.');
  });

  const night = () => { const t = document.documentElement.dataset.theme; return t === 'dark' || t === 'light' ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
  const onTheme = f => { let was = night(); const go = () => { const n = night(); if (n !== was) { was = n; f(n); } }; new MutationObserver(go).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', go); };
  /* a district that also has its own system at the university links to it, in the bar and before the other districts */
  const lead = s => { if (!s || !s.sys) return ''; const [hash, short, what] = s.sys, url = `${root}uni/index.html#${hash}`; document.querySelectorAll('.citybar > a[href$="#districts"]').forEach(a => { const x = document.createElement('a'); x.className = 'sys'; x.href = url; x.textContent = short; a.before(x); a.classList.add('map'); }); return `<a class="sys" href="${url}"><span><b>${what}</b><span>جدول بمواعيد، وكويز قبل كل محاضرة، وميدترم وفاينل، ودرجات.</span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg></a>`; };
  /* the other districts at the end of a page; the wide card is the next stop of the train */
  const onward = () => document.querySelectorAll('[data-next]').forEach(el => {
    const S = window.CITY_STOPS || [], at = S.findIndex(s => s.id === el.dataset.next); if (at < 0) return;
    const rest = [...S.slice(at + 1), ...S.slice(0, at)], pic = s => `${root}city/shot/${s.id}-${night() ? 'night' : 'day'}-s.jpg`;
    el.innerHTML = lead(S[at]) + '<h2>كمّل في حي تاني</h2><ul>' + rest.map((s, i) => `<li><a href="${root}${s.url}" style="--hue:${s.hue}"><img src="${pic(s)}" width="600" height="400" alt="" loading="lazy"><span class="lab"><b>${s.name}</b>${i ? '' : '<small>المحطة الجاية</small>'}<span class="lit" aria-hidden="true">${'<i></i>'.repeat(10)}</span></span></a></li>`).join('') + '</ul>';
    onShare(all => el.querySelectorAll('li a').forEach((a, i) => { const v = all[rest[i].id], n = v && v.total && v.done ? Math.max(1, Math.round(Math.min(1, v.done / v.total) * 10)) : 0; a.querySelectorAll('.lit i').forEach((x, j) => x.classList.toggle('on', j < n)); }));
    onTheme(() => el.querySelectorAll('img').forEach((im, i) => { im.src = pic(rest[i]); }));
  });
  const boot = () => { paintLogo(); leftovers(); onward(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  return { LS, use, box, onState, report, here, onShare, onLogo, setLogo, clearLogo, say, toast, night, onTheme, root };
})();
