/* One landmark for every stop, and the monument. Each function returns { group, top, tick? }:
   top is the height used by the map labels, tick(time) moves the parts that move. */
(() => {
  const T = window.THREE, { Kit, plaster, rng } = window.CityKit;
  const PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const mat = plaster(), matD = plaster({ side: T.DoubleSide });
  const G = (...m) => { const g = new T.Group(); m.forEach(x => g.add(x)); return g; };
  const STONE = '#ead9b5', MARBLE = '#f6f3ea', DARK = '#26373b', GOLD = '#e3ae3f', GREEN = '#4f9a78', GRASS = '#8fc79a';

  /* ---------- Berlin: Brandenburg Gate and the TV tower ---------- */
  function german() {
    const k = new Kit(), s = STONE, s2 = '#d9c296', v = '#5fae98';
    k.box(0, 0, 0, 15.6, 0.35, 6.4, '#dcd9cf').box(0, 0.35, 0, 14, 0.3, 5.2, s2);
    for (const x of [-5.25, -3.15, -1.15, 1.15, 3.15, 5.25]) {
      k.box(x, 0.65, 0, 0.42, 5.2, 3.1, s2);
      for (const z of [-1.75, 1.75]) k.box(x, 0.65, z, 1.05, 0.22, 1.05, s2).cyl(x, 0.87, z, 0.43, 4.6, s, 12, 0.84).box(x, 5.47, z, 1.0, 0.32, 1.0, s2);
    }
    k.box(0, 5.8, 0, 12.1, 0.85, 4.6, s).box(0, 6.65, 0, 12.6, 0.22, 5.0, s2);
    for (let i = -11; i <= 11; i++) k.box(i * 0.52, 6.05, 2.32, 0.2, 0.42, 0.06, s2);
    k.box(0, 6.87, 0, 9.4, 0.85, 3.8, s).box(0, 7.72, 0, 9.9, 0.2, 4.1, s2).box(0, 7.92, 0, 5.2, 0.35, 2.6, s2).box(0, 8.27, 0, 3.4, 0.5, 2.0, s);
    for (const q of [-1, 1]) {   // side pavilions
      k.box(q * 7.6, 0.35, 0, 2.9, 0.3, 5.2, s2).box(q * 7.6, 0.65, 0, 1.7, 2.9, 3.6, s2);
      for (const z of [-1.9, -0.65, 0.65, 1.9]) k.cyl(q * 8.6, 0.65, z, 0.22, 2.9, s, 8, 0.86);
      for (const x of [-0.9, 0, 0.9]) k.cyl(q * 7.6 + x, 0.65, 2.2, 0.22, 2.9, s, 8, 0.86);
      k.box(q * 7.6, 3.55, 0, 3.0, 0.5, 5.1, s).slab(q * 7.6, 4.05, 0, [[-1.5, 0], [1.5, 0], [0, 0.8]], 5.1, s2);
    }
    for (const x of [-1.05, -0.35, 0.35, 1.05]) {   // quadriga
      k.box(x, 9.25, 0.75, 0.32, 0.42, 1.0, v).box(x, 9.5, 1.3, 0.22, 0.65, 0.28, v, 0, 0, 0.45).box(x, 9.98, 1.62, 0.18, 0.2, 0.42, v);
      for (const z of [0.36, 1.12]) k.box(x - 0.09, 8.77, z, 0.08, 0.5, 0.08, v).box(x + 0.09, 8.77, z, 0.08, 0.5, 0.08, v);
    }
    k.box(0, 9.0, -0.45, 1.1, 0.7, 0.9, v).cyl(0, 9.4, -0.5, 0.3, 1.5, v, 8, 0.5).ball(0, 11.05, -0.5, 0.2, v);
    k.slab(0.45, 9.9, -0.75, [[0, 0], [1.1, 0.9], [0.75, 0.05]], 0.08, v).slab(-0.45, 9.9, -0.75, [[0, 0], [-1.1, 0.9], [-0.75, 0.05]], 0.08, v);
    k.beam([0.35, 9.6, -0.35], [0.35, 11.9, -0.35], 0.06, v).ball(0.35, 11.95, -0.35, 0.17, GOLD);
    // TV tower
    k.lathe(-8.2, 0, -5.4, [[1.5, 0], [0.75, 1.6], [0.5, 5], [0.42, 11.6]], '#e6eaea', 14);
    k.ball(-8.2, 12.6, -5.4, 1.45, '#c9d6da', 3).cyl(-8.2, 12.42, -5.4, 1.48, 0.34, '#35525c', 26);
    for (let i = 0; i < 6; i++) k.cyl(-8.2, 13.9 + i * 0.95, -5.4, 0.22 - i * 0.028, 0.95, i % 2 ? '#f4f4f0' : '#d8402f', 8);
    return { group: G(k.mesh(mat)), top: 13 };
  }

  /* ---------- Paris: Eiffel Tower ---------- */
  function french() {
    const k = new Kit(), c = '#9a7657', c2 = '#b08d6b', H = 17.5;
    const W = h => 3.9 * Math.pow(1 - h, 2.35) + 0.16 + 0.55 * (1 - h);   // half width of the silhouette
    k.box(0, 0, 0, 12.4, 0.22, 12.4, '#d9dccd');
    const lv = [0.0, 0.055, 0.115, 0.18, 0.25, 0.32, 0.385], leg = h => W(h) * (0.36 + h * 1.15);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      k.box(sx * (W(0) - 0.75), 0.2, sz * (W(0) - 0.75), 2.1, 0.5, 2.1, '#cfc7b4');
      for (let i = 0; i < lv.length - 1; i++) {
        const a = lv[i], b = lv[i + 1], y0 = 0.6 + a * H, y1 = 0.6 + b * H;
        const q = h => { const o = W(h), n = o - leg(h); return [[o, o], [n, o], [n, n], [o, n]].map(p => [p[0] * sx, p[1] * sz]); };
        const A = q(a), B = q(b);
        for (let j = 0; j < 4; j++) {
          const j2 = (j + 1) % 4;
          k.beam([A[j][0], y0, A[j][1]], [B[j][0], y1, B[j][1]], 0.17, c);
          k.beam([A[j][0], y0, A[j][1]], [B[j2][0], y1, B[j2][1]], 0.07, c2).beam([A[j2][0], y0, A[j2][1]], [B[j][0], y1, B[j][1]], 0.07, c2);
          k.beam([B[j][0], y1, B[j][1]], [B[j2][0], y1, B[j2][1]], 0.09, c);
        }
      }
    }
    for (let f = 0; f < 4; f++) {   // the four arches under the first platform
      k.push(0, 0, 0, f * PI / 2); const R = 2.75, z = W(0.14) + 0.02; let last = null;
      for (let i = 0; i <= 14; i++) { const a = PI * i / 14, p = [cos(a) * R, 0.75 + sin(a) * 2.75, z]; if (last) k.beam(last, p, 0.16, c); if (i % 2 && i < 14) k.beam(p, [cos(a) * R * 1.13, 0.75 + sin(a) * 3.1, z], 0.06, c2); last = p; }
      k.pop();
    }
    const plat = (h, w, t) => { const y = 0.6 + h * H; k.box(0, y - t, 0, w * 2, t, w * 2, c2).box(0, y, 0, w * 2 + 0.3, 0.14, w * 2 + 0.3, c); for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) k.box(i * w / 5, y + 0.14, s * w, 0.05, 0.26, 0.05, c).box(s * w, y + 0.14, i * w / 5, 0.05, 0.26, 0.05, c); };
    plat(0.18, W(0.18) + 0.2, 0.42); plat(0.385, W(0.385) + 0.18, 0.34);
    for (let i = 0; i < 13; i++) {   // the single upper shaft
      const a = 0.385 + (0.93 - 0.385) * i / 13, b = 0.385 + (0.93 - 0.385) * (i + 1) / 13, y0 = 0.6 + a * H, y1 = 0.6 + b * H, A = W(a) * 0.86, B = W(b) * 0.86;
      const pa = [[A, A], [-A, A], [-A, -A], [A, -A]], pb = [[B, B], [-B, B], [-B, -B], [B, -B]], t = 0.15 - i * 0.006;
      for (let j = 0; j < 4; j++) { const j2 = (j + 1) % 4;
        k.beam([pa[j][0], y0, pa[j][1]], [pb[j][0], y1, pb[j][1]], t, c);
        k.beam([pa[j][0], y0, pa[j][1]], [pb[j2][0], y1, pb[j2][1]], t * 0.45, c2).beam([pa[j2][0], y0, pa[j2][1]], [pb[j][0], y1, pb[j][1]], t * 0.45, c2); }
    }
    const yt = 0.6 + 0.93 * H;
    k.box(0, yt, 0, 1.15, 0.5, 1.15, c2).box(0, yt + 0.5, 0, 1.4, 0.1, 1.4, c).cyl(0, yt + 0.6, 0, 0.36, 0.7, c, 8, 0.7).cyl(0, yt + 1.3, 0, 0.08, 2.0, c, 6, 0.4);
    return { group: G(k.mesh(mat)), top: 19.4 };
  }

  /* ---------- Barcelona: Sagrada Família ---------- */
  function spanish() {
    const k = new Kit(), c = '#d8b487', c2 = '#c39a6b', hole = '#7a5a3e', r = rng(5);
    k.box(0, 0, 0, 12.6, 0.25, 11, '#dcd6c6');
    k.box(0, 0.25, -1.2, 5.4, 4.6, 8, c).slab(0, 4.85, -1.2, [[-2.7, 0], [2.7, 0], [0, 1.9]], 8, c2);
    k.box(0, 0.25, -2.2, 9.4, 3.8, 3.0, c).push(0, 0, 0, PI / 2).slab(2.2, 4.05, 0, [[-1.5, 0], [1.5, 0], [0, 1.3]], 9.4, c2).pop();
    const spire = (x, z, h, w, tip, y0 = 0.25) => {
      const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12; p.push([w * Math.pow(1 - t, 0.62) * (0.92 + 0.12 * sin(t * 5)), t * h]); }
      k.lathe(x, y0, z, p, c, 12);
      for (let i = 2; i < 10; i++) { const t = i / 12, rr = w * Math.pow(1 - t, 0.62) * (0.92 + 0.12 * sin(t * 5)); for (let j = 0; j < 6; j++) { const a = j * PI / 3 + i * 0.26; k.box(x + sin(a) * rr * 0.97, y0 + t * h, z + cos(a) * rr * 0.97, 0.13 + rr * 0.12, h * 0.045, 0.1, hole, a); } }
      k.cyl(x, y0 + h * 0.985, z, 0.1, 0.5, c2, 6).ball(x, y0 + h + 0.55, z, 0.24, tip, 1).ball(x, y0 + h + 0.95, z, 0.13, '#f3ead6', 1);
    };
    spire(-2.5, 3.2, 8.6, 0.78, '#d5452f'); spire(-0.95, 3.35, 10.4, 0.84, '#e0a92e'); spire(0.95, 3.35, 10.4, 0.84, '#e0a92e'); spire(2.5, 3.2, 8.6, 0.78, '#d5452f');
    spire(-4.6, -2.2, 7.4, 0.66, '#3c9d84'); spire(4.6, -2.2, 7.4, 0.66, '#3c9d84');
    for (const [x, z] of [[-1.5, -0.9], [1.5, -0.9], [-1.5, -3.6], [1.5, -3.6]]) spire(x, z, 7.4, 0.72, '#f0e2bd', 4.6);
    spire(0, -2.25, 11.2, 1.15, '#ffffff', 4.8);
    k.box(0, 16.7, -2.25, 0.16, 1.3, 0.16, '#f8f3e4').box(0, 17.25, -2.25, 0.86, 0.17, 0.17, '#f8f3e4').box(0, 17.25, -2.25, 0.17, 0.17, 0.86, '#f8f3e4');
    for (const x of [-1.72, 0, 1.72]) {   // three deep portals
      const w = x ? 0.62 : 0.86, h = x ? 2.1 : 2.8;
      k.slab(x, 0.25, 4.05, [[-w, 0], [w, 0], [w, h * 0.55], [0, h * 1.25], [-w, h * 0.55]], 0.9, c2).slab(x, 0.25, 4.5, [[-w * 0.6, 0], [w * 0.6, 0], [w * 0.6, h * 0.5], [0, h * 0.95], [-w * 0.6, h * 0.5]], 0.08, hole);
    }
    for (let i = 0; i < 8; i++) { const z = -4.8 + i * 1.0; for (const s of [-1, 1]) k.box(s * 2.75, 1.2, z, 0.1, 2.2, 0.42, hole).cone(s * 2.75, 4.85, z - 0.5, 0.2, 1 + r() * 0.5, c2, 5); }
    return { group: G(k.mesh(mat)), top: 18.6 };
  }

  /* ---------- Pisa: the leaning tower ---------- */
  function italian() {
    const k = new Kit(), m = MARBLE, m2 = '#d9d2c2', sh = '#a89f90';
    k.disc(0, 0.06, 0, 6.6, GRASS).ring(0, 0.09, 0, 3.4, 4.3, '#e6ddc8').disc(0, 0.1, 0, 3.4, '#d7cdb8');
    k.push(0, -0.1, 0, 0, -0.085);
    const loggia = (y, h, n, rc, ri, rt) => {
      k.cyl(0, y, 0, ri, h, sh, 28);
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2; k.cyl(sin(a) * rc, y, cos(a) * rc, rt, h * 0.72, m, 6).box(sin(a) * rc, y + h * 0.7, cos(a) * rc, rt * 3.2, h * 0.1, rt * 3.2, m, a); }
      k.cyl(0, y + h * 0.8, 0, rc + 0.12, h * 0.2, m, 36).cyl(0, y + h - 0.02, 0, rc + 0.26, 0.12, m2, 36);
    };
    k.cyl(0, 0, 0, 2.75, 0.35, m2, 36).cyl(0, 0.35, 0, 2.35, 2.75, m, 36);
    for (let i = 0; i < 15; i++) { const a = i / 15 * PI * 2; k.cyl(sin(a) * 2.42, 0.35, cos(a) * 2.42, 0.13, 2.1, m2, 6).box(sin(a + 0.21) * 2.36, 0.7, cos(a + 0.21) * 2.36, 0.4, 1.3, 0.08, sh, a + 0.21); }
    k.cyl(0, 3.0, 0, 2.6, 0.18, m2, 36);
    for (let i = 0; i < 6; i++) loggia(3.18 + i * 1.5, 1.5, 24, 2.2, 1.72, 0.085);
    const y = 12.18; k.cyl(0, y, 0, 1.55, 1.7, m, 24).cyl(0, y + 1.7, 0, 1.72, 0.16, m2, 24);
    for (let i = 0; i < 6; i++) { const a = i * PI / 3; k.box(sin(a) * 1.5, y + 0.25, cos(a) * 1.5, 0.52, 1.15, 0.2, '#6d665c', a); }
    k.cyl(0, y + 1.86, 0, 0.06, 1.5, DARK, 5).slab(0.42, y + 2.75, 0, [[-0.4, 0], [0.45, 0], [0.45, 0.55], [-0.4, 0.55]], 0.05, '#d8402f');
    k.pop();
    for (const [x, z, h] of [[-5.6, 2.2, 3.6], [-5.2, -1.6, 4.4], [5.4, 1.4, 4], [5.0, -2.4, 3.4], [-3.6, -4.6, 3.8], [3.4, -4.6, 4.3]]) k.cyl(x, 0, z, 0.12, 0.6, '#6b4c36', 6).cone(x, 0.4, z, 0.62, h, '#3f7f5c', 8);
    return { group: G(k.mesh(mat)), top: 15.6 };
  }

  /* ---------- Beijing: Temple of Heaven ---------- */
  function chinese() {
    const k = new Kit(), w = '#f5f4ee', red = '#b8392c', blue = '#2f5f9e', blue2 = '#24497d', green = '#2f8a74';
    for (let i = 0; i < 3; i++) {
      const r = 6.9 - i * 1.15, y = i * 0.62; k.cyl(0, y, 0, r, 0.62, w, 48);
      for (let j = 0; j < 40 - i * 6; j++) { const a = j / (40 - i * 6) * PI * 2; k.box(sin(a) * (r - 0.12), y + 0.62, cos(a) * (r - 0.12), 0.12, 0.42, 0.12, w, a); }
      k.lathe(0, y + 0.8, 0, [[r - 0.09, 0], [r - 0.09, 0.1], [r - 0.15, 0.1], [r - 0.15, 0]], '#e4e2d8', 48);
    }
    for (let i = 0; i < 9; i++) k.box(0, i * 0.207, 7.35 - i * 0.28, 2.4, 0.207, 0.3, '#e4e2d8');
    const y0 = 1.86; k.cyl(0, y0, 0, 3.05, 2.9, red, 36);
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.cyl(sin(a) * 3.35, y0, cos(a) * 3.35, 0.17, 2.7, '#cf4b39', 8).box(sin(a + 0.26) * 3.05, y0 + 0.35, cos(a + 0.26) * 3.05, 1.05, 1.9, 0.12, '#8e2a20', a + 0.26); }
    const roof = (y, r0, r1, h) => {
      const p = [[r0 - 0.25, -0.12], [r0, 0]]; for (let i = 1; i <= 8; i++) { const t = i / 8; p.push([r1 + (r0 - r1) * Math.pow(1 - t, 1.55), h * t]); }
      k.lathe(0, y, 0, p, blue, 44); for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; let l = null; for (const t of [0, 0.35, 0.7, 1]) { const r = r1 + (r0 - r1) * Math.pow(1 - t, 1.55), q = [sin(a) * r, y + h * t + 0.03, cos(a) * r]; if (l) k.beam(l, q, 0.07, blue2); l = q; } }
      k.cyl(0, y - 0.45, 0, r0 * 0.8, 0.4, green, 36).cyl(0, y - 0.2, 0, r0 * 0.86, 0.12, GOLD, 36);
    };
    roof(5.1, 4.55, 2.75, 1.25); k.cyl(0, 6.3, 0, 2.6, 0.75, red, 32);
    roof(7.25, 3.65, 2.0, 1.2); k.cyl(0, 8.4, 0, 1.9, 0.7, red, 28);
    roof(9.3, 2.85, 0.32, 2.3); k.cyl(0, 11.55, 0, 0.4, 0.35, GOLD, 14).ball(0, 12.25, 0, 0.45, GOLD, 2).cone(0, 12.6, 0, 0.16, 0.55, GOLD, 8);
    k.push(0, 0, 11.2);   // gate in front
    for (const x of [-3.1, -1.2, 1.2, 3.1]) k.box(x, 0, 0, 0.55, 0.4, 0.8, w).cyl(x, 0.4, 0, 0.17, Math.abs(x) > 2 ? 2.4 : 3.1, red, 8);
    const eave = (x, y, W) => k.box(x, y, 0, W, 0.34, 0.24, green).box(x, y + 0.34, 0, W * 1.05, 0.1, 0.4, GOLD).slab(x, y + 0.44, 0, [[-W * 0.62, 0.18], [-W * 0.5, 0], [W * 0.5, 0], [W * 0.62, 0.18], [W * 0.36, 0.42], [-W * 0.36, 0.42]], 0.72, blue);
    eave(-2.15, 2.5, 1.9); eave(2.15, 2.5, 1.9); eave(0, 3.2, 2.5); k.pop();
    return { group: G(k.mesh(mat)), top: 13.8 };
  }

  /* ---------- London: Big Ben with London's real time ---------- */
  function english() {
    const k = new Kit(), c = '#dcbf8b', c2 = '#c2a16b', slate = '#4b5a63';
    k.box(0, 0, 0, 14.5, 0.22, 7.6, '#d5d6cd').push(4.2, 0.2, 0.6);
    k.box(0, 0, 0, 3.3, 0.7, 3.3, c2).box(0, 0.7, 0, 2.7, 9.4, 2.7, c);
    for (let f = 0; f < 4; f++) { k.push(0, 0, 0, f * PI / 2);
      for (const x of [-1.32, 1.32]) k.box(x, 0.7, 1.34, 0.26, 9.6, 0.2, c2);
      for (let i = -3; i <= 3; i++) k.box(i * 0.32, 1.1, 1.36, 0.08, 8.8, 0.06, c2);
      for (let j = 0; j < 5; j++) k.box(0, 2.6 + j * 1.65, 1.37, 2.7, 0.14, 0.08, c2);
      k.pop(); }
    k.box(0, 10.1, 0, 3.1, 0.25, 3.1, c2).box(0, 10.35, 0, 2.95, 2.75, 2.95, c).box(0, 13.1, 0, 3.25, 0.22, 3.25, c2);
    for (const x of [-1.42, 1.42]) for (const z of [-1.42, 1.42]) k.cyl(x, 10.2, z, 0.2, 3.7, c2, 6).cone(x, 13.9, z, 0.22, 0.9, slate, 6);
    k.pyramid(0, 13.32, 0, 3.0, 1.5, 3.0, slate, 0.58).box(0, 14.8, 0, 1.75, 0.12, 1.75, GOLD);
    for (const x of [-0.7, -0.23, 0.23, 0.7]) for (const s of [-1, 1]) k.box(x, 14.9, s * 0.75, 0.12, 0.85, 0.12, c).box(s * 0.75, 14.9, x, 0.12, 0.85, 0.12, c);
    k.box(0, 14.9, 0, 1.1, 0.85, 1.1, '#6f5b3c').box(0, 15.75, 0, 1.85, 0.12, 1.85, GOLD).pyramid(0, 15.87, 0, 1.75, 3.0, 1.75, slate).ball(0, 18.95, 0, 0.14, GOLD).cyl(0, 18.9, 0, 0.03, 0.9, GOLD, 5);
    k.pop();
    k.box(-2.4, 0.2, -0.4, 9.6, 3.5, 3.4, c).box(-2.4, 3.7, -0.4, 9.8, 0.22, 3.6, c2).slab(-2.4, 3.92, -0.4, [[-1.5, 0], [1.5, 0], [0, 1.15]], 9.6, slate, PI / 2);
    for (let i = 0; i <= 10; i++) { const x = -7.1 + i * 0.94; k.box(x, 0.2, 1.36, 0.17, 4.1, 0.2, c2).cone(x, 4.3, 1.36, 0.12, 0.6, c2, 4); if (i < 10) for (const y of [0.7, 2.2]) k.box(x + 0.47, y, 1.31, 0.42, 1.0, 0.06, '#5d6d72'); }
    for (const x of [-7.4, 2.3]) k.box(x, 0.2, -0.4, 1.3, 5.6, 1.3, c).pyramid(x, 5.8, -0.4, 1.35, 1.7, 1.35, slate);
    k.push(-3.4, 0.22, 3.0);   // red bus and phone box
    k.box(0, 0.18, 0, 2.3, 1.35, 0.72, '#d3362b').box(0, 0.55, 0, 2.32, 0.26, 0.74, '#2d4148').box(0, 1.1, 0, 2.32, 0.26, 0.74, '#2d4148').box(0, 1.53, 0, 2.2, 0.06, 0.66, '#f0e9dd');
    for (const x of [-0.72, 0.72]) for (const z of [-0.36, 0.36]) k.at(new T.CylinderGeometry(1, 1, 1, 10).rotateX(PI / 2).toNonIndexed(), DARK, x, 0.2, z, 0.2, 0.2, 0.1);
    k.pop().box(1.4, 0.22, 3.0, 0.62, 1.35, 0.62, '#d3362b').box(1.4, 0.5, 3.0, 0.46, 0.8, 0.66, '#e9f1f0').box(1.4, 1.57, 3.0, 0.7, 0.14, 0.7, '#b22c22');
    const group = G(k.mesh(mat)), hands = [];
    const face = new T.MeshBasicMaterial({ color: '#fdf8e6' }), ink = new T.MeshBasicMaterial({ color: '#1d2b2f' });
    for (let f = 0; f < 4; f++) {
      const p = new T.Group(); p.rotation.y = f * PI / 2; p.position.set(4.2, 11.95, 0.6);
      const d = new T.Mesh(new T.CircleGeometry(1.12, 36), face); d.position.z = 1.5; p.add(d);
      const rim = new T.Mesh(new T.RingGeometry(1.0, 1.2, 36), ink); rim.position.z = 1.51; p.add(rim);
      const tk = new Kit(); for (let i = 0; i < 12; i++) { const a = i * PI / 6; tk.box(sin(a) * 0.86, cos(a) * 0.86 - 0.08, 1.505, 0.05, 0.16, 0.01, '#1d2b2f'); }
      p.add(new T.Mesh(tk.geometry(), ink));
      const h = new T.Mesh(new T.PlaneGeometry(0.13, 0.58).translate(0, 0.22, 0), ink), m = new T.Mesh(new T.PlaneGeometry(0.08, 0.92).translate(0, 0.36, 0), ink);
      h.position.z = 1.52; m.position.z = 1.53; p.add(h, m); hands.push([h, m]); group.add(p);
    }
    let shown = '';
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hour12: false });
    const setClock = () => { const s = fmt.format(new Date()); if (s === shown) return; shown = s; const [H, M] = s.split(':').map(Number); for (const [h, m] of hands) { m.rotation.z = -M / 60 * PI * 2; h.rotation.z = -((H % 12) + M / 60) / 12 * PI * 2; } };
    setClock();
    return { group, top: 19.8, tick: setClock };
  }

  /* ---------- Programming: the central station between two braces ---------- */
  function metro() {
    const k = new Kit(), red = '#e5412d', w = '#f7f8f5', glass = '#a9d3d6';
    k.box(0, 0, 0, 13.2, 0.3, 9.4, '#d8dedb').box(0, 0.3, -0.4, 8.4, 2.0, 7.2, w).box(0, 0.3, 3.25, 8.7, 2.35, 0.5, w);
    const R = 3.5, arc = (r, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const a = PI * i / n; return [-cos(a) * r, sin(a) * r * 0.86]; });
    k.push(0, 2.3, 0);
    k.slab(0, 0, -0.4, arc(R - 0.14), 7.0, glass);
    for (let i = 0; i <= 7; i++) { const o = arc(R + 0.06), n = arc(R - 0.2).reverse(); k.slab(0, 0, -3.9 + i, [...o, ...n], 0.16, w); }
    for (const a of [0.2, 0.4, 0.6, 0.8]) k.beam([-cos(a * PI) * R, sin(a * PI) * R * 0.86, -3.9], [-cos(a * PI) * R, sin(a * PI) * R * 0.86, 3.1], 0.12, w);
    k.slab(0, 0, 3.25, [...arc(R + 0.5), ...arc(R - 0.55).reverse()], 0.5, red).pop();
    for (const x of [-2.7, -0.9, 0.9, 2.7]) k.slab(x, 0.3, 3.5, [[-0.55, 0], [0.55, 0], [0.55, 1.15], [0.38, 1.6], [0, 1.78], [-0.38, 1.6], [-0.55, 1.15]], 0.08, '#35525c');
    k.at(new T.CylinderGeometry(1, 1, 1, 28).rotateX(PI / 2).toNonIndexed(), w, 0, 3.95, 3.5, 0.95, 0.95, 0.24).at(new T.CylinderGeometry(1, 1, 1, 28).rotateX(PI / 2).toNonIndexed(), red, 0, 3.95, 3.44, 1.12, 1.12, 0.2);
    k.beam([0, 3.95, 3.66], [0, 4.62, 3.66], 0.09, DARK).beam([0, 3.95, 3.66], [0.45, 4.15, 3.66], 0.09, DARK);
    // the braces
    const brace = s => { const P = [[0.95, 8.2], [0.25, 7.9], [0, 7.0], [0, 5.4], [-0.25, 4.55], [-1.0, 4.1], [-0.25, 3.65], [0, 2.8], [0, 1.2], [0.25, 0.4], [0.95, 0.1]];
      k.push(s * 5.55, 0.3, 1.6); const pts = P.map(p => [p[0] * -s, p[1], 0]); k.tube(pts, 0.42, red, 70, 9); for (const e of [pts[0], pts[pts.length - 1]]) k.ball(e[0], e[1], 0, 0.42, red, 1); k.pop(); };
    brace(1); brace(-1);
    ['#e5412d', '#f2a33a', '#3aa17e', '#2b7fb8', '#8d5bb5', '#d4588e'].forEach((c, i) => k.box(-3 + i * 1.2, 0.3, 5.3, 0.62, 0.05, 3.0, c));
    return { group: G(k.mesh(mat)), top: 9.6 };
  }

  /* ---------- Data: the rose garden ---------- */
  function data() {
    const k = new Kit(), pal = ['#c93f6d', '#e0607f', '#ee8d95', '#f6b7a8', '#f3cf8f', '#b9cf86', '#7fbf96', '#4aa79c', '#2f8c9c', '#3a6f97', '#5c5c93', '#96508a'];
    k.disc(0, 0.05, 0, 7.4, GRASS, 56).ring(0, 0.08, 0, 6.1, 6.7, '#eef0e6', 56).disc(0, 0.12, 0, 5.75, '#f4f6f0', 56);
    const val = [3.1, 4.4, 5.35, 4.9, 3.9, 3.2, 2.7, 3.5, 4.6, 5.6, 5.0, 3.8];
    val.forEach((r, i) => {
      const a0 = i * PI / 6 + 0.02, a1 = (i + 1) * PI / 6 - 0.02, p = []; const n = 7;
      for (let j = 0; j <= n; j++) { const a = a0 + (a1 - a0) * j / n; p.push([sin(a) * r, cos(a) * r]); }
      for (let j = n; j >= 0; j--) { const a = a0 + (a1 - a0) * j / n; p.push([sin(a) * 0.75, cos(a) * 0.75]); }
      k.slab(0, 0, 0, p, 1, pal[i], 0, PI / 2);            // drawn flat, then lifted below
      const h = 0.7 + r * 1.05;
      for (let q = k.pos.length - 1; q >= 0 && q >= k._m; q -= 3) k.pos[q - 1] = 0.12 + (k.pos[q - 1] + 0.5) * h;
      k._m = k.pos.length;
    });
    k.cyl(0, 0.1, 0, 0.6, 8.2, '#fdfdf9', 20).ball(0, 8.9, 0, 0.9, '#f2c14e', 2);
    for (let i = 0; i < 36; i++) { const a = i / 36 * PI * 2; if (i % 9 !== 0) k.box(sin(a) * 7.05, 0.05, cos(a) * 7.05, 1.0, 0.55, 0.45, '#4c9a6d', a); }
    [2.6, 4.1, 3.4, 5.6, 6.7, 6.0, 8.6].forEach((h, i) => k.box(-4.6 + i * 1.5, 0.05, -8.6, 1.05, h, 0.7, pal[(i * 2 + 7) % 12]));   // a small bar chart behind the garden
    return { group: G(k.mesh(mat)), top: 10.6 };
  }

  /* ---------- Problem solving: the stair from grey to red ---------- */
  const RANK = ['#9aa2a2', '#58a65c', '#35a7a0', '#3d6fd0', '#9a4fb5', '#ee9a3a', '#e2402f'];
  function problems() {
    const k = new Kit(), n = 96, H = 12.4;
    k.disc(0, 0.05, 0, 6.6, '#e6e9e4', 48).cyl(0, 0, 0, 5.2, 0.4, '#f7f8f5', 40).cyl(0, 0.4, 0, 0.95, H + 0.2, '#f7f8f5', 18, 0.62);
    let last = null;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = t * PI * 2 * 3.6, r = 4.6 - t * 2.1, y = 0.4 + t * H, q = Math.min(6, Math.floor(t * 7)), rm = (0.7 + r) / 2;
      k.box(sin(a) * rm, y, cos(a) * rm, (r * PI * 2 * 3.6 / n) * 1.12, 0.2, r - 0.7, RANK[q], a);
      const p = [sin(a) * r, y + 0.95, cos(a) * r]; if (last) k.beam(last, p, 0.07, '#f7f8f5'); if (i % 3 === 0) k.box(p[0], y + 0.2, p[2], 0.06, 0.8, 0.06, '#f7f8f5'); last = p;
    }
    const y = H + 0.6; k.cyl(0, y, 0, 2.1, 0.25, '#f7f8f5', 28).cyl(0, y + 0.25, 0, 0.09, 3.6, DARK, 6);
    k.slab(1.05, y + 2.55, 0, [[-1, 0], [1.05, 0.25], [0.65, 0.65], [1.05, 1.1], [-1, 1.25]], 0.08, '#e2402f');
    return { group: G(k.mesh(mat)), top: 17.2 };
  }

  /* ---------- Radar ---------- */
  function radar() {
    const k = new Kit(), mint = '#a9ecc4', ink = '#22332f';
    k.disc(0, 0.05, 0, 7.2, '#1d3a35', 56);
    for (const r of [1.8, 3.6, 5.4, 7.0]) k.ring(0, 0.09, 0, r - 0.06, r + 0.06, mint, 56);
    for (let i = 0; i < 4; i++) k.box(0, 0.05, 0, 14, 0.05, 0.05, '#5aa386', i * PI / 4);
    for (let i = 0; i < 12; i++) {   // lattice mast
      const a = i / 12 * PI * 2, b = a + 1.3, c = a - 1.3; k.beam([sin(a) * 2.1, 0, cos(a) * 2.1], [sin(b) * 1.15, 7, cos(b) * 1.15], 0.1, '#f7f8f5').beam([sin(a) * 2.1, 0, cos(a) * 2.1], [sin(c) * 1.15, 7, cos(c) * 1.15], 0.1, '#f7f8f5');
    }
    k.cyl(0, 7, 0, 1.55, 0.35, '#f7f8f5', 24).cyl(0, 7.35, 0, 0.75, 0.9, ink, 16);
    const r = rng(9); for (let i = 0; i < 9; i++) { const a = r() * 6.28, q = 2.6 + r() * 4; k.cyl(sin(a) * q, 0.06, cos(a) * q, 0.17, 0.25, '#e5412d', 8); }
    const d = new Kit(); d.ground = 0;
    const p = []; for (let i = 0; i <= 8; i++) { const q = i / 8 * 3; p.push([q, q * q * 0.17]); } d.lathe(0, 0, 0, p, '#f7f8f5', 28);
    for (const a of [0.5, 2.6, 4.7]) d.beam([sin(a) * 2.3, 0.9, cos(a) * 2.3], [0, 2.5, 0], 0.07, ink); d.ball(0, 2.5, 0, 0.24, '#e5412d', 1);
    const dish = d.mesh(matD); dish.rotation.x = 1.0; const head = new T.Group(); head.position.y = 8.5; head.add(dish);
    const sweep = new T.Mesh(new T.CircleGeometry(7, 24, 0, PI / 3).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: mint, transparent: true, opacity: 0.34, side: T.DoubleSide, depthWrite: false }));
    sweep.position.y = 0.13;
    return { group: G(k.mesh(mat), head, sweep), top: 12.6, tick: t => { head.rotation.y = t * 0.7; sweep.rotation.y = t * 0.7 - PI * 0.66; } };
  }

  /* ---------- The university: a domed hall, a clock tower on the visitor's own time, and a court paved as an answer sheet ---------- */
  function uni() {
    const k = new Kit(), w = '#f6efe0', w2 = '#dccdaf', roof = '#3f8c86', rib = '#2f6f6a', shade = '#6b7f82', ink = '#2b2a2f';
    k.box(0, 0, -2.6, 17.4, 0.36, 9.6, '#dfe2da'); for (let i = 0; i < 4; i++) k.box(0, 0.1 + i * 0.2, 3.1 - i * 0.42, 7.2, 0.2, 0.9, w2);
    // the hall
    k.box(0, 0.36, -2.7, 7.6, 5.3, 7.2, w).box(0, 5.66, -2.7, 8.1, 0.36, 7.7, w2).box(0, 6.02, -2.7, 7.2, 0.5, 6.8, w);
    for (const x of [-2.7, -1.62, -0.54, 0.54, 1.62, 2.7]) k.box(x, 0.9, 1.75, 0.66, 0.24, 0.66, w2).cyl(x, 1.14, 1.75, 0.25, 3.6, w, 12, 0.86).box(x, 4.74, 1.75, 0.6, 0.2, 0.6, w2);
    k.box(0, 0.7, 1.2, 6.6, 0.2, 2.2, w2).box(0, 4.94, 1.3, 6.7, 0.6, 1.9, w).slab(0, 5.54, 1.3, [[-3.5, 0], [3.5, 0], [0, 1.35]], 1.9, w2);
    for (const x of [-1.9, 0, 1.9]) k.box(x, 0.9, 0.95, 0.95, x ? 2.3 : 3.0, 0.08, shade);
    // drum, dome and lantern
    k.cyl(0, 6.4, -2.7, 3.15, 1.7, w, 36).cyl(0, 8.1, -2.7, 3.4, 0.28, w2, 36);
    for (let i = 0; i < 16; i++) { const a = i * PI / 8; k.box(sin(a) * 3.12, 6.75, -2.7 + cos(a) * 3.12, 0.5, 1.0, 0.14, shade, a); }
    const arc = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PI / 2; return [cos(a) * 3.12, sin(a) * 3.35]; }); k.lathe(0, 8.38, -2.7, arc, roof, 40);
    for (let i = 0; i < 16; i++) { const a = i * PI / 8 + PI / 16; let l = null; for (const [r, y] of arc.filter((_, j) => j % 2 === 0)) { const p = [sin(a) * (r + 0.03), 8.38 + y, -2.7 + cos(a) * (r + 0.03)]; if (l) k.beam(l, p, 0.09, rib); l = p; } }
    k.cyl(0, 11.6, -2.7, 0.62, 0.95, w, 12).cone(0, 12.55, -2.7, 0.78, 0.8, roof, 12).ball(0, 13.5, -2.7, 0.2, GOLD, 1).cyl(0, 13.5, -2.7, 0.04, 0.9, GOLD, 5);
    // two wings with tall windows
    for (const s of [-1, 1]) { const x = s * 6.0; k.box(x, 0.36, -3.4, 4.4, 3.5, 5.4, w).box(x, 3.86, -3.4, 4.8, 0.28, 5.8, w2).box(x, 4.14, -3.4, 4.0, 0.3, 5.0, w); for (let i = 0; i < 4; i++) k.box(x - 1.575 + i * 1.05, 0.95, -0.67, 0.5, 2.3, 0.08, shade); for (let i = 0; i < 3; i++) k.box(x - 1.05 + i * 1.05, 0.36, -0.66, 0.16, 3.5, 0.1, w2); }
    // the court: an answer sheet, some of it already filled in
    k.box(0, 0.02, 7.2, 5.8, 0.06, 6.6, '#ffffff'); for (let i = 0; i < 6; i++) k.box(3.3, 0.03, 4.5 + i * 1.08, 0.34, 0.07, 0.5, ink);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) { const x = 1.95 - c * 1.3, z = 4.5 + r * 1.08, on = [1, 3, 0, 2, 1, -1][r] === c; if (on) k.disc(x, 0.11, z, 0.43, ink, 18); else k.ring(x, 0.11, z, 0.31, 0.43, '#c93f6d', 20); }
    for (const s of [-1, 1]) { k.box(s * 6.3, 0.03, 5.6, 4.6, 0.06, 5.6, GRASS); for (const z of [3.8, 7.4]) k.cyl(s * 6.3, 0.05, z, 0.14, 1.1, '#7a5a3e', 6).ball(s * 6.3, 2.0, z, 1.0, '#4f9f72', 1, 1.15); }
    // the clock tower
    const X = 7.9, Z = 1.3, Y = 11.2; k.box(X, 0, Z, 2.9, 0.6, 2.9, w2).box(X, 0.6, Z, 2.2, 9.2, 2.2, w); for (let f = 0; f < 4; f++) { k.push(X, 0, Z, f * PI / 2); for (const x of [-0.98, 0.98]) k.box(x, 0.6, 1.02, 0.28, 9.2, 0.28, w2); for (const y of [2.0, 4.6, 7.2]) k.box(0, y, 1.1, 0.42, 1.6, 0.06, shade); k.pop(); }
    k.box(X, 9.8, Z, 2.75, 0.24, 2.75, w2).box(X, 10.04, Z, 2.45, 2.36, 2.45, w).box(X, 12.4, Z, 2.85, 0.24, 2.85, w2);
    for (const x of [-0.85, 0.85]) for (const z of [-0.85, 0.85]) k.cyl(X + x, 12.64, Z + z, 0.17, 1.4, w, 8); k.box(X, 14.04, Z, 2.3, 0.2, 2.3, w2).lathe(X, 14.24, Z, arc.map(([r, y]) => [r * 0.33, y * 0.42]), roof, 20).ball(X, 15.8, Z, 0.14, GOLD, 1).cyl(X, 15.75, Z, 0.03, 0.7, GOLD, 5);
    const group = G(k.mesh(mat)), hands = [], face = new T.MeshBasicMaterial({ color: '#fffaf0' }), dark = new T.MeshBasicMaterial({ color: ink });
    for (let f = 0; f < 4; f++) {
      const p = new T.Group(); p.rotation.y = f * PI / 2; p.position.set(X, Y, Z); const d = new T.Mesh(new T.CircleGeometry(0.98, 32), face), e = new T.Mesh(new T.RingGeometry(0.9, 1.06, 32), dark); d.position.z = 1.24; e.position.z = 1.25; p.add(d, e);
      const tk = new Kit(); for (let i = 0; i < 12; i++) { const a = i * PI / 6; tk.ball(sin(a) * 0.74, cos(a) * 0.74, 1.24, i % 3 ? 0.035 : 0.07, ink, 0); } p.add(new T.Mesh(tk.geometry(), dark));
      const H = new T.Mesh(new T.PlaneGeometry(0.12, 0.5).translate(0, 0.19, 0), dark), M = new T.Mesh(new T.PlaneGeometry(0.07, 0.78).translate(0, 0.31, 0), dark); H.position.z = 1.27; M.position.z = 1.28; p.add(H, M); hands.push([H, M]); group.add(p);
    }
    let shown = -1; const tick = () => { const t = new Date(), m = t.getHours() * 60 + t.getMinutes(); if (m === shown) return; shown = m; for (const [H, M] of hands) { M.rotation.z = -(m % 60) / 60 * PI * 2; H.rotation.z = -(m % 720) / 720 * PI * 2; } }; tick();
    return { group, top: 16.4, tick };
  }

  /* ---------- the monument: a letter ta laid as a railway track, its two dots are stations ---------- */
  function markPath(n = 60) {   // the bowl of the letter: tall right end, flat floor, short raised left end
    const c = new T.CatmullRomCurve3([[5, 5.4], [5.02, 3.4], [4.75, 1.4], [3.5, 0.25], [1.2, 0.05], [-1.4, 0.05], [-3.7, 0.35], [-5.1, 1.45], [-5.5, 2.9]].map(p => new T.Vector3(p[0], p[1], 0)), false, 'catmullrom', 0.5);
    return c.getSpacedPoints(n);
  }
  function monument() {
    const base = new Kit();
    base.disc(0, 0.05, 0, 9.4, '#e9ece7', 64).cyl(0, 0, 0, 7.4, 0.3, '#f7f8f5', 64).cyl(0, 0.3, 0, 6.2, 0.3, '#eceeea', 64);
    base.ring(0, 0.63, 0, 4.0, 5.5, '#6fc3cb', 64).cyl(0, 0.6, 0, 3.7, 0.7, '#f7f8f5', 48).cyl(0, 1.3, 0, 2.5, 1.0, '#eceeea', 40).cyl(0, 2.3, 0, 2.8, 0.25, '#f7f8f5', 40);
    const k = new Kit(); k.ground = 0;
    const pts = markPath(48), red = '#e5412d', ink = '#17333a', W = 0.62;
    const side = [[], []];
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = b.clone().sub(a).normalize(), nx = -t.y, ny = t.x; side[0].push([p.x + nx * W, p.y + ny * W, 0]); side[1].push([p.x - nx * W, p.y - ny * W, 0]); if (i % 3 === 1) k.beam([p.x + nx * W * 1.55, p.y + ny * W * 1.55, 0], [p.x - nx * W * 1.55, p.y - ny * W * 1.55, 0], 0.26, ink, 0.4); });
    k.tube(side[0], 0.2, red, 90, 8).tube(side[1], 0.2, red, 90, 8);
    const disc = new T.CylinderGeometry(1, 1, 1, 30).rotateX(PI / 2).toNonIndexed();
    for (const x of [-1.32, 0.92]) k.at(disc, red, x, 3.75, 0, 0.98, 0.98, 0.9);
    const mark = k.mesh(mat); mark.position.y = 3.1; mark.scale.setScalar(1.02);
    const spin = new T.Group(); spin.add(mark);
    /* the owner's own logo: a coin with the picture on both faces */
    const coin = new T.Group(); coin.visible = false; coin.position.y = 6.3;
    const rim = new T.Mesh(new T.CylinderGeometry(3.6, 3.6, 0.5, 56, 1, true).rotateX(PI / 2), new T.MeshLambertMaterial({ color: red }));
    rim.castShadow = true; coin.add(rim);
    const faceMat = new T.MeshBasicMaterial({ color: '#ffffff' });
    for (const s of [0, 1]) { const f = new T.Mesh(new T.CircleGeometry(3.6, 56), faceMat); f.position.z = s ? -0.25 : 0.25; f.rotation.y = s ? PI : 0; coin.add(f); }
    spin.add(coin);
    const setLogo = tex => { if (tex) { faceMat.map = tex; faceMat.needsUpdate = true; } coin.visible = !!tex; mark.visible = !tex; };
    return { group: G(base.mesh(mat), spin), top: 11, spin, setLogo, tick: t => { spin.rotation.y = sin(t * 0.35) * 0.55; } };
  }

  window.CityLandmarks = { german, french, spanish, italian, chinese, english, metro, data, problems, radar, uni, monument, markPath, RANK, materials: [mat, matD] };
})();
