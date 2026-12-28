/* A conversation partner: Claude plays the other person, translates its line and corrects the learner's */
(() => {
  'use strict';
  const { LANG, C, E, IC, $, near, speak } = window.LangApp, LINK = window.CityLink, FL = `dir="ltr" lang="${LANG}"`;
  const IN = { de: 'German', fr: 'French', es: 'Spanish (Spain)', it: 'Italian', zh: 'Mandarin Chinese in simplified characters', en: 'English' }[LANG];
  const CITY = { de: 'Berlin', fr: 'Paris', es: 'Madrid', it: 'Rome', zh: 'Beijing', en: 'London' }[LANG];
  const SCENE = [['قهوة ومخبز', `a friendly waiter in a small café in ${CITY}; the learner is a customer`], ['محطة القطر', `a ticket clerk at the main station in ${CITY}; the learner wants to travel`], ['شقة للإيجار', `a landlord in ${CITY} showing a flat; the learner wants to rent it`], ['عند الدكتور', `a family doctor in ${CITY}; the learner does not feel well`], ['مقابلة شغل', 'an interviewer at a software company; the learner applies for a junior developer job'], ['أول يوم دراسة', `a classmate on the first day at a university in ${CITY}`], ['السوق', `a stallholder at a food market in ${CITY}; the learner is shopping`], ['دردشة عادية', 'a new friend who is curious about the learner, their day and their hobbies']];
  const LV = LANG === 'zh' ? ['HSK1', 'HSK2', 'HSK3', 'HSK4', 'HSK5', 'HSK6'] : ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const rules = (s, l) => `You are role-playing with an Egyptian learner of ${IN}. You are ${s}. Stay in character. The learner's level is ${l}: use only vocabulary and grammar of that level, one or two short sentences per turn, and end with something that keeps the conversation going.
Answer every time in exactly this layout, with nothing before or after it and no markdown:
SAY: your line in ${IN}
${LANG === 'zh' ? 'PY: the pinyin of your line with tone marks\n' : ''}AR: your line in Egyptian Arabic
FIX: if the learner's last message has a mistake, the corrected ${IN} sentence, then a line break, then one short reason in Egyptian Arabic; if it has no mistake, only the character -
If the learner writes in Arabic, answer in character as if you understood, and put in FIX the ${IN} sentence they needed.`;
  const part = (t, k) => { const m = new RegExp(`(?:^|\\n)\\s*${k}:\\s*([\\s\\S]*?)(?=\\n\\s*(?:SAY|PY|AR|FIX):|$)`).exec(t); return m ? m[1].trim() : ''; };
  const read = t => { const f = part(t, 'FIX'); return { say: part(t, 'SAY') || (/(^|\n)\s*(PY|AR|FIX):/.test(t) ? '' : t.trim()), py: part(t, 'PY'), ar: part(t, 'AR'), fix: /^[-–—\s.]*$/.test(f) ? '' : f }; };

  const on = async () => {
    const box = $('talkBox'); let scene = 0, lv = LV[0], log = [], busy = false, stop = null;
    box.innerHTML = `<div class="talk"><div class="set"><h3>الموقف</h3><div class="scenes" role="radiogroup" aria-label="الموقف">${SCENE.map((s, i) => `<label><input type="radio" name="sc" value="${i}"${i ? '' : ' checked'}><span>${s[0]}</span></label>`).join('')}</div><label class="fld"><span>مستواك</span><select id="kl">${LV.map(l => `<option>${l}</option>`).join('')}</select></label><button type="button" class="btn main" id="kgo">ابدأ الكلام</button></div>
      <div class="chat"><ol id="kc" aria-live="polite"><li class="empty">هو هيبدأ الكلام. اكتب ردك ${C.inIt}، ولو كلمة وقعت منك اكتبها عربي وهيقولك تتقال إزاي.</li></ol><div id="kh" class="hints"></div><form id="kf"><textarea id="ki" rows="1" class="type" ${FL} placeholder="" aria-label="ردك" disabled></textarea><button class="btn main" id="ks" type="submit" disabled>ابعت</button></form><div class="acts under"><button type="button" class="btn" id="kw" disabled>مش عارف أقول إيه</button><button type="button" class="btn" id="kr" disabled>قيّم كلامي</button></div></div></div>`;
    const ready = LINK.use('sample');
    const off = () => { box.innerHTML = `<div class="panel"><p>المحادثة محتاجة الصفحة تتفتح من حسابك في Claude. لحد ما يحصل، انسخ الكلام ده وابعته في أي شات وهيعمل نفس الدور:</p><textarea class="copy" ${FL} readonly rows="8">${E(rules(SCENE[scene][1], lv) + '\nStart with your first line.')}</textarea></div>`; };
    ready.then(s => { if (!s) off(); });
    const c = $('kc'), low = () => { c.scrollTop = c.scrollHeight; };
    const lock = v => { busy = v; for (const i of ['ki', 'ks', 'kw']) $(i).disabled = v || !log.length; $('kr').disabled = v || log.filter(x => x.role === 'user').length < 4; $('kgo').disabled = v; };
    const theirs = (li, t, live) => { const r = read(t); li.innerHTML = `${r.fix ? `<div class="fix"><b>الأصح</b>${r.fix.split(/\s*\n\s*/).map(x => `<p dir="auto">${E(x)}</p>`).join('')}</div>` : ''}<div class="bub"><p ${FL}>${E(r.say) || '…'}</p>${r.py ? `<p class="py" dir="ltr">${E(r.py)}</p>` : ''}${r.ar ? `<details><summary>الترجمة</summary><p>${E(r.ar)}</p></details>` : ''}${live || !r.say ? '' : speak(r.say)}</div>`; };
    const fail = (li, e) => { const k = e && e.code; if (k === 'aborted' || (e && e.name === 'AbortError')) { li.remove(); return; } li.className = 'note'; li.textContent = k === 'not_granted' ? 'المحادثة محتاجة موافقتك عشان تشتغل. دوس ابدأ الكلام تاني لو غيرت رأيك.' : k === 'rate_limited' ? 'وصلت للحد المسموح دلوقتي. استنى شوية وجرّب تاني.' : 'الرد ما وصلش. جرّب تاني.'; };
    const call = async () => {
      const s = await ready; if (!s) return; lock(true); const li = document.createElement('li'); li.className = 'them'; li.innerHTML = '<div class="bub wait"><i></i><i></i><i></i></div>'; c.append(li); low(); stop = new AbortController();
      try { const r = await s(log, { modelTier: 'default', cache: false, signal: stop.signal, onText: ({ text }) => { theirs(li, text, true); low(); } }); log.push({ role: 'assistant', content: r.text }); theirs(li, r.text); } catch (e) { fail(li, e); if (log.length === 1) log = []; else log.pop(); }
      lock(false); low(); if (log.length && matchMedia('(hover:hover)').matches) $('ki').focus({ preventScroll: true });
    };
    $('kgo').onclick = () => { if (busy) return; scene = +box.querySelector('[name=sc]:checked').value; lv = $('kl').value; c.innerHTML = ''; $('kh').innerHTML = ''; $('ki').value = ''; log = [{ role: 'user', content: rules(SCENE[scene][1], lv) + '\nStart now with your first line. FIX is - this time.' }]; $('kgo').textContent = 'ابدأ من الأول'; call(); };
    const send = () => { const t = $('ki').value.trim(); if (!t || busy || !log.length) return; const li = document.createElement('li'); li.className = 'me'; li.innerHTML = `<div class="bub"><p dir="auto">${E(t)}</p></div>`; c.append(li); $('ki').value = ''; $('ki').style.height = ''; $('kh').innerHTML = ''; log.push({ role: 'user', content: t }); call(); };
    $('kf').addEventListener('submit', e => { e.preventDefault(); send(); }); $('ki').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } }); $('ki').addEventListener('input', e => { e.target.style.height = 'auto'; e.target.style.height = Math.min(150, e.target.scrollHeight + 4) + 'px'; });
    $('kw').onclick = async () => {
      const s = await ready; if (!s || busy) return; lock(true); $('kh').innerHTML = '<p>بيجهز 3 ردود…</p>';
      try { const a = await s.json([...log, { role: 'user', content: `Step out of the role for one message. Suggest 3 different short replies the learner could say now in ${IN} at level ${lv}. Return only a JSON array of 3 objects: {"t": the reply in ${IN}, "ar": its meaning in Egyptian Arabic}.` }], { modelTier: 'default', cache: false }); $('kh').innerHTML = (Array.isArray(a) ? a : []).slice(0, 3).map(x => `<button type="button" data-use="${E(x.t)}"><b ${FL}>${E(x.t)}</b><span>${E(x.ar)}</span></button>`).join('') || '<p>ما قدرتش أجيب ردود. جرّب تاني.</p>'; } catch (e) { $('kh').innerHTML = `<p>${e && e.code === 'rate_limited' ? 'استنى شوية وجرّب تاني.' : 'ما قدرتش أجيب ردود. جرّب تاني.'}</p>`; }
      lock(false);
    };
    $('kh').addEventListener('click', e => { const b = e.target.closest('[data-use]'); if (b) { $('ki').value = b.dataset.use; $('ki').focus(); } });
    $('kr').onclick = async () => {
      const s = await ready; if (!s || busy) return; lock(true); const li = document.createElement('li'); li.className = 'note'; li.textContent = 'بيراجع كلامك…'; c.append(li); low();
      try { const r = await s([...log, { role: 'user', content: `Step out of the role. In Egyptian Arabic, plain text without markdown, review only what the learner wrote in ${IN} above: one line with the level it shows, then up to three lines each with one repeated mistake and its correct form, then one line naming the first grammar topic to study next. No greeting and no praise.` }], { modelTier: 'default', cache: false, onText: ({ text }) => { li.textContent = text; low(); } }); li.innerHTML = '<b>التقييم</b>' + r.text.split(/\n+/).filter(Boolean).map(x => `<p dir="auto">${E(x)}</p>`).join(''); } catch (e) { fail(li, e); }
      lock(false); low();
    };
    box.addEventListener('change', e => { if (e.target.name === 'sc') scene = +e.target.value; });
  };
  near('talk', on);
})();
