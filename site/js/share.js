'use strict';
/* The schedule outside the page: a tall picture for the phone's gallery, readable at a glance outside a hall with no signal, and a calendar file. */
const Share = (() => {
  const W = 1080, PAD = 56;
  async function picture(list, who, { parts, hours, exams, dated }) {
    await Promise.all(['700 60px Handjet', '500 30px Rubik', '600 30px Rubik'].flatMap(f => [document.fonts.load(f, 'مكان'), document.fonts.load(f, 'A1')]));
    const style = getComputedStyle(document.documentElement), tone = n => style.getPropertyValue(n).trim();
    const accent = tone('--accent'), spark = tone('--accent-2'), deep = tone('--deep'), panel = tone('--panel'), ink = '#f1f8f6', mute = '#c3d4d2', night = '#061314';
    const canvas = document.createElement('canvas'), x = canvas.getContext('2d');
    const font = (size, weight = 500, face = 'Rubik') => { x.font = `${weight} ${size}px ${face}`; };
    function lines(text, width) {
      const out = ['']; for (const w of text.split(' ')) { const t = out[out.length - 1] ? out[out.length - 1] + ' ' + w : w; if (x.measureText(t).width > width && out[out.length - 1]) out.push(w); else out[out.length - 1] = t; }
      return out;
    }
    const put = (text, px, py, colour, dir = 'rtl', align = 'right') => { x.fillStyle = colour; x.direction = dir; x.textAlign = align; x.fillText(text, px, py); };
    function card(px, py, w, h, colour, c = 12) { x.fillStyle = colour; x.fillRect(px + c, py, w - 2 * c, h); x.fillRect(px, py + c, w, h - 2 * c); }

    const right = W - PAD - 36 - 170, room = 300, text = right - PAD - 36 - room; // columns: date, words, room
    font(36, 600);
    const rows = list.map(i => { const title = lines(i.exam.title, text); return { i, title, h: Math.max(252, 60 + title.length * 46 + 46 + (i.place ? 84 : 42)) }; });
    font(84, 700, 'Handjet'); const name = lines(who.name || 'جدول امتحاناتي', W - 2 * PAD);
    const top = 84 + name.length * 82 + 84, foot = 280;
    canvas.width = W; canvas.height = top + rows.reduce((t, r) => t + r.h + 18, 0) + foot;
    x.textBaseline = 'alphabetic';
    x.fillStyle = deep; x.fillRect(0, 0, W, canvas.height);
    for (let n = 0; n < 170; n++) { // loose pixels, thicker towards the top, as in the logo
      const s = 5 + Math.random() ** 3 * 26, y = Math.random() ** 2 * canvas.height;
      x.globalAlpha = .1 + Math.random() * .34; x.fillStyle = Math.random() < .24 ? spark : accent; x.fillRect(Math.random() * W, y, s, s);
    }
    x.globalAlpha = 1;
    font(84, 700, 'Handjet'); name.forEach((l, n) => put(l, W - PAD, 122 + n * 82, ink));
    font(32); put(`${who.id ? `رقم ${who.id} · ` : ''}${exams(list.length)} · خريف 2026 / 2027`, W - PAD, top - 40, mute);

    let y = top;
    for (const { i, title, h } of rows) {
      card(PAD, y, W - 2 * PAD, h, panel);
      const d = parts(i.exam.date), mid = W - PAD - 36 - 70;
      font(30); put(d.week, mid, y + 66, ink, 'rtl', 'center'); put(d.month, mid, y + 190, ink, 'rtl', 'center');
      font(104, 700, 'Handjet'); put(String(d.day), mid, y + 148, accent, 'ltr', 'center');
      font(36, 600); title.forEach((l, n) => put(l, right, y + 64 + n * 46, ink, 'ltr'));
      let t = y + 64 + title.length * 46;
      font(32, 600); put(i.session ? hours(i.session) : 'الفترة في الكشف المعلّق', right, t + 4, accent);
      font(29);
      if (i.place) {
        for (const l of lines(`${i.place.name}، كلية ${i.place.faculty}`, text)) put(l, right, t += 46, mute);
        card(PAD + 24, y + 24, room, h - 48, accent, 10);
        const c = PAD + 24 + room / 2, size = Math.min(112, 540 / i.place.num.length);
        font(26); put('غرفة', c, y + 62, night, 'rtl', 'center');
        font(size, 700, 'Handjet'); put(i.place.num, c, y + h / 2 + 8 + size * .3, night, 'ltr', 'center');
        font(28, 600); put(`رقمك ${i.number}`, c, y + h - 42, night, 'rtl', 'center');
      } else put(i.exam.type === 'discussion' ? 'المناقشات مالهاش كشوف لجان' : 'لجنتك في الكشف المعلّق', right, t + 48, mute);
      y += h + 18;
    }
    const logo = new Image(); logo.src = LOGO_SRC; await logo.decode();
    x.drawImage(logo, 110, 60, 420, 420, PAD, y + 28, 200, 200);
    font(28); put(`حسب كشوف ${dated}. الموقع مش رسمي،`, W - PAD, y + 116, mute); put('فراجع الكشف المعلّق على باب اللجنة.', W - PAD, y + 160, mute);
    return new Promise((done, fail) => canvas.toBlob(b => b ? done(b) : fail(new Error('no picture')), 'image/png'));
  }
  // ---------------------------------------------------------------- the same exams as a calendar file
  function calendar(list, { hours }) {
    const stamp = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''), text = s => s.replace(/[\\,;]/g, '\\$&');
    const fold = line => { // no line may pass 75 bytes, and Arabic letters take two each
      let out = '', n = 0;
      for (const c of line) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; }
      return out;
    };
    const alarm = (before, words) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `TRIGGER:-${before}`, `DESCRIPTION:${text(words)}`, 'END:VALARM'];
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//makanak//exams//AR', 'METHOD:PUBLISH', ...list.flatMap(i => {
      const where = i.place ? `غرفة ${i.place.num}، ${i.place.name}، كلية ${i.place.faculty}` : 'المكان في الكشف المعلّق';
      const more = i.place ? `رقمك في الكشف ${i.number}` : i.session ? '' : `الفترات: ${i.exam.sessions.map(hours).join(' أو ')}`;
      return ['BEGIN:VEVENT', `UID:${i.exam.id}-${i.exam.date}@makanak`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(i.start)}`, `DTEND:${stamp(i.end)}`,
        `SUMMARY:${text(`امتحان ${i.exam.title}`)}`, `LOCATION:${text(where)}`, `DESCRIPTION:${text([i.exam.code, more].filter(Boolean).join('، '))}`,
        ...alarm('PT14H', `بكرة امتحان ${i.exam.title}`), ...alarm('PT2H', `${where}`), 'END:VEVENT'];
    }), 'END:VCALENDAR', ''].map(fold).join('\r\n');
  }
  return { picture, calendar };
})();
