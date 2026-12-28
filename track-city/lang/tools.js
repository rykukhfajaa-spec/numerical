/* The verbs section and the workshop of each language. Everything here is made on the page from small tables. */
(() => {
  'use strict';
  const { LANG, C, E, mix, speak, shuffle, IC, $, near } = window.LangApp, LINK = window.CityLink, FL = `dir="ltr" lang="${LANG}"`;
  const pickOne = a => a[Math.floor(Math.random() * a.length)], wait = ms => new Promise(r => setTimeout(r, ms));
  const tidy = s => s.toLowerCase().replace(/[’`´ʼ]/g, "'").replace(/…/g, ' ').replace(/\s+/g, ' ').trim(), plain = s => tidy(s).replace(/ß/g, 'ss').replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  /* answers written with "(e)" or "o/a" stand for several right spellings */
  const spell = s => { const m = /\((\w)\)/.exec(s); if (m) return [...spell(s.replace(m[0], '')), ...spell(s.replace(m[0], m[1]))]; const o = /(\S*)(\S)\/(\S)$/.exec(s); return o ? [s.replace(/\/\S$/, ''), s.slice(0, -3) + o[3]] : [s]; };
  const judge = (mine, right) => { const all = spell(right); return all.some(a => tidy(a) === tidy(mine)) ? 2 : all.some(a => plain(a) === plain(mine)) ? 1 : 0; };
  const keys = () => C.keys ? `<div class="keys" dir="ltr" role="group" aria-label="حروف مش على الكيبورد">${[...C.keys].map(k => `<button type="button" data-key="${k}">${k}</button>`).join('')}</div>` : '';
  const keysOn = box => { let last = null; box.addEventListener('focusin', e => { if (e.target.matches('input.type')) last = e.target; }); box.addEventListener('pointerdown', e => { if (e.target.closest('[data-key]')) e.preventDefault(); }); box.addEventListener('click', e => { const k = e.target.closest('[data-key]'), i = last && last.isConnected ? last : box.querySelector('input.type'); if (!k || !i || i.disabled) return; i.setRangeText(k.dataset.key, i.selectionStart, i.selectionEnd, 'end'); i.focus(); }); };
  const field = (id, label) => `<label class="fld"><span>${label}</span><input class="type" type="text" id="${id}" ${FL} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label>`;

  /* ================= verbs ================= */
  const ends = (stem, list) => list.split(' ').map(x => stem + (x === '-' ? '' : x)), sp = s => s.split(' ');
  const T = {
    de: [['pres', 'المضارع', 'Präsens', 'الفعل بييجي في المكان التاني في الجملة.'], ['perf', 'الماضي في الكلام', 'Perfekt', 'haben أو sein بتتصرّف، والتصريف التالت بيروح آخر الجملة. أفعال الحركة وتغيّر الحالة بتاخد sein.'], ['pret', 'الماضي في الكتابة', 'Präteritum', 'بتقابله في الأخبار والقصص، ومع sein وhaben والأفعال المساعدة حتى في الكلام.'], ['plus', 'ماضي قبل الماضي', 'Plusquamperfekt', 'لحاجة حصلت قبل حاجة تانية في الماضي: hatte أو war والتصريف التالت.'], ['fut', 'المستقبل', 'Futur I', 'werden بتتصرّف والمصدر في الآخر. وفي الكلام العادي المضارع ومعاه وقت بيكفّي.'], ['konj', 'لو، والطلب بذوق', 'Konjunktiv II', 'Ich hätte gern … وIch würde gern … أذوق طريقة تطلب بيها.']],
    fr: [['pres', 'المضارع', 'présent', 'ent في آخر الفعل مع ils ما بتتنطقش.'], ['perf', 'الماضي', 'passé composé', 'avoir أو être بتتصرّف وبعدها التصريف التالت. مع être بيتبع الفاعل: e للمؤنث وs للجمع.'], ['imp', 'كان بيعمل', 'imparfait', 'لوصف الماضي والعادة. الجذر بييجي من مضارع nous من غير ons.'], ['fut', 'المستقبل', 'futur simple', 'المصدر ومعاه نهايات avoir تقريبًا: ai وas وa.'], ['cond', 'كان هيعمل، والطلب بذوق', 'conditionnel', 'جذر المستقبل ونهايات imparfait. Je voudrais يعني لو سمحت عايز.'], ['subj', 'بعد il faut que', 'subjonctif', 'بييجي بعد il faut que وje veux que وbien que.']],
    es: [['pres', 'المضارع', 'presente', 'الضمير غالبًا بيتشال، لأن آخر الفعل بيقول مين.'], ['perf', 'ماضي لسه قريب', 'pretérito perfecto', 'haber بتتصرّف وبعدها التصريف التالت: hoy he comido.'], ['pret', 'ماضي وخلص', 'pretérito indefinido', 'لحاجة خلصت في وقت محدد: ayer comí.'], ['imp', 'كان بيعمل', 'pretérito imperfecto', 'للعادة والوصف في الماضي. ser وir وver بس هم الشواذ.'], ['fut', 'المستقبل', 'futuro', 'النهايات واحدة لكل الأفعال، والجذر هو اللي بيشذ أحيانًا.'], ['cond', 'كان هيعمل', 'condicional', 'جذر المستقبل ومعاه ía.'], ['subj', 'بعد quiero que', 'subjuntivo', 'بييجي بعد quiero que وespero que وcuando للمستقبل.']],
    it: [['pres', 'المضارع', 'presente', 'الضمير غالبًا بيتشال، لأن آخر الفعل بيقول مين.'], ['perf', 'الماضي', 'passato prossimo', 'avere أو essere بتتصرّف وبعدها التصريف التالت. مع essere آخره بيتبع الفاعل.'], ['imp', 'كان بيعمل', 'imperfetto', 'للعادة والوصف في الماضي، وتصريفه من أسهل ما يكون.'], ['fut', 'المستقبل', 'futuro', 'النهايات واحدة لكل الأفعال.'], ['cond', 'كان هيعمل، والطلب بذوق', 'condizionale', 'Vorrei un caffè يعني عايز قهوة لو سمحت.'], ['subj', 'بعد penso che', 'congiuntivo', 'بييجي بعد penso che وvoglio che وprima che.']]
  };
  const six = {
    de: (v, t) => {
      const split = s => sp(s).map(x => x.replace('·', ' … ')), [aux, pp] = sp(v[3]), S = sp('bin bist ist sind seid sind'), H = sp('habe hast hat haben habt haben'), W = sp('war warst war waren wart waren'), X = sp('hatte hattest hatte hatten hattet hatten'), k = v[5];
      return { pres: () => split(v[2]), pret: () => split(v[4]), perf: () => (aux === 's' ? S : H).map(a => a + ' ' + pp), plus: () => (aux === 's' ? W : X).map(a => a + ' ' + pp), fut: () => sp('werde wirst wird werden werdet werden').map(a => a + ' ' + v[0]), konj: () => k === 'w' ? sp('würde würdest würde würden würdet würden').map(a => a + ' ' + v[0]) : k === 'wäre' ? sp('wäre wärst wäre wären wärt wären') : [k, k + 'st', k, k + 'n', k + 't', k + 'n'] }[t]();
    },
    fr: (v, t) => {
      const [aux, pp] = sp(v[3]), imp = (s, l) => ends(s, l).map((x, i) => (i === 3 || i === 4) && s.endsWith('ge') ? s.slice(0, -1) + (i === 3 ? 'ions' : 'iez') : x), E1 = 'ais ais ait ions iez aient';
      return { pres: () => sp(v[2]), perf: () => aux === 'e' ? sp('suis es est sommes êtes sont').map((a, i) => a + ' ' + pp + ['(e)', '(e)', '(e)', '(e)s', '(e)(s)', '(e)s'][i]) : sp('ai as a avons avez ont').map(a => a + ' ' + pp), imp: () => imp(v[4], E1), fut: () => ends(v[5], 'ai as a ons ez ont'), cond: () => ends(v[5], E1), subj: () => sp(v[6]) }[t]();
    },
    es: (v, t) => {
      const i = v[5];
      return { pres: () => sp(v[2]), perf: () => sp('he has ha hemos habéis han').map(a => a + ' ' + v[3]), pret: () => sp(v[4]), imp: () => i.startsWith('a:') ? ends(i.slice(2), 'aba abas aba ábamos abais aban') : i.startsWith('e:') ? ends(i.slice(2), 'ía ías ía íamos íais ían') : sp(i), fut: () => ends(v[6], 'é ás á emos éis án'), cond: () => ends(v[6], 'ía ías ía íamos íais ían'), subj: () => sp(v[7]) }[t]();
    },
    it: (v, t) => {
      const [aux, pp] = sp(v[3]);
      return { pres: () => sp(v[2]), perf: () => aux === 'e' ? sp('sono sei è siamo siete sono').map((a, i) => a + ' ' + pp.slice(0, -1) + (i < 3 ? 'o/a' : 'i/e')) : sp('ho hai ha abbiamo avete hanno').map(a => a + ' ' + pp), imp: () => v[4].includes(' ') ? sp(v[4]) : ends(v[4], 'vo vi va vamo vate vano'), fut: () => ends(v[5], 'ò ai à emo ete anno'), cond: () => ends(v[5], 'ei esti ebbe emmo este ebbero'), subj: () => sp(v[6]) }[t]();
    }
  };
  const who = (i, form, t) => {
    let p = C.person[i];
    if (LANG === 'fr') { const v = /^[aeiouéèêâîôûhœy]/i.test(form); if (i === 0 && v) p = 'j’'; if (t === 'subj') p = i === 2 || i === 5 ? 'qu’' + p : 'que ' + p; }
    return p;
  };
  const tint = (form, inf) => { const w = form.split(' '); if (w.length > 1 && !form.includes('…')) return `<mark>${E(w[0])}</mark> ${E(w.slice(1).join(' '))}`; const base = inf.replace(/^auf/, ''); let n = 0; while (n < form.length && n < base.length && form[n].toLowerCase() === base[n].toLowerCase()) n++; if (n < 2) n = 0; return E(form.slice(0, n)) + `<mark>${E(form.slice(n))}</mark>`; };
  const verbsOn = async () => {
    const box = $('verbBox'); let V; try { V = (await (await fetch('../verbs.json')).json())[LANG]; } catch { box.innerHTML = '<p>الأفعال ما حمّلتش. افتح الصفحة تاني.</p>'; return; }
    if (LANG === 'en') { irregular(box, V.filter(v => !v[3].endsWith('ed'))); return; }
    let vi = 0, ti = 0, q = null, right = 0, asked = 0; const tenses = T[LANG];
    box.innerHTML = `<div class="chips" id="vlist" role="group" aria-label="الفعل"></div><div class="vcard"><div class="tens" id="vtens" role="group" aria-label="الزمن"></div><p class="vname" id="vname"></p><ol class="six" id="vsix" ${FL}></ol><p class="lead" id="vtip"></p></div><div class="drill" id="vq"></div>`; keysOn(box);
    const draw = () => {
      const v = V[vi], t = tenses[ti], F = six[LANG](v, t[0]);
      $('vlist').innerHTML = V.map((x, i) => `<button type="button" data-v="${i}" aria-pressed="${i === vi}"><bdi lang="${LANG}">${E(x[0])}</bdi></button>`).join('');
      $('vtens').innerHTML = tenses.map((x, i) => `<button type="button" data-ten="${i}" aria-pressed="${i === ti}">${mix(x[1])}</button>`).join('');
      $('vname').innerHTML = `<b ${FL}>${E(v[0])}</b><span>${mix(v[1])}</span><em ${FL}>${E(t[2])}</em>`;
      $('vsix').innerHTML = F.map((f, i) => { const p = who(i, f, t[0]), one = spell(f)[0].replace(' … ', ' '); return `<li><button type="button" data-say="${E((p.split(' / ')[0] + ' ' + one).replace('’ ', '’'))}" data-lang="${LANG}"><small>${E(p)}</small><span>${tint(f, v[0])}</span>${IC.say}</button></li>`; }).join('');
      $('vtip').innerHTML = mix(t[3]);
    };
    const ask = () => { const v = pickOne(V), t = tenses[ti], i = Math.floor(Math.random() * 6), f = six[LANG](v, t[0])[i]; q = { v, t, i, f, p: who(i, f, t[0]) }; $('vq').innerHTML = `<h4>اختبر نفسك في: ${mix(t[1])} <small>${asked ? `صح ${right} من ${asked}` : ''}</small></h4><p class="ask"><b ${FL}>${E(q.p)} + ${E(v[0])}</b> (${E(v[1].replace(/\s*\(.*\)/, ''))})</p><form id="vform">${field('vin', 'اكتب الفعل متصرّف')}<button class="btn main" type="submit">صحّح</button></form>${keys()}<p class="fb" role="status"></p>`; };
    box.addEventListener('submit', e => { e.preventDefault(); const i = $('vin'); if (i.disabled || !i.value.trim()) { i.focus(); return; } const mine = i.value.replace(new RegExp('^' + q.p.split(' / ')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*', 'i'), ''), r = judge(mine, q.f), fb = box.querySelector('#vq .fb'); asked++; if (r) right++; i.disabled = true; fb.className = 'fb ' + (r ? 'yes' : 'no'); fb.innerHTML = (r === 2 ? 'صح.' : r === 1 ? 'صح، بس خد بالك من العلامة:' : 'لأ، هي:') + (r === 2 ? '' : ` <b ${FL}>${E(q.f)}</b>`) + ' <button type="button" class="btn" data-nq>اللي بعده</button>'; fb.querySelector('button').focus({ preventScroll: true }); });
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) { vi = +b.dataset.v; draw(); $('vlist').children[vi].focus({ preventScroll: true }); } else if (b.dataset.ten) { ti = +b.dataset.ten; right = asked = 0; draw(); ask(); $('vtens').children[ti].focus({ preventScroll: true }); } else if ('nq' in b.dataset) { ask(); $('vin').focus({ preventScroll: true }); } });
    draw(); ask();
  };
  const irregular = (box, V) => {
    let hide = false, q = null, right = 0, asked = 0;
    box.innerHTML = `<div class="drill" id="vq"></div><p class="acts" style="margin-top:20px"><button type="button" class="btn" id="vhide" aria-pressed="false">خبّي التصريفين</button></p><ul class="irr" id="virr" ${FL}></ul>`;
    const draw = () => { $('virr').innerHTML = V.map(v => `<li><button type="button" data-say="${E(v[0] + ', ' + v[3].replace('/', ', ') + ', ' + v[4])}" data-lang="en"><b>${E(v[0])}</b><span class="${hide ? 'veil' : ''}">${E(v[3])}</span><span class="${hide ? 'veil' : ''}">${E(v[4])}</span><em lang="ar" dir="rtl">${E(v[1])}</em>${IC.say}</button></li>`).join(''); };
    const ask = () => { q = pickOne(V.filter(x => x !== q)); $('vq').innerHTML = `<h4>اختبر نفسك <small>${asked ? `صح ${right} من ${asked}` : ''}</small></h4><p class="ask"><b ${FL}>${E(q[0])}</b> (${E(q[1])})</p><form id="vform">${field('vin', 'الماضي')}${field('vin2', 'التصريف التالت')}<button class="btn main" type="submit">صحّح</button></form><p class="fb" role="status"></p>`; };
    box.addEventListener('submit', e => { e.preventDefault(); const a = $('vin'), b = $('vin2'); if (a.disabled) return; if (!a.value.trim() || !b.value.trim()) { (a.value.trim() ? b : a).focus(); return; } const ok = q[3].split('/').includes(tidy(a.value)) || tidy(a.value) === q[3], ok2 = tidy(b.value) === q[4], fb = box.querySelector('#vq .fb'); asked++; if (ok && ok2) right++; a.disabled = b.disabled = true; fb.className = 'fb ' + (ok && ok2 ? 'yes' : 'no'); fb.innerHTML = (ok && ok2 ? 'صح.' : `${ok || ok2 ? 'نصها صح' : 'لأ'}، هي: <b ${FL}>${E(q[0])}, ${E(q[3])}, ${E(q[4])}</b>`) + ' <button type="button" class="btn" data-nq>اللي بعده</button>'; fb.querySelector('button').focus({ preventScroll: true }); });
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'vhide') { hide = !hide; b.setAttribute('aria-pressed', hide); b.textContent = hide ? 'ورّيني التصريفين' : 'خبّي التصريفين'; draw(); } else if ('nq' in b.dataset) { ask(); $('vin').focus({ preventScroll: true }); } });
    draw(); ask();
  };
  if ($('verbBox')) near('verbs', verbsOn);

  /* ================= German: three doors, and the sentence train ================= */
  const german = async box => {
    box.innerHTML = `<div class="split"><div class="panel"><h3>خبّط على الباب الصح</h3><p class="noun" id="gn" ${FL}></p><p id="gm"></p><div class="doors" dir="ltr">${[['der', 'مذكر'], ['die', 'مؤنث'], ['das', 'محايد']].map(d => `<button type="button" class="door ${d[0]}" data-art="${d[0]}"><span class="roomy">${d[1]}</span><span class="leaf"><b lang="de">${d[0]}</b><i></i></span></button>`).join('')}</div><p class="fb" id="gf" role="status"></p></div>
      <div class="panel"><h3>قطر الجملة</h3><p class="lead">العربية الملوّنة هي الفعل اللي بيتصرّف. اختار نوع الجملة وشوفه بيقف فين.</p><div class="chips" id="tm" role="group" aria-label="نوع الجملة"></div><ol class="train" id="tr" ${FL}></ol><p class="tline"><b id="ts" ${FL}></b><button type="button" class="ic" id="tsay" data-lang="de" aria-label="اسمع">${IC.say}</button></p><p id="tx"></p></div></div>`;
    let W = []; try { W = (await (await fetch('../words.json')).json()).rows.map(r => ({ ar: r[1], de: r[2] })).filter(x => /^(der|die|das) \S+$/.test(x.de)); } catch { /* the train still works */ }
    const RULE = [[/(ung|heit|keit|schaft|tion|tät|ik|ei|in)$/, 'die'], [/(chen|lein|ment|um)$/, 'das'], [/(ling|ismus|or|er)$/, 'der'], [/e$/, 'die']];
    let cur = null, streak = 0, lock = false; const next = () => { if (!W.length) { box.querySelector('.panel').hidden = true; return; } cur = pickOne(W.filter(w => w !== cur)); lock = false; const n = cur.de.slice(4); $('gn').textContent = n; $('gm').textContent = cur.ar; box.querySelectorAll('.door').forEach(d => d.classList.remove('open', 'shake')); $('gf').className = 'fb'; $('gf').innerHTML = streak > 1 ? `${streak} ورا بعض صح.` : ''; };
    const MODE = [
      ['جملة عادية', [['s', 'Wir'], ['v', 'lernen'], ['t', 'heute'], ['o', 'Deutsch']], '.', 'الفاعل الأول، والفعل في المكان التاني.'],
      ['ابدأ بالوقت', [['t', 'Heute'], ['v', 'lernen'], ['s', 'wir'], ['o', 'Deutsch']], '.', 'heute خدت أول مكان، فالفعل ثبت في التاني والفاعل نط بعده.'],
      ['سؤال آه أو لأ', [['v', 'Lernen'], ['s', 'wir'], ['t', 'heute'], ['o', 'Deutsch']], '?', 'الفعل بيطلع أول واحد.'],
      ['سؤال بـ wann', [['q', 'Wann'], ['v', 'lernen'], ['s', 'wir'], ['o', 'Deutsch']], '?', 'كلمة السؤال الأول، وبعدها الفعل على طول.'],
      ['مع wollen', [['s', 'Wir'], ['v', 'wollen'], ['t', 'heute'], ['o', 'Deutsch'], ['e', 'lernen']], '.', 'المساعد خد المكان التاني، والفعل الأصلي راح آخر الجملة على حاله.'],
      ['الماضي', [['s', 'Wir'], ['v', 'haben'], ['t', 'heute'], ['o', 'Deutsch'], ['e', 'gelernt']], '.', 'haben في التاني، والتصريف التالت في الآخر.'],
      ['بعد weil', [['q', '…, weil'], ['s', 'wir'], ['t', 'heute'], ['o', 'Deutsch'], ['v', 'lernen']], '.', 'بعد weil الفعل بيسيب مكانه ويروح آخر الجملة.'],
      ['weil ومعاها wollen', [['q', '…, weil'], ['s', 'wir'], ['t', 'heute'], ['o', 'Deutsch'], ['e', 'lernen'], ['v', 'wollen']], '.', 'الفعلين في الآخر، والمتصرّف هو آخر واحد.']];
    const NAME = { s: 'الفاعل', v: 'الفعل', t: 'الوقت', o: 'المفعول', q: 'الربط', e: 'فعل الآخر' }; let mi = 0;
    const train = first => {
      const m = MODE[mi], tr = $('tr'), was = {}; tr.querySelectorAll('li').forEach(l => { was[l.dataset.k] = l.getBoundingClientRect(); });
      $('tm').innerHTML = MODE.map((x, i) => `<button type="button" data-m="${i}" aria-pressed="${i === mi}">${mix(x[0])}</button>`).join('');
      tr.innerHTML = m[1].map(([k, w], i) => `<li data-k="${k}" class="car ${k === 'v' ? 'engine' : ''}"><small lang="ar" dir="rtl">${k === 'q' && i === 0 && w === 'Wann' ? 'كلمة السؤال' : NAME[k]}</small><b>${E(w)}</b></li>`).join('');
      const s = m[1].map(x => x[1]).join(' ') + m[2]; $('ts').textContent = s; $('tsay').dataset.say = s.replace('…, ', ''); $('tx').innerHTML = mix(m[3]);
      if (!first && !matchMedia('(prefers-reduced-motion: reduce)').matches) tr.querySelectorAll('li').forEach(l => { const a = was[l.dataset.k], b = l.getBoundingClientRect(); l.animate(a ? [{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }] : [{ transform: 'translateY(-26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.3,.8,.3,1)' }); });
    };
    box.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.m) { mi = +b.dataset.m; train(); $('tm').children[mi].focus({ preventScroll: true }); }
      else if ('nn' in b.dataset) next();
      else if (b.dataset.art && cur && !lock) {
        const art = cur.de.slice(0, 3), n = cur.de.slice(4), ok = b.dataset.art === art, r = RULE.find(x => x[0].test(n)), end = r && r[0].exec(n)[0]; lock = true; streak = ok ? streak + 1 : 0; if (!ok) b.classList.add('shake'); box.querySelector('.door.' + art).classList.add('open');
        const why = !r ? 'مالهاش نهاية تدل عليها، احفظها بأداتها.' : r[1] === art ? `آخرها -${end}، ودي غالبًا ${art}.` : `استثناء: اللي آخره -${end} غالبًا ${r[1]}.`;
        $('gf').className = 'fb ' + (ok ? 'yes' : 'no'); $('gf').innerHTML = `${ok ? 'صح.' : 'لأ.'} <b ${FL}>${E(cur.de)}</b> ${speak(cur.de)} <span class="why">${mix(why)}</span> <button type="button" class="btn" data-nn>كلمة تانية</button>`;
      }
    });
    next(); train(true);
  };

  /* ================= French: silent letters, and the liaison ================= */
  const french = box => {
    const W = [['petit', '4', 'صغير', 'pəti', 'الحرف الساكن في آخر الكلمة غالبًا ساكت.'], ['grand', '4', 'كبير', 'ɡʁɑ̃', 'd في الآخر ساكتة، وan بتبقى غنّة.'], ['vous', '3', 'إنتم أو حضرتك', 'vu', 's في الآخر ساكتة.'], ['parlent', '456', 'بيتكلموا', 'paʁl', 'ent في آخر الفعل ساكتة كلها.'], ['beaucoup', '7', 'كتير', 'boku', 'eau بتتنطق o، وp في الآخر ساكتة.'], ['temps', '34', 'وقت', 'tɑ̃', 'حرفين ساكتين ورا بعض.'], ['heure', '04', 'ساعة', 'œʁ', 'h عمرها ما بتتنطق، وe في الآخر ساكتة.'], ['huit', '0', 'تمانية', 'ɥit', 'h عمرها ما بتتنطق، وt في الآخر هنا بتتنطق على غير العادة.'], ['froid', '4', 'بارد', 'fʁwa', 'oi بتتنطق wa.'], ['blanc', '4', 'أبيض', 'blɑ̃', 'c غالبًا بتتنطق في الآخر، بس مش هنا.'], ['nez', '2', 'مناخير', 'ne', 'ez بتتنطق é.'], ['parler', '5', 'يتكلم', 'paʁle', 'er في آخر الفعل بتتنطق é.'], ['livre', '4', 'كتاب', 'livʁ', 'e من غير علامة في الآخر ساكتة.'], ['doigt', '34', 'صباع', 'dwa', 'g وt الاتنين ساكتين.'], ['avec', '', 'مع', 'avɛk', 'ولا حرف ساكت: c في الآخر بتتنطق هنا.'], ['hiver', '0', 'شتا', 'ivɛʁ', 'r بتتنطق هنا لأنه مش فعل.'], ['fils', '2', 'ابن', 'fis', 'شاذة: l هي الساكتة وs بتتنطق.'], ['sept', '2', 'سبعة', 'sɛt', 'p ساكتة وt بتتنطق.'], ['heureux', '06', 'مبسوط', 'øʁø', 'h وx ساكتين.'], ['toujours', '7', 'دايمًا', 'tuʒuʁ', 'ou بتتنطق زي واو طويلة.'], ['neuf', '', 'تسعة أو جديد', 'nœf', 'ولا حرف ساكت: f في الآخر بتتنطق.'], ['chat', '3', 'قطة', 'ʃa', 'ch بتتنطق شين.'], ['français', '7', 'فرنساوي', 'fʁɑ̃sɛ', 'ai بتتنطق è.'], ['madame', '5', 'مدام', 'madam', 'e في الآخر ساكتة.']];
    const P = [['les', 'amis', 'z', 'الأصحاب', 's الساكتة صحيت وبقت z.'], ['vous', 'avez', 'z', 'عندكم', 's بين حرفين متحركين بتبقى z.'], ['un', 'ami', 'n', 'صاحب', 'n بتتنطق وتشبك في اللي بعدها.'], ['petit', 'ami', 't', 'حبيب', 't رجعت تتنطق.'], ['deux', 'heures', 'z', 'ساعتين', 'x بتبقى z، وh مش موجودة أصلًا.'], ['grand', 'homme', 't', 'راجل عظيم', 'd في الوصل بتتنطق t.'], ['et', 'elle', '', 'وهي', 'بعد et ممنوع الوصل نهائي.'], ['les', 'héros', '', 'الأبطال', 'h هنا من النوع اللي بيمنع الوصل.']];
    let bag = shuffle(W), w = null, on = new Set(), over = false;
    box.innerHTML = `<div class="split"><div class="panel"><h3>دوس على الحروف الساكتة</h3><p class="lead">النون والميم اللي بيعملوا غنّة مش محسوبين ساكتين.</p><div class="tilesFr" id="ft1" ${FL}></div><p id="fm1"></p><div class="acts"><button type="button" class="btn main" id="fc1">صحّح</button><button type="button" class="ic lg" id="fs1" data-lang="fr" aria-label="اسمع">${IC.say}</button></div><p class="fb" id="ff1" role="status"></p></div>
      <div class="panel"><h3>الوصل بين كلمتين</h3><p class="lead">دوس على أي كلمتين وشوف الحرف الساكت بيصحى إمتى.</p><ul class="link" ${FL}>${P.map((p, i) => `<li><button type="button" data-p="${i}" aria-expanded="false"><span>${E(p[0])}</span><i>${p[2] || '×'}</i><span>${E(p[1])}</span></button><p lang="ar" dir="rtl" hidden>${E(p[3])}. ${mix(p[4])}</p></li>`).join('')}</ul></div></div>`;
    const show = () => { $('ft1').innerHTML = [...w[0]].map((c, i) => `<button type="button" data-i="${i}" aria-pressed="${on.has(i)}" class="${over ? (w[1].includes(i) ? 'mute' : '') + (on.has(i) !== w[1].includes(i) ? ' off' : '') : ''}"${over ? ' disabled' : ''}>${E(c)}</button>`).join(''); };
    const next = () => { if (!bag.length) bag = shuffle(W); w = bag.pop(); on = new Set(); over = false; show(); $('fm1').textContent = w[2]; $('fs1').dataset.say = w[0]; $('ff1').className = 'fb'; $('ff1').innerHTML = ''; $('fc1').textContent = 'صحّح'; };
    box.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.i) { const i = +b.dataset.i; if (on.has(i)) on.delete(i); else on.add(i); b.setAttribute('aria-pressed', on.has(i)); }
      else if (b.id === 'fc1') { if (over) { next(); return; } over = true; const ok = [...w[0]].every((c, i) => on.has(i) === w[1].includes(i)); show(); $('ff1').className = 'fb ' + (ok ? 'yes' : 'no'); $('ff1').innerHTML = `${ok ? 'صح.' : 'لأ، بص على الحروف الباهتة.'} <span class="why"><bdi dir="ltr">/${E(w[3])}/</bdi> ${mix(w[4])}</span>`; b.textContent = 'كلمة تانية'; }
      else if (b.dataset.p) { const p = P[b.dataset.p], open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', open); b.className = open ? (p[2] ? 'tied' : 'apart') : ''; b.nextElementSibling.hidden = !open; if (open) LINK.say(p[0] + ' ' + p[1], 'fr'); }
    });
    next();
  };

  /* ================= Spanish: the ser / estar balance ================= */
  const spanish = box => {
    const Q = [['Nosotros ___ de Egipto.', 'somos', 's', 'إحنا من مصر', 'الأصل والجنسية.'], ['Mi padre ___ ingeniero.', 'es', 's', 'بابا مهندس', 'المهنة.'], ['El café ___ caliente.', 'está', 'e', 'القهوة سخنة', 'حالة ممكن تتغير.'], ['La fiesta ___ en mi casa.', 'es', 's', 'الحفلة في بيتي', 'مكان مناسبة أو حدث بياخد ser، وده أشهر فخ.'], ['El hotel ___ cerca.', 'está', 'e', 'الفندق قريب', 'مكان حاجة أو شخص.'], ['La mesa ___ de madera.', 'es', 's', 'الترابيزة خشب', 'المادة اللي معمول منها.'], ['___ las tres.', 'Son', 's', 'الساعة تلاتة', 'الساعة دايمًا ser.'], ['La tienda ___ cerrada.', 'está', 'e', 'المحل قافل', 'نتيجة حاجة حصلت.'], ['___ aprendiendo español.', 'Estoy', 'e', 'بتعلم إسباني', 'فعل بيحصل دلوقتي: estar ومعاها ndo.'], ['Hoy ___ viernes.', 'es', 's', 'النهارده الجمعة', 'اليوم والتاريخ.'], ['Mi hermano ___ enfermo.', 'está', 'e', 'أخويا عيان', 'الصحة والمزاج.'], ['Este regalo ___ para ti.', 'es', 's', 'الهدية دي ليك', 'الحاجة لمين.'], ['¿Dónde ___ el baño?', 'está', 'e', 'الحمام فين؟', 'مكان حاجة.'], ['Ella ___ muy simpática.', 'es', 's', 'هي لطيفة جدًا', 'طبع الشخص.'], ['La sopa ___ fría.', 'está', 'e', 'الشوربة باردة', 'حالة دلوقتي.'], ['Mis amigos ___ en la playa.', 'están', 'e', 'أصحابي على البحر', 'مكان ناس.']];
    const F = [['listo', 'ذكي', 'جاهز'], ['aburrido', 'ممل', 'زهقان'], ['rico', 'غني', 'طعمه حلو'], ['verde', 'لونه أخضر', 'لسه ما استواش'], ['malo', 'شرير أو وحش', 'عيان أو بايظ'], ['vivo', 'ناصح', 'عايش']];
    let bag = shuffle(Q), q = null, s = 0, e1 = 0, over = false;
    box.innerHTML = `<div class="split"><div class="panel"><h3>الجملة دي على أنهي كفة؟</h3><p class="noun sm" id="sq" ${FL}></p><p id="sa"></p>
      <svg class="scale" id="sc" viewBox="0 0 400 210" aria-hidden="true"><path d="M196 40h8v140h-8z" fill="var(--ink)"/><path d="M140 192q60-22 120 0v8H140z" fill="var(--ink)"/><circle cx="200" cy="36" r="9" fill="var(--hueT)"/><g class="beam"><path d="M70 34h260v7H70z" fill="var(--hueT)"/></g><g class="pan a"><path d="M70 38 34 116h72z" fill="none" stroke="var(--mut)" stroke-width="2"/><path d="M26 116h88q-8 24-44 24t-44-24z" fill="#2f6fa8"/><g id="pa"></g></g><g class="pan b"><path d="M330 38l-36 78h72z" fill="none" stroke="var(--mut)" stroke-width="2"/><path d="M286 116h88q-8 24-44 24t-44-24z" fill="#c4473a"/><g id="pb"></g></g></svg>
      <div class="duo" dir="ltr"><button type="button" class="btn ser" data-k="s"><b lang="es">ser</b></button><button type="button" class="btn estar" data-k="e"><b lang="es">estar</b></button></div><p class="fb" id="sf" role="status"></p></div>
      <div class="panel"><h3>نفس الكلمة، ومعنيين</h3><p class="lead">الصفة دي معناها بيتغير على حسب الفعل اللي قبلها. بدّل وشوف.</p><ul class="flip">${F.map((f, i) => `<li><button type="button" data-f="${i}" aria-label="بدّل بين ser وestar"><b ${FL}><span>es</span> ${E(f[0])}</b><em>${E(f[1])}</em></button></li>`).join('')}</ul></div></div>`;
    const tilt = () => { const d = Math.max(-13, Math.min(13, (e1 - s) * 4.5)), r = d * Math.PI / 180, y = Math.sin(r) * 130, x = 130 - Math.cos(r) * 130; $('sc').querySelector('.beam').style.transform = `rotate(${d}deg)`; $('sc').querySelector('.a').style.transform = `translate(${x}px,${-y}px)`; $('sc').querySelector('.b').style.transform = `translate(${-x}px,${y}px)`; const pile = (n, cx) => Array.from({ length: Math.min(n, 9) }, (_, i) => { const row = i < 4 ? 0 : i < 7 ? 1 : 2, k = i - [0, 4, 7][row], m = [4, 3, 2][row]; return `<circle cx="${cx + (k - (m - 1) / 2) * 17}" cy="${107 - row * 15}" r="8" fill="#e9b44c" stroke="#a8741d" stroke-width="1.5"/>`; }).join(''); $('pa').innerHTML = pile(s, 70); $('pb').innerHTML = pile(e1, 330); };
    const next = () => { if (!bag.length) { bag = shuffle(Q); s = e1 = 0; tilt(); } q = bag.pop(); over = false; $('sq').innerHTML = E(q[0]).replace('___', '<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>'); $('sa').textContent = q[3]; $('sf').className = 'fb'; $('sf').innerHTML = ''; };
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.k && !over) { over = true; const ok = b.dataset.k === q[2], full = q[0].replace('___', q[1]); if (q[2] === 's') s++; else e1++; tilt(); $('sq').innerHTML = E(q[0]).replace('___', `<mark>${E(q[1])}</mark>`); $('sf').className = 'fb ' + (ok ? 'yes' : 'no'); $('sf').innerHTML = `${ok ? 'صح.' : 'لأ، دي ' + (q[2] === 's' ? 'ser' : 'estar') + '.'} ${speak(full)} <span class="why">${mix(q[4])}</span> <button type="button" class="btn" data-ns>جملة تانية</button>`; }
      else if ('ns' in b.dataset) next();
      else if (b.dataset.f) { const f = F[b.dataset.f], st = b.classList.toggle('st'); b.innerHTML = `<b ${FL}><span>${st ? 'está' : 'es'}</span> ${E(f[0])}</b><em>${E(st ? f[2] : f[1])}</em>`; LINK.say((st ? 'está ' : 'es ') + f[0], 'es'); }
    });
    tilt(); next();
  };

  /* ================= Italian: the article machine ================= */
  const FEM = 'mano foto moto auto radio metro notte classe madre chiave carne gente legge neve moglie nave parete voce luce frase arte parte morte mente fame sete estate fine nascita torre pelle croce pace fonte gioventù ape volpe tigre siepe rete specie serie superficie crisi tesi analisi oasi cute febbre tosse botte corte sorte valle'.split(' ');
  const MAS = 'problema programma sistema tema clima cinema poeta papà pigiama panorama dramma schema teorema diploma telegramma pianeta caffè tè sci re collega pirata gorilla vaglia delta cane pane mare sole sale nome padre pesce piede mese fiore giornale ospedale ristorante studente dottore colore amore cuore paese ponte dente latte riso monte fiume pepe miele esame cognome elefante serpente'.split(' ');
  const ODD = { uomo: 'uomini', uovo: 'uova*', dito: 'dita*', braccio: 'braccia*', ginocchio: 'ginocchia*', labbro: 'labbra*', paio: 'paia*', osso: 'ossa*', lenzuolo: 'lenzuola*', mano: 'mani', amico: 'amici', nemico: 'nemici', greco: 'greci', porco: 'porci', moglie: 'mogli', dio: 'dei', bue: 'buoi', tempio: 'templi', ala: 'ali', arma: 'armi', zio: 'zii', pendio: 'pendii', rinvio: 'rinvii', addio: 'addii', superficie: 'superfici', fico: 'fichi', carico: 'carichi', incarico: 'incarichi', cuoio: 'cuoi' };
  const SAME = 'foto moto auto radio metro cinema re gru sci tè serie specie gorilla vaglia crisi tesi analisi oasi delta euro kiwi video frigo'.split(' ');
  const guess = w => FEM.includes(w) ? ['f', 1] : MAS.includes(w) ? ['m', 1] : /(zione|sione|gione|tà|tù|trice|tudine|ite|igine|aggine)$/.test(w) ? ['f', 1] : /(ore|ale|ile|iere|ame|ume|one)$/.test(w) ? ['m', 1] : /[^aeiouàèéìòù]$/.test(w) ? ['m', 1] : w.endsWith('o') ? ['m', 1] : w.endsWith('a') ? ['f', 1] : ['m', 0];
  const vowel = /^h?[aeiouàèéìòù]/, hard = /^(z|gn|ps|pn|x|y|s[^aeiouàèéìòù]|[ij][aeou])/;
  const manyOf = (w, g) => {
    if (ODD[w]) return ODD[w].endsWith('*') ? [ODD[w].slice(0, -1), 'f'] : [ODD[w], g];
    if (SAME.includes(w) || /[àèéìòù]$/.test(w) || /[^aeiou]$/.test(w) || /i$/.test(w)) return [w, g];
    if (g === 'f' && w.endsWith('a')) return [/(er|ur|al)gia$/.test(w) ? w.slice(0, -1) + 'e' : /[^aeiou][cg]ia$/.test(w) ? w.slice(0, -2) + 'e' : /[cg]a$/.test(w) ? w.slice(0, -1) + 'he' : w.slice(0, -1) + 'e', g];
    if (w.endsWith('io')) return [w.slice(0, -1), g];
    if (/ico$/.test(w) && !/^(ant|pud)ico$/.test(w)) return [w.slice(0, -1) + 'i', g];
    if (/ologo$/.test(w)) return [w.slice(0, -1) + 'i', g];
    if (/[cg][oa]$/.test(w)) return [w.slice(0, -1) + 'hi', g];
    return [w.slice(0, -1) + 'i', g];
  };
  const artOf = (w, g, many) => many ? (g === 'f' ? 'le' : vowel.test(w) || hard.test(w) ? 'gli' : 'i') : hard.test(w) && g === 'm' ? 'lo' : vowel.test(w) && !(g === 'f' && /^[ij][aeou]/.test(w)) ? 'l’' : g === 'f' ? 'la' : 'il';
  const italian = box => {
    const PRE = { di: ['del', 'dello', 'dell’', 'della', 'dei', 'degli', 'delle'], a: ['al', 'allo', 'all’', 'alla', 'ai', 'agli', 'alle'], da: ['dal', 'dallo', 'dall’', 'dalla', 'dai', 'dagli', 'dalle'], in: ['nel', 'nello', 'nell’', 'nella', 'nei', 'negli', 'nelle'], su: ['sul', 'sullo', 'sull’', 'sulla', 'sui', 'sugli', 'sulle'] }, IX = ['il', 'lo', 'l’', 'la', 'i', 'gli', 'le'], MEAN = { di: 'بتاع', a: 'لـ', da: 'من', in: 'في', su: 'على' };
    let g = 'm', own = false; box.innerHTML = `<div class="brew"><div class="mach"><form id="im">${field('iw', 'اكتب اسم بالإيطالي')}<div class="gen" role="group" aria-label="جنس الكلمة"><button type="button" data-g="m">مذكر</button><button type="button" data-g="f">مؤنث</button></div></form>${keys()}<div class="spouts" aria-hidden="true"><i></i><i></i></div></div>
      <div class="cups" aria-live="polite"><p class="cup"><span ${FL} id="i1"></span><small>مفرد</small></p><p class="cup"><span ${FL} id="i2"></span><small>جمع</small></p></div><p id="iy" class="lead"></p>
      <div class="scroll"><table class="pre"><thead><tr><th scope="col">مع حرف الجر</th><th scope="col">مفرد</th><th scope="col">جمع</th></tr></thead><tbody id="ip"></tbody></table></div>
      <p>جرّب دول:</p><div class="chips" id="ie">${['libro', 'zaino', 'studente', 'amico', 'amica', 'casa', 'gnocco', 'psicologo', 'università', 'problema', 'uovo', 'arancia', 'mano', 'film'].map(w => `<button type="button" data-w="${w}" ${FL}>${w}</button>`).join('')}</div></div>`; keysOn(box);
    const glue = (a, w) => a + (a.endsWith('’') ? '' : ' ') + w;
    const run = pop => {
      const w = $('iw').value.trim().toLowerCase().replace(/^(il|lo|la|gli|le|un|una|uno)\s+|^(l|un)['’]\s*/, ''); if (!w) return; const gs = guess(w); if (!own) g = gs[0];
      const one = artOf(w, g, false), [pl, pg] = manyOf(w, g), all = artOf(pl, pg, true), un = g === 'f' ? (vowel.test(w) && !/^[ij][aeou]/.test(w) ? 'un’' : 'una') : hard.test(w) ? 'uno' : 'un';
      box.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === g));
      $('i1').innerHTML = `<b>${E(one)}</b>${one.endsWith('’') ? '' : ' '}${E(w)} ${speak(glue(one, w))}`; $('i2').innerHTML = `<b>${E(all)}</b> ${E(pl)} ${speak(glue(all, pl))}`;
      const st = w.slice(0, 2), why = one === 'l’' ? 'بيبدأ بحرف متحرك، فالأداة بتقصر وتبقى l’.' : one === 'lo' ? `بيبدأ بـ ${/^s/.test(w) ? 's وبعدها حرف ساكن' : /^(gn|ps|pn)/.test(w) ? st : w[0]}، فبياخد lo مش il.` : one === 'il' ? 'مذكر وبيبدأ بحرف ساكن عادي، فبياخد il.' : 'مؤنث وبيبدأ بحرف ساكن، فبياخد la.';
      $('iy').innerHTML = mix(why) + ' ' + mix(`والنكرة: ${un}${un.endsWith('’') ? '' : ' '}${w}.`) + (pg !== g ? ' جمعه شاذ وبيتقلب مؤنث.' : '') + (!own && !gs[1] ? ' الكلمات اللي آخرها e ممكن تكون مذكر أو مؤنث، فاختار الجنس من فوق لو غلط.' : '');
      $('ip').innerHTML = Object.keys(PRE).map(p => `<tr><th scope="row"><bdi lang="it">${p}</bdi> <small>${MEAN[p]}</small></th><td ${FL}>${E(glue(PRE[p][IX.indexOf(one)], w))}</td><td ${FL}>${E(glue(PRE[p][IX.indexOf(all)], pl))}</td></tr>`).join('');
      if (pop) box.querySelectorAll('.cup').forEach(c => { c.classList.remove('fill'); void c.offsetWidth; c.classList.add('fill'); });
    };
    box.addEventListener('submit', e => { e.preventDefault(); run(true); }); $('iw').addEventListener('input', () => { own = false; run(); });
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.w) { $('iw').value = b.dataset.w; own = false; run(true); } else if (b.dataset.g) { g = b.dataset.g; own = true; run(true); } });
    $('iw').value = 'zaino'; run(true);
  };

  /* ================= Chinese: four tones, and writing in the right order ================= */
  const chinese = async box => {
    const SY = [['ma', 'mā má mǎ mà', '妈麻马骂', 'ماما', 'كتّان', 'حصان', 'يشتم'], ['tang', 'tāng táng tǎng tàng', '汤糖躺烫', 'شوربة', 'سكر', 'يتمدد', 'سخن يحرق'], ['qing', 'qīng qíng qǐng qìng', '清情请庆', 'صافي', 'مشاعر', 'لو سمحت', 'يحتفل'], ['yi', 'yī yí yǐ yì', '衣姨椅亿', 'هدوم', 'خالة', 'كرسي', 'مية مليون'], ['shi', 'shī shí shǐ shì', '师十使是', 'معلم', 'عشرة', 'يخلّي', 'يكون'], ['wen', 'wēn wén wěn wèn', '温文吻问', 'دافي', 'نص', 'بوسة', 'يسأل']];
    const PATH = ['M30 40H270', 'M30 118C120 104 200 74 270 34', 'M30 92C80 150 130 172 160 170C200 168 240 120 270 76', 'M30 34C110 70 200 130 270 172'], SAY = ['عالية وثابتة، زي نغمة التليفون.', 'طالعة، زي لما تقول: إيه؟', 'نازلة وراجعة طالعة، وصوتك واطي.', 'نازلة بحدّة، زي الأمر: لأ!'];
    let sy = 0, tone = 0, quiz = null, right = 0, asked = 0;
    box.innerHTML = `<div class="split"><div class="panel"><h3>النغمات الأربعة</h3><div class="chips" id="cs" role="group" aria-label="المقطع"></div><svg class="tone" viewBox="0 0 300 210" aria-hidden="true">${[34, 69, 103, 138, 172].map(y => `<path d="M20 ${y}H280" stroke="var(--line)" stroke-width="2"/>`).join('')}<path id="cp" fill="none" stroke="var(--hueT)" stroke-width="11" stroke-linecap="round" pathLength="1"/></svg><p id="cx"></p><div class="four" id="cf" dir="ltr"></div><div class="acts" style="margin-top:14px"><button type="button" class="btn main" id="cq">اختبرني بالسمع</button></div><p class="fb" id="cb" role="status"></p></div>
      <div class="panel"><h3>اكتب الحرف بترتيبه</h3><p class="lead">كل حرف ليه ترتيب خطوط ثابت: من فوق لتحت ومن الشمال لليمين. اتفرج مرة، وبعدها ارسمه بصباعك.</p><div class="pad"><svg id="hz" viewBox="0 0 300 300" width="300" height="300" aria-label="لوحة الكتابة"><g stroke="var(--line)" stroke-width="1.5" stroke-dasharray="6 6"><path d="M0 0 300 300M300 0 0 300M150 0v300M0 150h300"/></g></svg></div><p class="hzn" id="hn"></p><div class="acts"><button type="button" class="btn" id="ha">وريني الترتيب</button><button type="button" class="btn main" id="hq">ارسمه إنت</button></div><p class="fb" id="hf" role="status"></p><div class="hzl" id="hl" ${FL}></div></div></div>`;
    const drawTone = play => {
      const s = SY[sy], P = s[1].split(' '), C1 = [...s[2]]; $('cs').innerHTML = SY.map((x, i) => `<button type="button" data-sy="${i}" aria-pressed="${i === sy}"><bdi lang="zh">${x[0]}</bdi></button>`).join('');
      $('cf').innerHTML = P.map((p, i) => `<button type="button" data-tone="${i}" aria-pressed="${!quiz && i === tone}"><b lang="zh">${quiz && !quiz.done ? '' : C1[i]}</b><span lang="zh">${p}</span><em lang="ar" dir="rtl">${E(s[3 + i])}</em></button>`).join('');
      const p = $('cp'); if (quiz && !quiz.done) { p.setAttribute('d', ''); $('cx').textContent = 'اسمع، وبعدها اختار النغمة.'; return; } p.setAttribute('d', PATH[tone]); p.classList.remove('go'); void p.getBoundingClientRect(); p.classList.add('go'); $('cx').textContent = `النغمة ${['الأولى', 'التانية', 'التالتة', 'الرابعة'][tone]}: ${SAY[tone]}`; if (play) LINK.say(C1[tone], 'zh');
    };
    const ask = async () => { sy = Math.floor(Math.random() * SY.length); quiz = { t: Math.floor(Math.random() * 4) }; tone = quiz.t; drawTone(); $('cb').className = 'fb'; $('cb').innerHTML = `<button type="button" class="ic lg" id="cr" aria-label="اسمعها تاني">${IC.say}</button> دوس تسمعها تاني`; $('cq').textContent = 'خلاص، رجّعني للشرح'; const ok = await LINK.say([...SY[sy][2]][quiz.t], 'zh'); if (!ok && quiz) { quiz = null; tone = 0; drawTone(); $('cb').textContent = 'الجهاز ده مفيهوش صوت صيني، فالاختبار بالسمع مش هيشتغل هنا.'; $('cq').textContent = 'اختبرني بالسمع'; } };
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.sy) { sy = +b.dataset.sy; quiz = null; $('cb').innerHTML = ''; $('cq').textContent = 'اختبرني بالسمع'; drawTone(true); }
      else if (b.dataset.tone) { const i = +b.dataset.tone; if (quiz && !quiz.done) { const ok = i === quiz.t; asked++; if (ok) right++; quiz.done = true; tone = quiz.t; drawTone(true); $('cb').className = 'fb ' + (ok ? 'yes' : 'no'); $('cb').innerHTML = `${ok ? 'صح.' : 'لأ، دي النغمة ' + (quiz.t + 1) + '.'} جبت ${right} من ${asked}. <button type="button" class="btn" id="cn">واحدة كمان</button>`; } else { quiz = null; tone = i; $('cb').innerHTML = ''; $('cq').textContent = 'اختبرني بالسمع'; drawTone(true); } }
      else if (b.id === 'cq') { if (quiz) { quiz = null; $('cb').innerHTML = ''; b.textContent = 'اختبرني بالسمع'; drawTone(); } else ask(); } else if (b.id === 'cn') ask(); else if (b.id === 'cr') LINK.say([...SY[sy][2]][quiz.t], 'zh');
    });
    drawTone();
    /* stroke order */
    let D, HW; try { [D] = await Promise.all([fetch('strokes.json').then(r => r.json()), new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../vendor/hanzi-writer.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); })]); HW = window.HanziWriter; } catch { $('hf').textContent = 'لوحة الكتابة ما حمّلتش. افتح الصفحة تاني.'; return; }
    const css = n => getComputedStyle(document.documentElement).getPropertyValue(n), paint = () => { const n = LINK.night(); return { strokeColor: n ? '#e8f4f1' : '#0c2a31', outlineColor: n ? '#2b525b' : '#d5e2e0', drawingColor: n ? '#ff8d86' : '#cf3a35', highlightColor: '#e9a52a', radicalColor: n ? '#ff8d86' : '#cf3a35' }; };
    let hw = null, at = 0, drawing = false; const L = D.list;
    const pick = i => { at = i; const [c, py, ar] = L[i]; $('hn').innerHTML = `<b lang="zh">${E(c)}</b><span lang="zh" dir="ltr">${E(py)}</span><span>${E(ar)}</span>${speak(c)}<small>${window.LangApp.cn(D.data[c].strokes.length, 'خط واحد', 'خطين', 'خطوط', 'خط')}</small>`; $('hf').className = 'fb'; $('hf').textContent = ''; $('hl').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); if (hw) { hw.cancelQuiz(); drawing = false; hw.setCharacter(c); hw.showCharacter(); } };
    $('hl').innerHTML = L.map((x, i) => `<button type="button" data-h="${i}" aria-label="${E(x[0] + ' ' + x[1])}">${E(x[0])}</button>`).join('');
    hw = HW.create('hz', L[0][0], { width: 300, height: 300, padding: 14, strokeAnimationSpeed: 1.2, delayBetweenStrokes: 160, showOutline: true, charDataLoader: (c, ok) => ok(D.data[c]), ...paint() }); pick(0);
    LINK.onTheme(() => { const p = paint(); for (const k in p) hw.updateColor(k, p[k]); });
    $('hl').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (b) { pick(+b.dataset.h); hw.animateCharacter(); $('hz').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } });
    $('ha').onclick = () => { hw.cancelQuiz(); drawing = false; $('hf').textContent = ''; hw.animateCharacter(); };
    $('hq').onclick = () => { drawing = true; $('hf').className = 'fb'; $('hf').textContent = 'ارسم أول خط على اللوحة. لو غلطت 3 مرات هوريك مكانه.'; hw.quiz({ showHintAfterMisses: 3, onCorrectStroke: s => { $('hf').textContent = s.strokesRemaining ? 'باقي ' + window.LangApp.cn(s.strokesRemaining, 'خط واحد', 'خطين', 'خطوط', 'خط') : ''; }, onMistake: () => { $('hf').textContent = 'مش ده، جرّب تاني.'; }, onComplete: s => { drawing = false; $('hf').className = 'fb yes'; $('hf').innerHTML = `${s.totalMistakes ? 'خلصته بـ ' + window.LangApp.cn(s.totalMistakes, 'غلطة واحدة', 'غلطتين', 'غلطات', 'غلطة') : 'مظبوط من أول مرة'}. <button type="button" class="btn" id="hx">الحرف اللي بعده</button>`; $('hx').onclick = () => { pick((at + 1) % L.length); hw.animateCharacter(); }; } }); };
  };

  /* ================= English: twelve tenses on one line ================= */
  const english = box => {
    const V = [['write', 'writes', 'wrote', 'written', 'writing', 'code', 'تكتب', 'كتبت', 'كود'], ['cook', 'cooks', 'cooked', 'cooked', 'cooking', 'dinner', 'تطبخ', 'طبخت', 'العشا'], ['teach', 'teaches', 'taught', 'taught', 'teaching', 'math', 'تدرّس', 'درّست', 'رياضة'], ['learn', 'learns', 'learned', 'learned', 'learning', 'English', 'تتعلم', 'اتعلمت', 'إنجليزي']];
    /* shape: d = events, b = a stretch of time, r = the moment it is measured from (0 to 100, now is 50) */
    const X = [['present simple', 'بيحصل دايمًا', { d: [14, 26, 38, 50, 62, 74, 86] }, v => [`She ${v[1]} ${v[5]} every day.`, `She doesn't ${v[0]} ${v[5]} every day.`, `Does she ${v[0]} ${v[5]} every day?`, `بـ${v[6]} ${v[8]} كل يوم.`], 'عادة أو حقيقة ثابتة. مع she وhe وit الفعل بياخد s.'], ['present continuous', 'بيحصل دلوقتي', { b: [40, 60] }, v => [`She is ${v[4]} ${v[5]} now.`, `She isn't ${v[4]} ${v[5]} now.`, `Is she ${v[4]} ${v[5]} now?`, `بـ${v[6]} ${v[8]} دلوقتي.`], 'حاجة شغّالة في اللحظة دي أو الأيام دي.'], ['present perfect', 'حصل ومهم دلوقتي', { d: [28], to: 50 }, v => [`She has ${v[3]} ${v[5]} before.`, `She hasn't ${v[3]} ${v[5]} before.`, `Has she ${v[3]} ${v[5]} before?`, `سبق و${v[7]} ${v[8]}.`], 'حصل في وقت مش مذكور، والمهم أثره دلوقتي.'], ['present perfect continuous', 'بدأ زمان ولسه', { b: [22, 50] }, v => [`She has been ${v[4]} ${v[5]} for two hours.`, `She hasn't been ${v[4]} ${v[5]} for long.`, `Has she been ${v[4]} ${v[5]} for long?`, `بقالها ساعتين بـ${v[6]} ${v[8]}.`], 'بدأ في الماضي ولسه شغّال، والتركيز على المدة.'],
      ['past simple', 'حصل وخلص', { d: [26] }, v => [`She ${v[2]} ${v[5]} yesterday.`, `She didn't ${v[0]} ${v[5]} yesterday.`, `Did she ${v[0]} ${v[5]} yesterday?`, `${v[7]} ${v[8]} امبارح.`], 'خلص في وقت معروف. مع did الفعل بيرجع لأصله.'], ['past continuous', 'كان شغّال وقتها', { b: [14, 38], r: 26 }, v => [`She was ${v[4]} ${v[5]} when I called.`, `She wasn't ${v[4]} ${v[5]} when I called.`, `Was she ${v[4]} ${v[5]} when you called?`, `كانت بـ${v[6]} ${v[8]} لما كلمتها.`], 'حاجة كانت ماشية لما حاجة تانية قطعتها.'], ['past perfect', 'حصل قبل حاجة في الماضي', { d: [16], r: 34 }, v => [`She had ${v[3]} ${v[5]} before I arrived.`, `She hadn't ${v[3]} ${v[5]} before I arrived.`, `Had she ${v[3]} ${v[5]} before you arrived?`, `كانت ${v[7]} ${v[8]} قبل ما أوصل.`], 'حاجتين في الماضي، وده الأقدم فيهم.'], ['past perfect continuous', 'كان بقاله مدة', { b: [10, 34], r: 34 }, v => [`She had been ${v[4]} ${v[5]} for two hours when I arrived.`, `She hadn't been ${v[4]} ${v[5]} for long when I arrived.`, `Had she been ${v[4]} ${v[5]} for long when you arrived?`, `كان بقالها ساعتين بـ${v[6]} ${v[8]} لما وصلت.`], 'مدة كانت شغّالة لحد نقطة في الماضي.'],
      ['future simple', 'هيحصل', { d: [74] }, v => [`She will ${v[0]} ${v[5]} tomorrow.`, `She won't ${v[0]} ${v[5]} tomorrow.`, `Will she ${v[0]} ${v[5]} tomorrow?`, `هـ${v[6]} ${v[8]} بكرة.`], 'توقع أو قرار دلوقتي. للخطة الجاهزة استخدم be going to.'], ['future continuous', 'هيكون شغّال وقتها', { b: [62, 86], r: 74 }, v => [`She will be ${v[4]} ${v[5]} at eight.`, `She won't be ${v[4]} ${v[5]} at eight.`, `Will she be ${v[4]} ${v[5]} at eight?`, `الساعة تمانية هتكون بـ${v[6]} ${v[8]}.`], 'هتكون في نص الحاجة في وقت معين.'], ['future perfect', 'هيكون خلص قبلها', { d: [68], r: 84 }, v => [`She will have ${v[3]} ${v[5]} by midnight.`, `She won't have ${v[3]} ${v[5]} by midnight.`, `Will she have ${v[3]} ${v[5]} by midnight?`, `قبل نص الليل هتكون ${v[7]} ${v[8]}.`], 'هيخلص قبل نقطة في المستقبل، وغالبًا معاه by.'], ['future perfect continuous', 'هيكون بقاله مدة', { b: [50, 84], r: 84 }, v => [`By May, she will have been ${v[4]} ${v[5]} for a year.`, `By May, she won't have been ${v[4]} ${v[5]} for long.`, `By May, will she have been ${v[4]} ${v[5]} for a year?`, `على مايو هيكون بقالها سنة بـ${v[6]} ${v[8]}.`], 'أندر زمن، وبيركّز على المدة لحد نقطة في المستقبل.']];
    let ti = 1, vi = 0, k = 0;
    box.innerHTML = `<div class="tenses"><div class="chips" id="ev" role="group" aria-label="الفعل"></div><div class="tl" ${FL} aria-hidden="true"><s></s><u></u><span id="el"></span><em lang="ar">الماضي</em><em lang="ar">دلوقتي</em><em lang="ar">المستقبل</em></div><div class="say"><p class="noun sm" id="es" ${FL}></p><button type="button" class="ic lg" id="ey" data-lang="en" aria-label="اسمع">${IC.say}</button></div><p id="ea"></p><div class="tens" id="ek" role="group" aria-label="شكل الجملة"></div><p class="lead" id="ew"></p><div class="grid12" id="eg" role="group" aria-label="الزمن"></div></div>`;
    const draw = () => {
      const x = X[ti], v = V[vi], S = x[3](v), h = x[2]; $('ev').innerHTML = V.map((y, i) => `<button type="button" data-ev="${i}" aria-pressed="${i === vi}"><bdi lang="en">${y[0]}</bdi></button>`).join('');
      $('el').innerHTML = (h.b ? `<i class="bar" style="left:${h.b[0]}%;width:${h.b[1] - h.b[0]}%"></i>` : '') + (h.to ? `<i class="arrowed" style="left:${h.d[0]}%;width:${h.to - h.d[0]}%"></i>` : '') + (h.r ? `<i class="ref" style="left:${h.r}%"></i>` : '') + (h.d || []).map(p => `<i class="dot" style="left:${p}%"></i>`).join('');
      $('es').textContent = S[k]; $('ey').dataset.say = S[k]; $('ea').textContent = k ? '' : S[3].replace('بـت', 'بت').replace('هـت', 'هت'); $('ew').innerHTML = mix(x[4]);
      $('ek').innerHTML = ['جملة عادية', 'نفي', 'سؤال'].map((y, i) => `<button type="button" data-ek="${i}" aria-pressed="${i === k}">${y}</button>`).join('');
      $('eg').innerHTML = X.map((y, i) => `<button type="button" data-et="${i}" aria-pressed="${i === ti}"><b ${FL}>${y[0]}</b><span>${y[1]}</span></button>`).join('');
    };
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.ev) { vi = +d.ev; draw(); $('ev').children[vi].focus({ preventScroll: true }); } else if (d.et) { ti = +d.et; draw(); $('eg').children[ti].focus({ preventScroll: true }); } else if (d.ek) { k = +d.ek; draw(); $('ek').children[k].focus({ preventScroll: true }); } });
    draw();
  };

  const go = { de: german, fr: french, es: spanish, it: italian, zh: chinese, en: english }[LANG];
  near('tool', () => go($('toolBox')));
  window.LangTools = { six, spell, judge, T, artOf, manyOf, guess };
})();
