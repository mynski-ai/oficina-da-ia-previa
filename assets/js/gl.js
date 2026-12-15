// Oficina da IA · campo 3D em WebGL puro (sem bibliotecas)
// Um único conjunto de partículas muda de forma conforme a seção da página.

const VS = `
attribute vec3 aA; attribute vec3 aB; attribute float aR;
uniform mat4 uP, uV, uM; uniform float uMorph, uTime, uNoise, uWave, uSize, uDpr;
varying float vR; varying float vD;
vec3 swirl(vec3 p, float t){
  float n = sin(p.x*2.1+t*0.9+aR*6.0)*cos(p.y*1.7-t*0.7)+sin(p.z*2.6+t*1.1);
  return normalize(p+0.0001)*n*0.18;
}
void main(){
  float m = smoothstep(0.0,1.0,uMorph);
  vec3 p = mix(aA,aB,m);
  p += swirl(p,uTime)*uNoise;
  p.y += (sin(p.x*1.8+uTime*1.2)*0.22 + cos(p.z*2.2+uTime*0.9)*0.16)*uWave;
  vec4 mv = uV*uM*vec4(p,1.0);
  gl_Position = uP*mv;
  vD = clamp((-mv.z-3.0)/6.0,0.0,1.0);
  vR = aR;
  gl_PointSize = uSize*(0.6+aR*0.9)*uDpr*(6.0/-mv.z);
}`;
const FS = `
precision mediump float; varying float vR; varying float vD; uniform float uAlpha; uniform vec3 uAccent;
void main(){
  vec2 c = gl_PointCoord-0.5; float d = length(c);
  if(d>0.5) discard;
  float a = smoothstep(0.5,0.0,d);
  vec3 ice = vec3(0.86,0.9,1.0);
  vec3 col = mix(uAccent, ice, smoothstep(0.55,1.0,vR));
  float alpha = a*uAlpha*(1.0-vD*0.65);
  gl_FragColor = vec4(col*alpha, alpha);
}`;

function shapes(N) {
  const out = [];
  const rnd = Math.random;
  // 0 esfera turbulenta
  const s0 = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    const R = 1.45 + (rnd() - 0.5) * 0.12;
    s0.set([Math.cos(th) * r * R, y * R, Math.sin(th) * r * R], i * 3);
  }
  out.push(s0);
  // 1 paisagem de dados (grade)
  const s1 = new Float32Array(N * 3), cols = Math.round(Math.sqrt(N * 1.6)), rows = Math.ceil(N / cols);
  for (let i = 0; i < N; i++) {
    const cx = i % cols, cz = Math.floor(i / cols);
    s1.set([(cx / (cols - 1) - 0.5) * 7.5, -0.6, (cz / (rows - 1) - 0.5) * 4.6], i * 3);
  }
  out.push(s1);
  // 2 dupla hélice
  const s2 = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const t = rnd(), a = t * Math.PI * 10, y = (t - 0.5) * 4.4, kind = rnd();
    let x, z;
    if (kind < 0.4) { x = Math.cos(a) * 0.95; z = Math.sin(a) * 0.95; }
    else if (kind < 0.8) { x = Math.cos(a + Math.PI) * 0.95; z = Math.sin(a + Math.PI) * 0.95; }
    else { const k = rnd() * 2 - 1; x = Math.cos(a) * 0.95 * k; z = Math.sin(a) * 0.95 * k; }
    s2.set([x + (rnd() - 0.5) * 0.06, y, z + (rnd() - 0.5) * 0.06], i * 3);
  }
  out.push(s2);
  // 3 nó toroidal (2,3)
  const s3 = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const t = rnd() * Math.PI * 2, p = 2, q = 3, r = 1.0 + 0.42 * Math.cos(q * t);
    const cx = r * Math.cos(p * t), cy = r * Math.sin(p * t), cz = 0.42 * Math.sin(q * t);
    const u = rnd() * Math.PI * 2, tube = 0.16 * Math.sqrt(rnd());
    s3.set([cx + Math.cos(u) * tube, cy + Math.sin(u) * tube, cz + (rnd() - 0.5) * tube * 2], i * 3);
  }
  out.push(s3);
  // 4 o "O" modular da marca (kit v3), desenhado em partículas
  const s4 = new Float32Array(N * 3);
  const O_PATH = 'M104 9V23H101V32H94C85 32 82 38 82 46V60C82 70 87 75 96 75H104V85H100V97H89C71 97 60 86 60 68V39C60 20 71 9 90 9Z M109 9H122C141 9 152 20 152 39V67C152 87 141 97 123 97H105V88H109V75H117C125 75 130 69 130 60V46C130 36 125 32 117 32H106V26H109Z';
  let hit = null;
  try {
    const cv = document.createElement('canvas'); cv.width = cv.height = 220;
    const cx = cv.getContext('2d'); cx.translate(110, 110); cx.scale(2, 2); cx.translate(-106, -53);
    cx.fill(new Path2D(O_PATH), 'evenodd');
    const d = cx.getImageData(0, 0, 220, 220).data;
    hit = (u, v) => d[((Math.floor(v) * 220 + Math.floor(u)) * 4) + 3] > 128;
  } catch (e) { hit = null; }
  for (let i = 0; i < N; i++) {
    let x, y;
    if (hit) {
      let u, v, n = 0;
      do { u = 14 + rnd() * 192; v = 14 + rnd() * 192; n++; } while (!hit(u, v) && n < 60);
      x = ((u - 110) / 92) * 1.55; y = -((v - 110) / 92) * 1.55;
    } else {
      const a = rnd() * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      const k = 1 / Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(sn), 4), 0.25), w = 1.1 + rnd() * 0.42;
      x = c * k * w; y = sn * k * w;
    }
    s4.set([x, y, (rnd() - 0.5) * 0.22], i * 3);
  }
  out.push(s4);
  return out;
}

