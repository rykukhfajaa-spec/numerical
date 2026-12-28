/* One language: streets of topics, words, verbs, plan, exams and library. The tools and the talk live in tools.js and talk.js. */
(() => {
  'use strict';
  const LANG = document.documentElement.dataset.lang, C = window.LANG_CFG[LANG], LINK = window.CityLink, HOUSE = window.LangHouses;
  const $ = id => document.getElementById(id), E = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), N = n => n.toLocaleString('en-US');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
  const cn = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n > 2 && n < 11 ? n + '\u00a0' + few : N(n) + '\u00a0' + many;
  const mins = s => s < 60 ? 'أقل من دقيقة' : s >= 5400 ? (s / 3600 >= 10 ? Math.round(s / 3600) : +(s / 3600).toFixed(1)) + '\u00a0ساعة' : Math.round(s / 60) + '\u00a0دقيقة';
  const YT = 'https://www.youtube.com/', out = 'target="_blank" rel="noopener"';
  const IC = { say: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9H3zm13.5-1.6 1.6-1.6a9 9 0 0 1 0 12.4l-1.6-1.6a6.7 6.7 0 0 0 0-9.2z"/></svg>', slow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15c0-5 3.4-8 8-8s7 3 7 6h2.2c.5 0 .8.4.8.9 0 1.6-1.3 3.1-3 3.1H18l1 3h-3l-1.200-3H9.500L8 20H5l1-3H3c-.6 0-1-.4-1-1s.4-1 1-1h1z"/></svg>', play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15L20 12z"/></svg>', ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.500 9.500 18 20 6.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' };
  /* keep foreign words in one piece inside an Arabic sentence */
  const FW = /-?[\p{Script=Latin}\p{Script=Han}][\p{Script=Latin}\p{Script=Han}\p{M}0-9'’·+\/ -]*[\p{Script=Latin}\p{Script=Han}\p{M}0-9'’-]|-?[\p{Script=Latin}\p{Script=Han}]-?/gu;
  const mix = s => { let o = '', i = 0; for (const m of String(s).matchAll(FW)) { o += E(s.slice(i, m.index)) + `<bdi lang="${LANG}">${E(m[0])}</bdi>`; i = m.index + m[0].length; } return o + E(s.slice(i)); };
  const TE = { ar: 'شرح بالعربي', nat: 'شرح ' + C.inIt, en: 'شرح بالإنجليزي', oth: 'شرح بلغة تانية' };
  const speak = (t, cls = '') => `<button type="button" class="ic ${cls}" data-say="${E(t)}" data-lang="${LANG}" aria-label="اسمع">${IC.say}</button>`;

  /* ---- state: on this device at once, and with the site as soon as it answers ---- */
  const K = 'lang/' + LANG, dayPlan = m => ({ m: m.m || 60, d: m.d || 5, from: m.from || '' });
  const done = LINK.box(K, () => { lights(); report(); if (open) document.querySelectorAll('[data-done]').forEach(b => { b.textContent = isDone(open) ? 'طفّي البيت' : 'خلصت، نوّر البيت'; }); });
  const cards = LINK.box(K + '-cards', () => { if (W && !seen) wordsUI(); }), saved = LINK.box(K + '-saved', () => { if (LB) lib(); });
  const kept = LINK.box(K + '-plan', m => { plan = dayPlan(m); if (D) drawPlan(); }); let plan = dayPlan(kept.map);
  let D = null, byId = {}, total = 0; const isDone = id => done.has(id), lit = () => Object.keys(done.map).filter(i => byId[i]).length;
  const report = () => { if (D) LINK.report(C.id, lit(), total); };

  /* ---- the streets ---- */
  const lvId = l => (l === '0' ? 'start' : l.toLowerCase().replace('–', '-')), lvName = l => (l === '0' ? 'قبل البداية' : l);
  const topicsOf = l => D.topics.filter(t => t.lv === l);
  const lamp = (n, all) => `<span class="lamps" aria-hidden="true">${Array.from({ length: all }, (_, i) => `<b class="${i < n ? 'on' : ''}"></b>`).join('')}</span>`;
  const street = L => {
    const T = topicsOf(L.id), n = T.filter(t => isDone(t.id)).length, cs = D.courses.filter(c => c.lv === L.id);
    return `<section class="street" id="${lvId(L.id)}" data-lv="${E(L.id)}"><div class="in head"><p class="sign sign-${LANG}" dir="ltr" lang="${LANG}">${E(C.street(L.id))}</p>
      <div><h2><bdi>${E(lvName(L.id))}</bdi>${L.id === '0' ? '' : ' ' + E(L.name)}</h2><p>${E(L.can)}.</p></div>
      <p class="tally"><span class="lamp-box">${lamp(n, T.length)}</span><span class="cnt">منوّر ${n} من ${T.length}</span></p></div>
      <div class="view"><button type="button" class="arrow prev" aria-label="البيوت اللي قبلها"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button>
      <ol class="houses" tabindex="0" aria-label="مواضيع ${E(lvName(L.id))}">${T.map((t, i) => `<li><a class="house${isDone(t.id) ? ' lit' : ''}" href="#t-${t.id}" data-t="${t.id}">${HOUSE.svg(LANG, i, i + 1)}<span class="cap"><strong>${mix(t.t)}</strong><small dir="ltr" lang="${LANG}">${E(t.s)}</small></span></a>${i % 3 === 2 && i < T.length - 1 ? HOUSE.deco(i) : ''}</li>`).join('')}</ol>
      <button type="button" class="arrow next" aria-label="البيوت اللي بعدها"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button></div>
      <div class="slot"></div>
      ${cs.length ? `<div class="in"><details class="full"><summary><span>${cn(cs.length, 'كورس كامل واحد', 'كورسين كاملين', 'كورسات كاملة', 'كورس كامل')} لـ${E(L.id === '0' ? 'البداية' : L.id)}</span><small>${mins(sum(cs, c => c.s))}${cs.some(c => c.got < c.n) ? ' على الأقل' : ''}</small></summary><ul class="list">${cs.map(course).join('')}</ul></details></div>` : ''}</section>`;
  };
  const KN = { c: 'كورس كامل', l: 'استماع', x: 'امتحان', s: 'كلام', w: 'كتابة', g: 'قواعد' };
  const course = c => `<li><a href="${YT}playlist?list=${E(c.p)}" ${out}><strong dir="auto">${E(c.t)}</strong><span>${E(c.c)}</span><span>${KN[c.k]}، ${cn(c.n, 'فيديو واحد', 'فيديوهين', 'فيديوهات', 'فيديو')}${c.s ? '، ' + (c.got < c.n ? 'أكتر من ' : '') + mins(c.s) : ''}، ${c.a === 'oth' ? 'شرح ' + E(c.o || 'بلغة تانية') : TE[c.a]}${c.nt ? '، ' + E(c.nt) : ''}</span></a></li>`;

  /* ---- one house, opened under its street ---- */
  let open = null;
  const lesson = v => `<li><a href="${YT}watch?v=${E(v[0])}" ${out}><i>${IC.play}</i><strong dir="auto">${E(v[1])}</strong><span><bdi>${E(v[3])}</bdi>، ${mins(v[2])}، ${TE[v[4]]}</span></a></li>`;
  const room = t => {
    const T = topicsOf(t.lv), i = T.indexOf(t), a = D.topics[D.topics.indexOf(t) - 1], b = D.topics[D.topics.indexOf(t) + 1], ar = t.v.some(v => v[4] === 'ar');
    return `<article class="room" tabindex="-1" aria-labelledby="rt"><div class="in"><header><p>البيت ${i + 1} في شارع ${E(lvName(t.lv))}</p><button type="button" class="shut" data-shut aria-label="اقفل البيت"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></svg></button></header>
      <h3 id="rt">${mix(t.t)}</h3><p class="smp" dir="ltr" lang="${LANG}">${E(t.s)}</p><p class="rule">${mix(t.r)}</p>
      <div class="two"><div><h4>أمثلة</h4><ul class="ex">${t.x.map(x => `<li><p dir="ltr" lang="${LANG}">${E(x[0])}</p>${x[2] ? `<p class="py" dir="ltr">${E(x[2])}</p>` : ''}<p>${E(x[1])}</p><div>${speak(x[0])}<button type="button" class="ic" data-say="${E(x[0])}" data-lang="${LANG}" data-slow aria-label="اسمع ببطء">${IC.slow}</button></div></li>`).join('')}</ul></div>
      <div><h4>${t.v.length > 1 ? 'اتفرج على واحد من دول' : 'اتفرج'}</h4><ul class="les">${t.v.map(lesson).join('')}</ul>${ar ? '' : '<p class="none">ما لقيتش درس كويس بالعربي في الموضوع ده، فاعتمد على الشرح اللي فوق.</p>'}</div></div>
      <div class="drill" id="drill"></div>
      <footer><button type="button" class="btn main" data-done="${t.id}">${isDone(t.id) ? 'طفّي البيت' : 'خلصت، نوّر البيت'}</button>${b ? `<a class="btn" href="#t-${b.id}"><span>البيت اللي بعده: ${mix(b.t)}</span></a>` : ''}${a ? `<a class="quiet" href="#t-${a.id}">اللي قبله</a>` : ''}</footer></div></article>`;
  };
  const shut = () => { document.querySelectorAll('.slot').forEach(s => { s.innerHTML = ''; }); document.querySelectorAll('.house.open').forEach(h => h.classList.remove('open')); open = null; };
  const enter = (id, jump) => {
    const t = byId[id]; if (!t) return; shut(); open = id; const s = $(lvId(t.lv)), h = s.querySelector(`[data-t="${id}"]`); s.querySelector('.slot').innerHTML = room(t); h.classList.add('open');
    const row = s.querySelector('.houses'), hb = h.getBoundingClientRect(), rb = row.getBoundingClientRect(); row.scrollBy({ left: hb.left + hb.width / 2 - rb.left - rb.width / 2, behavior: calm ? 'auto' : 'smooth' });
    drill(t); LINK.here(C.id, C.name + '، ' + t.t, 't-' + id);
    if (jump) { const y = s.querySelector('.view').getBoundingClientRect().top + scrollY - 120; scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' }); s.querySelector('.room').focus({ preventScroll: true }); }
  };
  const light = id => {
    const on = !isDone(id); done.set(id, on ? 1 : null); lights(); report();
    document.querySelectorAll(`[data-done="${id}"]`).forEach(b => { b.textContent = on ? 'طفّي البيت' : 'خلصت، نوّر البيت'; }); if (on) LINK.toast('نوّر شباك جديد في المدينة.');
  };
  const lights = () => { if (!D) return; for (const L of D.levels) { const T = topicsOf(L.id), n = T.filter(t => isDone(t.id)).length, s = $(lvId(L.id)); s.querySelector('.lamp-box').innerHTML = lamp(n, T.length); s.querySelector('.cnt').textContent = `منوّر ${n} من ${T.length}`; } document.querySelectorAll('.house').forEach(h => h.classList.toggle('lit', isDone(h.dataset.t))); start(); };
  const start = () => { const t = D.topics.find(x => !isDone(x.id)), a = $('go'); if (!t) { a.textContent = 'خلصت كل الشوارع'; a.href = '#exams'; return; } a.textContent = lit() ? 'كمّل من البيت اللي عليه الدور' : 'ادخل أول بيت'; a.href = '#t-' + t.id; $('next').innerHTML = lit() ? `الدور على ${mix(t.t)}.` : ''; };

  /* ---- practice made from the examples of the topic ---- */
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cut = s => { const one = s.split(/\s[–—]\s/).sort((a, b) => b.length - a.length)[0]; if (LANG === 'zh') { const c = one.replace(/[，。！？、：；“”…/\s]/g, ' ').trim(); try { return [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(c)].map(x => x.segment.trim()).filter(Boolean); } catch { return [...c.replace(/ /g, '')]; } } return one.split(/\s+/).filter(Boolean); };
  const drill = t => {
    const same = D.topics.filter(x => x.lv === t.lv && x !== t).flatMap(x => x.x.map(y => y[1])), Q = [];
    t.x.forEach(x => { Q.push({ k: 'mean', q: x[0], py: x[2], a: x[1], o: shuffle([x[1], ...shuffle(same.filter(y => y !== x[1])).slice(0, 2)]) }); const w = cut(x[0]); if (w.length > 2 && w.length < 13) Q.push({ k: 'order', q: x[1], a: w, o: shuffle(w).map((s, i) => ({ s, i })) }); });
    Q.sort((a, b) => (a.k === 'mean' ? 0 : 1) - (b.k === 'mean' ? 0 : 1)); let at = 0, right = 0, picked = [], over = false; const box = $('drill');
    const view = () => {
      if (at >= Q.length) { box.innerHTML = `<h4>التمرين</h4><p class="res">${right === Q.length ? 'كله صح.' : `جبت ${right} من ${Q.length}.`} ${isDone(t.id) ? '' : 'نوّر البيت وكمّل، أو عيد التمرين.'}</p><button type="button" class="btn" data-again>عيد التمرين</button>`; return; }
      const q = Q[at]; box.innerHTML = `<h4>التمرين <small>${at + 1} من ${Q.length}</small></h4>` + (q.k === 'mean'
        ? `<p class="ask">يعني إيه؟ <b dir="ltr" lang="${LANG}">${E(q.q)}</b> ${speak(q.q)}</p>${q.py ? `<p class="py">${E(q.py)}</p>` : ''}<div class="opts">${q.o.map((o, i) => `<button type="button" data-o="${i}">${E(o)}</button>`).join('')}</div>`
        : `<p class="ask">رتّبها: ${E(q.q)}</p><div class="line" dir="ltr" lang="${LANG}">${picked.map(i => `<button type="button" data-back="${i}">${E(q.o.find(x => x.i === i).s)}</button>`).join('') || '<span>&nbsp;</span>'}</div><div class="tiles" dir="ltr" lang="${LANG}">${q.o.filter(x => !picked.includes(x.i)).map(x => `<button type="button" data-w="${x.i}">${E(x.s)}</button>`).join('')}</div>`) + '<p class="fb" role="status"></p>';
    };
    const judge = (ok, msg) => { over = true; if (ok) right++; const f = box.querySelector('.fb'); f.className = 'fb ' + (ok ? 'yes' : 'no'); f.innerHTML = (ok ? 'صح.' : 'لأ. ') + (msg || '') + ` <button type="button" class="btn" data-nx>${at + 1 < Q.length ? 'اللي بعده' : 'النتيجة'}</button>`; f.querySelector('button').focus({ preventScroll: true }); };
    box.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const q = Q[at], d = b.dataset;
      if ('again' in d) { at = right = 0; picked = []; over = false; view(); } else if ('nx' in d) { at++; picked = []; over = false; view(); }
      else if (over) return; else if (d.o) { const ok = q.o[d.o] === q.a; b.classList.add(ok ? 'yes' : 'no'); if (!ok) box.querySelectorAll('[data-o]')[q.o.indexOf(q.a)].classList.add('yes'); judge(ok); }
      else if (d.w) { picked.push(+d.w); view(); if (picked.length === q.a.length) { const mine = picked.map(i => q.o.find(x => x.i === i).s).join(' '), ok = mine === q.a.join(' '); judge(ok, ok ? '' : `الترتيب: <b dir="ltr" lang="${LANG}">${E(q.a.join(LANG === 'zh' ? '' : ' '))}</b>`); } }
      else if (d.back) { picked = picked.filter(i => i !== +d.back); view(); }
    };
    view();
  };

  /* ---- words: cards that come back after 1, 3, 7 and 16 days ---- */
  let W = null, th = 0, cur = null, seen = false; const col = { de: 2, fr: 3, es: 4, it: 5, zh: 6, en: 8 }[LANG], today = () => Math.floor(Date.now() / 864e5), GAP = [0, 1, 3, 7, 16];
  const TAG = { m: 'مذكر', f: 'مؤنث', pl: 'جمع' }, word = r => { const m = /\s*\((m|f|pl)\)$/.exec(r[col]); return { t: r[col].replace(/\s*\((m|f|pl)\)$/, ''), g: m ? TAG[m[1]] : '', py: LANG === 'zh' ? r[7] : '' }; };
  const key = r => r[8], due = r => { const c = cards.map[key(r)]; return !c || c[1] <= today(); }, known = r => (cards.map[key(r)] || [0])[0] >= 3;
  const deck = () => W.rows.filter(r => r[0] === th);
  const wordsUI = () => {
    $('themes').innerHTML = W.themes.map((t, i) => { const R = W.rows.filter(r => r[0] === i), k = R.filter(known).length; return `<button type="button" data-th="${i}" aria-pressed="${i === th}">${E(t[1])}<small>${k}/${R.length}</small></button>`; }).join('');
    const R = deck(); cur = cur && R.includes(cur) && due(cur) ? cur : R.filter(due)[0] || null; card();
    $('wlist').innerHTML = R.map(r => { const w = word(r); return `<li><button type="button" data-say="${E(w.t.split(' / ')[0])}" data-lang="${LANG}"><span>${E(r[1])}</span><b dir="ltr" lang="${LANG}">${E(w.t)}</b>${w.py ? `<em dir="ltr">${E(w.py)}</em>` : ''}${w.g ? `<em>${w.g}</em>` : ''}${IC.say}</button></li>`; }).join('');
  };
  const card = () => { if (!cur) { $('card').innerHTML = '<p class="big">خلصت الكروت دي النهارده.</p><p>هترجع لك بعد يوم أو أكتر على حسب حفظك. اختار مجموعة تانية من فوق.</p>'; return; } const w = word(cur), left = deck().filter(due).length;
    $('card').innerHTML = `<p class="left">${left === 1 ? 'آخر كارت' : 'باقي ' + cn(left, '', 'كارتين', 'كروت', 'كارت')}</p><p class="big">${E(cur[1])}</p>` + (seen ? `<p class="ans" dir="ltr" lang="${LANG}">${E(w.t)}</p>${w.py ? `<p class="py" dir="ltr">${E(w.py)}</p>` : ''}${w.g ? `<p class="py">${w.g}</p>` : ''}<div class="acts">${speak(w.t.split(' / ')[0], 'lg')}<button type="button" class="btn main" data-know="1">عارفها</button><button type="button" class="btn" data-know="0">لسه</button></div>` : `<div class="acts"><button type="button" class="btn main" data-flip>اقلب الكارت</button></div>`); };
  const wordsOn = async () => { try { W = await (await fetch('../words.json')).json(); wordsUI(); } catch { $('card').innerHTML = '<p>الكلمات ما حمّلتش. افتح الصفحة تاني.</p>'; } };

  /* ---- plan ---- */
  const drawPlan = () => {
    const L = D.levels.filter(l => l.h[1]), from = L.findIndex(l => l.id === plan.from), base = from < 0 ? [0, 0] : L[from].h, perWeek = plan.m / 60 * plan.d; $('pm').value = plan.m; $('pd').value = plan.d; $('pmV').textContent = plan.m < 60 ? plan.m + '\u00a0دقيقة' : cn(plan.m / 60, 'ساعة', 'ساعتين', 'ساعات', 'ساعة'); if (plan.m % 60 && plan.m > 60) $('pmV').textContent = (plan.m / 60).toFixed(plan.m % 30 ? 2 : 1) + '\u00a0ساعة'; $('pdV').textContent = cn(plan.d, 'يوم', 'يومين', 'أيام', 'يوم');
    const when = h => { const d = new Date(); d.setDate(d.getDate() + Math.round(h / perWeek * 7)); return d.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' }); };
    $('pfrom').innerHTML = `<option value="">من الصفر</option>` + L.slice(0, -1).map(l => `<option value="${E(l.id)}"${l.id === plan.from ? ' selected' : ''}>خلصت ${E(lvName(l.id))}</option>`).join('');
    const max = L[L.length - 1].h[1] - base[0]; $('pline').innerHTML = L.map((l, i) => { if (i <= from) return ''; const a = Math.max(0, l.h[0] - base[0]), b = Math.max(a, l.h[1] - base[1]); return `<li><bdi>${E(lvName(l.id))}</bdi><span class="track"><i style="inset-inline-start:${(a / max * 100).toFixed(1)}%;width:${Math.max(1.6, (b - a) / max * 100).toFixed(1)}%"></i></span><span>${when(a) === when(b) ? when(a) : `بين ${when(a)} و${when(b)}`}</span><small>${N(l.h[0])} لـ ${N(l.h[1])} ساعة من الصفر</small></li>`; }).join('');
    $('psrc').innerHTML = `${E(D.hby)}. الساعات دي ساعات دراسة مع كورس أو مدرّس، والمراجعة لوحدك بتزوّد عليها. <a href="${E(D.hsrc)}" ${out}>المصدر</a>`;
  };

  /* ---- exams and sites ---- */
  const KD = { free: 'مجاني', paid: 'بفلوس', audit: 'الفرجة مجانية والشهادة بفلوس' };
  const papers = () => {
    $('exl').innerHTML = D.exams.map(e => `<li><h3>${mix(e.n)}</h3><p>${mix(e.d)}</p><dl><div><dt>المستوى</dt><dd>${mix(e.lv)}</dd></div><div><dt>النجاح</dt><dd>${mix(e.pass)}</dd></div><div><dt>الصلاحية</dt><dd>${mix(e.valid)}</dd></div></dl><p class="src2"><a href="${E(e.u)}" ${out}>المصدر</a>${e.u2 ? `<a href="${E(e.u2)}" ${out}>مصدر تاني</a>` : ''}</p></li>`).join('');
    $('stl').innerHTML = D.sites.map(s => `<li><a href="${E(s.u)}" ${out}><strong dir="auto">${E(s.n)}</strong><em class="${s.k}">${KD[s.k] || E(s.k)}</em><span>${mix(s.d)}</span><small>${mix(s.lv)}، الشرح ${mix(s.by)}</small></a></li>`).join('');
  };

  /* ---- library ---- */
  let LB = null, LE = null, pg = 0, mode = 'p'; const PER = 24, KL = { course: 'كورس', gram: 'قواعد', speak: 'كلام', listen: 'استماع', pron: 'نطق', vocab: 'كلمات', story: 'قصص', read: 'قراية', write: 'كتابة', exam: 'امتحانات', culture: 'ثقافة', other: 'متنوع' };
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  const libOn = async () => { try { LB = await (await fetch('library.json')).json(); LB.rows.forEach(r => { r._ = norm(r[1] + ' ' + LB.ch[r[2]]); }); $('fk').innerHTML = '<option value="">كل الأنواع</option>' + Object.keys(KL).filter(k => LB.rows.some(r => r[5] === k)).map(k => `<option value="${k}">${KL[k]}</option>`).join(''); const lv = [...new Set(LB.rows.flatMap(r => r[4]))].sort(); $('fl').innerHTML = '<option value="">كل المستويات</option>' + lv.map(l => `<option>${E(l)}</option>`).join(''); lib(); } catch { $('fn').textContent = 'المكتبة ما حمّلتش. افتح الصفحة تاني.'; } };
  const lib = () => {
    const q = norm($('fq').value.trim()).split(/\s+/).filter(Boolean), te = $('ft').value, k = $('fk').value, lv = $('fl').value, src = mode === 'p' ? LB : LE; if (!src) return; $('fk').disabled = $('fl').disabled = mode === 'v';
    const R = src.rows.filter(r => q.every(w => r._.includes(w)) && (te === 'mine' ? saved.has(r[0]) : !te || (mode === 'p' ? r[6] : r[4]) === te) && (mode === 'v' || ((!k || r[5] === k) && (!lv || r[4].includes(lv))))), last = Math.max(0, Math.ceil(R.length / PER) - 1); pg = Math.min(pg, last);
    $('fn').textContent = !R.length ? 'مفيش نتيجة. جرّب كلمة تانية أو وسّع الفلتر.' : mode === 'p' ? cn(R.length, 'بلاي ليست واحدة', 'بلاي ليستين', 'بلاي ليستات', 'بلاي ليست') : cn(R.length, 'درس واحد', 'درسين', 'دروس', 'درس');
    $('fr').innerHTML = R.slice(pg * PER, pg * PER + PER).map(r => mode === 'p' ? `<li><a href="${YT}playlist?list=${E(r[0])}" ${out}><strong dir="auto">${E(r[1])}</strong><span>${E(src.ch[r[2]])}</span><span>${KL[r[5]]}${r[4].length ? '، <bdi>' + E(r[4].join(' ')) + '</bdi>' : ''}، ${cn(r[3], 'فيديو واحد', 'فيديوهين', 'فيديوهات', 'فيديو')}، ${r[6] === 'oth' ? 'شرح ' + E(r[7] || 'بلغة تانية') : TE[r[6]]}</span></a>${star(r[0])}</li>` : `<li><a href="${YT}watch?v=${E(r[0])}" ${out}><strong dir="auto">${E(r[1])}</strong><span><bdi>${E(src.ch[r[3]])}</bdi>، ${mins(r[2])}، ${TE[r[4]]}</span></a>${star(r[0])}</li>`).join('');
    $('pp').disabled = !pg; $('pn').disabled = pg >= last; $('pt').textContent = R.length > PER ? `صفحة ${pg + 1} من ${last + 1}` : ''; $('pp').hidden = $('pn').hidden = R.length <= PER;
  };
  const star = id => `<button type="button" class="star" data-star="${E(id)}" aria-pressed="${saved.has(id)}">${saved.has(id) ? 'محفوظ' : 'احفظ'}</button>`;

  /* ---- one handler for the page ---- */
  document.addEventListener('click', e => {
    const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
    if (d.done) light(d.done); else if ('shut' in d) { const h = document.querySelector('.house.open'); shut(); if (h) h.focus({ preventScroll: true }); history.replaceState(null, '', '#' + h.closest('.street').id); }
    else if (b.classList.contains('arrow')) { const row = b.parentElement.querySelector('.houses'); row.scrollBy({ left: (b.classList.contains('next') ? -1 : 1) * row.clientWidth * 0.8, behavior: calm ? 'auto' : 'smooth' }); }
    else if (b.classList.contains('house')) { if (location.hash === b.getAttribute('href')) { e.preventDefault(); if (open) shut(); else enter(d.t, true); } }
    else if (d.th) { th = +d.th; cur = null; seen = false; wordsUI(); } else if ('flip' in d) { seen = true; card(); }
    else if (d.know) { const c = cards.map[key(cur)] || [0, 0], n = d.know === '1' ? Math.min(4, c[0] + 1) : 0; cards.set(key(cur), [n, today() + (d.know === '1' ? GAP[n] : 0)]); const was = cur; if (d.know === '0') { const i = W.rows.indexOf(was); W.rows.splice(i, 1); let j = i; while (j < W.rows.length && W.rows[j][0] === was[0] && j < i + 4) j++; W.rows.splice(j, 0, was); } cur = null; seen = false; wordsUI(); }
    else if (d.star) { saved.set(d.star, saved.has(d.star) ? null : 1); lib(); const s = document.querySelector(`[data-star="${CSS.escape(d.star)}"]`); if (s) s.focus({ preventScroll: true }); }
  });
  const route = first => { const h = location.hash.slice(1); if (h.startsWith('t-') && byId[h.slice(2)]) enter(h.slice(2), true); else if (h && $(h) && first) requestAnimationFrame(() => $(h).scrollIntoView()); };
  addEventListener('hashchange', () => route(false));

  const near = (id, f) => { const io = new IntersectionObserver(x => { if (x.some(q => q.isIntersecting)) { io.disconnect(); f(); } }, { rootMargin: '700px' }); io.observe($(id)); };
  const boot = async () => {
    try { D = await (await fetch('data.json')).json(); } catch { $('streets').innerHTML = '<p class="in">الشوارع ما حمّلتش. افتح الصفحة تاني.</p>'; return; }
    byId = Object.fromEntries(D.topics.map(t => [t.id, t])); total = D.topics.length; $('streets').innerHTML = D.levels.map(street).join(''); start(); drawPlan(); papers(); if (done.base) report();
    document.querySelectorAll('.houses').forEach(row => { const v = row.parentElement, f = () => { const x = Math.abs(row.scrollLeft), m = row.scrollWidth - row.clientWidth; v.querySelector('.prev').disabled = x < 8; v.querySelector('.next').disabled = x > m - 8; }; row.addEventListener('scroll', f, { passive: true }); new ResizeObserver(f).observe(row); });
    const chips = [...document.querySelectorAll('#sub a')], io = new IntersectionObserver(x => { for (const q of x) if (q.isIntersecting) chips.forEach(a => { const on = a.getAttribute('href') === '#' + q.target.id; if (on) { a.setAttribute('aria-current', 'true'); const p = a.parentElement; p.scrollTo({ left: a.offsetLeft - p.clientWidth / 2 + a.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); }); }, { rootMargin: '-30% 0px -65% 0px' }); chips.forEach(a => { const t = $(a.getAttribute('href').slice(1)); if (t) io.observe(t); });
    route(true); near('words', wordsOn); near('library', libOn);
    for (const [i, f] of [['fq', 'input'], ['ft', 'change'], ['fk', 'change'], ['fl', 'change']]) $(i).addEventListener(f, () => { pg = 0; if (LB) lib(); });
    $('pp').onclick = () => { pg--; lib(); $('library').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }; $('pn').onclick = () => { pg++; lib(); $('library').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); };
    $('fm').addEventListener('change', async e => { mode = e.target.value; pg = 0; if (mode === 'v' && !LE) { $('fn').textContent = 'الدروس بتحمّل…'; try { LE = await (await fetch('lessons.json')).json(); LE.rows.forEach(r => { r._ = norm(r[1] + ' ' + LE.ch[r[3]]); }); } catch { $('fn').textContent = 'الدروس ما حمّلتش. جرّب تاني.'; return; } } lib(); });
    $('pm').addEventListener('input', e => { plan.m = +e.target.value; drawPlan(); }); $('pd').addEventListener('input', e => { plan.d = +e.target.value; drawPlan(); }); $('pm').addEventListener('change', () => kept.set('m', plan.m)); $('pd').addEventListener('change', () => kept.set('d', plan.d)); $('pfrom').addEventListener('change', e => { plan.from = e.target.value; kept.set('from', plan.from); drawPlan(); });
    LINK.onState(ok => { $('sv').textContent = ok ? 'تقدمك متخزّن مع الموقع، وهتلاقيه على أي جهاز تفتحه من حسابك.' : 'تقدمك محفوظ على الجهاز ده بس.'; });
  };
  window.LangApp = { LANG, C, E, N, mix, speak, shuffle, IC, $, near, cn, word };
  boot();
})();
