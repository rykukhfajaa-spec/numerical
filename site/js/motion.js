'use strict';
/* How the page drives the stage: the entrance, the scroll story, the pixel wipe between views and the logo at the end. */
const Motion = (() => {
  const root = document.documentElement, S = Stage.S;
  const $ = id => document.getElementById(id);
  const clamp = v => Math.min(1, Math.max(0, v));
  const soft = t => t * t * (3 - 2 * t);

  // ---------------------------------------------------------------- entrance: [seconds, playhead]
  const rest = () => root.dataset.view === 'me' ? 4 : 3; // the hall behind the search, dust behind a result
  const FULL = () => [[0, 0], [.55, 0], [1.35, 1], [2.3, 2], [3.05, 2], [4.3, rest()]];
  const SHORT = () => [[0, 1.5], [.6, 2], [1, 2], [2, rest()]];
  let track = null, t0 = 0;
  function enter(kind) {
    track = kind(); t0 = performance.now();
    root.classList.remove('ready'); root.classList.add('intro');
    S.k = S.to = track[0][1];
  }
  function leaveEntrance() {
    if (!root.classList.contains('intro')) return;
    root.classList.remove('intro'); root.classList.add('ready');
    dispatchEvent(new Event('stage:ready'));
  }
  function skip() { // a tap during the entrance jumps to the page
    if (!track) return;
    const end = track[track.length - 1][0], now = (performance.now() - t0) / 1000;
    if (now < end - .8) { track = [[0, S.k], [.75, rest()]]; t0 = performance.now(); }
  }
  function playTrack() {
    const t = (performance.now() - t0) / 1000, last = track[track.length - 1];
    let k = last[1];
    for (let i = 1; i < track.length; i++) if (t < track[i][0]) {
      const [a, ka] = track[i - 1], [b, kb] = track[i]; k = ka + (kb - ka) * clamp((t - a) / (b - a)); break;
    }
    S.k = S.to = k;
    if (t >= track[track.length - 2][0]) leaveEntrance(); // the title takes over as the pixels fall away from it
    if (t >= last[0]) track = null;
  }

  // ---------------------------------------------------------------- scroll story: hall, then dust, then the logo
  const logo = $('logo'), end = $('end'), hero = $('hero');
  function follow() {
    if (Stage.gl) {
      const floor = $('floor').getBoundingClientRect(); // the hall begins under the search box
      if (floor.width) S.horizon = Stage.view.h / 2 - floor.top - scrollY;
      const b = logo.getBoundingClientRect();
      S.logo = [b.left + b.width / 2 - Stage.view.w / 2, Stage.view.h / 2 - b.top - b.height / 2, b.width, b.height];
    }
    if (track) return playTrack();
    const h = innerHeight, box = hero.getBoundingClientRect(), e = end.getBoundingClientRect();
    const past = rest() === 4 ? 1 : clamp((-box.top - box.height * .12) / (box.height * .45));
    const last = clamp((h - e.top) / (Math.min(e.height, h) * .62));
    S.to = last > 0 ? 4 + soft(last) : 3 + soft(past); S.ease = last > 0 ? 2.2 : 5;
  }

  // ---------------------------------------------------------------- pixel wipe
  const sheet = $('wipe'), ink = sheet.getContext('2d');
  let busy = null;
  function wipe(swap, from) {
    if (Stage.still) { swap(); Stage.refresh(); return Promise.resolve(); }
    if (busy) return busy.then(() => wipe(swap, from));
    return busy = new Promise(done => {
      const w = sheet.width = innerWidth, h = sheet.height = innerHeight, cell = Math.max(26, Math.round(Math.max(w, h) / 26));
      const [ox, oy] = from || [w / 2, h / 2], reach = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy));
      const style = getComputedStyle(root), tone = n => style.getPropertyValue(n).trim();
      const colours = [tone('--deep'), tone('--deep'), tone('--deep'), tone('--panel'), tone('--panel'), tone('--accent-2'), tone('--accent')];
      const cells = [];
      for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell)
        cells.push([x, y, Math.hypot(x + cell / 2 - ox, y + cell / 2 - oy) / reach * .62 + Math.random() * .2, colours[Math.random() ** 1.7 * colours.length | 0]]);
      const IN = 430, OUT = 520, start = performance.now(); let swapped = false;
      sheet.classList.add('on');
      (function step(now) {
        const t = now - start;
        ink.clearRect(0, 0, w, h);
        if (t < IN) for (const [x, y, d, c] of cells) {
          const g = clamp((t / IN - d) / .18) * cell; if (g <= 0) continue;
          ink.fillStyle = c; ink.fillRect(x + (cell - g) / 2, y + (cell - g) / 2, g + .6, g + .6);
        } else {
          if (!swapped) { swapped = true; swap(); }
          const q = (t - IN) / OUT;
          for (const [x, y, d, c] of cells) {
            const g = (1 - clamp((q - d) / .18)) * cell; if (g <= 0) continue;
            ink.fillStyle = c; ink.fillRect(x + (cell - g) / 2, y + (cell - g) / 2, g + .6, g + .6);
          }
        }
        if (t < IN + OUT) requestAnimationFrame(step);
        else { sheet.classList.remove('on'); ink.clearRect(0, 0, w, h); busy = null; done(); }
      })(start);
    });
  }

  // ---------------------------------------------------------------- a few pixels fly off a pressed button
  let sparks = [];
  function burst(x, y) {
    if (Stage.still || busy) return;
    const style = getComputedStyle(root), colours = ['--accent', '--accent', '--accent-2', '--ink'].map(n => style.getPropertyValue(n).trim());
    const first = !sparks.length, born = performance.now();
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * 6.283, v = 60 + Math.random() * 190;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, s: 4 + Math.random() * 9, c: colours[i % 4], born });
    }
    if (!first) return;
    sheet.width = innerWidth; sheet.height = innerHeight; sheet.classList.add('show');
    (function step(now) {
      if (busy) { sparks = []; sheet.classList.remove('show'); return; }
      ink.clearRect(0, 0, sheet.width, sheet.height);
      sparks = sparks.filter(p => now - p.born < 620);
      for (const p of sparks) {
        const t = Math.max(0, now - p.born) / 1000, g = p.s * (1 - t / .62);
        ink.fillStyle = p.c; ink.fillRect(p.x + p.vx * t - g / 2, p.y + p.vy * t + 260 * t * t - g / 2, g, g);
      }
      if (sparks.length) requestAnimationFrame(step); else { ink.clearRect(0, 0, sheet.width, sheet.height); sheet.classList.remove('show'); }
    })(born);
  }

  // ---------------------------------------------------------------- the logo comes apart under a finger or a cursor
  let mend = 0;
  const pull = on => { clearTimeout(mend); S.holeTo = on ? 1 : 0; };
  logo.addEventListener('pointerenter', () => pull(true));
  logo.addEventListener('pointerdown', () => pull(true));
  logo.addEventListener('pointerleave', () => pull(false));
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') mend = setTimeout(() => pull(false), 420); }, { passive: true });

  // ---------------------------------------------------------------- start
  function replay() { scrollTo({ top: 0, behavior: 'instant' }); if (!Stage.still && Stage.gl) enter(FULL); }
  async function start(title) {
    const seen = (() => { try { const s = sessionStorage.getItem('entrance'); sessionStorage.setItem('entrance', '1'); return s; } catch { return null; } })();
    try {
      await Promise.race([
        Promise.all([Stage.ready, document.fonts.load('700 80px Handjet', title.textContent), document.fonts.load('700 80px Handjet', 'A1')]),
        new Promise(r => setTimeout(r, 1500))
      ]);
      if (Stage.gl) Stage.word(title);
    } catch { /* the page works without the wordmark */ }
    dispatchEvent(new Event('stage:measured')); // a remembered student's page may now replace the search
    if (Stage.still || !Stage.gl || scrollY > innerHeight * .5) { S.k = S.to = rest(); leaveEntrance(); }
    else enter(seen || root.dataset.view === 'me' ? SHORT : FULL); // whoever comes back for their room should not wait for it
    Stage.start(follow);
    addEventListener('pointerdown', skip, { passive: true });
    addEventListener('keydown', skip);
    let width = innerWidth;
    addEventListener('resize', () => { if (Stage.gl && innerWidth !== width) { width = innerWidth; Stage.word(title); } });
  }
  return { start, replay, wipe, burst };
})();
