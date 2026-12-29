/* The whole city: island, streets, two trains, sea, clouds, one landmark for every stop, the monument and the big letters.
   City.start(options) returns the handles the page uses: setTheme, setShare, setLogo, setTour, replay, stop. */
(() => {
  const T = window.THREE, { Kit, plaster, glow, rng } = window.CityKit, L = window.CityLandmarks;
  const PI2 = Math.PI * 2, sin = Math.sin, cos = Math.cos, D = Math.PI / 180;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
  const back = t => { t = clamp(t); const q = t - 1; return 1 + 2.4 * q * q * q + 1.4 * q * q; };
  const RING = 40, LAND = 59, ISLE = 90; let N = 10;
  /* districts run round from the back to the left. The front stays free for the big letters, and an odd count puts the last district at the back, facing them */
  const angleOf = i => (180 + (i + (N % 2 ? 1 : 0.5)) * 360 / N) * D;
  const coast = a => ISLE * (1 + 0.04 * sin(3 * a + 1) + 0.028 * sin(5 * a + 2.2) + 0.014 * sin(9 * a));

  const DAY = { top: '#7cc7da', low: '#e4f4f1', sea: '#2a9fad', shoal: '#8fdcd3', foam: '#ffffff', sun: '#fff1d8', sunI: 2.5, sky: '#ffffff', gnd: '#b4cbbd', hemi: 2.0, glow: 0.0, win: '#6e93a0', lit: 0.55, dim: 0, cloud: '#ffffff', stars: 0, fog: [130, 640] };
  const NIGHT = { top: '#03161d', low: '#1c4f55', sea: '#072f38', shoal: '#17656a', foam: '#7fd6cc', sun: '#9fd4e6', sunI: 0.75, sky: '#5f9fb0', gnd: '#10312f', hemi: 0.55, glow: 0.42, win: '#0c272d', lit: 1.9, dim: 0.17, cloud: '#3f757c', stars: 1, fog: [120, 560] };

  function start(o) {
    const canvas = o.canvas, stops = o.stops, still = !!o.still; N = stops.length;
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: still });
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(34, 1, 2, 1500);
    const pal = {}, small = Math.min(innerWidth, innerHeight) < 560;

    /* ---- light and sky ---- */
    const hemi = new T.HemisphereLight(), sun = new T.DirectionalLight(); sun.position.set(70, 120, 60); sun.castShadow = true;
    sun.shadow.mapSize.setScalar(small ? 2048 : 3072); Object.assign(sun.shadow.camera, { left: -102, right: 102, top: 102, bottom: -102, near: 20, far: 330 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.25; scene.add(hemi, sun); scene.fog = new T.Fog('#ffffff', 170, 520);
    const skyU = { uTop: { value: new T.Color() }, uLow: { value: new T.Color() }, uStars: { value: 0 } };
    const sky = new T.Mesh(new T.SphereGeometry(1000, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vP; uniform vec3 uTop, uLow; uniform float uStars;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){ float t = pow(clamp(vP.y * 1.9, 0.0, 1.0), 0.75); vec3 c = mix(uLow, uTop, t);
          if (uStars > 0.01 && vP.y > 0.02) { vec2 q = vec2(atan(vP.x, vP.z) * 60.0, vP.y * 90.0), i = floor(q), f = fract(q) - 0.5; float r = h(i);
            c += uStars * step(0.965, r) * smoothstep(0.22, 0.0, length(f)) * smoothstep(0.02, 0.3, vP.y) * vec3(0.75, 0.95, 0.95); }
          gl_FragColor = vec4(c, 1.0); #include <colorspace_fragment>
        }`.replace('; #include', ';\n#include') }));
    scene.add(sky);

    /* ---- sea: colour by distance from the shore, thin moving foam lines ---- */
    const seaU = { uT: { value: 0 }, uSea: { value: new T.Color() }, uShoal: { value: new T.Color() }, uFoam: { value: new T.Color() }, uLow: skyU.uLow, uNear: { value: 170 }, uFar: { value: 520 }, uR: { value: ISLE } };
    const sea = new T.Mesh(new T.CircleGeometry(980, 96).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: seaU,
      vertexShader: 'varying vec3 vW; varying float vD; void main(){ vW = position; vec4 m = modelViewMatrix * vec4(position, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; }',
      fragmentShader: `varying vec3 vW; varying float vD; uniform float uT, uNear, uFar, uR; uniform vec3 uSea, uShoal, uFoam, uLow;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ float a = atan(vW.x, vW.z), r = length(vW.xz);
          float c = uR * (1.0 + 0.04 * sin(3.0 * a + 1.0) + 0.028 * sin(5.0 * a + 2.2) + 0.014 * sin(9.0 * a));
          float d = r - c, w = n(vW.xz * 0.09 + uT * 0.05) + 0.5 * n(vW.xz * 0.23 - uT * 0.07);
          vec3 col = mix(uShoal, uSea, smoothstep(0.0, 42.0, d + w * 9.0 - 5.0));
          float band = d + w * 5.0 - uT * 0.9, k = fract(band / 9.0), e = 0.05 + 0.0016 * vD;
          float foam = smoothstep(e, 0.0, abs(k - 0.5)) * smoothstep(30.0, 3.0, d);
          foam = max(foam * 0.55, smoothstep(2.4, 0.6, d + w * 1.6));
          float glint = smoothstep(0.86, 1.0, n(vW.xz * vec2(0.5, 0.16) + vec2(uT * 0.25, 0.0))) * smoothstep(260.0, 60.0, vD);
          col = mix(col, uFoam, clamp(foam * 0.8 + glint * 0.28, 0.0, 1.0));
          float q = clamp((vD - uNear) / (uFar - uNear), 0.0, 1.0); col = mix(col, uLow, q * (2.0 - q)); gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }` }));
    sea.position.y = -1.7; scene.add(sea);

    const mat = plaster(), city = new T.Group(); scene.add(city);
    /* ---- island slab, sand, lawns, squares, avenues ---- */
    const blob = (off, n = 150) => { const s = new T.Shape(); for (let i = 0; i < n; i++) { const a = i / n * PI2, r = coast(a) + off; s[i ? 'lineTo' : 'moveTo'](sin(a) * r, -cos(a) * r); } return s; };
    const land = new Kit(); land.ground = 0;
    const slab = (off, y, h, c) => land.add(new T.ExtrudeGeometry(blob(off), { depth: h, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2), c, new T.Matrix4().makeTranslation(0, y, 0));
    slab(0, -2.4, 1.9, '#e7d7ae'); slab(-2.6, -0.6, 0.5, '#93c795'); slab(-6.5, -0.2, 0.22, '#e8ebe3');
    land.disc(0, 0.05, 0, 14.2, '#f6f7f3', 64).ring(0, 0.07, 0, 12.6, 13.2, '#e5412d', 90);
    for (let i = 0; i < N; i++) {
      const a = angleOf(i), c = stops[i].hue; land.push(0, 0, 0, a);
      land.box(0, 0.03, 31, 5.4, 0.03, 34, '#f8f8f5').box(-2.35, 0.05, 31, 0.22, 0.03, 34, c).box(2.35, 0.05, 31, 0.22, 0.03, 34, c);
      land.disc(0, 0.06, LAND, 11.6, '#f8f8f5', 56).ring(0, 0.08, LAND, 10.9, 11.25, c, 72); land.pop();
    }
    // quay for the big letters
    land.box(0, -2.3, 93, 66, 2.45, 26, '#eceee7').box(0, 0.16, 105.2, 66, 0.12, 0.7, '#e5412d');
    for (let i = -4; i <= 4; i++) land.cyl(i * 7.7, -2.2, 106.6, 0.42, 3, '#8a6a4c', 7);
    const landMesh = land.mesh(mat, false); city.add(landMesh);

    /* ---- buildings ---- */
    const r = rng(20), B = [], RF = [], TR = [], near = (x, z) => { let m = 0, d = 1e9; for (let i = 0; i < N; i++) { const a = angleOf(i), q = Math.hypot(x - sin(a) * LAND, z - cos(a) * LAND); if (q < d) { d = q; m = i; } } return [m, d]; };
    const roofs = { german: '#c65a3e', french: '#6d8798', spanish: '#dc9261', italian: '#c96f4c', chinese: '#4e6268', english: '#8f5c49' };
    for (let q = 17.5; q < 88; q += 4.5) {
      const n = Math.floor(PI2 * q / 4.6), off = r() * 6;
      for (let j = 0; j < n; j++) {
        const a = (j + off) / n * PI2, x = sin(a) * q + (r() - 0.5) * 0.5, z = cos(a) * q + (r() - 0.5) * 0.5, [d, dist] = near(x, z);
        const da = angleOf(d), lat = Math.abs(x * cos(da) - z * sin(da)), ahead = x * sin(da) + z * cos(da) > 0, id = stops[d].id, old = roofs[id];
        if (Math.abs(q - RING) < 4.1 || (q < LAND && ahead && lat < 4.9) || dist < 13.6 || q > coast(a) - 9 || (z > 72 && Math.abs(x) < 38)) continue;
        const lot = r(); if (lot < 0.09) { for (let k = 0; k < 3; k++) TR.push([x + (r() - 0.5) * 3, z + (r() - 0.5) * 3, 0.8 + r() * 0.6, r()]); continue; }
        const w = 2.5 + r() * 1.1, dp = 2.5 + r() * 1.1, inner = q < 37, front = q < 51;
        let h = inner ? 1.5 + r() * 1.9 : front ? 1.7 + r() * 1.7 : old ? 2.2 + r() * 2.6 : 3 + Math.pow(r(), 2.2) * 13 + (q > 66 ? 1.5 : 0);
        if (z > 60 && Math.abs(x) < 46) h = Math.min(h, 3.2);
        if (!old && ahead && lat < 13) h = Math.min(h, 2.4 + r() * 3.4);      // open sky behind the landmark
        const tint = new T.Color('#f8f7f3'); if (lot > 0.82) tint.lerp(new T.Color(stops[d].hue), 0.3); else tint.multiplyScalar(0.93 + r() * 0.07);
        B.push({ x, z, w, d: dp, h, y: 0, a, c: tint, k: d, s: r() * 90 });
        if (old && r() < 0.9) RF.push({ x, z, w: w + 0.35, d: dp + 0.35, h: id === 'chinese' ? 0.8 : id === 'french' ? 1.2 : id === 'german' ? 1.9 : 1.15, y: h, a: a + (r() < 0.5 ? Math.PI / 2 : 0), c: new T.Color(roofs[id]).offsetHSL(0, 0, (r() - 0.5) * 0.07), k: d });
        else if (h > 6) B.push({ x, z, w: w * 0.62, d: dp * 0.62, h: 1 + r() * 2.2, y: h, a, c: tint, k: d, s: r() * 90 });
      }
    }
    const delayOf = b => Math.hypot(b.x, b.z) / 88 * 1.5 + (b.y ? 0.35 : 0);
    const lit = { uWin: { value: new T.Color() }, uLit: { value: 1 }, uDim: { value: 0 } };
    const wall = plaster(); wall.userData.wall = 1; { const base = wall.onBeforeCompile; wall.vertexColors = false;
      wall.onBeforeCompile = s => { base(s); Object.assign(s.uniforms, lit, { uGlow: { value: 0 } });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aHue; attribute vec2 aInfo; varying vec3 vB; varying vec3 vNo; flat varying vec4 vHue; flat varying vec3 vInf;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vB = position * sc; vNo = normal; vHue = aHue; vInf = vec3(aInfo, sc.y);');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
          varying vec3 vB; varying vec3 vNo; flat varying vec4 vHue; flat varying vec3 vInf; uniform vec3 uWin; uniform float uLit, uDim;
          float hs(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.71))) * 43758.5453); }`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (abs(vNo.y) < 0.5) { vec2 u = vec2(abs(vNo.x) > 0.5 ? vB.z : vB.x, vB.y - 0.35), g = u / vec2(0.62, 0.86), i = floor(g), f = fract(g), fw = fwidth(g) * 0.8 + 0.02;
            float m = smoothstep(0.2 - fw.x, 0.2 + fw.x, f.x) * smoothstep(0.8 + fw.x, 0.8 - fw.x, f.x) * smoothstep(0.24 - fw.y, 0.24 + fw.y, f.y) * smoothstep(0.78 + fw.y, 0.78 - fw.y, f.y);
            m = mix(m, 0.36, smoothstep(0.35, 1.0, max(fw.x, fw.y))) * step(0.0, u.y) * step(vB.y, vInf.z - 0.45);
            float q = hs(vec3(i, vInf.x + (abs(vNo.x) > 0.5 ? 7.0 : 0.0) + sign(vNo.x + vNo.z) * 3.0)), on = step(q, vHue.a), idle = step(0.86, q) * uDim;
            vec3 lamp = mix(vHue.rgb, vec3(1.0, 0.93, 0.8), uDim * 2.2); diffuseColor.rgb = mix(diffuseColor.rgb, mix(uWin, lamp, on), m * 0.88);
            totalEmissiveRadiance += m * (lamp * on * uLit * 0.7 + vec3(1.0, 0.86, 0.6) * idle * 5.0 * (1.0 - on)); }
          else diffuseColor.rgb *= 0.985;`); };
      wall.customProgramCacheKey = () => 'wall'; }
    const boxG = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), blocks = new T.InstancedMesh(boxG, wall, B.length), hue = new Float32Array(B.length * 4), info = new Float32Array(B.length * 2);
    const M = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), P = new T.Vector3(), S = new T.Vector3();
    const put = (mesh, i, b, s = 1, y = b.y) => mesh.setMatrixAt(i, M.compose(P.set(b.x, y, b.z), Q.setFromAxisAngle(Y, b.a), S.set(b.w, Math.max(0.0001, b.h * s), b.d)));
    B.forEach((b, i) => { put(blocks, i, b); blocks.setColorAt(i, b.c); const c = new T.Color(stops[b.k].hue); hue.set([c.r, c.g, c.b, 0], i * 4); info.set([b.s, 0], i * 2); });
    boxG.setAttribute('aHue', new T.InstancedBufferAttribute(hue, 4)); boxG.setAttribute('aInfo', new T.InstancedBufferAttribute(info, 2));
    blocks.castShadow = blocks.receiveShadow = true; blocks.frustumCulled = false; city.add(blocks);
    const hip = new Kit(); hip.ground = 0; hip.slab(0, 0, 0, [[-0.5, 0], [0.5, 0], [0, 1]], 1, '#ffffff');
    const hipG = hip.geometry(), hips = new T.InstancedMesh(hipG, plaster({ vertexColors: false }), RF.length);
    RF.forEach((b, i) => { put(hips, i, b); hips.setColorAt(i, b.c); }); hips.castShadow = hips.receiveShadow = true; hips.frustumCulled = false; city.add(hips);

    /* ---- trees ---- */
    for (let i = 0; i < N; i++) { const a = angleOf(i), ca = cos(a), sa = sin(a);
      for (let q = 17; q < 47; q += 3.3) if (Math.abs(q - RING) > 3.4) for (const s of [-1, 1]) TR.push([sa * q + ca * s * 3.6, ca * q - sa * s * 3.6, 0.72 + r() * 0.25, r()]);
      for (let j = 0; j < 14; j++) { const b = j / 14 * PI2 + 0.2, x = sa * LAND + sin(b) * 12.4, z = ca * LAND + cos(b) * 12.4; if (Math.hypot(x, z) > 50) TR.push([x, z, 0.8 + r() * 0.5, r()]); } }
    for (let i = 0; i < 170; i++) { const a = r() * PI2, q = coast(a) - 4.6 - r() * 2.6; if (!(cos(a) * q > 70 && Math.abs(sin(a) * q) < 36)) TR.push([sin(a) * q, cos(a) * q, 0.7 + r() * 0.7, r()]); }
    const tk = new Kit(); tk.cyl(0, 0, 0, 0.13, 0.7, '#7d5a40', 4).ball(0, 1.45, 0, 0.92, '#ffffff', 1, 1.18);
    const trees = new T.InstancedMesh(tk.geometry(), plaster(), TR.length), greens = ['#4f9f72', '#63b07c', '#3f8f70', '#86bf74', '#f0a35c'].map(c => new T.Color(c));
    const treeAt = (i, s) => trees.setMatrixAt(i, M.compose(P.set(TR[i][0], 0, TR[i][1]), Q.setFromAxisAngle(Y, TR[i][3] * 6), S.setScalar(Math.max(0.0001, TR[i][2] * s))));
    TR.forEach((t, i) => { treeAt(i, 1); trees.setColorAt(i, greens[t[3] > 0.95 ? 4 : Math.floor(t[3] * 4.2) % 4]); }); trees.castShadow = true; trees.frustumCulled = false; city.add(trees);

    /* ---- the elevated double track, with a station for every district ---- */
    const way = new Kit(), lath = (pts, c) => way.add(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 140), c);
    const sign = new T.CylinderGeometry(1, 1, 1, 20).rotateX(Math.PI / 2).toNonIndexed();
    const H = 4.4; lath([[RING - 2.3, H - 0.55], [RING + 2.3, H - 0.55], [RING + 2.3, H], [RING - 2.3, H], [RING - 2.3, H - 0.55]], '#f5f6f2');
    for (const q of [-1.65, -0.65, 0.65, 1.65]) lath([[RING + q - 0.07, H], [RING + q + 0.07, H], [RING + q + 0.07, H + 0.1], [RING + q - 0.07, H + 0.1]], '#3f5a60');
    for (let i = 0; i < 4 * N; i++) { const a = angleOf(0) + (i + 0.5) * 90 / N * D; way.push(sin(a) * RING, 0, cos(a) * RING, a).box(0, 0, 0, 0.7, H - 1.1, 1.3, '#e4e7e0').slab(0, H - 1.15, 0, [[-0.4, 0], [0.4, 0], [0.4, 0.6], [-0.4, 0.6]], 3.4, '#e4e7e0').pop(); }
    for (let i = 0; i < N; i++) { const a = angleOf(i), c = stops[i].hue; way.push(sin(a) * RING, H, cos(a) * RING, a);
      for (const s of [-1, 1]) { way.box(0, -0.3, s * 3.0, 10.4, 0.55, 1.5, '#f5f6f2').box(0, 0.25, s * 2.35, 10.4, 0.05, 0.2, c);
        for (const x of [-4.3, 4.3]) { way.box(x, 0.25, s * 3.45, 0.14, 1.9, 0.14, '#3f5a60').slab(x, 2.1, s * 3.1, [[-0.75 * s, 0], [0.7 * s, 0.25], [0.7 * s, 0.37], [-0.75 * s, 0.12]], 1.9, c, Math.PI / 2); }
        way.at(sign, c, 0, 1.75, s * 3.6, 0.55, 0.55, 0.16).at(sign, '#ffffff', 0, 1.75, s * 3.6, 0.33, 0.33, 0.2).box(0, 0.2, s * 3.6, 0.1, 1.2, 0.1, '#3f5a60'); }
      way.pop(); }
    city.add(way.mesh(mat));
    const ck = new Kit(); ck.ground = 0; ck.box(0, 0.15, 0, 1.34, 0.3, 3.5, '#33484d').box(0, 0.4, 0, 1.5, 0.42, 3.7, '#e5412d').box(0, 0.8, 0, 1.46, 0.62, 3.66, '#bfe4e4').box(0, 1.4, 0, 1.5, 0.16, 3.7, '#ffffff').box(0, 1.56, 0, 1.0, 0.1, 3.1, '#e8ecea');
    for (const z of [-1.2, 0, 1.2]) for (const s of [-1, 1]) ck.box(s * 0.74, 0.4, z, 0.06, 1.0, 0.62, '#ffffff');
    const cars = new T.InstancedMesh(ck.geometry(), plaster(), 10); cars.castShadow = false; cars.frustumCulled = false; city.add(cars);
    for (let i = 0; i < 10; i++) cars.setColorAt(i, new T.Color(i < 5 ? '#ffffff' : '#cfe9e4'));
    const car = (i, a, q) => cars.setMatrixAt(i, M.compose(P.set(sin(a) * q, H + 0.05, cos(a) * q), Q.setFromAxisAngle(Y, a + Math.PI / 2), S.setScalar(1)));

    /* ---- landmarks and the monument ---- */
    const marks = stops.map((s, i) => { const m = L[s.id](), a = angleOf(i); m.group.position.set(sin(a) * LAND, 0.05, cos(a) * LAND); m.group.rotation.y = a + Math.PI; city.add(m.group); return m; });
    const monument = L.monument(); city.add(monument.group);
    const ripple = new T.Mesh(new T.RingGeometry(0.94, 1, 90).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#e5412d', transparent: true, opacity: 0, depthWrite: false })); ripple.position.y = 0.2; city.add(ripple);

    /* ---- the name of the city, standing on the quay ---- */
    const letters = [], letterMat = plaster(), sign3 = new T.Group(); city.add(sign3);
    const word = (def, em, y, z) => { const s = em / 100; def.s.forEach(rings => {
        const ring = q => { const p = []; for (let i = 0; i < q.length; i += 2) p.push(new T.Vector2(q[i], q[i + 1])); return p; };
        const sh = new T.Shape(ring(rings[0])); rings.slice(1).forEach(h => sh.holes.push(new T.Path(ring(h))));
        const g = new T.ExtrudeGeometry(sh, { depth: 20, bevelEnabled: true, bevelThickness: 2, bevelSize: 1.2, bevelSegments: 1, curveSegments: 1 }).toNonIndexed(); g.computeBoundingBox();
        const cx = (g.boundingBox.min.x + g.boundingBox.max.x) / 2, dot = g.boundingBox.max.x - g.boundingBox.min.x < 24; g.translate(-cx, 0, -10);
        const n = g.attributes.normal, col = new Float32Array(n.count * 3), f = new T.Color('#f4513a'), e = new T.Color('#b9321f'); for (let i = 0; i < n.count; i++) { const c = n.getZ(i) > 0.5 ? f : e; col.set([c.r, c.g, c.b], i * 3); }
        g.setAttribute('color', new T.BufferAttribute(col, 3)); const m = new T.Mesh(g, letterMat); m.scale.setScalar(s); m.position.set((cx - def.w / 2) * s, y, z); m.castShadow = true; m.receiveShadow = true; m.userData = { y, dot }; letters.push(m); sign3.add(m); }); };
    const plinth = new Kit().box(0, 0.15, 85.5, 40, 6.9, 5.5, '#f7f8f5').box(0, 0.15, 89.5, 44, 3.4, 3.4, '#eceee7').box(0, 0.15, 98, 62, 0.5, 9.5, '#f7f8f5').mesh(mat); sign3.add(plinth);
    const TT = window.CITY_TITLE; word(TT.madina, 11.6, 9.4, 85.5); word(TT.tracks, 11.4, 2.2, 98.5);
    /* pools of light on the squares, only at night */
    const poolG = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), poolU = { uK: { value: 0 } };
    const pools = new T.InstancedMesh(poolG, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: 2, uniforms: poolU,
      vertexShader: 'varying vec2 vU; varying vec3 vC; void main(){ vU = position.xz; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 vU; varying vec3 vC; uniform float uK; void main(){ float d = 1.0 - length(vU); gl_FragColor = vec4(vC * d * d * uK, 1.0); }' }), N + 1);
    for (let i = 0; i <= N; i++) { const a = angleOf(i), q = i < N ? LAND : 0, z = i < N ? 15 : 19; pools.setMatrixAt(i, M.compose(P.set(sin(a) * q, 0.3, cos(a) * q), Q.identity(), S.set(z, 1, z))); pools.setColorAt(i, new T.Color(i < N ? stops[i].hue : '#ffd9b0').lerp(new T.Color('#ffe9c9'), 0.45)); }
    pools.frustumCulled = false; city.add(pools);
    letters.forEach((m, i) => { m.userData.delay = 2.5 + (m.userData.dot ? 0.55 : 0) + (1 - (m.position.x + 32) / 64) * 0.7; });

    /* ---- clouds, balloons, boats ---- */
    const cr = rng(3), C = []; const cloud = (x, y, z, s) => { const n = 4 + Math.floor(cr() * 3); for (let i = 0; i < n; i++) C.push([x + (i - n / 2) * s * 0.8, y + cr() * s * 0.35, z + (cr() - 0.5) * s, s * (0.62 + cr() * 0.5) * (1 - Math.abs(i - n / 2) / n * 0.8)]); };
    for (let i = 0; i < 22; i++) { const a = cr() * PI2, q = 118 + cr() * 130; cloud(sin(a) * q, 30 + cr() * 42, cos(a) * q - 20, 6 + cr() * 7); }
    const far = C.length; for (let i = 0; i < 30; i++) cloud((cr() - 0.5) * 130, 118 + cr() * 100, 60 + cr() * 130, 9 + cr() * 9);   // the layer the camera falls through
    const cloudMat = new T.MeshLambertMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: 0.18 }), clouds = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), cloudMat, C.length);
    C.forEach((c, i) => clouds.setMatrixAt(i, M.compose(P.set(c[0], c[1], c[2]), Q.identity(), S.set(c[3], c[3] * 0.62, c[3])))); clouds.frustumCulled = false; scene.add(clouds);
    /* the entrance layer opens like a curtain: each puff slides to its own side and thins out until nothing of it is left */
    let parted = 0; const part = t => { const k = t === Infinity ? 1 : smooth((t - 1.2) / 2.2); if (k === parted) return; parted = k; for (let i = far; i < C.length; i++) { const c = C[i], s = c[3] * (1 - k * k); clouds.setMatrixAt(i, M.compose(P.set(c[0] + (c[0] < 0 ? -150 : 150) * k, c[1] + 26 * k, c[2]), Q.identity(), S.set(s, s * 0.62, s))); } clouds.instanceMatrix.needsUpdate = true; };
    const bk = new Kit(); bk.ground = 0; for (let i = 0; i < 12; i++) bk.add(new T.SphereGeometry(3, 3, 12, i * Math.PI / 6, Math.PI / 6, 0, 2.5), i % 2 ? '#e5412d' : '#ffffff'); bk.box(0, -4.6, 0, 1.0, 0.9, 1.0, '#a97c50'); for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) bk.beam([x, -3.7, z], [x * 3.2, -2.2, z * 3.2], 0.05, '#7a5a3e');
    const bg = bk.geometry(), balloons = [[-52, 34, 30, 1], [58, 42, -18, 1.25], [18, 48, -70, 0.9]].map(b => { const m = new T.Mesh(bg, mat); m.position.set(b[0], b[1], b[2]); m.scale.setScalar(b[3]); m.userData = b; scene.add(m); return m; });
    const sk = new Kit(); sk.ground = 0; sk.slab(0, 0, 0, [[-2.2, 0.75], [-1.6, 0], [1.5, 0], [2.4, 0.85]], 1.3, '#ffffff').cyl(0.1, 0.7, 0, 0.06, 4.4, '#7a5a3e', 5).slab(0, 1.1, 0, [[0.25, 0], [1.9, 0.1], [0.25, 3.7]], 0.06, '#ffffff').slab(0, 1.1, 0, [[-0.05, 0], [-1.7, 0.05], [-0.05, 3.3]], 0.06, '#e5412d');
    const boats = new T.InstancedMesh(sk.geometry(), plaster({ side: T.DoubleSide }), 8), BO = Array.from({ length: 8 }, (_, i) => [i / 8 * PI2 + cr(), 112 + cr() * 46, (0.008 + cr() * 0.01) * (i % 2 ? 1 : -1), 1.1 + cr() * 0.7]); boats.frustumCulled = false; scene.add(boats);

    /* ---- theme ---- */
    const paint = (p) => { pal.now = p; skyU.uTop.value.set(p.top); skyU.uLow.value.set(p.low); skyU.uStars.value = p.stars; seaU.uSea.value.set(p.sea); seaU.uShoal.value.set(p.shoal); seaU.uFoam.value.set(p.foam);
      scene.fog.color.set(p.low); scene.fog.near = seaU.uNear.value = p.fog[0]; scene.fog.far = seaU.uFar.value = p.fog[1]; sun.color.set(p.sun); sun.intensity = p.sunI; hemi.color.set(p.sky); hemi.groundColor.set(p.gnd); hemi.intensity = p.hemi;
      glow.value = p.glow; lit.uWin.value.set(p.win); lit.uLit.value = p.lit; lit.uDim.value = p.dim; cloudMat.color.set(p.cloud); cloudMat.emissive.set(p.cloud); cloudMat.emissiveIntensity = p.stars ? 0.1 : 0.2; poolU.uK.value = p.stars * 0.95; pools.visible = p.stars > 0; letterMat.emissive.set('#f4513a'); letterMat.emissiveIntensity = p.stars * 0.42; dirty = true; };
    const setShare = (id, v) => { const k = stops.findIndex(s => s.id === id); if (k < 0) return; B.forEach((b, i) => { if (b.k === k) hue[i * 4 + 3] = clamp(v) * 0.94; }); boxG.attributes.aHue.needsUpdate = true; dirty = true; };

    /* ---- camera: hero, square, every stop, overview ---- */
    const V = (x, y, z) => new T.Vector3(x, y, z); let W = 1, HH = 1, tall = false, spin = 0, spinTo = 0, tour = 0, dirty = true;
    const eye = V(0, 0, 0), look = V(0, 0, 0), eA = V(0, 0, 0), lA = V(0, 0, 0);
    const pose = (j, e, l) => {   // one resting place
      if (j <= 0 || j >= N + 2) { if (tall) { const z = 1 + liftA / HH * 0.42; e.set(0, 176 * z, 262 * z); l.set(0, 4, 26); } else { const z = 1 + liftA / HH * 0.9; e.set(0, 78 * z, 200 * z); l.set(0, 6, 14); } return; }
      if (j === 1) { if (tall) { e.set(0, 21, 47); l.set(0, 6, 0); } else { e.set(0, 15.5, 33); l.set(0, 6.4, 0); } return; }
      const a = angleOf(j - 2), top = marks[Math.round(j) - 2] ? marks[Math.round(j) - 2].top : 14, q = tall ? 2 : 20; e.set(sin(a) * q, tall ? 23 : 17.5, cos(a) * q); l.set(sin(a) * LAND, 1.6 + top * 0.32, cos(a) * LAND); };
    const place = u => {
      const j = Math.floor(clamp(u, 0, N + 1.999)), f = u - j, t = smooth((f - 0.2) / 0.6);
      pose(j, eye, look); pose(j + 1, eA, lA);
      if (j >= 2 && j < N + 1) { const a0 = angleOf(j - 2), a = a0 + t * 360 / N * D, q = tall ? 2 : 20, h = mix(eye.y, eA.y, t) + sin(t * Math.PI) * 1.5; eye.set(sin(a) * q, h, cos(a) * q); look.set(sin(a) * LAND, mix(look.y, lA.y, t) , cos(a) * LAND); }
      else { const hop = j === 1 ? 12 : j === N + 1 ? 10 : 0; eye.lerp(eA, t); eye.y += sin(t * Math.PI) * hop; look.lerp(lA, j === 1 ? smooth(t * 0.9 + 0.1 * t) : t); if (j === 1) { const g = clamp(t * 1.25); look.y = mix(6.4, lA.y, g); } }
      const far = j === 0 ? 1 - t : j === N + 1 ? t : 0, side = o.side ? o.side(u) : 0;
      return { hero: far, side };
    };
    /* cover: how much of a tall screen the card of each stop hides from below; the landmark is centred in what is left */
    let liftA = 0, liftB = 0, cover = []; const lid = () => { if (!cover.length) return 0.4; const i = clamp(Math.floor(tour), 0, cover.length - 1); return clamp(mix(cover[i], cover[Math.min(cover.length - 1, i + 1)], tour - i), 0.3, 0.7); };
    const shift = (hero) => { if (still && o.plain) { camera.clearViewOffset(); return; } const x = tall ? 0 : mix(-0.19, tour < 6 ? 0 : -0.12, hero) * (o.flip ? -1 : 1), up = (tour < 6 ? liftA : liftB) / HH / 2, c = tall ? lid() : 0, y = tall ? mix(c / 2, 0.015 + up, hero) : mix(0.0, 0.012 + up, hero); if (tall) camera.fov = 2 / D * Math.atan(Math.tan(19 * D) * mix(Math.max(1, 0.58 / (1 - c)), 1, hero)); camera.setViewOffset(W, HH, Math.round(-x * W), Math.round(y * HH), W, HH); };

    const size = () => { const b = canvas.parentElement.getBoundingClientRect(); W = Math.max(1, Math.round(b.width)); HH = Math.max(1, Math.round(b.height)); tall = W / HH < 0.86; renderer.setPixelRatio(ratio); renderer.setSize(W, HH, false); camera.aspect = W / HH; camera.fov = tall ? 38 : W / HH < 1.35 ? 40 : 33; camera.updateProjectionMatrix(); dirty = true; };
    let ratio = o.ratio || Math.min(devicePixelRatio || 1, small ? 2 : 1.75);

    /* ---- entrance ---- */
    const INTRO = 5.2; let intro = -1, shadowTick = 0;
    const rise = t => {   // t in seconds, Infinity = finished
      B.forEach((b, i) => put(blocks, i, b, back((t - 0.5 - delayOf(b)) / 0.75), b.y * clamp((t - 0.5 - delayOf(b)) / 0.3 + (b.y ? 0 : 1)))); blocks.instanceMatrix.needsUpdate = true;
      RF.forEach((b, i) => put(hips, i, b, back((t - 0.95 - delayOf(b)) / 0.6), b.y * back((t - 0.5 - delayOf(b) + 0.35) / 0.75))); hips.instanceMatrix.needsUpdate = true;
      TR.forEach((q, i) => treeAt(i, back((t - 1.2 - Math.hypot(q[0], q[1]) / 88 * 1.5) / 0.6))); trees.instanceMatrix.needsUpdate = true;
      marks.forEach((m, i) => { const s = back((t - 1.7 - i * 0.11) / 0.85); m.group.scale.set(mix(0.7, 1, clamp(s)), Math.max(0.0001, s), mix(0.7, 1, clamp(s))); m.group.visible = s > 0.001; });
      const f = clamp((t - 2.3) / 0.55), fall = 1 - f * f; monument.spin.position.y = t === Infinity ? 0 : fall * 70; const rp = clamp((t - 2.85) / 1.3); ripple.scale.setScalar(6 + rp * 60); ripple.material.opacity = rp > 0 && rp < 1 ? (1 - rp) * 0.8 : 0; ripple.visible = rp > 0 && rp < 1;
      const sq = t > 2.85 && t < 3.35 ? 1 - 0.16 * sin((t - 2.85) / 0.5 * Math.PI) : 1; monument.spin.scale.set(2 - sq, sq, 2 - sq);
      letters.forEach(m => { const d = m.userData, x = clamp((t - d.delay) / 0.62); let k = 1 - x * x; if (x >= 1) { const b = clamp((t - d.delay - 0.62) / 0.36); k = 0.055 * sin(b * Math.PI); } m.position.y = d.y + (t === Infinity ? 0 : k * 46); m.visible = x > 0; }); };
    const introCam = t => { const k = smooth(t / 3.6); pose(0, eA, lA); eye.set(mix(-34, eA.x, k), mix(tall ? 330 : 236, eA.y, k), mix(tall ? 250 : 170, eA.z, k)); look.set(mix(-10, lA.x, k), mix(tall ? 130 : 96, lA.y, k), mix(26, lA.z, k)); };

    /* ---- labels over the landmarks ---- */
    const pin = V(0, 0, 0); let pins = o.pins || [], spots = [];
    const placePins = hero => { spots = []; const boxes = []; const list = marks.map((m, i) => { const a = angleOf(i) + spin; pin.set(sin(a) * LAND, m.top + 3.2, cos(a) * LAND); const d = pin.distanceTo(camera.position); pin.project(camera); const x = (pin.x + 1) / 2 * W, y = (1 - pin.y) / 2 * HH; pin.set(sin(a) * LAND, m.top * 0.45, cos(a) * LAND).project(camera); spots.push({ i, x: (pin.x + 1) / 2 * W, y: (1 - pin.y) / 2 * HH, d, r: Math.max(26, HH * 11 / d) }); return { i, x, y, d }; }).sort((a, b) => (b.i === o.first) - (a.i === o.first) || a.d - b.d);
      for (const q of list) { const el = pins[q.i]; if (!el) continue; const w = (el._w || (el._w = el.offsetWidth || 80)) / 2 + 3, out = q.x < w + 4 || q.x > W - w - 4 || q.y < (o.topSafe || 70) || q.y > HH * (tall ? 0.7 : 0.86); const hit = !out && boxes.some(b => Math.abs(b[0] - q.x) < b[2] + w && Math.abs(b[1] - q.y) < 40); const show = hero > 0.55 && intro < 0 && !out && !hit; if (show) boxes.push([q.x, q.y, w]); el.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%)`; if (el._on !== show) { el._on = show; el.classList.toggle('on', show); el.tabIndex = show ? 0 : -1; el.setAttribute('aria-hidden', String(!show)); } } };

    /* ---- frame ---- */
    let last = 0, clock = 0, running = false, raf = 0, slow = 0, seen = 0, calm = !!o.calm; const trainNow = { a: angleOf(0) };
    const draw = (now) => {
      // a frame's own time can lie before the moment play() was called, so a step is never below zero
      const beat = Math.max(0, Math.min(0.12, (now - last) / 1000 || 0.016)), dt = Math.min(0.05, beat); last = now; if (!calm) clock += dt;
      if (intro >= 0) { intro += beat; if (intro >= INTRO) finish(); else { rise(intro); part(intro); if (!small || shadowTick++ % 3 === 0) renderer.shadowMap.needsUpdate = true; } }
      seaU.uT.value = clock; clouds.rotation.y = clock * 0.0035; spin += (spinTo - spin) * Math.min(1, dt * 7);
      let hero = 1; if (intro >= 0) introCam(intro); else hero = place(tour).hero;
      const outward = intro < 0 && tour > 1.62 && tour < N + 1.2; if (sign3.visible === outward) sign3.visible = !outward;
      city.rotation.y = spin * hero; const g = pal.now.fog;   // the free turn belongs to the first view only
      const thick = intro >= 0 ? smooth((intro - 0.5) / 2.3) : 1; scene.fog.near = mix(6, g[0], thick) * (tall && hero > 0.5 ? 1.75 : 1); scene.fog.far = mix(120, g[1], thick) * (tall && hero > 0.5 ? 1.5 : 1); seaU.uNear.value = scene.fog.near; seaU.uFar.value = scene.fog.far;
      camera.position.copy(eye); sky.position.copy(eye); camera.lookAt(look); shift(hero); camera.updateMatrixWorld();
      // the outer train follows the reader, the inner one runs by itself
      const want = tour <= 2 ? angleOf(0) - (2 - tour) * 0.12 : angleOf(clamp(Math.floor(tour) - 2 + smooth((tour - Math.floor(tour) - 0.2) / 0.6), 0, N - 1)); trainNow.a += (want - trainNow.a) * Math.min(1, dt * 5);
      const w = clock * 0.055, own = -(w + 0.85 / N * sin(N * w)); for (let i = 0; i < 5; i++) { car(i, trainNow.a + (2 - i) * 0.0965, RING + 1.15); car(5 + i, own + i * 0.099, RING - 1.15); } cars.instanceMatrix.needsUpdate = true;
      BO.forEach((b, i) => { const a = b[0] + clock * b[2]; boats.setMatrixAt(i, M.compose(P.set(sin(a) * b[1], -1.95 + sin(clock * 1.3 + i) * 0.12, cos(a) * b[1]), Q.setFromAxisAngle(Y, a + (b[2] > 0 ? 0 : Math.PI)), S.setScalar(b[3]))); }); boats.instanceMatrix.needsUpdate = true;
      balloons.forEach((m, i) => { const b = m.userData; m.position.set(b[0] + sin(clock * 0.07 + i) * 5, b[1] + sin(clock * 0.35 + i * 2) * 1.2, b[2]); });
      marks.forEach(m => m.tick && m.tick(clock)); if (!o.freeze) monument.tick(clock);
      if (dirty) { renderer.shadowMap.needsUpdate = true; dirty = false; }
      renderer.render(scene, camera); if (pins.length) placePins(hero);
    };
    const loop = now => { if (!running) return; raf = requestAnimationFrame(loop); const gap = now - last; draw(now);
      // a weak device gets fewer pixels first, and if that is not enough the page shows the pictures instead
      if (intro < 0 && gap < 1200 && ++seen > 12) { slow = slow * 0.92 + Math.min(gap, 260) * 0.08; if (seen > 40 && slow > 37 && ratio > 0.9) { ratio = slow > 80 ? 0.85 : Math.max(0.85, ratio * 0.8); size(); seen = 0; slow = 16; } else if (seen > 45 && slow > 115 && ratio <= 0.9 && o.onSlow) o.onSlow(); } };
    const play = () => { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); } }, pause = () => { running = false; cancelAnimationFrame(raf); };
    const finish = () => { intro = -1; rise(Infinity); part(Infinity); dirty = true; if (o.onIntroEnd) o.onIntroEnd(); };
    const replay = () => { part(0); spin = spinTo = 0; intro = 0; rise(0); play(); };

    paint(o.night ? NIGHT : DAY); size(); rise(Infinity); if (!o.intro) finish(); else replay();
    if (still) { pause(); }
    return {
      setTheme: n => { paint(n ? NIGHT : DAY); if (!running) draw(performance.now()); }, setShare, setPins: p => { pins = p; }, setLift: (a, b, c) => { liftA = a; liftB = b; cover = c || []; dirty = true; }, resize: () => { size(); if (!running) draw(performance.now()); },
      setTour: u => { tour = clamp(u, 0, N + 2); if (!running) draw(performance.now()); }, turn: d => { spinTo += d; if (calm) { spin = spinTo; draw(performance.now()); } },
      setLogo: url => { if (!url) { monument.setLogo(null); dirty = true; return; } new T.TextureLoader().load(url, tx => { tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; const im = tx.image, q = im.width / im.height; if (q > 1) { tx.repeat.set(1, q); tx.offset.set(0, (1 - q) / 2); } else { tx.repeat.set(1 / q, 1); tx.offset.set((1 - 1 / q) / 2, 0); } monument.setLogo(tx); dirty = true; if (!running) draw(performance.now()); }); },
      pick: (x, y) => { let best = null; for (const s of spots) if (Math.hypot(s.x - x, s.y - y) < s.r && (!best || s.d < best.d)) best = s; return best ? best.i : -1; },
      skip: () => { if (intro >= 0) finish(); }, replay, play, pause, get playing() { return intro >= 0; }, draw: () => draw(performance.now()), at: t => { intro = t; rise(t); part(t); renderer.shadowMap.needsUpdate = true; draw(last + 0.0001); }, info: () => ({ tris: renderer.info.render.triangles, calls: renderer.info.render.calls, buildings: B.length, trees: TR.length, ratio }),
      stop: () => { pause(); renderer.dispose(); }
    };
  }
  window.City = { start, angleOf };
})();
