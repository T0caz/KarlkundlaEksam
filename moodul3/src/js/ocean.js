// The living ocean: tens of thousands of plankton dots drifting in three currents (WebGL).
//  - each current is a cubic Bézier band whose control points sway slowly (periods of 24–52 s)
//  - dots flow along their current, breathe across it and twinkle; near dots are larger (depth)
//  - the pointer is a diver's lamp: dots brighten and part around it, the field leans with it
//  - a click sends a sonar ping: a ring that travels through the field and lights the dots orange
//  - scrolling down is diving: the field drifts up and thins out, the colour turns deeper plum
// Drawn on the GPU in one draw call. Paused when the tab is hidden; reduced motion = one still frame.

const VERT = `
attribute float a_band; attribute float a_t; attribute float a_off; attribute float a_z; attribute float a_seed; attribute float a_kind;
uniform vec2 u_c[12];
uniform float u_time; uniform vec2 u_res; uniform vec2 u_ptr; uniform float u_ptrOn; uniform float u_scroll; uniform float u_dpr;
uniform vec3 u_ping[4];
varying vec3 v_col; varying float v_a;
vec2 bez(vec2 a, vec2 b, vec2 c, vec2 d, float t) { float u = 1.0 - t; return u*u*u*a + 3.0*u*u*t*b + 3.0*u*t*t*c + t*t*t*d; }
vec2 dbez(vec2 a, vec2 b, vec2 c, vec2 d, float t) { float u = 1.0 - t; return 3.0*u*u*(b-a) + 6.0*u*t*(c-b) + 3.0*t*t*(d-c); }
void main() {
  vec2 a; vec2 b; vec2 c; vec2 d; float width;
  if (a_band < 0.5) { a = u_c[0]; b = u_c[1]; c = u_c[2]; d = u_c[3]; width = 0.075; }
  else if (a_band < 1.5) { a = u_c[4]; b = u_c[5]; c = u_c[6]; d = u_c[7]; width = 0.05; }
  else { a = u_c[8]; b = u_c[9]; c = u_c[10]; d = u_c[11]; width = 0.095; }
  vec2 asp = vec2(u_res.x / u_res.y, 1.0);
  float t = fract(a_t + u_time * (0.004 + a_seed * 0.009));
  vec2 p = bez(a, b, c, d, t);
  vec2 tg = normalize(dbez(a, b, c, d, t) * asp + 1e-5);
  vec2 n = vec2(-tg.y, tg.x) / asp;
  float breathe = 1.0 + 0.35 * sin(t * 14.0 + u_time * 0.4 + a_seed * 6.2831);
  p += n * a_off * width * breathe;
  p.y = mod(p.y - u_scroll * (0.25 + a_z * 0.45) + 0.25, 1.5) - 0.25;
  p += (u_ptr - 0.5) * (a_z - 0.4) * 0.035 * u_ptrOn;
  vec2 dv = (p - u_ptr) * asp;
  float dist = length(dv);
  float lamp = u_ptrOn * smoothstep(0.24, 0.0, dist);
  p += normalize(dv + 1e-5) / asp * lamp * 0.028;
  float wave = 0.0;
  for (int i = 0; i < 4; i++) {
    float age = u_time - u_ping[i].z;
    if (age > 0.0 && age < 4.0) {
      vec2 dp = (p - u_ping[i].xy) * asp;
      float r = length(dp);
      float w = exp(-pow((r - age * 0.42) * 20.0, 2.0)) * (1.0 - age / 4.0);
      wave += w;
      p += normalize(dp + 1e-5) / asp * w * 0.012;
    }
  }
  float vis = step(a_seed, 1.0 - u_scroll * 0.5);
  vec3 bone = vec3(0.93, 0.90, 0.87);
  vec3 plum = vec3(0.69, 0.52, 0.82);
  vec3 sig = vec3(1.0, 0.42, 0.24);
  vec3 col = a_kind < 0.5 ? bone : (a_kind < 1.5 ? plum : sig);
  col = mix(col, plum * 0.85, u_scroll * 0.4 * (1.0 - step(1.5, a_kind)));
  col = mix(col, sig, clamp(wave * 0.9, 0.0, 1.0));
  float tw = 0.6 + 0.4 * sin(u_time * (0.5 + a_seed * 1.4) + a_seed * 40.0);
  v_a = vis * (0.34 + a_z * 0.85) * tw * (1.0 + lamp * 1.6 + wave * 2.4);
  v_col = col;
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
  gl_PointSize = (1.1 + a_z * 2.3) * u_dpr * (1.0 + lamp * 0.8 + wave * 1.3);
}`;

const FRAG = `
precision mediump float;
varying vec3 v_col; varying float v_a;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float m = smoothstep(0.5, 0.12, d);
  gl_FragColor = vec4(v_col * v_a * m, 1.0);
}`;

