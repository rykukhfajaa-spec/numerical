/* Small modelling kit: every landmark is described with boxes, columns, beams and lathes,
   then merged into one mesh with vertex colours, so a whole building costs one draw call. */
(() => {
  const T = window.THREE;
  const cache = {};
  const unit = (key, make) => cache[key] || (cache[key] = make().toNonIndexed());
  const boxGeo = () => unit('box', () => new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const cylGeo = (seg, top, open) => unit(`cyl${seg}-${top}-${open ? 1 : 0}`, () =>
    new T.CylinderGeometry(top, 1, 1, seg, 1, !!open).translate(0, 0.5, 0));
  const ballGeo = (d) => unit('ball' + d, () => new T.IcosahedronGeometry(1, d));
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3();
  const N = new T.Matrix3(), v = new T.Vector3(), up = new T.Vector3(0, 1, 0);

  class Kit {
    constructor() { this.pos = []; this.nor = []; this.col = []; this.stack = [new T.Matrix4()]; this.ground = 0.22; }
    /* transform stack, for tilted or repeated parts */
    push(x = 0, y = 0, z = 0, ry = 0, rz = 0, s = 1, rx = 0) {
      const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(s, s, s));
      this.stack.push(this.top().clone().multiply(m)); return this;
    }
    pop() { this.stack.pop(); return this; }
    top() { return this.stack[this.stack.length - 1]; }
    /* add any geometry; `flat` keeps faceted normals */
    add(geo, color, m) {
      const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal;
      const w = this.top().clone(); if (m) w.multiply(m);
      N.getNormalMatrix(w);
      const c = color && color.isColor ? color : new T.Color(color), base = this.ground;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(w); this.pos.push(v.x, v.y, v.z);
        const dark = 1 - base * Math.exp(-Math.max(0, v.y) * 0.9);   // soft contact shade near the ground
        this.col.push(c.r * dark, c.g * dark, c.b * dark);
        v.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); this.nor.push(v.x, v.y, v.z);
      }
      return this;
    }
    at(geo, color, x, y, z, sx, sy, sz, ry = 0, rz = 0, rx = 0) {
      M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));
      return this.add(geo, color, M);
    }
    box(x, y, z, w, h, d, color, ry = 0, rz = 0, rx = 0) { return this.at(boxGeo(), color, x, y, z, w, h, d, ry, rz, rx); }
    /* column: r at the bottom, k = top radius / bottom radius */
    cyl(x, y, z, r, h, color, seg = 10, k = 1, open = false) { return this.at(cylGeo(seg, k, open), color, x, y, z, r, h, r); }
    cone(x, y, z, r, h, color, seg = 10, ry = 0) { return this.at(cylGeo(seg, 0.0001), color, x, y, z, r, h, r, ry); }
    pyramid(x, y, z, w, h, d, color, k = 0.0001) { return this.at(cylGeo(4, k), color, x, y, z, w * Math.SQRT1_2, h, d * Math.SQRT1_2, Math.PI / 4); }
    ball(x, y, z, r, color, detail = 1, sy = 1) { return this.at(ballGeo(detail), color, x, y, z, r, r * sy, r); }
    /* bar from a to b */
    beam(a, b, t, color, t2 = t) {
      const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length();
      M.compose(A, Q.setFromUnitVectors(up, d.normalize()), S.set(t, L, t2));
      return this.add(boxGeo(), color, M);
    }
    /* turned profile: [[radius, height], …] from bottom to top */
    lathe(x, y, z, pts, color, seg = 20) {
      return this.add(new T.LatheGeometry(pts.map(p => new T.Vector2(Math.max(p[0], 0.0001), p[1])), seg), color, new T.Matrix4().makeTranslation(x, y, z));
    }
    /* flat outline [[x, y], …] pushed out along z */
    slab(x, y, z, pts, depth, color, ry = 0, rx = 0) {
      const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
      const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
      M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, 0)), S.set(1, 1, 1));
      return this.add(g, color, M);
    }
    ring(x, y, z, r0, r1, color, seg = 48, a0 = 0, a1 = Math.PI * 2) {
      const g = new T.RingGeometry(r0, r1, seg, 1, a0, a1).rotateX(-Math.PI / 2);
      return this.add(g, color, new T.Matrix4().makeTranslation(x, y, z));
    }
    disc(x, y, z, r, color, seg = 40) { return this.add(new T.CircleGeometry(r, seg).rotateX(-Math.PI / 2), color, new T.Matrix4().makeTranslation(x, y, z)); }
    tube(points, r, color, seg = 60, sides = 6, closed = false) {
      const c = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed, 'catmullrom', 0.5);
      return this.add(new T.TubeGeometry(c, seg, r, sides, closed), color);
    }
    geometry() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
      return g;
    }
    mesh(material, shadow = true) {
      const m = new T.Mesh(this.geometry(), material); m.castShadow = shadow; m.receiveShadow = true; return m;
    }
  }

  /* one shared material for everything modelled here; uGlow lifts the colours at night */
  const glow = { value: 0 };
  function plaster(extra) {
    const m = new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, extra));
    m.onBeforeCompile = s => {
      s.uniforms.uGlow = glow;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uGlow;');
    };
    return m;
  }
  /* repeatable random numbers */
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  window.CityKit = { Kit, plaster, glow, rng };
})();