// --- matrizes (coluna-major) ---
const persp = (f, a, n, fa) => { const t = 1 / Math.tan(f / 2); return [t / a,0,0,0, 0,t,0,0, 0,0,(fa+n)/(n-fa),-1, 0,0,(2*fa*n)/(n-fa),0]; };
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c*4+r] += a[k*4+r] * b[c*4+k]; return o; };
const trans = (x, y, z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1];
const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; };
const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; };
const scl = (k) => [k,0,0,0, 0,k,0,0, 0,0,k,0, 0,0,0,1];

export function startField(canvas, opts = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);

  const small = window.innerWidth < 760;
  const N = small ? 7000 : 16000;
  const bufs = shapes(N).map((arr) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b; });
  const rb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, rb);
  gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: N }, () => Math.random()), gl.STATIC_DRAW);
  const L = (n) => gl.getAttribLocation(pr, n), U = (n) => gl.getUniformLocation(pr, n);
  const aA = L('aA'), aB = L('aB'), aR = L('aR');
  gl.enableVertexAttribArray(aA); gl.enableVertexAttribArray(aB); gl.enableVertexAttribArray(aR);
  gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.vertexAttribPointer(aR, 1, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['uP','uV','uM','uMorph','uTime','uNoise','uWave','uSize','uDpr','uAlpha','uAccent'].map((n) => [n, U(n)]));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  // Parâmetros por forma: ruído, onda, inclinação, deslocamento x (desktop), escala
  const P = [
    { noise: 1.0, wave: 0, tilt: 0.15, x: 1.75, s: 1.0, spin: 1 },
    { noise: 0.15, wave: 1, tilt: 0.55, x: 0, s: 1.0, spin: 0.4 },
    { noise: 0.25, wave: 0, tilt: 0.05, x: 2.1, s: 0.95, spin: 1 },
    { noise: 0.25, wave: 0, tilt: 0.35, x: 2.0, s: 0.95, spin: 1 },
    { noise: 0.06, wave: 0, tilt: 0.05, x: 1.9, s: 0.9, spin: 0 },
  ];
  const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((v) => Math.min(1, v * 1.15 + 0.05)); };
  const keys = (opts.keys || []).map((k) => ({ el: document.querySelector(k.sel), s: k.shape, c: k.color ? hex(k.color) : null })).filter((k) => k.el);
  if (!keys.length) keys.push({ el: document.body, s: 0 });

  let accent = [0.66, 0.38, 1.0];
  let W = 0, H = 0, dpr = 1, t = 0, last = 0, raf = 0, running = false;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const cur = { a: keys[0].s, b: keys[0].s, m: 0, ca: keys[0].c, cb: keys[0].c };

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  function tops() { return keys.map((k) => k.el.getBoundingClientRect().top + window.scrollY); }
  let T = [];
  function scrollState() {
    const y = window.scrollY + H * 0.5;
    let i = 0;
    while (i < T.length - 1 && y >= T[i + 1]) i++;
    if (i >= T.length - 1) { cur.a = cur.b = keys[keys.length - 1].s; cur.ca = cur.cb = keys[keys.length - 1].c; cur.m = 0; return; }
    const span = T[i + 1] - T[i], p = Math.min(1, Math.max(0, (y - T[i]) / span));
    const m = Math.min(1, Math.max(0, (p - 0.55) / 0.45));
    cur.a = keys[i].s; cur.b = keys[i + 1].s; cur.ca = keys[i].c; cur.cb = keys[i + 1].c; cur.m = m;
  }
  const lerp = (a, b, k) => a + (b - a) * k;

  let intro = 0;
  function frame(dt) {
    t += dt; intro = Math.min(1, intro + dt / 2.8);
    const st = (cur.m === 0 && intro < 1 && cur.a !== 0) ? { a: 0, b: cur.a, m: intro } : cur;
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    const A = P[st.a], B = P[st.b], m = st.m * st.m * (3 - 2 * st.m);
    const narrow = W < 1040;
    const ox = narrow ? 0 : lerp(A.x, B.x, m), sc = lerp(A.s, B.s, m) * (narrow ? (W < 760 ? 0.52 : 0.78) : 1);
    const tilt = lerp(A.tilt, B.tilt, m);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufs[st.a]); gl.vertexAttribPointer(aA, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufs[st.b]); gl.vertexAttribPointer(aB, 3, gl.FLOAT, false, 0, 0);
    const Pm = persp(0.72, W / H, 0.1, 50);
    const hero = Math.max(0, 1 - window.scrollY / (H * 0.8));
    const V = trans(0, narrow ? lerp(0.4, W < 760 ? 1.3 : 0.4, hero) : 0, -6.4);
    const M = mul(trans(ox, 0, 0), mul(rotX(tilt + mouse.y * 0.4 + Math.sin(t * 0.3) * 0.08), mul(rotY(lerp(A.spin, B.spin, m) * t * 0.24 + (1 - lerp(A.spin, B.spin, m)) * Math.sin(t * 0.5) * 0.6 + mouse.x * 0.8), scl(sc * (1 + Math.sin(t * 0.8) * 0.035)))));
    gl.uniformMatrix4fv(u.uP, false, Pm); gl.uniformMatrix4fv(u.uV, false, V); gl.uniformMatrix4fv(u.uM, false, M);
    const ca = cur.ca || accent, cb = cur.cb || accent;
    gl.uniform3fv(u.uAccent, [0, 1, 2].map((j) => lerp(ca[j], cb[j], cur.m * cur.m * (3 - 2 * cur.m)))); gl.uniform1f(u.uMorph, st.m); gl.uniform1f(u.uTime, t);
    gl.uniform1f(u.uNoise, lerp(A.noise, B.noise, m)); gl.uniform1f(u.uWave, lerp(A.wave, B.wave, m));
    gl.uniform1f(u.uSize, small ? 3.0 : 3.0); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uAlpha, (narrow ? (W < 760 ? 0.3 + 0.62 * hero : 0.55 * (0.45 + 0.55 * hero)) : 0.8 * (0.45 + 0.55 * hero)));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, N);
  }
  function loop(now) { const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; frame(dt); raf = requestAnimationFrame(loop); }

  size(); T = tops(); scrollState(); frame(0);
  window.addEventListener('resize', () => { size(); T = tops(); scrollState(); if (!running) frame(0); });
  window.addEventListener('load', () => { T = tops(); });
  window.addEventListener('scroll', () => { scrollState(); if (!running) frame(0); }, { passive: true });
  window.addEventListener('pointermove', (e) => { mouse.tx = (e.clientX / W - 0.5) * 2; mouse.ty = (e.clientY / H - 0.5) * 2; }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else if (running) { last = performance.now(); raf = requestAnimationFrame(loop); } });

  return {
    play() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); },
    pause() { running = false; intro = 1; cancelAnimationFrame(raf); frame(0); },
    refresh() { T = tops(); scrollState(); },
    setAccent(h) { accent = hex(h); if (!running) frame(0); },
  };
}