// three currents: base control points (unit space) + sway amplitude and period per point
const BANDS = [
  [[-0.12, 0.22], [0.3, 0.98], [0.66, -0.22], [1.12, 0.58]],
  [[-0.12, 0.72], [0.36, 0.04], [0.7, 1.06], [1.12, 0.34]],
  [[-0.12, 0.96], [0.42, 0.52], [0.6, 0.88], [1.12, 0.12]],
];

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

export function initOcean(canvas) {
  if (!canvas) return null;
  let gl;
  try { gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); } catch { gl = null; }
  if (!gl) return null; // CSS fallback image stays
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prog = gl.createProgram();
  try {
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { console.warn('Ocean background disabled:', e.message); return null; }
  gl.useProgram(prog);

  // ---- points ----
  const area = (window.innerWidth * window.innerHeight) / (1920 * 1080);
  const N = Math.round(Math.min(1.15, Math.max(0.32, area)) * 44000);
  const data = new Float32Array(N * 6);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < N; i++) {
    const r = rnd();
    const band = r < 0.3 ? 0 : r < 0.76 ? 1 : 2;
    const g = (rnd() + rnd() + rnd() - 1.5) / 1.5;
    const k = rnd();
    data.set([band, rnd(), g * (rnd() < 0.06 ? 2.2 : 1), rnd() ** 1.6, rnd(), k < 0.5 ? 0 : k < 0.965 ? 1 : 2], i * 6);
  }
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  ['a_band', 'a_t', 'a_off', 'a_z', 'a_seed', 'a_kind'].forEach((name, i) => {
    const loc = gl.getAttribLocation(prog, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 1, gl.FLOAT, false, 24, i * 4);
  });
  const U = Object.fromEntries(['u_c', 'u_time', 'u_res', 'u_ptr', 'u_ptrOn', 'u_scroll', 'u_dpr', 'u_ping'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(11 / 255, 8 / 255, 18 / 255, 1);

  // ---- state ----
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const ptr = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, on: 0, ton: 0 };
  const pings = new Float32Array(12).fill(-99);
  let pingIdx = 0;
  let scroll = 0;
  let lastAuto = 0;
  const start = performance.now();
  const now = () => (performance.now() - start) / 1000;
  const ctrl = new Float32Array(24);

  function resize() {
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  function ping(x, y) {
    pings.set([x, y, now()], pingIdx * 3);
    pingIdx = (pingIdx + 1) % 4;
  }
  function frame(t) {
    BANDS.forEach((band, b) => band.forEach(([x, y], k) => {
      const T = 24 + ((b * 4 + k) * 7) % 28;
      const amp = k === 0 || k === 3 ? 0.03 : 0.12;
      ctrl[(b * 4 + k) * 2] = x + Math.sin((t / T) * 6.2831 + b * 1.7 + k) * amp * 0.6;
      ctrl[(b * 4 + k) * 2 + 1] = y + Math.cos((t / T) * 6.2831 * 0.8 + b + k * 2.1) * amp;
    }));
    ptr.x += (ptr.tx - ptr.x) * 0.07;
    ptr.y += (ptr.ty - ptr.y) * 0.07;
    ptr.on += (ptr.ton - ptr.on) * 0.05;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    scroll += ((max > 0 ? window.scrollY / max : 0) - scroll) * 0.08;
    if (!reduce && t - lastAuto > 7) { lastAuto = t; ping(0.78 + Math.sin(t) * 0.05, 0.62 + Math.cos(t) * 0.05); }
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2fv(U.u_c, ctrl);
    gl.uniform1f(U.u_time, t);
    gl.uniform2f(U.u_res, canvas.width, canvas.height);
    gl.uniform2f(U.u_ptr, ptr.x, ptr.y);
    gl.uniform1f(U.u_ptrOn, ptr.on);
    gl.uniform1f(U.u_scroll, scroll);
    gl.uniform1f(U.u_dpr, dpr);
    gl.uniform3fv(U.u_ping, pings);
    gl.drawArrays(gl.POINTS, 0, N);
  }

  let raf = 0;
  const loop = () => { frame(now()); raf = requestAnimationFrame(loop); };
  const interactive = (el) => el.closest('a, button, input, select, textarea, label, summary, [role="button"], [data-slider-track]');
  window.addEventListener('resize', () => { resize(); if (reduce) frame(20); });
  window.addEventListener('pointermove', (e) => { ptr.tx = e.clientX / window.innerWidth; ptr.ty = e.clientY / window.innerHeight; ptr.ton = 1; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { ptr.ton = 0; });
  window.addEventListener('pointerdown', (e) => { if (!interactive(e.target)) ping(e.clientX / window.innerWidth, e.clientY / window.innerHeight); });
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden && !reduce) raf = requestAnimationFrame(loop);
  });
  if (reduce) window.addEventListener('scroll', () => requestAnimationFrame(() => frame(20)), { passive: true });

  resize();
  canvas.classList.add('is-live');
  if (reduce) frame(20); else raf = requestAnimationFrame(loop);
  return { ping };
}
