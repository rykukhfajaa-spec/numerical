'use strict';
{
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const digits = s => String(s).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0);
  const wait = ms => new Promise(r => setTimeout(r, Stage.still ? 0 : ms));
  const store = {
    get(k) { try { return localStorage.getItem('makanak.' + k); } catch { return null; } },
    set(k, v) { try { v ? localStorage.setItem('makanak.' + k, v) : localStorage.removeItem('makanak.' + k); } catch { /* private window */ } }
  };

  // ================================================================ dates: exams run on Cairo time wherever the reader is
  const CAIRO = 2 * 36e5; // winter time; Egypt moves its clocks in April and October only
  const DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const midnight = date => Date.parse(date + 'T00:00:00Z');
  const moment = (date, minutes) => midnight(date) - CAIRO + minutes * 6e4;
  const dateOf = t => new Date(t + CAIRO).toISOString().slice(0, 10); // shifted to Cairo first, so UTC reads as Cairo
  const today = () => dateOf(Date.now());
  const daysBetween = (a, b) => Math.round((midnight(b) - midnight(a)) / 864e5);
  const parts = date => { const d = new Date(midnight(date)); return { week: DAYS[d.getUTCDay()], day: d.getUTCDate(), month: MONTHS[d.getUTCMonth()] }; };
  const fullDate = date => { const p = parts(date); return `${p.day} ${p.month} ${date.slice(0, 4)}`; };
  const longDate = date => { const p = parts(date); return `${p.week} ${p.day} ${p.month}`; };
  const clock = m => `${(m / 60 | 0) % 12 || 12}:${String(m % 60).padStart(2, '0')}`;
  const half = m => m < 720 ? 'ص' : 'م';
  const hours = s => half(s.from) === half(s.to) ? `${clock(s.from)} – ${clock(s.to)} ${half(s.from)}` : `${clock(s.from)} ${half(s.from)} – ${clock(s.to)} ${half(s.to)}`;
  const many = (n, one, two, few, lots) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n.toLocaleString('en')} ${lots}`;
  const inDays = n => many(n, 'يوم', 'يومين', 'أيام', 'يوم');
  const exams = n => many(n, 'امتحان واحد', 'امتحانين', 'امتحانات', 'امتحان');
  function when(date) {
    const n = daysBetween(today(), date);
    return n < 0 ? 'خلص' : n === 0 ? 'النهارده' : n === 1 ? 'بكرة' : n === 2 ? 'بعد بكرة' : `بعد ${inDays(n)}`;
  }

  // ================================================================ data
  const KIND = { hybrid: 'ورقي وإلكتروني', paper: 'ورقي بس', discussion: 'مناقشة مشروع' };
  const EXAMS = DATA.exams.map(([id, code, title, date, type, sessions]) => ({
    id, code, title, date, type,
    sessions: sessions.map(([from, to, students, missing, rooms, bare = []]) => ({ from, to, students, missing, rooms, bare }))
  }));
  const byId = Object.fromEntries(EXAMS.map(e => [e.id, e]));
  const PLACES = DATA.places.map(([name, num, faculty]) => ({ name, num, faculty }));
  const nameOf = {}; // the sheets call Lab7 "معمل 7": let people search and read either one
  for (const p of PLACES) { const k = p.num + p.faculty; if (!nameOf[k] || p.name.length > nameOf[k].length) nameOf[k] = p.name; }
  const ROOMS = Object.fromEntries(Object.entries(DATA.rooms).map(([code, [num, faculty]]) => [code, { code, num, faculty, name: nameOf[num + faculty] || '' }]));
  const examDays = [...new Set(EXAMS.map(e => e.date))], talkDays = [...new Set(EXAMS.filter(e => e.type === 'discussion').map(e => e.date))];
  const DATED = fullDate(DATA.asOf);
  const noSheet = EXAMS.reduce((t, e) => t + (e.type === 'discussion' ? 0 : e.sessions.reduce((u, s) => u + s.missing, 0)), 0);

  // Saving a file: the browser's own way on a normal page, Claude's when the page is an artifact inside a frame.
  let save = null;
  if (self === top) save = (blob, name) => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); };
  else self.claude?.use?.('downloads').then(d => { if (d) { save = (data, filename) => d.save({ filename, data }); if (root.dataset.view === 'me') $('diary').hidden = false; } }).catch(() => {});

  const state = { id: null, record: null, picks: new Set((store.get('picks') || '').split(',').filter(i => byId[i])), day: null };

  function mine() { // the reader's exams in order: from the sheets, then any added by hand
    const list = state.record ? state.record.seats.map(([n, number]) => {
      const [e, s, p, size, first, room, other] = DATA.sheets[n];
      return { exam: EXAMS[e], session: EXAMS[e].sessions[s], place: PLACES[p], number, size, first, room, other: ROOMS[other] };
    }) : [];
    for (const id of state.picks) if (!list.some(i => i.exam.id === id)) {
      const exam = byId[id]; list.push({ exam, session: exam.sessions.length === 1 ? exam.sessions[0] : null, picked: true });
    }
    for (const i of list) {
      i.start = moment(i.exam.date, (i.session || i.exam.sessions[0]).from);
      i.end = moment(i.exam.date, (i.session || i.exam.sessions[i.exam.sessions.length - 1]).to);
    }
    return list.sort((a, b) => a.start - b.start);
  }

  // ================================================================ the search and its crowd
  const sid = $('sid'), say = $('say');
  const QUIET = `${DATA.students.toLocaleString('en')} ${Stage.gl ? 'مربع تحت. واحد فيهم مكانك.' : 'طالب في الكشوف.'}`;
  const LEFT = Stage.gl ? ['مربع واحد', 'مربعين', 'مربعات', 'مربع'] : ['رقم واحد', 'رقمين', 'أرقام', 'رقم'];
  function tell(text, bad) { say.textContent = text; say.classList.toggle('bad', !!bad); }
  const deepest = Object.keys(DATA.prefixes).reduce((m, p) => { for (let i = 1; i <= p.length; i++) m[p.slice(0, i)] = Math.max(m[p.slice(0, i)] || 0, p.length); return m; }, {});
  function crowdFor(typed) { // the seats whose IDs still fit what has been typed
    if (!typed) return [0, DATA.students];
    for (let n = Math.min(6, typed.length); n; n--) {
      const p = typed.slice(0, n);
      if (DATA.prefixes[p]) return n < Math.min(6, typed.length) && deepest[p] > n ? null : DATA.prefixes[p];
    }
    return null;
  }
  function typing() {
    const clean = digits(sid.value).replace(/\D/g, '').slice(0, 8);
    if (sid.value !== clean) sid.value = clean;
    const range = crowdFor(clean);
    $('go').classList.toggle('lit', clean.length >= 7 && !!range);
    if (!clean) { Stage.face(); Stage.lit(() => [1, 0]); return tell(QUIET); }
    if (!range) { Stage.face(); Stage.lit(() => [.1, 0]); return tell(`مفيش رقم في الكشوف بيبدأ بـ ${clean}. راجع الأرقام.`, true); }
    const [from, n] = range;
    Stage.face(n < DATA.students / 2 ? from + (n >> 1) : null);
    Stage.lit(i => i >= from && i < from + n ? [1, n < 600 ? .3 : 0] : [.1, 0]);
    tell(n === DATA.students ? 'كمّل…' : clean.length < 7 ? `فاضل ${many(n, ...LEFT)} من ${DATA.students.toLocaleString('en')}` : 'كده الرقم كامل. دوس «وريني مكاني».');
  }

  let finding = false;
  async function find(id) {
    if (finding) return;
    if (!/^\d{7,8}$/.test(id)) {
      tell(id ? `الرقم الجامعي 7 أو 8 أرقام، وانت كاتب ${id.length}.` : 'اكتب رقمك الجامعي الأول.', true);
      shake(); return sid.focus();
    }
    const record = Vault.open(id);
    if (!record) {
      Stage.face(); Stage.lit(() => [.1, 0]); shake();
      return tell('الرقم ده مش في كشوف اللجان. راجعه رقم رقم، ولو صح اختار موادك بإيدك وراجع الكشف المعلّق.', true);
    }
    finding = true; sid.blur(); tell('لقيناك.');
    state.id = id; state.record = record; store.set('id', id);
    let from;
    if (Stage.gl && !Stage.still && scrollY < innerHeight * .4) { // the hall turns until the seat is in front of you
      Stage.lit(i => i === record.rank ? [1, 1] : [.1, 0]);
      Stage.S.calm = 1; Stage.face(record.rank);
      await wait(760);
      const beam = $('beam'), follow = () => {
        const at = Stage.seatOnScreen(record.rank);
        from = [at.x, at.y]; beam.style.cssText = `left:${at.x}px;height:${Math.max(0, at.y)}px`;
        if (finding) requestAnimationFrame(follow);
      };
      follow(); beam.classList.add('on');
      await wait(620);
    }
    await Motion.wipe(() => { $('beam').classList.remove('on'); show('me'); }, from);
    Stage.S.calm = 0; Stage.face(); Stage.lit(() => [1, 0]); finding = false;
  }
  function shake() { const f = $('find'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }

  sid.addEventListener('input', typing);
  $('find').addEventListener('submit', e => { e.preventDefault(); find(digits(sid.value).replace(/\D/g, '')); });
  $('hero').addEventListener('pointerdown', e => { if (!e.target.closest('input,button,a')) Stage.tap(e.clientX, e.clientY); });
  $('manual').addEventListener('click', () => openPicker());

  // ================================================================ my exams
  const roomLine = i => `${esc(i.place.name)}، ${esc('كلية ' + i.place.faculty)}`;
  const clash = i => i.other ? `<p class="warn">الكشف كاتب غرفة ${esc(i.place.num)} في كلية ${esc(i.place.faculty)}، والجدول العام كاتب ${esc(i.other.code)} غرفة ${esc(i.other.num)} في كلية ${esc(i.other.faculty)}. اتأكد من المكان قبل اليوم.</p>` : '';
  const turn = i => i.first === 1 ? `<b>${i.number}</b> من ${i.size}` : `<b>${i.number}</b> (الكشف من ${i.first} لـ ${i.first + i.size - 1})`;
  const unknown = i => i.exam.type === 'discussion' ? 'المناقشات مالهاش كشوف لجان. اسأل على دورك.' : i.session ? 'لجنتك في الكشف المعلّق.' : `المادة ليها ${many(i.exam.sessions.length, 'فترة', 'فترتين', 'فترات', 'فترة')}. فترتك ولجنتك في الكشف المعلّق.`;

  function ticket(i) {
    const late = Date.now() >= i.start, seats = i.place ? Array.from({ length: i.size }, (_, n) => `<i${n + i.first === i.number ? ' class="you"' : ''}></i>`).join('') : '';
    return `<article class="ticket" id="ticket">
      <div class="face">
        <p class="top"><span>${late ? 'امتحانك شغال دلوقتي' : 'امتحانك الجاي'}</span><b>${when(i.exam.date)}</b></p>
        <h2 class="pixel ltr">${esc(i.exam.title)}</h2>
        <p class="meta"><span class="ltr">${esc(i.exam.code)}</span> · ${KIND[i.exam.type]}</p>
        <p class="time">${longDate(i.exam.date)}<br>${i.session ? hours(i.session) : i.exam.sessions.map(hours).join('<br>أو ')}</p>
        <div class="count" id="count" role="timer" aria-label="${late ? 'الوقت الفاضل على نهاية الامتحان' : 'الوقت الفاضل على الامتحان'}"></div>
      </div>
      <div class="holes" aria-hidden="true"></div>
      <div class="stub">${i.place ? `
        <p class="where">${esc(i.place.name)}${i.room ? ` <span class="ltr">(${esc(i.room)})</span>` : ''}</p>
        <p class="room"><span>غرفة</span><strong class="pixel ltr" style="--n:${i.place.num.length}">${esc(i.place.num)}</strong></p>
        <p class="where">كلية ${esc(i.place.faculty)}</p>
        <div class="seats" aria-hidden="true">${seats}</div>
        <p class="turn">رقمك في الكشف ${turn(i)}</p>` : `<p class="where">${unknown(i)}</p>`}
      </div>
    </article>${clash(i)}`;
  }

  function row(i) {
    const p = parts(i.exam.date);
    return `<article class="exam${i.end < Date.now() ? ' done' : ''}">
      <div class="date"><span>${p.week}</span><b class="pixel">${p.day}</b><span>${p.month}</span></div>
      <div class="what">
        <h3 class="ltr">${esc(i.exam.title)}</h3>
        <p><span class="ltr">${esc(i.exam.code)}</span> · ${when(i.exam.date)}${i.exam.type === 'paper' ? ' · ورقي بس' : ''}</p>
        <p class="time">${i.session ? hours(i.session) : i.exam.sessions.map(hours).join('، أو ')}</p>
      </div>
      <div class="spot">${i.place ? `<b class="pixel ltr">${esc(i.place.num)}</b><p>${roomLine(i)}<br>رقمك في الكشف ${turn(i)}</p>` : `<p>${unknown(i)}</p>`}${i.picked ? `<button class="plain" type="button" data-drop="${esc(i.exam.id)}">شيلها من جدولي</button>` : ''}</div>${clash(i)}
    </article>`;
  }
  function gap(a, b) { // the free days between two exams, one pixel each
    const n = daysBetween(a.exam.date, b.exam.date) - 1;
    if (n < 0) return '<p class="gap tight">في نفس اليوم</p>';
    if (!n) return '<p class="gap tight">تاني يوم على طول</p>';
    return `<p class="gap"><span aria-hidden="true">${'<i></i>'.repeat(n)}</span>${n === 1 ? 'يوم' : inDays(n)} مذاكرة</p>`;
  }

  let current = null;
  function renderMe() {
    const list = mine(), next = list.find(i => i.end > Date.now()), rest = list.filter(i => i !== next && i.end > Date.now()), done = list.filter(i => i.end <= Date.now());
    current = next || null;
    $('me').innerHTML = `
      <div class="who">
        <h1 class="pixel" id="who" tabindex="-1"></h1>
        <p>${state.id ? `رقمك <span class="ltr">${esc(state.id)}</span> · ` : ''}${exams(list.length)}</p>
        <button class="btn" id="other" type="button">${state.id ? 'رقم تاني' : 'ابحث برقمك'}</button>
      </div>
      ${next ? ticket(next) : `<article class="ticket solo"><div class="face"><h2 class="pixel">${list.length ? 'خلّصت كل امتحاناتك' : 'لسه مفيش مواد'}</h2></div></article>`}
      <div class="row acts">
        <button class="btn main" id="shoot" type="button">احفظها صورة</button>
        <button class="btn" id="diary" type="button"${save ? '' : ' hidden'}>ضيفها للتقويم</button>
        <a class="btn" id="wa" target="_blank" rel="noopener">واتساب</a>
        <button class="btn" id="print" type="button" hidden>اطبع أو PDF</button>
        <button class="btn" id="more" type="button">ضيف مادة</button>
      </div>
      ${rest.length ? `<h2 class="pixel after">وبعده</h2><div class="line">${rest.map((i, n) => gap(n ? rest[n - 1] : next, i) + row(i)).join('')}</div>` : ''}
      ${done.length ? `<h2 class="pixel after">خلصت منهم</h2><div class="line">${done.map(row).join('')}</div>` : ''}
      <div class="notes">
        <p><b>مادة ناقصة عندك؟</b> ${noSheet} طالب معدودين في الجدول ومش مكتوبين في أي كشف، فممكن تكون منهم. ضيف المادة بإيدك وراجع الكشف المعلّق.</p>
        ${talkDays.length ? `<p><b>عندك مشروع؟</b> مناقشات ${talkDays.map(longDate).join(' و')} مالهاش كشوف لجان، فمش هتظهر لوحدها. ضيفها بإيدك.</p>` : ''}
      </div>
      ${paper(list)}`;
    $('who').textContent = state.record ? state.record.name : 'جدولك';
    for (const el of document.querySelectorAll('[data-name]')) el.textContent = $('who').textContent;
    $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(asText(list));
    $('print').hidden = self !== top;
    tick();
  }
  const paper = list => `<div class="paper"><h1 data-name></h1><p>${state.id ? `الرقم الجامعي ${esc(state.id)} · ` : ''}امتحانات خريف 2026 / 2027 · حسب كشوف ${DATED}</p>
    <table><thead><tr><th>المادة</th><th>اليوم</th><th>الوقت</th><th>المكان</th><th>رقمك</th></tr></thead><tbody>${list.map(i => `<tr>
    <td><b class="ltr">${esc(i.exam.title)}</b><br><span class="ltr">${esc(i.exam.code)}</span></td><td>${longDate(i.exam.date)}</td><td>${i.session ? hours(i.session) : 'راجع الكشف'}</td>
    <td>${i.place ? `غرفة <b class="ltr">${esc(i.place.num)}</b><br>${roomLine(i)}` : 'راجع الكشف'}</td><td>${i.number || ''}</td></tr>`).join('')}</tbody></table><p>الموقع مش رسمي. راجع الكشف المعلّق على باب اللجنة.</p></div>`;

  function asText(list) {
    return ['جدول امتحاناتي', ...list.map(i => `\n${i.exam.title} (${i.exam.code})\n${longDate(i.exam.date)}، ${i.session ? hours(i.session) : 'الفترة في الكشف المعلّق'}` +
      (i.place ? `\nغرفة ${i.place.num}، ${i.place.name}، كلية ${i.place.faculty}\nرقمي في الكشف ${i.number}` : ''))].join('\n');
  }

  function tick() {
    const box = $('count'); if (!box || !current) return;
    const now = Date.now();
    if (now >= current.end || (now >= current.start) !== !!box.dataset.late) { if (box.dataset.set) return renderMe(); if (now >= current.start) box.dataset.late = 1; }
    const s = Math.max(0, Math.round(((now >= current.start ? current.end : current.start) - now) / 1000));
    const cells = [[s / 86400 | 0, 'يوم'], [(s % 86400) / 3600 | 0, 'ساعة'], [(s % 3600) / 60 | 0, 'دقيقة'], [s % 60, 'ثانية']].slice(s < 86400 ? 1 : 0);
    if (box.childElementCount !== cells.length) { box.dataset.set = 1; box.innerHTML = cells.map(([, l]) => `<span><b class="pixel"></b>${l}</span>`).join(''); }
    box.querySelectorAll('b').forEach((b, n) => { const t = String(cells[n][0]).padStart(2, '0'); if (b.textContent !== t) { b.textContent = t; b.classList.remove('flip'); void b.offsetWidth; b.classList.add('flip'); } });
  }
  setInterval(() => { if (!document.hidden) tick(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

  function show(view, quiet) {
    root.dataset.view = view;
    $('ask').hidden = view === 'me'; $('me').hidden = view !== 'me';
    if (view === 'me') renderMe();
    else { sid.value = ''; typing(); }
    state.day = null; renderTimetable(); renderRooms();
    if (quiet) return;
    scrollTo({ top: 0, behavior: 'instant' });
    (view === 'me' ? $('who') : sid).focus({ preventScroll: true });
  }

  $('me').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'other') { state.id = state.record = null; store.set('id'); state.picks.clear(); store.set('picks'); Motion.wipe(() => show('ask'), [e.clientX, e.clientY]); }
    if (b.id === 'more') openPicker();
    if (b.id === 'print') print();
    if (b.id === 'shoot') openShot();
    if (b.id === 'diary') {
      const said = b.textContent;
      try { await save(new Blob([Share.calendar(mine(), { hours })], { type: 'text/calendar' }), 'exams.ics'); b.textContent = 'افتح الملف اللي نزل'; } catch { b.textContent = 'الملف ما نزلش'; }
      setTimeout(() => { b.textContent = said; }, 2600);
    }
    if (b.dataset.drop) { state.picks.delete(b.dataset.drop); store.set('picks', [...state.picks].join()); renderMe(); renderTimetable(); }
  });
  $('me').addEventListener('pointermove', e => { // the ticket leans towards the cursor
    const t = $('ticket'); if (!t || e.pointerType !== 'mouse' || Stage.still) return;
    const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    t.style.transform = Math.abs(x) < .5 && Math.abs(y) < .5 ? `perspective(1100px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg)` : '';
  });

  // ================================================================ timetable
  const calendar = $('calendar'), day = $('day'), q = $('q');
  const step = (date, n) => new Date(midnight(date) + n * 864e5).toISOString().slice(0, 10);
  const first = step(examDays[0], -((new Date(midnight(examDays[0])).getUTCDay() + 1) % 7)); // the Saturday that opens the first exam week
  const cells = Math.ceil((daysBetween(first, examDays[examDays.length - 1]) + 1) / 7) * 7;
  const hay = EXAMS.map(e => [e.code, e.title, longDate(e.date), KIND[e.type], ...e.sessions.flatMap(s => s.rooms.map(r => { const m = ROOMS[r]; return `${m.code} ${m.num} ${m.name} ${m.faculty}`; }))].join(' ').toLowerCase());
  const plain = s => digits(s).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim();
  const hayPlain = hay.map(plain);

  function chips(rooms, wanted, own) {
    const by = new Map();
    for (const code of rooms) { const r = ROOMS[code]; if (!by.has(r.faculty)) by.set(r.faculty, []); by.get(r.faculty).push(r); }
    return [...by].map(([faculty, list]) => `<div class="rooms"><span>${esc(faculty)}</span>${list.map(r => `<span class="chip${r.code === wanted || own && own.room === r.code ? ' hot' : ''}"><span class="ltr">${esc(r.code)}</span> ${r.num === 'المعامل' ? '' : `<b class="ltr">${esc(r.num)}</b>`}</span>`).join('')}</div>`).join('');
  }
  function examCard(e, own, wanted) {
    return `<article class="exam full">
      <h4 class="ltr">${esc(e.title)}</h4>
      <p><span class="ltr">${esc(e.code)}</span> · ${KIND[e.type]}${own ? ' <b class="tag">مادتك</b>' : ''}</p>
      ${e.sessions.map(s => {
        const here = own && own.session === s, open = here || wanted && s.rooms.includes(wanted);
        return `<details${open ? ' open' : ''}><summary><b>${hours(s)}</b><span>${s.students.toLocaleString('en')} طالب في ${many(s.rooms.length, 'مكان واحد', 'مكانين', 'أماكن', 'مكان')}${here && own.place ? '، وانت منهم' : ''}</span></summary>
          ${chips(s.rooms, wanted, here && own.place ? own : null)}
          ${e.type !== 'discussion' && s.missing ? `<p class="warn">${many(s.missing, 'طالب واحد', 'طالبين', 'طلاب', 'طالب')} من دول مش مكتوبين في كشوف الفترة دي.${s.bare.length ? ` ${s.bare.map(c => `${esc(c)} غرفة ${esc(ROOMS[c].num)}`).join(' و')} في الجدول ومالهاش كشف.` : ''}</p>` : ''}</details>`;
      }).join('')}
    </article>`;
  }
  function renderCalendar(own) {
    const now = today(), mineDays = new Set(own.map(i => i.exam.date)), searching = !!q.value.trim();
    calendar.innerHTML = `<div class="grid" role="group" aria-label="أيام الامتحانات">${['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'].map(d => `<span class="wd">${d}</span>`).join('')}${Array.from({ length: cells }, (_, n) => {
      const date = step(first, n), k = EXAMS.filter(e => e.date === date).length, p = parts(date);
      if (!k) return `<span class="cell${date === now ? ' now' : ''}">${p.day}</span>`;
      return `<button type="button" class="cell pixel on${date === now ? ' now' : ''}${mineDays.has(date) ? ' own' : ''}${date < now ? ' gone' : ''}" style="--k:${Math.min(k, 7)}" data-day="${date}" aria-pressed="${!searching && date === state.day}" aria-label="${longDate(date)}، ${exams(k)}${mineDays.has(date) ? '، عندك امتحان' : ''}">${p.day}</button>`;
    }).join('')}</div><p class="key">كل ما المربع كان أفتح، امتحانات اليوم أكتر.${own.length ? ' <i></i> أيامك.' : ''}</p>`;
  }
  function renderTimetable() {
    const own = mine(), now = today(), text = plain(q.value);
    if (!state.day) state.day = (own.find(i => i.end > Date.now()) || {}).exam?.date || examDays.find(d => d >= now) || examDays[0];
    renderCalendar(own);
    $('unq').hidden = !q.value;
    const card = (e, wanted) => examCard(e, own.find(i => i.exam === e), wanted);
    if (!text) {
      const list = EXAMS.filter(e => e.date === state.day), at = examDays.indexOf(state.day);
      day.innerHTML = `<div class="day-head"><h3 class="pixel">${longDate(state.day)}</h3><p>${when(state.day)} · ${exams(list.length)}</p>
        <div class="row"><button class="btn" type="button" data-day="${examDays[at - 1] || ''}"${at ? '' : ' disabled'}>اليوم اللي قبله</button><button class="btn" type="button" data-day="${examDays[at + 1] || ''}"${at < examDays.length - 1 ? '' : ' disabled'}>اللي بعده</button></div></div>${list.map(e => card(e)).join('')}`;
      return;
    }
    const wanted = Object.keys(ROOMS).find(c => c.toLowerCase() === text);
    const hits = EXAMS.filter((e, n) => wanted ? e.sessions.some(s => s.rooms.includes(wanted)) : text.split(/\s+/).every(t => hayPlain[n].includes(t)));
    const days = [...new Set(hits.map(e => e.date))];
    day.innerHTML = `<div class="day-head"><h3 class="pixel">${hits.length ? exams(hits.length) : 'مفيش نتيجة'}</h3><p>${hits.length ? `في ${inDays(days.length)}` : 'جرّب كود المادة زي CSC312، أو قاعة زي M4.'}</p></div>` +
      days.map(d => `<h3 class="on-day">${longDate(d)} · ${when(d)}</h3>${hits.filter(e => e.date === d).map(e => card(e, wanted)).join('')}`).join('');
  }
  $('exams').addEventListener('click', e => {
    const b = e.target.closest('[data-day]'); if (!b || !b.dataset.day) return;
    const kept = b.closest('#calendar') ? calendar : day;
    state.day = b.dataset.day; q.value = ''; renderTimetable();
    if (kept === calendar) calendar.querySelector(`[data-day="${state.day}"]`).focus({ preventScroll: true });
    if (innerWidth < 900 || kept === day) $('day').scrollIntoView({ block: 'start', behavior: Stage.still ? 'instant' : 'smooth' });
  });
  q.addEventListener('input', renderTimetable);
  $('unq').addEventListener('click', () => { q.value = ''; renderTimetable(); q.focus(); });

  // ================================================================ rooms
  function renderRooms() {
    const used = new Set(mine().map(i => i.room).filter(Boolean)), by = new Map();
    $('yours').hidden = !used.size;
    for (const r of Object.values(ROOMS)) if (r.num !== 'المعامل') { if (!by.has(r.faculty)) by.set(r.faculty, []); by.get(r.faculty).push(r); }
    $('directory').innerHTML = [...by].map(([faculty, list]) => `<section><h3>كلية ${esc(faculty)}</h3><div>${list.map(r => `<button type="button" class="tile${used.has(r.code) ? ' hot' : ''}" data-room="${esc(r.code)}"><b class="pixel ltr">${esc(r.num)}</b><span class="ltr">${esc(r.code)}</span>${used.has(r.code) ? '<span class="sr">ليك فيها امتحان</span>' : ''}</button>`).join('')}</div></section>`).join('');
  }
  $('directory').addEventListener('click', e => {
    const b = e.target.closest('[data-room]'); if (!b) return;
    q.value = b.dataset.room; renderTimetable();
    $('exams').scrollIntoView({ behavior: Stage.still ? 'instant' : 'smooth' });
  });

  // ================================================================ picking exams by hand
  const picker = $('picker'), pq = $('pq');
  function renderPicks() {
    const text = plain(pq.value), have = new Set((state.record ? mine().filter(i => !i.picked) : []).map(i => i.exam.id));
    $('picks').innerHTML = EXAMS.filter(e => plain(`${e.code} ${e.title}`).includes(text)).map(e => `<label class="pick"><input type="checkbox" value="${esc(e.id)}"${state.picks.has(e.id) || have.has(e.id) ? ' checked' : ''}${have.has(e.id) ? ' disabled' : ''}>
      <span><b class="ltr">${esc(e.title)}</b><br><span class="ltr">${esc(e.code)}</span> · ${longDate(e.date)}${have.has(e.id) ? ' · من الكشوف' : ''}</span></label>`).join('') || '<p>مفيش مادة بالاسم ده.</p>';
  }
  function openPicker() { pq.value = ''; renderPicks(); picker.showModal(); }
  pq.addEventListener('input', renderPicks);
  $('picks').addEventListener('change', e => {
    e.target.checked ? state.picks.add(e.target.value) : state.picks.delete(e.target.value);
    store.set('picks', [...state.picks].join());
  });
  $('picked').addEventListener('click', () => picker.close());
  picker.addEventListener('close', () => {
    if (root.dataset.view === 'me') { renderMe(); renderTimetable(); renderRooms(); }
    else if (state.picks.size) Motion.wipe(() => show('me'));
  });

  // ================================================================ the schedule as a picture
  let shot = null;
  const asFile = () => new File([shot], 'exams.png', { type: 'image/png' });
  async function openShot() {
    $('shot-img').textContent = 'بنجهّز الصورة…'; $('shot-save').hidden = $('shot-send').hidden = true; $('shot').showModal();
    try {
      shot = await Share.picture(mine(), { name: state.record ? state.record.name : '', id: state.id }, { parts, hours, exams, dated: DATED });
      const img = new Image(); img.alt = 'جدول امتحاناتك'; img.src = URL.createObjectURL(shot);
      $('shot-img').replaceChildren(img);
      $('shot-save').hidden = !save;
      $('shot-send').hidden = !(self === top && navigator.canShare && navigator.canShare({ files: [asFile()] }));
    } catch { $('shot-img').textContent = 'الصورة ما طلعتش. جرّب تاني، أو خد سكرين شوت للصفحة.'; }
  }
  $('shot-save').addEventListener('click', async () => { try { await save(shot, 'exams.png'); } catch { $('shot-hint').textContent = 'الحفظ ما كملش. دوس مطوّل على الصورة واحفظها.'; } });
  $('shot-send').addEventListener('click', () => navigator.share({ files: [asFile()] }).catch(() => {}));
  $('shot-close').addEventListener('click', () => $('shot').close());
  for (const d of [picker, $('shot')]) {
    d.querySelector('h2').autofocus = true; // the title takes the focus, so a phone's keyboard does not jump over the list
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
  }

  // ================================================================ small touches
  document.addEventListener('click', e => { if (e.clientX && e.target.closest('.btn,.cell.on,.tile')) Motion.burst(e.clientX, e.clientY); });
  addEventListener('scroll', () => $('bar').classList.toggle('solid', scrollY > 30), { passive: true });
  $('home').addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0, behavior: Stage.still ? 'instant' : 'smooth' }); });
  $('replay').addEventListener('click', () => Motion.replay());
  if (!Stage.still) setInterval(() => { // every few seconds the title's pixels change shape for a moment
    if (document.hidden || $('ask').hidden || scrollY > 300 || root.classList.contains('intro')) return;
    [5, 14, 9, 15, 8, 12, 2].forEach((shape, n) => setTimeout(() => { $('title').style.fontVariationSettings = `"ELSH" ${shape}`; }, n * 75));
  }, 6500);

  // ================================================================ start
  Stage.buildHall(DATA.students);
  $('dated').textContent = DATED;
  typing(); renderTimetable(); renderRooms();
  addEventListener('stage:measured', () => { // someone who came before goes straight to their own exams
    const id = store.get('id'), record = id && Vault.open(id);
    if (record) { state.id = id; state.record = record; }
    if (record || state.picks.size) show('me', true);
  }, { once: true });
  Motion.start($('title'));
}
