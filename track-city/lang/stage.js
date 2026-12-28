/* The landmark at the top of a language page, on a small turntable. Falls back to the picture that is already there. */
(() => {
  const box = document.getElementById('mark3d'); if (!box || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try { if (!document.createElement('canvas').getContext('webgl2')) return; } catch { return; }
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  const go = async () => {
    for (const f of ['../vendor/three.min.js', '../city/kit.js', '../city/landmarks.js']) await script(f);
    const T = window.THREE, m = window.CityLandmarks[box.dataset.mark](), c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true');
    const r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true }); r.toneMapping = T.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 200), hemi = new T.HemisphereLight(), sun = new T.DirectionalLight('#fff1d8', 2.4), g = new T.Group();
    sun.position.set(16, 28, 18); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 22, bottom: -14, near: 1, far: 80 }); sun.shadow.normalBias = 0.05;
    const k = new window.CityKit.Kit(); k.ground = 0; k.cyl(0, -1.1, 0, 11.6, 1.1, '#f8f8f5', 64).ring(0, 0.03, 0, 10.8, 11.2, box.dataset.hue, 72); g.add(k.mesh(window.CityLandmarks.materials[0], false), m.group); scene.add(hemi, sun, g);
    const tone = () => { const n = window.CityLink.night(); hemi.color.set(n ? '#7fb9c4' : '#ffffff'); hemi.groundColor.set(n ? '#17383b' : '#b4cbbd'); hemi.intensity = n ? 1.1 : 2.1; sun.intensity = n ? 1.2 : 2.5; window.CityKit.glow.value = n ? 0.32 : 0; r.shadowMap.needsUpdate = true; };
    /* the widest point at each height: whatever the turn, nothing goes past the frame */
    const ring = new Map([[-1.1, 11.6]]), v = new T.Vector3(); m.group.updateMatrixWorld(true);
    m.group.traverse(o => { const p = o.isMesh && o.geometry.attributes.position; if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const y = Math.round(v.y), q = Math.hypot(v.x, v.z); if (q > (ring.get(y) || 0)) ring.set(y, q); } });
    const edge = []; for (const [y, q] of ring) for (let i = 0; i < 12; i++) edge.push(new T.Vector3(Math.cos(i * Math.PI / 6) * q, y, Math.sin(i * Math.PI / 6) * q));
    const see = (d, mid) => { cam.position.set(0, mid + d * 0.32, d); cam.lookAt(0, mid, 0); cam.updateMatrixWorld(true); let x = 0, lo = 9, hi = -9; for (const e of edge) { v.copy(e).project(cam); x = Math.max(x, Math.abs(v.x)); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } return { x, lo, hi }; };
    const size = () => {
      const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      let near = 20, far = 160, mid = m.top * 0.4; const half = d => d * 1.05 * Math.tan(cam.fov * Math.PI / 360);
      for (let i = 0; i < 18; i++) { const d = (near + far) / 2; let s = see(d, mid); for (let k = 0; k < 4; k++) { mid += (s.lo + s.hi) / 2 * half(d); s = see(d, mid); } if (s.x < 0.96 && s.hi < 0.95 && s.lo > -0.95) far = d; else near = d; }
      see(far, mid);
    };
    let a = -0.45, to = a, down = null, on = false, last = 0, raf = 0, idle = 1;
    const draw = now => { if (!on) return; raf = requestAnimationFrame(draw); const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; if (down === null) { idle = Math.min(1, idle + dt * 0.4); to += dt * 0.16 * idle; } const was = a; a += (to - a) * Math.min(1, dt * 8); g.rotation.y = a; if (Math.abs(was - a) > 1e-5) r.shadowMap.needsUpdate = true; if (m.tick) m.tick(now / 1000); r.render(scene, cam); };
    const play = v => { if (v === on) return; on = v; cancelAnimationFrame(raf); if (v) { last = performance.now(); raf = requestAnimationFrame(draw); } };
    c.addEventListener('pointerdown', e => { down = e.clientX; idle = 0; try { c.setPointerCapture(e.pointerId); } catch { /* fine */ } });
    c.addEventListener('pointermove', e => { if (down !== null) { to += (e.clientX - down) * 0.01; down = e.clientX; } }); for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => { down = null; });
    tone(); size(); box.append(c); requestAnimationFrame(() => box.classList.add('live')); new ResizeObserver(size).observe(box); window.CityLink.onTheme(tone);
    new IntersectionObserver(([x]) => play(x.isIntersecting && !document.hidden)).observe(box); document.addEventListener('visibilitychange', () => play(!document.hidden && box.getBoundingClientRect().bottom > 0));
  };
  const start = () => go().catch(() => { /* the picture stays */ });
  if (document.readyState === 'complete') setTimeout(start, 200); else addEventListener('load', () => setTimeout(start, 200));
})();
