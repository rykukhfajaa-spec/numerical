/* The street houses: one drawing style per country, varied by position. viewBox 0 0 200 250, ground at y = 250.
   Every window pane carries class "w", so a finished topic lights the whole house from the style sheet. */
window.LangHouses = (() => {
  const r = (x, y, w, h, f, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${more}/>`;
  const p = (d, f, more = '') => `<path d="${d}" fill="${f}"${more}/>`;
  const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const pane = (x, y, w, h, rx = 0) => `<rect class="w" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
  const arch = (x, y, w, h) => `<path class="w" d="M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z"/>`;
  const pot = (x, y, c) => `${r(x, y, 14, 9, '#b5573a')}<circle cx="${x + 2}" cy="${y - 3}" r="4.5" fill="#4b8f5b"/><circle cx="${x + 8}" cy="${y - 5}" r="5" fill="${c}"/><circle cx="${x + 13}" cy="${y - 2}" r="4" fill="#4b8f5b"/>`;
  const num = (n, x, y, bg, ink, rx = 3) => `<g>${r(x, y, 28, 20, bg, ` rx="${rx}" stroke="${ink}" stroke-width="1.5"`)}<text x="${x + 14}" y="${y + 15}" text-anchor="middle" font-size="14" font-weight="700" fill="${ink}" font-family="Readex Pro,sans-serif">${n}</text></g>`;
  const pick = (a, i) => a[i % a.length];

  function de(i, n) {
    const wall = pick(['#f4ead2', '#f2d9b0', '#e8efe9', '#f3dcd0', '#dfe9ef'], i), t = '#5b3c2a', top = pick([78, 62, 92], i), roof = pick(['#b4482f', '#8f4230', '#a8553a'], i), doors = pick(['#356a57', '#8a3328', '#34597a'], i + 1);
    let s = r(20, top, 160, 250 - top, wall) + p(`M20 ${top}L100 ${top - 66}L180 ${top}z`, wall);
    const mid = Math.round((top + 172) / 2);
    for (const x of [20, 72, 121, 173]) s += r(x, top, 7, 172 - top, t);
    for (const y of [top, mid, 172]) s += r(20, y, 160, 7, t);
    s += line(`M31 ${mid - 3}L66 ${top + 10}M169 ${mid - 3}L134 ${top + 10}`, t, 6) + line(`M60 ${top - 3}L100 ${top - 34}L140 ${top - 3}M100 ${top - 34}V${top - 56}`, t, 6);
    for (const y of [top + 14, mid + 13]) for (const x of [33, 86, 134]) if (!(y === top + 14 && x !== 86)) s += r(x, y, 28, 30, '#fff') + pane(x + 3, y + 3, 10, 24) + pane(x + 15, y + 3, 10, 24);
    s += r(88, top - 26, 24, 20, '#fff') + pane(91, top - 23, 18, 14);
    s += p(`M8 ${top + 8}L100 ${top - 70}L192 ${top + 8}l-9 9L100 ${top - 52}L17 ${top + 17}z`, roof);
    s += r(20, 179, 160, 71, pick(['#e3d3b3', '#d8c4a4', '#d5ddd8'], i)) + p('M84 250v-42a16 16 0 0 1 32 0v42z', doors) + r(108, 226, 4, 4, '#f3cf6a');
    s += r(32, 196, 38, 30, '#fff') + pane(35, 199, 15, 24) + pane(52, 199, 15, 24) + r(130, 196, 38, 30, '#fff') + pane(133, 199, 15, 24) + pane(150, 199, 15, 24) + pot(38, 226, '#e0503c') + pot(54, 226, '#e0503c') + pot(142, 226, '#e8b23c');
    return s + num(n, 86, 184, '#fff', '#1d2b2f');
  }
  function fr(i, n) {
    const wall = pick(['#efe6d3', '#e9dcc4', '#f3ece0'], i), roof = pick(['#6b8596', '#5b7587', '#7b909d'], i), aw = pick(['#c0392f', '#2f6f8f', '#3f7d5a', '#b9762b'], i), top = pick([74, 60], i), iron = '#2d3b42';
    let s = p(`M26 ${top}L38 ${top - 46}H162L174 ${top}z`, roof) + r(34, top - 52, 132, 8, '#4a5f6c');
    for (const x of [54, 118]) s += p(`M${x} ${top}v-26a14 14 0 0 1 28 0v26z`, '#f6f1e5') + arch(x + 5, top - 32, 18, 28);
    s += r(152, top - 72, 14, 24, '#b99a7e') + r(20, top - 4, 160, 9, '#fbf7ee') + r(24, top + 5, 152, 245 - top, wall);
    const f = top === 60 ? [70, 120] : [84, 130];
    for (const y of f) { for (const x of [36, 86, 136]) s += r(x - 3, y - 3, 34, 42, '#fffaf0') + pane(x, y, 13, 36) + pane(x + 15, y, 13, 36); s += r(28, y + 39, 144, 4, '#dccfb6'); for (const x of [32, 82, 132]) { s += r(x, y + 25, 36, 2.5, iron); for (let k = 0; k < 8; k++) s += r(x + 1 + k * 4.8, y + 25, 1.6, 14, iron); } }
    s += r(24, 182, 152, 6, '#fbf7ee') + r(24, 188, 152, 62, '#d8c9ac') + r(34, 206, 78, 40, '#fff') + pane(37, 209, 34, 34) + pane(74, 209, 35, 34);
    s += p('M28 192h90l6 16H22z', aw) + [0, 1, 2, 3, 4].map(k => p(`M${22 + k * 20.4} 208h10.2l-1.4-16h-8.6z`, 'rgba(255,255,255,.55)')).join('') + r(130, 200, 32, 50, pick(['#22485a', '#5b2f2a', '#2d5a49'], i)) + pane(134, 204, 24, 14) + r(155, 226, 4, 4, '#e8c464');
    return s + num(n, 132, 180, '#1f4f8f', '#ffffff');
  }
  function es(i, n) {
    const wall = pick(['#fbf8f0', '#f7e3b7', '#fbf8f0', '#f3cdb4'], i), top = pick([66, 86, 76], i), tile = pick(['#2f6fa8', '#2f8a74', '#c58a2a'], i), roof = '#c4663c';
    let s = r(24, top, 152, 250 - top, wall);
    for (let k = 0; k < 11; k++) s += p(`M${16 + k * 15.6} ${top + 4}a7.8 7.8 0 0 1 15.6 0v6h-15.6z`, k % 2 ? roof : '#b05632'); s += r(16, top - 12, 171, 8, '#a94f2d') + r(20, top - 6, 163, 8, roof);
    const y = top + 28; for (const x of [44, 120]) s += r(x - 4, y - 5, 44, 54, pick(['#e9b44c', '#d98a5b', '#dfe8ea'], i)) + arch(x, y, 36, 48);
    for (const x of [36, 112]) { s += r(x, y + 48, 52, 5, '#6d4a37'); for (let k = 0; k < 9; k++) s += r(x + 1 + k * 6.1, y + 30, 2, 18, '#2f3a3d'); s += r(x, y + 29, 52, 2.5, '#2f3a3d') + pot(x + 6, y + 21, '#d8403a') + pot(x + 31, y + 21, '#e4678c'); }
    s += r(24, 206, 152, 44, '#f3efe2'); for (let k = 0; k < 10; k++) for (let j = 0; j < 2; j++) s += `<path d="M${31.6 + k * 15.2} ${209 + j * 20}l7 9-7 9-7-9z" fill="${(k + j) % 2 ? tile : '#e3a63a'}"/>`;
    s += p('M80 250v-52a20 20 0 0 1 40 0v52z', '#fbf8f0') + p('M85 250v-51a15 15 0 0 1 30 0v51z', pick(['#7a3f28', '#2f5f63', '#5b6d2f'], i)) + r(108, 222, 4, 4, '#f3cf6a') + arch(40, 168, 24, 30) + arch(136, 168, 24, 30);
    return s + num(n, 86, 154, '#fdfaf2', '#1f5d99', 2);
  }
  function it(i, n) {
    const wall = pick(['#e9b36c', '#e39a7c', '#ecd08d', '#d98672', '#eec9a4'], i), top = pick([62, 84, 72], i), sh = pick(['#3f7a5a', '#4d6b4a', '#5a7f86'], i), roof = '#b75c3a';
    let s = r(26, top, 148, 250 - top, wall) + p(`M12 ${top + 4}L34 ${top - 20}H166L188 ${top + 4}z`, roof) + r(12, top + 2, 176, 7, '#8f4329');
    for (let k = 0; k < 9; k++) s += line(`M${34 + k * 16.5} ${top - 19}L${22 + k * 19.4} ${top + 1}`, '#9c4a2d', 1.6);
    const f = top < 70 ? [84, 134] : [108];
    for (const y of f) for (const x of [52, 118]) s += r(x - 3, y - 4, 36, 42, '#fdf3e0') + pane(x, y, 14, 34) + pane(x + 16, y, 14, 34) + r(x - 17, y - 2, 14, 38, sh) + r(x + 33, y - 2, 14, 38, sh) + [0, 1, 2, 3, 4, 5].map(k => r(x - 15, y + 2 + k * 6, 10, 1.6, 'rgba(0,0,0,.22)') + r(x + 35, y + 2 + k * 6, 10, 1.6, 'rgba(0,0,0,.22)')).join('') + r(x - 5, y + 36, 40, 4, '#fdf3e0');
    if (i % 3 === 1) s += line(`M40 ${f[0] + 47}Q100 ${f[0] + 56} 160 ${f[0] + 47}`, '#5b4a3a', 1.4) + r(60, f[0] + 50, 14, 15, '#fff') + r(80, f[0] + 52, 12, 17, '#c9483a') + r(100, f[0] + 52, 16, 13, '#3f7fb0') + r(124, f[0] + 50, 11, 16, '#fff');
    s += r(26, 184, 148, 66, '#f0ddc0'); for (const x of [36, 84, 132]) s += p(`M${x} 250v-34a16 16 0 0 1 32 0v34z`, x === 84 ? pick(['#7b4326', '#38574b'], i) : '#7f5a44') + (x === 84 ? r(108, 228, 4, 4, '#f3cf6a') : arch(x + 4, 206, 24, 44));
    return s + r(26, 180, 148, 5, '#c98f5e') + num(n, 86, 187, '#f7f4ec', '#5a1f18', 1);
  }
  function zh(i, n) {
    const red = '#b3352a', wood = '#7d2a21', tile = pick(['#3d6d63', '#4d5f69', '#3f6484'], i), wall = pick(['#f6efe0', '#efe3cb'], i), two = i % 3 !== 1, y1 = 128;
    const eave = (y, a, b) => p(`M${a - 20} ${y - 9}Q${a - 6} ${y + 3} ${a + 8} ${y - 1}L${a + 24} ${y - 28}H${b - 24}L${b - 8} ${y - 1}Q${b + 6} ${y + 3} ${b + 20} ${y - 9}Q${b + 8} ${y + 11} ${b - 6} ${y + 9}H${a + 6}Q${a - 8} ${y + 11} ${a - 20} ${y - 9}z`, tile) + Array.from({ length: 9 }, (_, k) => line(`M${a + 27 + k * (b - a - 54) / 8} ${y - 26}L${a + 14 + k * (b - a - 28) / 8} ${y + 1}`, 'rgba(0,0,0,.22)', 1.6)).join('') + r(a + 20, y - 32, b - a - 40, 6, '#2f3f45');
    const lat = (x, y, w, h) => pane(x, y, w, h) + line(`M${x + w / 3} ${y}v${h}M${x + 2 * w / 3} ${y}v${h}M${x} ${y + h / 3}h${w}M${x} ${y + 2 * h / 3}h${w}`, wood, 2) + `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${wood}" stroke-width="3"/>`;
    let s = '';
    if (two) s += r(48, 66, 104, 64, wall) + r(48, 66, 6, 64, red) + r(146, 66, 6, 64, red) + r(97, 66, 6, 64, red) + lat(60, 78, 31, 32) + lat(109, 78, 31, 32) + r(48, 118, 104, 5, '#d8a53c') + eave(62, 48, 152);
    s += r(24, y1 + 8, 152, 114, wall) + eave(y1 + 8, 24, 176) + r(24, y1 + 17, 152, 8, '#2f7a68') + r(24, y1 + 25, 152, 3, '#e0b044');
    for (const x of [24, 66, 126, 168]) s += r(x, y1 + 28, 8, 88, red); s += lat(36, 172, 26, 42) + lat(138, 172, 26, 42) + r(34, 220, 30, 24, '#d9cbb0') + r(136, 220, 30, 24, '#d9cbb0');
    s += r(78, 176, 21, 70, red) + r(101, 176, 21, 70, red) + pane(82, 182, 13, 22) + pane(105, 182, 13, 22) + `<circle cx="95" cy="216" r="2.6" fill="#f1c65a"/><circle cx="105" cy="216" r="2.6" fill="#f1c65a"/>` + r(16, 244, 168, 6, '#cfc8ba');
    for (const x of [19, 181]) s += line(`M${x} ${y1 + 14}v8`, '#e0b044', 2) + `<ellipse class="w lan" cx="${x}" cy="${y1 + 33}" rx="9" ry="11"/>` + line(`M${x} ${y1 + 44}v9`, '#e0b044', 2);
    return s + num(n, 86, 154, '#8f241b', '#f6d67c', 1);
  }
  function en(i, n) {
    const br = pick(['#a4573f', '#8f4d3b', '#b56a4c', '#c9a36b'], i), dk = 'rgba(60,20,10,.18)', top = pick([54, 70, 62], i), door = pick(['#1f3d5c', '#9c2a26', '#26513d', '#1f2426'], i);
    let s = r(24, top, 152, 250 - top, br); for (let y = top + 9; y < 190; y += 9) s += r(24, y, 152, 1.3, dk); for (let y = top, k = 0; y < 184; y += 9, k++) for (let x = 30 + (k % 2) * 9; x < 174; x += 18) s += r(x, y, 1.3, 9, dk);
    s += r(20, top - 6, 160, 10, '#f3ede0') + r(24, top - 14, 152, 9, br); for (const x of [34, 142]) { s += r(x, top - 40, 26, 28, br) + r(x - 2, top - 43, 30, 5, '#d9cbb3'); for (const q of [3, 15]) s += r(x + q, top - 53, 8, 11, '#c98154'); }
    const sash = (x, y, w, h) => r(x - 4, y - 7, w + 8, 6, '#efe6d6') + r(x - 2, y - 2, w + 4, h + 4, '#fff') + pane(x, y, w / 2 - 1, h / 2 - 1) + pane(x + w / 2 + 1, y, w / 2 - 1, h / 2 - 1) + pane(x, y + h / 2 + 1, w / 2 - 1, h / 2 - 1) + pane(x + w / 2 + 1, y + h / 2 + 1, w / 2 - 1, h / 2 - 1) + r(x - 5, y + h + 2, w + 10, 5, '#efe6d6');
    for (const y of [top + 18, top + 72]) for (const x of [40, 86, 132]) if (y + 42 < 178) s += sash(x, y, 28, y === top + 18 ? 34 : 40);
    s += r(24, 184, 152, 66, '#f1e9da') + r(24, 180, 152, 5, '#dccfb9') + sash(40, 198, 32, 36) + sash(84, 198, 32, 36);
    s += r(130, 190, 38, 60, '#fff') + `<path class="w" d="M134 206a15 15 0 0 1 30 0z"/>` + r(134, 208, 30, 42, door) + r(138, 213, 9, 13, 'rgba(255,255,255,.16)') + r(151, 213, 9, 13, 'rgba(255,255,255,.16)') + `<circle cx="149" cy="231" r="2.2" fill="#f1c65a"/>` + r(126, 246, 46, 4, '#d9d3c6');
    for (let k = 0; k < 11; k++) s += r(28 + k * 9, 232, 2, 18, '#22292b'); s += r(26, 233, 98, 2.5, '#22292b');
    return s + num(n, 135, 172, '#fbfaf5', '#15191b', 1);
  }
  const lamp = `<svg class="deco" viewBox="0 0 60 250" aria-hidden="true">${r(28, 120, 5, 130, '#2f4247')}${r(22, 242, 17, 8, '#2f4247')}<path class="w lan" d="M20 92h21l-4 28H24z"/>${r(17, 86, 27, 6, '#2f4247')}${p('M22 86l8-10 9 10z', '#2f4247')}</svg>`;
  const tree = `<svg class="deco" viewBox="0 0 60 250" aria-hidden="true">${r(27, 176, 7, 74, '#7d5a40')}<circle cx="30" cy="150" r="29" fill="#4f9f72"/><circle cx="18" cy="168" r="17" fill="#63b07c"/><circle cx="43" cy="166" r="16" fill="#3f8f70"/></svg>`;
  const draw = { de, fr, es, it, zh, en };
  return { svg: (l, i, n) => `<svg viewBox="0 0 200 250" aria-hidden="true">${draw[l](i, n)}</svg>`, deco: i => (i % 2 ? lamp : tree) };
})();
