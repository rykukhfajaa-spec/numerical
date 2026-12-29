/* The hub: loads the 3D city, ties the scroll to the train, and fills the board, the daily word and the search. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), STOPS = window.CITY_STOPS, LINK = window.CityLink;
  const E = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9H3zm13.5-1.6 1.6-1.6a9 9 0 0 1 0 12.4l-1.6-1.6a6.7 6.7 0 0 0 0-9.2z"/></svg>';
  const GO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>';
  const FILE = { Python: 'main.py', SQL: 'query.sql', 'C++': 'solve.cpp', Git: 'terminal' };
  const paint = s => E(s).replace(/&#39;[^&]*&#39;|&#34;[^&]*&#34;/g, m => `<span class="s">${m}</span>`).replace(/[\u0600-\u06ff][\u0600-\u06ff ]*[\u0600-\u06ff]/g, m => `<span class="ar">${m}</span>`).replace(/(#(?!\d).*)$/, '<span class="c">$1</span>').replace(/\b(SELECT|AS|cout|git)\b/g, '<span class="k">$1</span>').replace(/\b(print|pull)\b/g, '<span class="f">$1</span>');

  /* ---- cards, board, footer ---- */
  const SHEET = '<p class="mcq" aria-hidden="true"><b>1</b><i>أ</i><i class="on">ب</i><i>ج</i><i>د</i></p>';
  const hello = s => s.id === 'uni' ? SHEET : s.code ? `<p class="hi"><button type="button" data-say="${E(s.hi)}" data-lang="${s.code}" aria-label="اسمع ${E(s.hi)}"><bdi lang="${s.code}">${E(s.hi)}</bdi>${SPK}</button><span>${E(s.hiAr)}</span></p>`
    : `<figure class="code" dir="ltr"><figcaption><i></i><i></i><i></i>${FILE[s.lang]}</figcaption><pre><code>${paint(s.hi)}</code></pre></figure>`;
  const wins = id => `<div class="wins" data-wins="${id}">${'<b></b>'.repeat(10)}<span></span></div>`;
  $('stops').innerHTML = STOPS.map((s, i) => `<article class="step" id="s-${s.id}" style="--hue:${s.hue}"><div class="card"><h2>${E(s.name)}</h2>${hello(s)}<p>${E(s.text)}</p><p class="in2">${E(s.in)}</p>${wins(s.id)}
    <div class="acts"><a class="btn main" href="${s.url}">ادخل الحي</a>${STOPS[i + 1] ? `<a class="next" href="#s-${STOPS[i + 1].id}">الجاية: ${E(STOPS[i + 1].name)}</a>` : '<a class="next" href="#skyline">شوف المدينة كلها</a>'}</div></div></article>`).join('');
  $('board').innerHTML = STOPS.map(s => `<li style="--hue:${s.hue}"><a href="${s.url}"><i class="dot"></i><strong>${E(s.name)}</strong><span class="in2">${E(s.in)}</span>${wins(s.id)}${GO}</a></li>`).join('');
  $('foot').innerHTML = STOPS.map(s => `<li><a href="${s.url}">${E(s.page)}</a></li>`).join('');
  $('pins').innerHTML = STOPS.map(s => `<a href="${s.url}" style="--hue:${s.hue}" tabindex="-1" aria-hidden="true">${E(s.name)}</a>`).join('');
  $('lamps').innerHTML = '<b></b>'.repeat(10);

  /* ---- progress ---- */
  let city = null, share = {};
  LINK.onShare((all, place) => {
    share = all;
    for (const s of STOPS) {
      const v = all[s.id], part = v && v.total ? clamp(v.done / v.total) : 0, on = part ? Math.max(1, Math.round(part * 10)) : 0;
      document.querySelectorAll(`[data-wins="${s.id}"]`).forEach(w => { w.querySelectorAll('b').forEach((b, i) => b.classList.toggle('on', i < on)); w.querySelector('span').textContent = part ? (part < 0.01 ? 'بدأت' : Math.round(part * 100) + '%') : 'لسه ما بدأتش'; });
      if (city) city.setShare(s.id, part);
    }
    const s = place && STOPS.find(x => x.id === place.id);
    if (s) { $('resume').textContent = 'كمّل: ' + (place.title || s.name); $('resume').href = s.url + (/^[A-Za-z0-9-]+$/.test(place.hash || '') ? '#' + place.hash : ''); }
  });
  LINK.onState(ok => { $('sv').textContent = ok ? 'تقدمك متخزّن مع الموقع، وهتلاقيه على أي جهاز تفتحه من حسابك.' : 'تقدمك محفوظ على الجهاز ده بس.'; });

  /* ---- the logo ---- */
  const note = t => { $('logoNote').textContent = t; };
  LINK.onLogo(url => { $('logoClear').hidden = !url; if (city) city.setLogo(url); });
  $('logoFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    note('بنرفع اللوجو…'); const r = await LINK.setLogo(f);
    note(r.ok ? 'اللوجو طلع على النصب وفوق في كل الصفحات.' : r.error === 'off' ? 'الرفع بيشتغل لما تفتح الموقع من حسابك في Claude.' : r.message || 'الصورة ما اترفعتش. جرّب صورة أصغر أو PNG.');
  });
  $('logoClear').addEventListener('click', () => { LINK.clearLogo(); note('رجع حرف التاء مكانه.'); });

  /* ---- scroll drives the train ---- */
  const tour = $('tour'), steps = [...document.querySelectorAll('.step')]; let tops = [], still = -1;
  const TALL = () => innerWidth / (innerHeight - 56) < 0.86, fit = () => document.body.classList.toggle('tall', TALL()); fit();
  const measure = () => { const base = tour.getBoundingClientRect().top + scrollY - 56; tops = steps.map(s => s.offsetTop + base); };
  const stillNames = ['hero', 'square', ...STOPS.map(s => s.id), 'hero'];
  const showStill = k => { if (still === k) return; still = k; const box = $('stills'), src = `city/shot/${stillNames[k]}-${LINK.night() ? 'night' : 'day'}.jpg`; let im = box.querySelector(`[data-src="${src}"]`); if (!im) { im = new Image(); im.alt = ''; im.dataset.src = src; im.src = src; if (stillNames[k] === 'hero') im.className = 'wide'; box.append(im); } const on = () => { if (still === k) box.querySelectorAll('img').forEach(x => x.classList.toggle('on', x === im)); }; if (im.complete && im.naturalWidth) on(); else im.onload = on; };
  let mode = 'boot';
  const onScroll = () => {
    if (!tops.length) return; const y = scrollY; let k = 0; while (k < tops.length - 1 && y >= tops[k + 1]) k++;
    const b = tops[k + 1] === undefined ? tops[k] + innerHeight : tops[k + 1], u = k === tops.length - 1 ? k : k + clamp((y - tops[k]) / (b - tops[k]));
    if (city) city.setTour(calm ? Math.round(u) : u); else if (mode === 'still') showStill(Math.round(u));
  };
  addEventListener('scroll', onScroll, { passive: true });
  const lift = () => {
    const tall = TALL(), panel = document.querySelector('.panel').offsetHeight, H = $('stage').clientHeight || 1; $('stills').style.setProperty('--panel', panel + 'px'); if (!city) return;
    const part = steps.slice(1, -1).map(s => (s.querySelector('.card').offsetHeight + 28) / H);
    city.setLift(panel, tall ? document.querySelector('.end .card').offsetHeight + 14 : 0, [part[0], ...part, part[part.length - 1]]);
  };
  addEventListener('resize', () => { fit(); measure(); lift(); if (city) city.resize(); onScroll(); });

  /* ---- start the city ---- */
  const lamps = n => { $('lamps').querySelectorAll('b').forEach((b, i) => b.classList.toggle('on', i < n)); $('lamps').setAttribute('aria-valuenow', String(n * 10)); };
  const flat = heavy => {
    if (mode === 'still') return; mode = 'still'; if (city) { city.pause(); city = null; $('scene').classList.remove('on', 'hit', 'drag'); $('skip').hidden = true; for (const a of $('pins').children) a.classList.remove('on', 'hot'); }
    $('tip').textContent = heavy ? 'الـ3D تقيل على الجهاز ده، فالمدينة ظاهرة صور. كل الأحياء شغالة عادي.' : 'جهازك مش مشغّل الـ3D دلوقتي، فالمدينة ظاهرة صور. كل الأحياء شغالة عادي.'; $('again').hidden = true; measure(); lift(); onScroll(); $('boot').classList.add('off');
  };
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.append(s); });
  const seen = (() => { try { return sessionStorage.getItem('city-in'); } catch { return '1'; } })();
  const hasGL = () => { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; } };
  const run = async () => {
    measure();
    if (!hasGL()) { flat(); return; }
    try { const F = ['vendor/three.min.js', 'city/kit.js', 'city/landmarks.js', 'city/title.js', 'city/city.js']; lamps(2); for (let i = 0; i < F.length; i++) { await script(F[i]); lamps([6, 7, 8, 9, 10][i]); } await new Promise(r => requestAnimationFrame(() => setTimeout(r, 60))); } catch { flat(); return; }
    const intro = !calm && !seen && scrollY < innerHeight * 0.5 && location.hash.length < 2;
    try {
      city = window.City.start({ canvas: $('scene'), stops: STOPS, night: LINK.night(), calm, intro, pins: [...$('pins').children], first: STOPS.findIndex(s => s.id === 'uni'), topSafe: 44,
        onIntroEnd: () => { $('skip').hidden = true; document.body.classList.add('live'); }, onSlow: () => flat(true) });
    } catch (e) { console.error(e); flat(); return; }
    mode = 'live'; for (const s of STOPS) { const v = share[s.id]; if (v && v.total) city.setShare(s.id, clamp(v.done / v.total)); }
    LINK.onLogo(url => { if (url && city) city.setLogo(url); }); LINK.onTheme(n => { if (city) city.setTheme(n); });
    let lost = 0; $('scene').addEventListener('webglcontextlost', () => { lost = setTimeout(flat, 4000); }); $('scene').addEventListener('webglcontextrestored', () => { clearTimeout(lost); if (city && calm) city.draw(); });
    $('skip').hidden = !intro; $('scene').classList.add('on'); $('boot').classList.add('off'); try { sessionStorage.setItem('city-in', '1'); } catch { /* private window */ }
    measure(); lift(); onScroll(); if (calm) city.draw(); if (document.fonts) document.fonts.ready.then(() => { measure(); lift(); });
    new IntersectionObserver(([x]) => { if (calm || !city) return; if (x.isIntersecting) city.play(); else city.pause(); }).observe($('stage'));
    document.addEventListener('visibilitychange', () => { if (calm || !city) return; if (document.hidden) city.pause(); else if ($('stage').getBoundingClientRect().bottom > 0) city.play(); });
    hands();
  };
  $('skip').addEventListener('click', () => { if (city) city.skip(); $('skip').hidden = true; });
  $('again').addEventListener('click', () => { scrollTo({ top: 0, behavior: 'instant' }); if (city && !calm) { city.replay(); $('skip').hidden = false; } });

  /* ---- turning the city by hand, and entering a landmark by touching it ---- */
  const hands = () => {
    const c = $('scene'), pins = $('pins').children; let down = null, moved = 0;
    const spot = e => { const b = c.getBoundingClientRect(); return city ? city.pick(e.clientX - b.left, e.clientY - b.top) : -1; };
    c.addEventListener('pointerdown', e => { down = e.clientX; moved = 0; c.classList.add('drag'); try { c.setPointerCapture(e.pointerId); } catch { /* not capturable */ } });
    c.addEventListener('pointermove', e => { if (down !== null) { const d = e.clientX - down; down = e.clientX; moved += Math.abs(d); if (city) city.turn(d * 0.0052); return; } if (e.pointerType === 'mouse') { const k = scrollY < innerHeight * 0.4 ? spot(e) : -1; c.classList.toggle('hit', k >= 0); for (let i = 0; i < pins.length; i++) pins[i].classList.toggle('hot', i === k); } });
    const up = e => { if (down === null) return; down = null; c.classList.remove('drag'); if (e.type === 'pointerup' && moved < 6 && city && !city.playing && scrollY < innerHeight * 0.5) { const k = spot(e); if (k >= 0) location.href = STOPS[k].url; } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  };

  /* ---- one word a day ---- */
  let W = null, at = 0; const NAME = { de: 'ألماني', fr: 'فرنساوي', es: 'إسباني', it: 'إيطالي', zh: 'صيني', en: 'إنجليزي' };
  const word = () => {
    const r = W.rows[at], o = { ar: r[1], de: r[2], fr: r[3], es: r[4], it: r[5], zh: r[6], py: r[7], en: r[8] };
    $('word').innerHTML = `<p class="ar"><strong>${E(o.ar)}</strong><span>من كلمات: ${E(W.themes[r[0]][1])}</span></p>` + ['de', 'fr', 'es', 'it', 'zh', 'en'].map(l => { const s = STOPS.find(x => x.code === l), t = o[l].replace(/\s*\((m|f|pl)\)/g, ''); return `<button type="button" class="say" data-say="${E(t.split(' / ')[0])}" data-lang="${l}" style="--hue:${s.hue}"><small>${NAME[l]}</small><span dir="ltr" lang="${l}">${E(t)}</span>${SPK}${l === 'zh' ? `<em dir="ltr">${E(o.py)}</em>` : ''}</button>`; }).join('');
  };
  const loadWords = async () => { try { W = await (await fetch('words.json')).json(); at = Math.floor(Date.now() / 864e5) % W.rows.length; word(); } catch { $('word').innerHTML = '<p>الكلمات ما حمّلتش. افتح الصفحة تاني.</p>'; } };
  const io = new IntersectionObserver(x => { if (x.some(q => q.isIntersecting)) { io.disconnect(); loadWords(); } }, { rootMargin: '900px' }); io.observe($('today'));
  const step = d => { if (W) { at = (at + d + W.rows.length) % W.rows.length; word(); } }; $('wNext').addEventListener('click', () => step(37)); $('wPrev').addEventListener('click', () => step(-37));

  /* ---- search across every district ---- */
  let IX = null, busy = null; const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  const loadIx = () => busy || (busy = fetch('search.json').then(r => r.json()).then(d => { IX = d.rows.map(r => ({ r, k: norm(r[2] + ' ' + r[3]), t: norm(r[2]) })); }).catch(() => { busy = null; $('qn').textContent = 'البحث ما حمّلش. جرّب تاني.'; }));
  /* English names as people here write them in Arabic letters */
  const ALSO = { 'باور': 'power', 'بايثون': 'python', 'بايتون': 'python', 'جافا': 'java', 'سكريبت': 'script', 'جافاسكريبت': 'javascript', 'رياكت': 'react', 'اكسيل': 'excel', 'اكسل': 'excel', 'تابلو': 'tableau', 'فلاتر': 'flutter', 'اندرويد': 'android', 'جيت': 'git', 'جيتهاب': 'github', 'لينكس': 'linux', 'دوكر': 'docker', 'لارافيل': 'laravel', 'انجولار': 'angular', 'نود': 'node', 'باندا': 'pandas', 'سيكوال': 'sql', 'ايلتس': 'ielts', 'توفل': 'toefl', 'دولينجو': 'duolingo', 'جوته': 'goethe', 'جوتة': 'goethe', 'ديلف': 'delf', 'دالف': 'dalf', 'ديلي': 'dele', 'فيجما': 'figma', 'يونيتي': 'unity', 'كلود': 'claude', 'ديفوبس': 'devops', 'هتمل': 'html' };
  const look = () => {
    const q = norm($('q').value.trim()); if (!IX || q.length < 2) { $('qr').innerHTML = ''; $('qn').textContent = 'اكتب كلمة، والبحث هيلف على كل الأحياء.'; return; }
    const w = q.split(/\s+/), hit = IX.filter(x => w.every(y => x.k.includes(y) || (ALSO[y] && x.k.includes(ALSO[y])))).map(x => [x, (x.t.startsWith(q) ? 0 : x.t.includes(q) ? 1 : 2) + x.r[1] / 10]).sort((a, b) => a[1] - b[1]).map(x => x[0].r);
    $('qn').textContent = !hit.length ? 'مفيش نتيجة. جرّب كلمة تانية أو بالإنجليزي.' : hit.length > 60 ? `${hit.length.toLocaleString('en-US')} نتيجة، ودي أول 60.` : hit.length === 1 ? 'نتيجة واحدة.' : hit.length === 2 ? 'نتيجتين.' : `${hit.length} ${hit.length < 11 ? 'نتايج' : 'نتيجة'}.`;
    $('qr').innerHTML = hit.slice(0, 60).map(r => { const s = STOPS[r[0]], ext = /^https?:/.test(r[4]); return `<li><a href="${E(ext ? r[4] : s.url + (r[4] ? '#' + r[4] : ''))}"${ext ? ' target="_blank" rel="noopener"' : ''} style="--hue:${s.hue}"><i></i><b dir="auto">${E(r[2])}</b><span>${E(s.name)}، ${E(r[3])}</span></a></li>`; }).join('');
  };
  $('openFind').addEventListener('click', () => { $('find').showModal(); $('q').focus(); loadIx().then(look); }); $('q').addEventListener('input', look);
  $('find').addEventListener('click', e => { if (e.target === $('find')) $('find').close(); });

  /* a direct link such as #german-b1 opens the right page */
  const jump = () => { const h = location.hash.slice(1), m = /^([a-z]+)(?:-([A-Za-z0-9-]+))?$/.exec(h), s = m && !$(h) && STOPS.find(x => x.id === m[1] || x.code === m[1]); if (s) location.replace(s.url + (m[2] ? '#' + m[2] : '')); return !!s; };
  addEventListener('hashchange', jump);
  if (!jump()) run();
})();
