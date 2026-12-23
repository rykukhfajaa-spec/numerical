'use strict';
/* The stage: one fixed WebGL canvas behind the page. It draws a slow coloured fog, then a cast of
   square pixels that re-forms as the page moves. S.k is the playhead:
   0 one pixel · 1 galaxy · 2 wordmark · 3 hall of seats · 4 drifting dust · 5 the logo */
const Stage = (() => {
  const root = document.documentElement;
  const canvas = document.getElementById('stage');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const compact = Math.min(innerWidth, innerHeight) < 620;
  const GRID = compact ? 90 : 108;
  const COUNT = GRID * GRID;
  const HOME_HUE = 195; // the teal of the logo, where the colour wheel starts and ends

  const S = {
    k: 0, to: 0, ease: 2.6, hue: HOME_HUE, seats: COUNT,
    yaw: 0, yawTo: 0, turn: 0, calm: 0, word: [0, 0], ptr: [9999, 9999], tap: [0, 0, 99], hole: 0, holeTo: 0,
    logo: [0, 0, 300, 300], horizon: 0
  };

  // ---------------------------------------------------------------- colour
  function oklch(L, C, H) {
    const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3;
    const m = (L - .1055613458 * a - .0638541728 * b) ** 3;
    const s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + .2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
      -.0041960863 * l - .7034186147 * m + 1.707614701 * s
    ].map(v => {
      v = Math.min(1, Math.max(0, v));
      return v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055;
    });
  }
  // The logo sets teal fog against rust and red pixels. Every hue keeps that same relation.
  const palette = h => ({
    deep: oklch(.17, .03, h), fog: oklch(.42, .088, h), side: oklch(.38, .125, h + 52),
    glow: oklch(.82, .105, h - 16), spark: oklch(.68, .19, h + 205), hot: oklch(.64, .235, h + 190)
  });
  const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(' ')})`;
  function paintPage(h) {
    root.style.setProperty('--accent', css(oklch(.86, .115, h - 8)));
    root.style.setProperty('--accent-2', css(oklch(.76, .16, h + 205)));
    root.style.setProperty('--deep', css(oklch(.17, .03, h)));
    root.style.setProperty('--panel', css(oklch(.235, .034, h)));
    root.style.setProperty('--line', css(oklch(.42, .05, h)));
  }
  paintPage(HOME_HUE);

  // ---------------------------------------------------------------- the hall
  // Curved rows seen from the stage. The page uses the same numbers to find a seat on screen.
  const NEAREST = 3.2; // radius of the front row
  const seat = { a: new Float32Array(COUNT), r: new Float32Array(COUNT), row: new Float32Array(COUNT), n: 0, of: [] };
  function buildHall(n) {
    seat.n = n;
    const rows = Math.max(9, Math.round(Math.sqrt(n / 3.1)));
    const r0 = NEAREST, r1 = r0 + rows * .62, span = 1.36; // radians either side of the centre
    const sum = [...Array(rows).keys()].reduce((t, i) => t + r0 + (r1 - r0) * i / (rows - 1), 0);
    let i = 0;
    for (let row = rows - 1; row >= 0; row--) { // back row first, so nearer pixels paint over it
      const r = r0 + (r1 - r0) * row / (rows - 1);
      const here = row === 0 ? n - i : Math.min(n - i, Math.round(n * r / sum));
      for (let j = 0; j < here; j++, i++) {
        seat.a[i] = here < 2 ? 0 : (j / (here - 1) * 2 - 1) * span + (row % 2 ? .012 : -.012);
        seat.r[i] = r;
        seat.row[i] = row / (rows - 1);
      }
    }
    // Students sit in slices of the fan, so the IDs that share a beginning always make one visible ray.
    seat.of = [...Array(n).keys()].sort((x, y) => seat.a[x] - seat.a[y] || seat.r[x] - seat.r[y]);
  }
  const view = { w: 1, h: 1, dpr: 1 };
  function hallLens() {
    const f = Math.max(view.w * .56, view.h * .6, 330), tall = view.h > view.w;
    return [S.horizon || -view.h * .02, f, f * (tall ? .24 : .27), tall ? .5 : 1.5];
  }
  function eye() { // how high we stand: the front row should touch the bottom of the screen
    const [hy, f, , d] = hallLens();
    return Math.min(4.6, Math.max(2.1, (view.h / 2 + hy) * (NEAREST + d) / f * 1.03));
  }
  function seatOnScreen(student) { // css px from the top left of the viewport
    const i = seat.of[student], [hy, f, , d] = hallLens(), a = seat.a[i] + S.turn, e = eye();
    const z = Math.cos(a) * seat.r[i] + d, s = f / z;
    return { x: view.w / 2 + Math.sin(a) * seat.r[i] * s, y: view.h / 2 - (hy + (-e + seat.row[i] * (e - .35)) * s) };
  }
  function face(student) { // turn the hall until one student is well inside the screen, but never past its edge
    if (student == null) { S.yawTo = 0; return; }
    const a = seat.a[seat.of[student]], side = Math.abs(a), seen = Math.atan(view.w / 2 / hallLens()[1]);
    S.yawTo = -Math.sign(a) * Math.max(side * .5, side - seen * .6);
  }

  // ---------------------------------------------------------------- shaders
  const NOISE = `
    float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+17.; a*=.5; } return s; }`;
  const FOG_FS = `
    precision highp float;
    uniform vec2 uR; uniform float uT,uK; uniform vec3 uDeep,uFog,uGlow,uSide,uSpark;
    ${NOISE}
    void main(){
      vec2 uv=gl_FragCoord.xy/uR; vec2 p=vec2(uv.x*uR.x/uR.y,uv.y)*1.7;
      vec2 q=vec2(fbm(p+uT*.055),fbm(p+vec2(5.2,1.3)-uT*.045));
      float f=fbm(p+2.1*q+vec2(uT*.04,-uT*.07));
      vec3 c=mix(uDeep,uFog,smoothstep(.22,.86,f*.85+uv.y*.38));
      c=mix(c,uSide,smoothstep(.42,.78,q.x)*.62);
      c=mix(c,uSpark*.55,smoothstep(.52,.86,q.y)*.42*smoothstep(4.9,3.6,uK));
      float shaft=smoothstep(.5,0.,abs(uv.x-.5+(f-.5)*.25)); // light falls from above, as in the logo
      c+=uGlow*pow(clamp(uv.y+(f-.5)*.55,0.,1.2),4.)*(.16+.2*shaft);
      c=mix(c,uDeep*.72,smoothstep(.62,0.,uv.y)*.72);
      gl_FragColor=vec4(c,1.);
    }`;
  const QUAD_VS = 'attribute vec2 aP; varying vec2 vU; void main(){ vU=aP*.5+.5; gl_Position=vec4(aP,0,1); }';
  const COPY_FS = `
    precision highp float; varying vec2 vU; uniform sampler2D uTex; ${NOISE}
    void main(){ gl_FragColor=vec4(texture2D(uTex,vU).rgb+(hash(gl_FragCoord.xy)-.5)/160.,1.); }`;
  const LOGO_VS = `
    attribute vec2 aP; varying vec2 vU; uniform vec4 uLogo; uniform vec2 uR;
    void main(){ vU=aP*.5+.5; gl_Position=vec4((uLogo.xy+aP*.5*uLogo.zw)/(uR*.5),0,1); }`;
  const LOGO_FS = `
    precision highp float; varying vec2 vU;
    uniform sampler2D uTex; uniform float uShow,uGrid,uHole; uniform vec2 uPtr; uniform vec4 uLogo;
    float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){
      vec2 cell=(floor(vU*uGrid)+.5)/uGrid;
      float d=distance(uLogo.xy+(cell-.5)*uLogo.zw,uPtr);
      float open=uHole*(1.-step(uLogo.z*.17,d));
      vec2 big=(floor(vU*uGrid/3.)+.5)*3./uGrid, m=(big-.5)*2.;
      float keep=smoothstep(1.02,.58,length(m*vec2(.96,.9)));
      float edge=smoothstep(0.,.16,keep-hash(big*91.7)*.72)*smoothstep(1.,.93,max(abs(vU.x-.5),abs(vU.y-.5))*2.);
      float a=uShow*edge*(1.-open);
      gl_FragColor=vec4(texture2D(uTex,vec2(vU.x,1.-vU.y)).rgb*a,a);
    }`;
  const CAST_VS = `
    precision highp float;
    attribute vec4 aR; attribute vec3 aSeat; attribute vec2 aWord,aCell,aLit; attribute vec3 aInk;
    uniform vec2 uR,uPtr,uWordAt; uniform float uD,uT,uK,uYaw,uEye,uWordPx,uShow,uHole,uGrid,uSeats;
    uniform vec3 uTap,uDeep,uFog,uGlow,uSide,uSpark,uHot; uniform vec4 uLogo,uHall;
    varying vec4 vC;
    float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float go(float n,float late){ return smoothstep(0.,1.,clamp((uK-n)*1.75-late*.75,0.,1.)); }
    void main(){
      float dust=pow(aR.w,3.);
      vec3 spark=aR.z>.975?uHot:uSpark;

      // 0 · one pixel, breathing
      vec2 p=vec2(0.); float size=11.+3.*sin(uT*7.); vec4 c=vec4(mix(uGlow,vec3(1.),.6),1.);

      // 1 · galaxy
      float m=go(0.,aR.y);
      float r=pow(aR.y,.6)*(.62+.5*aR.w+.5*pow(aR.z,9.)), a=aR.x*6.2832+r*5.-uT*1.1/(.4+r);
      vec2 g=vec2(cos(a),sin(a)*.6)*r*min(max(uR.x,uR.y)*.42,uR.x*.78);
      vec3 gc=mix(uGlow,uSide*1.7,r); gc=mix(gc,spark,step(.8,aR.z));
      p=mix(p,g,m); size=mix(size,2.+5.*dust,m); c=mix(c,vec4(gc,.85),m);

      // 2 · wordmark, with a band of light passing over it
      m=go(1.,fract(aR.x*.35+(aWord.x/uR.x+.5)*.65));
      float band=exp(-pow((aWord.x/uR.x+.62-fract(uT*.42)*1.3)*5.,2.));
      vec3 wc=mix(mix(uGlow,vec3(1.),.45),vec3(1.),band); wc=mix(wc,spark,step(.93,aR.z));
      p=mix(p,aWord+uWordAt,m)+vec2(sin(aR.z*40.+uT*3.),cos(aR.x*40.+uT*2.6))*sin(m*3.1416)*46.;
      size=mix(size,uWordPx,m); c=mix(c,vec4(wc,1.),m);

      // 3 · hall of seats: colour runs along the rows and lifts them as it goes
      m=go(2.,fract(aR.y*.6+aSeat.z*.4));
      float ang=aSeat.x+uYaw, x=sin(ang)*aSeat.y, z=cos(ang)*aSeat.y+uHall.w, s=uHall.y/max(z,.6);
      float w1=.5+.5*sin(aSeat.z*8.5-uT*1.5+1.8*sin(aSeat.x*1.7+uT*.37));
      float w2=.5+.5*sin(aSeat.x*3.4+uT*1.05+aSeat.z*3.);
      vec2 h=vec2(x*s,uHall.x+(-uEye+aSeat.z*(uEye-.35))*s);
      float ring=exp(-pow((distance(h,uTap.xy)-uTap.z*520.)/70.,2.))*exp(-uTap.z*1.6);
      float near=exp(-pow(distance(h,uPtr)/95.,2.));
      float lift=(w1*w1*.22+ring*.9+near*.35)*aLit.x;
      h.y+=lift*s;
      vec3 hc=mix(uFog*1.05,mix(uGlow,uSide*1.9,w2),.18+.82*w1*w1);
      hc=mix(hc,spark,step(.9,aR.z)*(.55+.45*w2));
      hc=mix(hc,vec3(1.),clamp(ring*.8+near*.5,0.,.85)*aLit.x);
      hc=mix(hc,uFog*.7,aSeat.z*aSeat.z*.45);                         // the back row sits in the fog
      hc=mix(hc,uDeep*2.4,(1.-aLit.x)*.72);
      vec3 flare=mix(mix(uGlow,vec3(1.),.35),mix(vec3(1.),uHot,.5+.5*sin(uT*5.)),smoothstep(.5,.95,aLit.y)); // still possible, then found
      hc=mix(hc,flare,min(1.,aLit.y*2.8));
      float seen=step(.6,z)*step(aSeat.y,90.)*mix(.5,1.,aLit.x);
      float hs=uHall.z/max(z,.6)*(.8+.2*w1)*mix(.7,1.,aLit.x); hs=mix(hs,max(hs*1.5,26.),aLit.y);
      vec2 toss=vec2(aR.x-.5,aR.y-.2)*uR*.55*sin(m*3.1416);
      p=mix(p,h,m)+toss*step(.001,m); size=mix(size,hs,m); c=mix(c,vec4(hc,seen),m);

      // 4 · dust, drifting up like the loose pixels in the logo
      m=go(3.,aR.x);
      vec2 d=vec2((aR.x-.5)*1.15*uR.x+sin(uT*.3+aR.z*30.)*14.,
                  (fract(aR.y+uT*(.006+.016*aR.z))-.5)*1.25*uR.y);
      vec2 away=d-uPtr; d+=normalize(away+.01)*46.*exp(-dot(away,away)/9000.);
      float few=step(.955,aR.w);
      p=mix(p,d,m); size=mix(size,3.+13.*pow(fract(aR.w*97.),2.),m);
      c=mix(c,vec4(mix(mix(uGlow,uFog*1.5,step(.35,aR.z)),spark,step(.72,aR.z)),few*.56),m);

      // 5 · the logo, whose head never quite holds together
      m=go(4.,fract(aR.x*.55+(1.-aCell.y)*.45));
      vec2 cell=(aCell-.5)*uLogo.zw, l=uLogo.xy+cell;
      vec2 from=l-uPtr; float open=uHole*(1.-step(uLogo.z*.17,length(from)));
      l+=normalize(from+.01)*open*uLogo.z*(.05+.2*aR.x)+vec2(aR.y-.5,aR.z-.5)*open*uLogo.z*.1;
      float loose=step(.968,aR.w)*smoothstep(.5,.72,aCell.y)*smoothstep(.36,.2,abs(aCell.x-.5));
      float life=fract(uT*(.035+.05*aR.z)+aR.x);
      l+=(normalize(aCell-vec2(.5,.56))*vec2(1.,.8)+vec2(0.,.25))*loose*life*uLogo.z*.42;
      vec2 big=(floor(aCell*uGrid/3.)+.5)*3./uGrid, e=(big-.5)*2.;
      float edge=smoothstep(0.,.16,smoothstep(1.02,.58,length(e*vec2(.96,.9)))-hash(big*91.7)*.72);
      float solid=edge*(1.-uShow*(1.-max(open,0.)));
      vec4 lc=vec4(aInk,solid);
      if(loose>.02) lc=vec4(aR.z>.55?mix(aInk,spark,.8):aInk*1.1,sin(life*3.1416)*uShow+solid);
      p=mix(p,l,m)+vec2(sin(aR.z*50.+uT),cos(aR.y*50.+uT))*sin(m*3.1416)*uLogo.z*.22;
      size=mix(size,uLogo.z/uGrid*(loose>.02?1.6:1.06),m); c=mix(c,lc,m);

      vC=vec4(c.rgb*c.a,c.a);
      gl_Position=vec4(p/(uR*.5),0.,1.);
      gl_PointSize=c.a<.004?0.:max(size*uD,1.);
    }`;
  const CAST_FS = 'precision mediump float; varying vec4 vC; void main(){ gl_FragColor=vC; }';

  // ---------------------------------------------------------------- set-up
  const stub = { S, still, gl: false, view, buildHall, seatOnScreen, ready: Promise.resolve(), face() {}, lit() {}, word() {}, tap() {}, start() {}, refresh() {} };
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  try { if (gl) return live(); } catch (e) { console.warn(e.message); }
  root.classList.add('no-gl');
  return stub;

  function live() {
    function program(vs, fs) {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Stage shader: ' + gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Stage program: ' + gl.getProgramInfoLog(p));
      const u = {};
      for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
        const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n);
      }
      return { p, u, at: n => gl.getAttribLocation(p, n) };
    }
    const fog = program(QUAD_VS, FOG_FS), copy = program(QUAD_VS, COPY_FS);
    const logo = program(LOGO_VS, LOGO_FS), cast = program(CAST_VS, CAST_FS);

    const buffer = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); return b; };
    function attribute(prog, name, b, n) {
      const l = prog.at(name); if (l < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0);
    }
    const quad = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));

    const rand = new Float32Array(COUNT * 4).map(Math.random);
    const cells = new Float32Array(COUNT * 2), ink = new Float32Array(COUNT * 3), words = new Float32Array(COUNT * 2);
    const seats = new Float32Array(COUNT * 3), litNow = new Float32Array(COUNT * 2), litTo = new Float32Array(COUNT * 2);
    // Seat order runs back to front, logo order must not: a shuffled deck keeps the flight between them loose.
    const deck = [...Array(COUNT).keys()];
    for (let i = COUNT - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; }
    for (let i = 0; i < COUNT; i++) {
      const c = deck[i]; cells[i * 2] = (c % GRID + .5) / GRID; cells[i * 2 + 1] = 1 - ((c / GRID | 0) + .5) / GRID;
      litNow[i * 2] = litTo[i * 2] = 1;
    }
    const B = { r: buffer(rand), cell: buffer(cells), ink: buffer(ink), word: buffer(words), seat: buffer(seats), lit: buffer(litNow) };
    const refill = (b, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); };

    function uploadHall(n) {
      buildHall(Math.min(n, COUNT)); S.seats = seat.n;
      for (let i = 0; i < COUNT; i++) {
        const on = i < seat.n, j = on ? i : i % seat.n;
        seats[i * 3] = seat.a[j]; seats[i * 3 + 1] = on ? seat.r[j] : 99; seats[i * 3 + 2] = seat.row[j];
      }
      refill(B.seat, seats);
    }

    // ---------------------------------------------------------------- wordmark, sampled from the page's own type
    let wordPx = 3;
    function word(el) { // forms on top of el, so the real title can take over from the pixels
      const box = el.getBoundingClientRect(), look = getComputedStyle(el), size = parseFloat(look.fontSize);
      if (!box.width) return;
      const mark = el.appendChild(document.createElement('i'));
      mark.style.cssText = 'display:inline-block;width:0;height:0';
      const base = mark.getBoundingClientRect().bottom; mark.remove();
      const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
      c.width = Math.ceil(box.width); c.height = Math.ceil(size * 1.5);
      x.font = `${look.fontWeight} ${size}px Handjet`; x.direction = 'rtl'; x.textAlign = 'center';
      x.fillText(el.textContent, c.width / 2, size * 1.1);
      const px = x.getImageData(0, 0, c.width, c.height).data, step = Math.max(2, size / 74), spots = [];
      for (let j = step / 2; j < c.height; j += step) for (let i = step / 2; i < c.width; i += step)
        if (px[((j | 0) * c.width + (i | 0)) * 4 + 3] > 120) spots.push(i - c.width / 2, size * 1.1 - j);
      if (!spots.length) return;
      wordPx = step * 1.03;
      S.word = [box.left + box.width / 2 - view.w / 2, view.h / 2 - base];
      const n = spots.length / 2;
      for (let i = 0; i < COUNT; i++) { const j = deck[i] % n; words[i * 2] = spots[j * 2]; words[i * 2 + 1] = spots[j * 2 + 1]; }
      refill(B.word, words);
    }

    // ---------------------------------------------------------------- the logo
    const texture = () => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    const logoTex = texture();
    const ready = new Promise(done => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = GRID;
        x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, GRID, GRID);
        const px = x.getImageData(0, 0, GRID, GRID).data;
        for (let i = 0; i < COUNT; i++) for (let k = 0; k < 3; k++) ink[i * 3 + k] = px[deck[i] * 4 + k] / 255;
        refill(B.ink, ink);
        gl.bindTexture(gl.TEXTURE_2D, logoTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        done();
      };
      img.onerror = done;
      img.src = LOGO_SRC;
    });

    // ---------------------------------------------------------------- size
    const fogTex = texture(), fogBuf = gl.createFramebuffer(); let fw = 1, fh = 1, cap = 2;
    function resize() {
      const box = canvas.getBoundingClientRect(); // 100lvh, so a phone's sliding address bar does not resize it
      view.w = box.width || innerWidth; view.h = box.height || innerHeight; view.dpr = Math.min(devicePixelRatio || 1, cap);
      canvas.width = Math.round(view.w * view.dpr); canvas.height = Math.round(view.h * view.dpr);
      const k = 150 / Math.max(view.w, view.h); fw = Math.max(48, view.w * k | 0); fh = Math.max(48, view.h * k | 0);
      gl.bindTexture(gl.TEXTURE_2D, fogTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fogBuf);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fogTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    // ---------------------------------------------------------------- one frame
    let clock = 0, painted = -9, moving = false, calm = 0;
    const near = (h, target) => target + (((h - target) % 360) + 540) % 360 - 180; // same hue, closest turn
    function setLit(fn) { for (let n = 0; n < seat.n; n++) { const [on, found] = fn(n), i = seat.of[n]; litTo[i * 2] = on; litTo[i * 2 + 1] = found; } moving = true; refresh(); }
    function refresh() { if (still && before) { before(); draw(0); } } // with reduced motion nothing is drawn unless something changed
    function draw(dt) {
      clock += dt; S.tap[2] += dt;
      const glide = r => still ? 1 : 1 - Math.exp(-dt * r);
      S.k += (S.to - S.k) * glide(S.ease);
      if (Math.abs(S.to - S.k) < .002) S.k = S.to;
      S.yaw += (S.yawTo - S.yaw) * glide(4.2);
      calm += (S.calm - calm) * glide(5);
      S.turn = S.yaw + (still ? 0 : Math.sin(clock * .16) * .05 * (1 - calm)); // the hall sways a little until a seat is found
      S.hole += (S.holeTo - S.hole) * glide(S.holeTo ? 9 : 2.4);
      const olive = ((S.hue % 360) + 360) % 360 - 112;
      S.hue += dt * 5.5 * (1 + 3 * Math.exp(-olive * olive / 1100)); // hurry through olive, the one murky part of the wheel
      const homing = Math.max(0, Math.min(1, S.k - 4)), turned = near(S.hue, HOME_HUE);
      const hue = turned + (HOME_HUE - turned) * homing * homing * (3 - 2 * homing);
      if (clock - painted > .25 || still) { painted = clock; paintPage(hue); }
      const c = palette(hue);
      if (moving) {
        let left = 0; const g = glide(9);
        for (let i = 0; i < seat.n * 2; i++) { const d = litTo[i] - litNow[i]; if (d) { litNow[i] = Math.abs(d) < .004 ? litTo[i] : litNow[i] + d * g; left = 1; } }
        refill(B.lit, litNow); moving = !!left;
      }
      const colours = u => { for (const [n, v] of [['uDeep', c.deep], ['uFog', c.fog], ['uGlow', c.glow], ['uSide', c.side], ['uSpark', c.spark], ['uHot', c.hot]]) if (u[n]) gl.uniform3fv(u[n], v); };
      const show = Math.max(0, Math.min(1, (S.k - 4.86) / .13));

      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fogBuf); gl.viewport(0, 0, fw, fh);
      gl.useProgram(fog.p); attribute(fog, 'aP', quad, 2);
      gl.uniform2f(fog.u.uR, fw, fh); gl.uniform1f(fog.u.uT, clock); gl.uniform1f(fog.u.uK, S.k); colours(fog.u);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(copy.p); attribute(copy, 'aP', quad, 2);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fogTex); gl.uniform1i(copy.u.uTex, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (show > 0) {
        gl.useProgram(logo.p); attribute(logo, 'aP', quad, 2);
        gl.bindTexture(gl.TEXTURE_2D, logoTex); gl.uniform1i(logo.u.uTex, 0);
        gl.uniform2f(logo.u.uR, view.w, view.h); gl.uniform4fv(logo.u.uLogo, S.logo); gl.uniform2fv(logo.u.uPtr, S.ptr);
        gl.uniform1f(logo.u.uShow, show); gl.uniform1f(logo.u.uGrid, GRID); gl.uniform1f(logo.u.uHole, S.hole);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.useProgram(cast.p); const u = cast.u;
      attribute(cast, 'aR', B.r, 4); attribute(cast, 'aSeat', B.seat, 3); attribute(cast, 'aWord', B.word, 2);
      attribute(cast, 'aCell', B.cell, 2); attribute(cast, 'aInk', B.ink, 3); attribute(cast, 'aLit', B.lit, 2);
      gl.uniform2f(u.uR, view.w, view.h); gl.uniform1f(u.uD, view.dpr); gl.uniform1f(u.uT, clock); gl.uniform1f(u.uK, S.k);
      gl.uniform1f(u.uYaw, S.turn); gl.uniform1f(u.uEye, eye()); gl.uniform1f(u.uWordPx, wordPx); gl.uniform2fv(u.uWordAt, S.word);
      gl.uniform1f(u.uShow, show); gl.uniform1f(u.uHole, S.hole); gl.uniform1f(u.uGrid, GRID);
      gl.uniform2fv(u.uPtr, S.ptr); gl.uniform3fv(u.uTap, S.tap); gl.uniform4fv(u.uLogo, S.logo); gl.uniform4fv(u.uHall, hallLens());
      colours(u);
      gl.drawArrays(gl.POINTS, 0, COUNT);
    }

    // ---------------------------------------------------------------- loop, with a step down for slow phones
    let last = 0, slow = 0, seen = 0, before = null;
    function loop(now) {
      requestAnimationFrame(loop);
      if (document.hidden) { last = now; return; }
      const ms = now - last; last = now;
      if (before) before();
      draw(Math.min(ms, 50) / 1000);
      if (++seen > 40 && ms < 200) { slow = slow * .96 + ms * .04; if (slow > 30 && cap > 1) { cap = cap > 1.5 ? 1.5 : 1; slow = 16; seen = 0; resize(); } }
    }
    let lost = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; root.classList.add('no-gl'); });

    addEventListener('resize', () => { if (!lost) { resize(); refresh(); } });
    addEventListener('pointermove', e => { S.ptr = [e.clientX - view.w / 2, view.h / 2 - e.clientY]; }, { passive: true });
    addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') setTimeout(() => { S.ptr = [9999, 9999]; }, 500); }, { passive: true });
    document.addEventListener('pointerleave', () => { S.ptr = [9999, 9999]; });

    resize(); uploadHall(COUNT);
    return {
      S, still, gl: true, view, ready, word, face, seatOnScreen, buildHall: uploadHall, lit: setLit,
      tap(x, y) { S.tap = [x - view.w / 2, view.h / 2 - y, 0]; },
      refresh,
      start(fn) { before = fn; if (still) { refresh(); addEventListener('scroll', refresh, { passive: true }); } else { last = performance.now(); requestAnimationFrame(loop); } }
    };
  }
})();
