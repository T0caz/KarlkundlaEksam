// Nautilus v2 — image generator (module 2).
// Every picture is a 3D point-cloud "scan": wrecks, seabed, the station and the mascot are built
// as 3D point sets in code, projected through a camera and rendered with additive dots, depth fog
// and bloom — like the LiDAR / photogrammetry scans the brand is about (wreck mapping).
// Output: moodul2/originaalid (PNG), moodul2/veeb (WebP + AVIF), moodul3/public/img
// Run: node generate-images.mjs            (one image: node generate-images.mjs scan-silver-lion)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import opentype from 'opentype.js';
import { palette as P, rng } from './brand.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const OUT_ORIG = path.join(root, 'moodul2', 'originaalid');
const OUT_WEB = path.join(root, 'moodul2', 'veeb');
const OUT_SITE = path.join(root, 'moodul3', 'public', 'img');

// ---------- small math helpers ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const COL = {
  bone: hex(P.text.primary), lilac: hex(P.plum[200]), plum: hex(P.plum[400]), plumMid: hex(P.plum[500]),
  deep: hex(P.plum[800]), ink: hex(P.abyss[900]), signal: hex(P.glow[400]), signalHi: hex(P.glow[300]),
};

function makeNoise(seed) {
  const R = rng(seed);
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const grad = (h, x, y) => { switch (h & 7) { case 0: return x + y; case 1: return -x + y; case 2: return x - y; case 3: return -x - y; case 4: return x; case 5: return -x; case 6: return y; default: return -y; } };
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const noise = (x, y) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    x -= Math.floor(x); y -= Math.floor(y);
    const u = fade(x), v = fade(y), a = perm[X] + Y, b = perm[X + 1] + Y;
    return lerp(lerp(grad(perm[a], x, y), grad(perm[b], x - 1, y), u), lerp(grad(perm[a + 1], x, y - 1), grad(perm[b + 1], x - 1, y - 1), u), v);
  };
  const fbm = (x, y, oct = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f); f *= 2; a *= 0.5; } return s; };
  return { noise, fbm };
}

// ---------- point cloud ----------
class Cloud {
  constructor(seed) { this.R = rng(seed); this.p = []; this.count = 0; }
  add(x, y, z, c, i = 1) { this.p.push(x, y, z, c[0], c[1], c[2], i); this.count++; }
  line(a, b, n, c, i = 1, jit = 0) {
    for (let k = 0; k < n; k++) {
      const t = this.R();
      this.add(lerp(a[0], b[0], t) + (this.R() - 0.5) * jit, lerp(a[1], b[1], t) + (this.R() - 0.5) * jit, lerp(a[2], b[2], t) + (this.R() - 0.5) * jit, c, i);
    }
  }
  cylinder(x, z, y0, h, r, n, c, i = 1, lean = 0) {
    for (let k = 0; k < n; k++) {
      const t = this.R(), a = this.R() * Math.PI * 2;
      this.add(x + Math.cos(a) * r + lean * t * h, y0 + t * h, z + Math.sin(a) * r, c, i);
    }
  }
  box(x0, x1, y0, y1, z0, z1, n, c, i = 1) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const areas = [dy * dz, dy * dz, dx * dz, dx * dz, dx * dy, dx * dy];
    const tot = areas.reduce((a, b) => a + b, 0);
    for (let k = 0; k < n; k++) {
      let r = this.R() * tot, f = 0;
      while (f < 5 && r > areas[f]) { r -= areas[f]; f++; }
      const u = this.R(), v = this.R();
      const pts = [[x0, y0 + u * dy, z0 + v * dz], [x1, y0 + u * dy, z0 + v * dz], [x0 + u * dx, y0, z0 + v * dz], [x0 + u * dx, y1, z0 + v * dz], [x0 + u * dx, y0 + v * dy, z0], [x0 + u * dx, y0 + v * dy, z1]][f];
      this.add(pts[0], pts[1], pts[2], c, i);
    }
  }
  sphere(cx, cy, cz, r, n, c, i = 1, hemi = false) {
    for (let k = 0; k < n; k++) {
      const u = this.R() * 2 - 1, a = this.R() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      const y = hemi ? Math.abs(u) : u;
      this.add(cx + s * Math.cos(a) * r, cy + y * r, cz + s * Math.sin(a) * r, c, i);
    }
  }
}
// rotation: roll around x, pitch around z, yaw around y, then move
function transform({ x = 0, y = 0, z = 0, yaw = 0, roll = 0, pitch = 0 }) {
  const [cy, sy, cr, sr, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(roll), Math.sin(roll), Math.cos(pitch), Math.sin(pitch)];
  return (px, py, pz) => {
    let X = px, Y = py * cr - pz * sr, Z = py * sr + pz * cr;
    [X, Y] = [X * cp - Y * sp, X * sp + Y * cp];
    [X, Z] = [X * cy + Z * sy, -X * sy + Z * cy];
    return [X + x, Y + y, Z + z];
  };
}
// a "part" is built in local space, then placed into the scene and buried in sediment
function place(scene, part, pose, bury) {
  const T = transform(pose);
  const p = part.p;
  for (let k = 0; k < p.length; k += 7) {
    const [x, y, z] = T(p[k], p[k + 1], p[k + 2]);
    if (bury && y < bury(x, z) - 0.05) continue;
    scene.add(x, y, z, [p[k + 3], p[k + 4], p[k + 5]], p[k + 6]);
  }
}

// ---------- geometry builders ----------
function seabed(scene, { cx = 0, cz = 0, w = 120, d = 90, density = 30, amp = 3, seed = 1, scour = null, color = 'plum' }) {
  const N = makeNoise(seed);
  const height = (x, z) => {
    let h = amp * N.fbm(x * 0.03, z * 0.03, 4) + 0.4 * N.noise(x * 0.4, z * 0.4);
    if (scour) {
      const dx = x - scour.x, dz = z - scour.z;
      const a = dx * Math.cos(scour.yaw) - dz * Math.sin(scour.yaw);
      const b = dx * Math.sin(scour.yaw) + dz * Math.cos(scour.yaw);
      const e = (a / (scour.len * 0.62)) ** 2 + (b / (scour.beam * 1.6)) ** 2;
      if (e < 1.6) h -= 0.9 * Math.exp(-((e - 1) ** 2) * 3) - 0.6 * Math.max(0, 1 - e);
    }
    return h;
  };
  const n = Math.round(w * d * density);
  const base = color === 'plum' ? [COL.deep, COL.plum] : [COL.deep, COL.lilac];
  for (let k = 0; k < n; k++) {
    const x = cx + (scene.R() - 0.5) * w, z = cz + (scene.R() - 0.5) * d;
    const y = height(x, z);
    const t = clamp((y + amp) / (amp * 2.2), 0, 1);
    scene.add(x, y, z, mix(base[0], base[1], t), 0.35 + t * 0.35);
  }
  return height;
}

function sailingShip({ len = 34, beam = 8.5, depth = 5.5, intact = false, seed = 3 }) {
  const c = new Cloud(seed);
  const R = c.R;
  const W = (u) => (beam / 2) * Math.max(0.02, 1 - Math.abs(u) ** 2.4) * (u > 0 ? 1 - 0.3 * u * u : 1);
  const D = (u) => depth * (1 - 0.55 * Math.abs(u) ** 3);
  const deckY = (u) => 0.035 * len * u * u + (u < -0.72 ? 2.4 : 0) + (u > 0.82 ? 0.9 : 0);
  const area = len * (beam + depth) * 2;
  for (let k = 0; k < area * 210; k++) {
    const u = R() * 2 - 1, th = (R() * Math.PI) / 2, side = R() < 0.5 ? -1 : 1;
    if (!intact && side > 0 && u > 0.08 && u < 0.34 && th > 0.55 && th < 1.35) continue; // hole in the hull
    const x = (u * len) / 2, z = side * W(u) * Math.sin(th), y = -D(u) * Math.cos(th) + deckY(u) * Math.sin(th);
    const plank = Math.abs(Math.sin(th * 9)) < 0.18 ? 1.35 : 1; // strakes
    c.add(x, y, z, mix(COL.lilac, COL.bone, R() * 0.6), 0.55 * plank);
  }
  c.box(-len / 2, -len * 0.36, 0, 3.2, -beam * 0.36, beam * 0.36, 6000, COL.lilac, 0.5); // stern castle
  for (let k = 0; k < len * beam * 30; k++) { const u = R() * 1.8 - 0.9; c.add((u * len) / 2, deckY(u), (R() * 2 - 1) * W(u) * 0.95, COL.lilac, 0.35); }
  if (!intact) {
    for (let r = 0; r < 6; r++) { const u = 0.1 + r * 0.045; const x = (u * len) / 2; for (let k = 0; k < 260; k++) { const th = 0.55 + R() * 0.8; c.add(x, -D(u) * Math.cos(th), W(u) * Math.sin(th) * 0.97, COL.bone, 0.9); } }
  }
  const masts = intact ? [[-0.42, 22, 0], [0.02, 27, 0], [0.42, 23, 0]] : [[-0.42, 14, -0.06], [0.02, 9, 0], [0.45, 6, 0.25]];
  for (const [u, h, lean] of masts) {
    const x = (u * len) / 2;
    c.cylinder(x, 0, deckY(u), h, 0.28, h * 90, COL.bone, 0.75, lean);
    if (intact) for (let y = h * 0.45; y < h; y += h * 0.22) c.line([x, deckY(u) + y, -6 + y * 0.12], [x, deckY(u) + y, 6 - y * 0.12], 400, COL.bone, 0.6);
    c.line([x + lean * h, deckY(u) + h, 0], [len / 2 + 2, 2, 0], 300, COL.lilac, 0.28, 0.05);
    c.line([x + lean * h, deckY(u) + h, 0], [x - 3, 0.5, W(u)], 200, COL.lilac, 0.22, 0.05);
    c.line([x + lean * h, deckY(u) + h, 0], [x - 3, 0.5, -W(u)], 200, COL.lilac, 0.22, 0.05);
  }
  c.line([len / 2 - 1, 1.2, 0], [len / 2 + 9, 5.2, 0], 900, COL.bone, 0.7, 0.18); // bowsprit
  if (!intact) c.line([6, -3, beam + 3], [18, -3.6, beam + 6], 1200, COL.bone, 0.6, 0.35); // fallen mast
  return c;
}

function steamer({ len = 52, beam = 8, depth = 6, cranes = false, seed = 5 }) {
  const c = new Cloud(seed);
  const R = c.R;
  const W = (u) => (beam / 2) * (u > 0.62 ? Math.max(0.03, 1 - ((u - 0.62) / 0.38) ** 2 * 0.97) : u < -0.82 ? 1 - ((-u - 0.82) / 0.18) ** 2 * 0.5 : 1);
  for (let k = 0; k < len * (beam + depth) * 2 * 200; k++) {
    const u = R() * 2 - 1, th = (R() * Math.PI) / 2, side = R() < 0.5 ? -1 : 1;
    const x = (u * len) / 2, z = side * W(u) * Math.min(1, 1.5 * Math.sin(th)), y = -depth * Math.cos(th) * (1 - 0.15 * Math.abs(u));
    if (Math.abs(y + 1.6) < 0.25 && Math.abs(((x + 100) % 2.2) - 1.1) < 0.25) continue; // portholes
    c.add(x, y, z, mix(COL.lilac, COL.bone, R() * 0.5), Math.abs(y + 1.6) < 0.45 ? 0.85 : 0.52);
  }
  for (let k = 0; k < len * beam * 26; k++) { const u = R() * 1.9 - 0.95; c.add((u * len) / 2, 0.02 * len * u, (R() * 2 - 1) * W(u) * 0.95, COL.lilac, 0.32); }
  c.box(len * 0.08, len * 0.26, 0, 4.2, -beam * 0.36, beam * 0.36, 9000, COL.bone, 0.55); // bridge
  c.box(-len * 0.34, -len * 0.16, 0, 2.6, -beam * 0.3, beam * 0.3, 6000, COL.lilac, 0.5);
  c.cylinder(-len * 0.04, 0, 0, 7.5, 1.3, 9000, COL.bone, 0.62, -0.12); // funnel
  c.cylinder(len * 0.36, 0, 0, 12, 0.18, 1100, COL.bone, 0.7);
  c.cylinder(-len * 0.4, 0, 0, 10, 0.18, 900, COL.bone, 0.7);
  c.line([len * 0.36, 12, 0], [-len * 0.4, 10, 0], 700, COL.lilac, 0.35, 0.04);
  if (cranes) for (const x of [-len * 0.25, len * 0.33]) { c.line([x - 2, 0, 0], [x, 8, 0], 700, COL.bone, 0.65, 0.12); c.line([x + 2, 0, 0], [x, 8, 0], 700, COL.bone, 0.65, 0.12); c.line([x, 8, 0], [x + 6, 3, 2], 600, COL.bone, 0.55, 0.1); }
  return c;
}

function bathyscaphe(seed = 7) {
  const c = new Cloud(seed);
  const R = c.R;
  for (let k = 0; k < 38000; k++) {
    const u = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    c.add(u * 8, 2.2 * s * Math.cos(a) + 3.2, 2.2 * s * Math.sin(a), mix(COL.lilac, COL.bone, R() * 0.5), 0.55);
  }
  c.box(-1.4, 1.4, 5.2, 6.6, -0.8, 0.8, 3000, COL.bone, 0.6);
  c.sphere(0, -0.4, 0, 1.4, 9000, COL.bone, 0.7);
  c.sphere(1.32, -0.3, 0.2, 0.3, 500, COL.signal, 1.6);
  return c;
}

function chimney(scene, x, z, y0, h, r0, seed) {
  const N = makeNoise(seed);
  const R = scene.R;
  for (let k = 0; k < h * r0 * 2600; k++) {
    const t = R(), a = R() * Math.PI * 2;
    const r = r0 * (1 - 0.55 * t) * (1 + 0.25 * N.noise(a * 2, t * 6));
    scene.add(x + Math.cos(a) * r + N.noise(t * 3, 0) * 0.8, y0 + t * h, z + Math.sin(a) * r, mix(COL.deep, COL.lilac, 0.3 + t * 0.5), t > 0.97 ? 0.8 : 0.45);
  }
  for (let k = 0; k < 26000; k++) {
    const t = R() ** 0.7, a = R() * Math.PI * 2, rad = (0.5 + t * 7) * Math.sqrt(R());
    scene.add(x + Math.cos(a) * rad + t * 6 + N.noise(t * 4, 1) * 3, y0 + h + t * 26, z + Math.sin(a) * rad, mix(COL.lilac, COL.bone, R() * 0.4), 0.09 * (1 - t));
  }
  scene.sphere(x, y0 + h, z, r0 * 0.4, 900, COL.signal, 1.1);
}

function tubeworms(scene, cx, cz, n, height, spread) {
  const R = scene.R;
  for (let k = 0; k < n; k++) {
    const x = cx + (R() + R() - 1) * spread, z = cz + (R() + R() - 1) * spread, h = height(x, z);
    const L = 0.4 + R() * 1.4, bx = (R() - 0.5) * 0.5, bz = (R() - 0.5) * 0.5;
    for (let s = 0; s < 70; s++) { const t = R(); scene.add(x + bx * t * t, h + t * L, z + bz * t * t, COL.bone, 0.7); }
    scene.sphere(x + bx, h + L + 0.06, z + bz, 0.09, 60, COL.signal, 1.4);
  }
}

function amphora(c, x, y, z, yaw, tilt, s) {
  const R = c.R;
  const T = transform({ x, y, z, yaw, roll: tilt });
  for (let k = 0; k < 2200; k++) {
    const t = R(), a = R() * Math.PI * 2;
    const r = s * (t < 0.08 ? 0.05 + t * 1.2 : t > 0.82 ? 0.1 + (t > 0.95 ? 0.03 : 0) : 0.07 + 0.26 * Math.sin(Math.PI * ((t - 0.08) / 0.74) ** 0.85));
    const [X, Y, Z] = T(Math.cos(a) * r, (t - 0.5) * 1.1 * s, Math.sin(a) * r);
    c.add(X, Y, Z, mix(COL.lilac, COL.bone, R() * 0.6), 0.6);
  }
  for (const side of [-1, 1]) for (let k = 0; k < 140; k++) { const a = R() * Math.PI; const [X, Y, Z] = T(side * (0.1 + 0.12 * Math.sin(a)) * s, (0.32 + 0.14 * Math.cos(a)) * s, 0); c.add(X, Y, Z, COL.bone, 0.8); }
}

function station(scene, x, z, y, s = 1) {
  const R = scene.R;
  scene.sphere(x, y, z, 7 * s, 30000, COL.lilac, 0.5, true);
  for (let w = 0; w < 14; w++) { const a = (w / 14) * Math.PI * 2; scene.sphere(x + Math.cos(a) * 6.3 * s, y + 2.3 * s, z + Math.sin(a) * 6.3 * s, 0.35 * s, 140, w % 3 ? COL.bone : COL.signal, 2.2); }
  for (const [dx, dz, len] of [[10, 0, 12], [-9, 6, 9]]) {
    for (let k = 0; k < 9000; k++) { const t = R(), a = R() * Math.PI * 2; scene.add(x + dx * s + (t - 0.5) * len * s, y + 1.6 * s + Math.sin(a) * 1.6 * s, z + dz * s + Math.cos(a) * 1.6 * s, COL.lilac, 0.45); }
  }
  scene.cylinder(x, z, y + 6.5 * s, 9 * s, 0.9 * s, 5000, COL.bone, 0.55);
  scene.sphere(x, y + 16.2 * s, z, 0.5 * s, 600, COL.signal, 3);
}

function jellyfish(scene, { x = 0, y = 0, z = 0, s = 1, pulse = 0, sway = 0 }) {
  const R = scene.R;
  const squash = 1 - pulse * 0.18, widen = 1 + pulse * 0.1;
  for (let k = 0; k < 90000; k++) { // bell
    const th = Math.acos(1 - R() * 1.05), a = R() * Math.PI * 2;
    const rim = th > 1.0 ? 1 + 0.07 * Math.sin(a * 8) : 1;
    const r = s * widen * rim;
    const rimGlow = 0.35 + 0.65 * (th / 1.57) ** 2;
    scene.add(x + Math.sin(th) * Math.cos(a) * r, y + Math.cos(th) * 0.78 * s * squash, z + Math.sin(th) * Math.sin(a) * r, mix(COL.plum, COL.bone, rimGlow * 0.7), 0.35 + rimGlow * 0.6);
  }
  for (let k = 0; k < 16000; k++) { const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * 0.42 * s; const lobe = 0.6 + 0.4 * Math.cos(a * 4); scene.add(x + Math.cos(a) * rr * lobe, y + (0.22 + R() * 0.2) * s, z + Math.sin(a) * rr * lobe, COL.lilac, 0.6); }
  for (let arm = 0; arm < 4; arm++) {
    const a0 = (arm / 4) * Math.PI * 2 + 0.4;
    for (let k = 0; k < 9000; k++) {
      const t = R(), tw = a0 + t * 2.5, rad = 0.12 * s + 0.06 * s * Math.sin(t * 20);
      scene.add(x + Math.cos(tw) * rad + Math.sin(t * 5 + sway) * 0.15 * s * t, y - t * 2.2 * s, z + Math.sin(tw) * rad, mix(COL.lilac, COL.bone, 0.4), 0.55 * (1 - t * 0.5));
    }
  }
  for (let ten = 0; ten < 18; ten++) {
    const a = (ten / 18) * Math.PI * 2, L = (2.6 + R() * 1.6) * s;
    for (let k = 0; k < 1800; k++) {
      const t = R();
      scene.add(x + Math.cos(a) * s * widen * (1 - t * 0.2) + Math.sin(t * 7 + ten + sway) * 0.18 * s * t, y - 0.05 * s - t * L, z + Math.sin(a) * s * widen * (1 - t * 0.2), COL.lilac, 0.35 * (1 - t * 0.6));
    }
  }
  for (let k = 0; k < 40; k++) { const a = R() * Math.PI * 2; scene.sphere(x + Math.cos(a) * s * widen, y - 0.04 * s, z + Math.sin(a) * s * widen, 0.025 * s, 20, COL.signal, 2.4); }
}

function marineSnow(scene, n, box, seed) {
  const R = rng(seed);
  for (let k = 0; k < n; k++) scene.add(lerp(box[0], box[1], R()), lerp(box[2], box[3], R()), lerp(box[4], box[5], R()), R() < 0.06 ? COL.signalHi : COL.bone, 0.25 + R() * 0.5);
}

// ---------- renderer ----------
function camera({ pos, target, fov = 38, W, H }) {
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = norm(sub(target, pos)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  const focal = H / 2 / Math.tan((fov * Math.PI) / 360);
  return (x, y, z) => {
    const dx = x - pos[0], dy = y - pos[1], dz = z - pos[2];
    const cz = dx * f[0] + dy * f[1] + dz * f[2];
    if (cz < 0.3) return null;
    return [W / 2 + (focal * (dx * r[0] + dy * r[1] + dz * r[2])) / cz, H / 2 - (focal * (dx * u[0] + dy * u[1] + dz * u[2])) / cz, cz];
  };
}

async function render(scene, cam, { W, H, exposure = 1.2, fog = [20, 160], size = 22, bloom = 0.55, alpha = false, gain = 0.6 }) {
  const GAIN = gain;
  const buf = new Float32Array(W * H * 3);
  const p = scene.p;
  const put = (px, py, ww, c) => { if (px < 0 || py < 0 || px >= W || py >= H) return; const o = (py * W + px) * 3; buf[o] += c[0] * ww; buf[o + 1] += c[1] * ww; buf[o + 2] += c[2] * ww; };
  const splat = (x, y, w, c) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    put(ix, iy, w * (1 - fx) * (1 - fy), c); put(ix + 1, iy, w * fx * (1 - fy), c); put(ix, iy + 1, w * (1 - fx) * fy, c); put(ix + 1, iy + 1, w * fx * fy, c);
  };
  for (let k = 0; k < p.length; k += 7) {
    const q = cam(p[k], p[k + 1], p[k + 2]);
    if (!q) continue;
    const [sx, sy, d] = q;
    const f = clamp(1 - (d - fog[0]) / (fog[1] - fog[0]), 0.05, 1);
    const rad = clamp(size / d, 0.5, 4);
    const w = p[k + 6] * f * GAIN * Math.min(1, rad);
    const c = [p[k + 3], p[k + 4], p[k + 5]];
    if (rad <= 1.2) splat(sx, sy, w * 1.6, c);
    else { const n = Math.ceil(rad); for (let oy = -n; oy <= n; oy++) for (let ox = -n; ox <= n; ox++) { const dd = (ox * ox + oy * oy) / (rad * rad); if (dd <= 1) splat(sx + ox, sy + oy, (w * (1 - dd) * 1.6) / rad, c); } }
  }
  const ch = alpha ? 4 : 3;
  const img = Buffer.alloc(W * H * ch);
  const top = hex(P.abyss[800]), bottom = hex(P.abyss[950]);
  for (let y = 0; y < H; y++) {
    const g = mix(top, bottom, y / H);
    for (let x = 0; x < W; x++) {
      const i = y * W + x, o = i * ch;
      const vx = (x / W - 0.5) * 1.3, vy = y / H - 0.5, vig = 1 - clamp(vx * vx + vy * vy, 0, 1) * 0.55;
      let m = 0;
      for (let c = 0; c < 3; c++) {
        const lit = 1 - Math.exp(-buf[i * 3 + c] * exposure);
        m = Math.max(m, lit);
        img[o + c] = clamp(Math.round(((alpha ? 0 : g[c] * vig) + lit) * 255), 0, 255);
      }
      if (alpha) img[o + 3] = clamp(Math.round(m * 1.4 * 255), 0, 255);
    }
  }
  if (alpha || !bloom) return sharp(img, { raw: { width: W, height: H, channels: ch } }).png().toBuffer();
  const glow = await sharp(img, { raw: { width: W, height: H, channels: 3 } }).blur(Math.max(4, W / 160)).raw().toBuffer();
  const R = rng(4242);
  for (let i = 0; i < img.length; i += 3) {
    const n = (R() - 0.5) * 7;
    for (let c = 0; c < 3; c++) img[i + c] = clamp(Math.round(img[i + c] + glow[i + c] * bloom - 6 * bloom + n), 0, 255);
  }
  return sharp(img, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
}

// ---------- HUD overlay (mono text as outlines) ----------
const monoBuf = fs.readFileSync(path.join(here, 'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff'));
const mono = opentype.parse(monoBuf.buffer.slice(monoBuf.byteOffset, monoBuf.byteOffset + monoBuf.byteLength));
const txt = (s, x, y, size, fill, anchor = 'start') => {
  const w = mono.getAdvanceWidth(s, size);
  const x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
  return `<path d="${mono.getPath(s, x0, y, size).toPathData(1)}" fill="${fill}"/>`;
};
function hud(W, H, { tl, tr, bl, scale = '10 M' }) {
  const m = Math.round(W * 0.03), fs1 = Math.round(W * 0.0105), bone = P.text.primary, sig = P.glow[400], L = Math.round(W * 0.025);
  let o = '';
  for (const [x, y, dx, dy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) o += `<path d="M${x},${y + dy * L}V${y}H${x + dx * L}" fill="none" stroke="${bone}" stroke-opacity=".55" stroke-width="2"/>`;
  o += txt(tl[0], m + L * 0.6, m + L * 1.2, fs1, bone) + txt(tl[1], m + L * 0.6, m + L * 1.2 + fs1 * 1.6, fs1, P.plum[300]);
  o += txt(tr, W - m - L * 0.6, m + L * 1.2, fs1, sig, 'end');
  o += `<circle cx="${W - m - L * 0.6 - mono.getAdvanceWidth(tr, fs1) - fs1}" cy="${m + L * 1.2 - fs1 * 0.35}" r="${fs1 * 0.32}" fill="${sig}"/>`;
  o += txt(bl, m + L * 0.6, H - m - L * 0.7, fs1, P.text.muted);
  const sb = W * 0.08, sx = W - m - L * 0.6 - sb, sy = H - m - L * 0.9;
  o += `<path d="M${sx},${sy}h${sb}M${sx},${sy - 6}v12M${sx + sb},${sy - 6}v12" stroke="${bone}" stroke-opacity=".8" stroke-width="2"/>` + txt(scale, sx + sb / 2, sy - 10, fs1, bone, 'middle');
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${o}</svg>`);
}
const withHud = (png, W, H, h) => sharp(png).composite([{ input: hud(W, H, h) }]).png().toBuffer();

// ---------- scenes ----------
const W1 = 1600, H1 = 1000;
export const EXP = {
  'silver-lion': { cat: 'NX-0118', name: 'THE SILVER LION', depth: '118 M', kind: 'galleon', seed: 11 },
  'northern-star': { cat: 'NX-0086', name: 'SS NORTHERN STAR', depth: '86 M', kind: 'steamer', seed: 21 },
  'ice-bird': { cat: 'NX-0310', name: 'THE ICE BIRD', depth: '310 M', kind: 'barque', seed: 41 },
  'polaris-meridian': { cat: 'NX-1240', name: 'POLARIS MERIDIAN', depth: '1240 M', kind: 'freighter', seed: 51 },
  'abyss-crown': { cat: 'NX-6100', name: 'THE ABYSS CROWN', depth: '6100 M', kind: 'vents', seed: 31 },
  'amphora-wreck': { cat: 'NX-0062', name: 'THE AMPHORA WRECK', depth: '62 M', kind: 'amphorae', seed: 61 },
};

function buildScene(kind, seed) {
  const S = new Cloud(seed);
  let bury;
  if (kind === 'galleon' || kind === 'barque') {
    const intact = kind === 'barque';
    const yaw = 0.35, roll = intact ? 0.05 : -0.16;
    bury = seabed(S, { w: 150, d: 110, density: 26, amp: 2.6, seed, scour: { x: 0, z: 0, len: 34, beam: 8.5, yaw: -yaw } });
    place(S, sailingShip({ intact, seed }), { y: 3.2, yaw, roll }, bury);
    if (intact) { // ice ceiling
      const N = makeNoise(seed + 3);
      for (let k = 0; k < 420000; k++) {
        const x = (S.R() - 0.5) * 220, z = (S.R() - 0.5) * 160, n = N.noise(x * 0.12, z * 0.12);
        let y = 46 + 3 * N.fbm(x * 0.03, z * 0.03);
        if (n > 0.42) y -= (n - 0.42) * 48;
        S.add(x, y, z, mix(COL.lilac, COL.bone, 0.7), 0.55);
      }
    }
    marineSnow(S, 30000, [-80, 80, -2, 40, -60, 60], seed);
  } else if (kind === 'steamer' || kind === 'freighter') {
    const fr = kind === 'freighter';
    const yaw = fr ? -0.45 : 0.3, roll = fr ? -0.2 : 0.04;
    bury = seabed(S, { w: 170, d: 120, density: 24, amp: fr ? 4 : 2, seed, scour: { x: 0, z: 0, len: fr ? 70 : 52, beam: 8, yaw: -yaw } });
    place(S, steamer({ len: fr ? 70 : 52, beam: fr ? 10 : 8, cranes: fr, seed }), { y: 3.6, yaw, roll }, bury);
    marineSnow(S, 30000, [-90, 90, -2, 40, -60, 60], seed);
  } else if (kind === 'vents') {
    bury = seabed(S, { w: 140, d: 110, density: 24, amp: 6, seed, color: 'lilac' });
    for (const [x, z, h, r] of [[8, -10, 22, 2.6], [18, -4, 15, 2], [-2, -16, 12, 1.8], [24, -18, 18, 2.2]]) chimney(S, x, z, bury(x, z) - 0.5, h, r, seed + x);
    tubeworms(S, 10, -6, 420, bury, 7);
    tubeworms(S, 20, -12, 220, bury, 5);
    place(S, bathyscaphe(seed), { x: -14, y: bury(-14, 6) + 1.6, z: 6, yaw: 0.6, roll: 0.25, pitch: -0.12 }, bury);
    marineSnow(S, 24000, [-80, 80, -2, 50, -60, 60], seed);
  } else {
    bury = seabed(S, { w: 120, d: 90, density: 30, amp: 1.6, seed });
    const mound = (x, z) => bury(x, z) + Math.max(0, 1.6 - ((x / 9) ** 2 + (z / 4.5) ** 2) * 1.6);
    for (let k = 0; k < 260000; k++) { const x = (S.R() - 0.5) * 22, z = (S.R() - 0.5) * 12, y = mound(x, z); if (y > bury(x, z) + 0.05) S.add(x, y, z, COL.lilac, 0.4); }
    const R = S.R;
    for (let k = 0; k < 70; k++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()), x = Math.cos(a) * 8.5 * d, z = Math.sin(a) * 4.2 * d; amphora(S, x, mound(x, z) + 0.28, z, R() * 6.28, 1.2 + (R() - 0.5) * 0.8, 1); }
    marineSnow(S, 30000, [-60, 60, -2, 30, -40, 40], seed);
  }
  return S;
}

const VIEWS = {
  galleon: [{ pos: [42, 16, 40], target: [0, 1, 0], fov: 40 }, { pos: [-16, 10, 22], target: [5, 0, 0], fov: 50 }],
  barque: [{ pos: [46, 8, 44], target: [0, 10, 0], fov: 46 }, { pos: [18, 2, 20], target: [0, 18, 0], fov: 58 }],
  steamer: [{ pos: [56, 18, 46], target: [0, 0, 0], fov: 42 }, { pos: [34, 2, 14], target: [10, 2, 0], fov: 50 }],
  freighter: [{ pos: [-62, 26, 54], target: [0, 0, 0], fov: 44 }, { pos: [-28, 6, 20], target: [-10, 1, 0], fov: 52 }],
  vents: [{ pos: [38, 14, 44], target: [4, 8, -6], fov: 48 }, { pos: [18, 5, 14], target: [10, 9, -8], fov: 55 }],
  amphorae: [{ pos: [18, 12, 18], target: [0, 0, 0], fov: 42 }, { pos: [6, 3, 7], target: [-1, 0.6, 0], fov: 50 }],
};

async function heroScan() {
  const W = 2400, H = 1350;
  const S = new Cloud(7);
  const bury = seabed(S, { w: 260, d: 200, density: 14, amp: 5, seed: 7, scour: { x: -30, z: -20, len: 34, beam: 8.5, yaw: -0.6 } });
  station(S, 26, 8, bury(26, 8) - 0.4, 1.2);
  place(S, sailingShip({ seed: 9 }), { x: -30, y: bury(-30, -20) + 3.2, z: -20, yaw: 0.6, roll: -0.18 }, bury);
  jellyfish(S, { x: 18, y: 34, z: -16, s: 3.2 });
  jellyfish(S, { x: 46, y: 22, z: -30, s: 1.6, pulse: 0.6 });
  marineSnow(S, 90000, [-120, 120, -2, 70, -100, 60], 7);
  const cam = camera({ pos: [8, 14, 86], target: [10, 12, 0], fov: 46, W, H });
  return render(S, cam, { W, H, fog: [40, 230], size: 34, exposure: 1.1 });
}
async function mascot(variant) {
  const W = 1200, H = 1200;
  const S = new Cloud(variant === 1 ? 71 : 72);
  jellyfish(S, { s: 3.2, pulse: variant === 1 ? 0 : 0.85, sway: variant === 1 ? 0 : 1.6 });
  marineSnow(S, 1500, [-8, 8, -12, 6, -6, 6], variant);
  const cam = variant === 1
    ? camera({ pos: [0, 7.5, 16], target: [0, -2.2, 0], fov: 44, W, H })
    : camera({ pos: [10, 6, 12], target: [0, -2.6, 0], fov: 44, W, H });
  return render(S, cam, { W, H, fog: [10, 40], size: 14, exposure: 1.3, alpha: true, gain: 1.1 });
}
// static render of the website's animated dot currents (Figma, social preview, no-WebGL fallback)
async function dotField(W = 1920, H = 1080, seed = 3) {
  const R = rng(seed);
  const buf = Buffer.alloc(W * H * 3);
  const bg = hex(P.abyss[900]);
  for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) buf[i * 3 + c] = bg[c] * 255;
  const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
  const bands = [[[-0.1, 0.25], [0.3, 0.95], [0.65, -0.2], [1.1, 0.6], 0.07, 16000], [[-0.1, 0.7], [0.35, 0.05], [0.7, 1.05], [1.1, 0.35], 0.05, 26000], [[-0.1, 0.95], [0.4, 0.55], [0.6, 0.85], [1.1, 0.15], 0.09, 12000]];
  for (const [a, b, c, d, width, n] of bands) {
    for (let k = 0; k < n; k++) {
      const t = R(), g = (R() + R() + R() - 1.5) / 1.5;
      const px = Math.round(bez(a[0], b[0], c[0], d[0], t) * W), py = Math.round((bez(a[1], b[1], c[1], d[1], t) + g * width) * H);
      if (px < 0 || py < 0 || px >= W || py >= H) continue;
      const col = R() < 0.04 ? COL.signal : R() < 0.45 ? COL.bone : COL.plum;
      const i = (py * W + px) * 3, inten = 0.35 + R() * 0.65;
      for (let ch = 0; ch < 3; ch++) buf[i + ch] = clamp(buf[i + ch] + col[ch] * 255 * inten, 0, 255);
    }
  }
  return sharp(buf, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
}

// ---------- multibeam sonar maps (recoloured) ----------
const colormap = [[0, hex(P.abyss[900])], [0.3, hex(P.plum[900])], [0.55, hex(P.plum[600])], [0.75, hex(P.plum[300])], [0.9, hex(P.text.primary)], [1, hex(P.glow[300])]];
const cmap = (t) => { t = clamp(t, 0, 1); for (let i = 1; i < colormap.length; i++) if (t <= colormap[i][0]) { const [t0, c0] = colormap[i - 1], [t1, c1] = colormap[i]; return mix(c0, c1, (t - t0) / (t1 - t0)); } return colormap[colormap.length - 1][1]; };
async function sonarMap(key, i) {
  const w = W1, h = H1, cfg = EXP[key], seed = 100 + i;
  const N = makeNoise(seed), R = rng(seed + 7);
  const lens = { galleon: 0.42, barque: 0.46, steamer: 0.56, freighter: 0.62, vents: 0.3, amphorae: 0.24 };
  const len = lens[cfg.kind], beam = len * 0.12, hd = (R() - 0.5) * 1.2;
  const cx = 0.5, cy = 0.5 * (h / w);
  const debris = Array.from({ length: 26 }, () => [cx + (R() - 0.5) * 0.5, cy + (R() - 0.5) * 0.3, 0.004 + R() * 0.01, 0.15 + R() * 0.3]);
  const height = (u, v) => {
    let z = 0.42 + 0.18 * N.fbm(u * 3, v * 3, 5) + 0.12 * (v - 0.3) + 0.03 * N.fbm(u * 18, v * 18, 2);
    const dx = u - cx, dy = v - cy, a = dx * Math.cos(hd) + dy * Math.sin(hd), b = -dx * Math.sin(hd) + dy * Math.cos(hd), L = len / 2;
    if (Math.abs(a) < L) { const t = a / L, wd = beam * (t > 0.55 ? Math.max(0, 1 - ((t - 0.55) / 0.45) ** 2) : 1), d = Math.abs(b) / Math.max(wd, 1e-4); if (d < 1) z += 0.22 * Math.sqrt(1 - d * d); else if (d < 2.2) z -= 0.03 * (1 - Math.abs(d - 1.6) / 0.6); }
    for (const [x, y, r, hh] of debris) { const dd = ((u - x) ** 2 + (v - y) ** 2) / (r * r); if (dd < 4) z += hh * 0.12 * Math.exp(-dd); }
    return z;
  };
  const hf = new Float32Array((w + 1) * (h + 1));
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) hf[y * (w + 1) + x] = height(x / w, y / w);
  const buf = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const z = hf[y * (w + 1) + x], gx = (hf[y * (w + 1) + x + 1] - z) * w * 0.9, gy = (hf[(y + 1) * (w + 1) + x] - z) * w * 0.9;
    const shade = clamp((gx * 0.6 + gy * 0.7 + 0.6) / Math.hypot(gx, gy, 1) / 1.1, 0, 1);
    const c = cmap((z - 0.25) / 0.6), k = 34, fr = Math.abs((((z * k) % 1) + 1) % 1 - 0.5), gm = (Math.hypot(gx, gy) / w) * k + 1e-6;
    const line = clamp(1.4 - (0.5 - fr) / gm, 0, 1) * 0.3, m = 0.3 + shade * 0.9, o = (y * w + x) * 3;
    for (let ch = 0; ch < 3; ch++) buf[o + ch] = clamp(c[ch] * 255 * m + line * 110, 0, 255);
  }
  const png = await sharp(buf, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer();
  return withHud(png, w, h, { tl: [`MULTIBEAM · ${cfg.cat}`, cfg.name], tr: `DEPTH ${cfg.depth}`, bl: 'MBES 400 KHZ · GRID 0.25 M', scale: '50 M' });
}

// ---------- output ----------
const SIZES = { hero: [640, 1024, 1600, 2400], scan: [480, 800, 1200, 1600], mascot: [400, 800], field: [960, 1920] };
for (const d of [OUT_ORIG, OUT_WEB, OUT_SITE]) fs.mkdirSync(d, { recursive: true });
const manifest = [];
async function emit(name, png, sizes, alpha = false) {
  const t0 = Date.now();
  fs.writeFileSync(path.join(OUT_ORIG, `${name}.png`), png);
  const meta = await sharp(png).metadata();
  for (const w of sizes) {
    const img = sharp(png).resize({ width: w });
    for (const [ext, b] of [['webp', await img.clone().webp({ quality: alpha ? 84 : 78, effort: 5 }).toBuffer()], ['avif', await img.clone().avif({ quality: alpha ? 60 : 55, effort: 4 }).toBuffer()]]) {
      fs.writeFileSync(path.join(OUT_WEB, `${name}-${w}.${ext}`), b);
      fs.writeFileSync(path.join(OUT_SITE, `${name}-${w}.${ext}`), b);
    }
  }
  manifest.push({ name, width: meta.width, height: meta.height });
  console.log(`${name.padEnd(28)} ${meta.width}x${meta.height}  (${Date.now() - t0} ms)`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const only = process.argv[2];
  const want = (n) => !only || n.startsWith(only);
  if (want('hero-scan')) await emit('hero-scan', await heroScan(), SIZES.hero);
  for (const [i, [key, cfg]] of Object.entries(EXP).entries()) {
    for (const v of [0, 1]) {
      const name = `scan-${key}-${v + 1}`;
      if (!want(name)) continue;
      const S = buildScene(cfg.kind, cfg.seed);
      const cam = camera({ ...VIEWS[cfg.kind][v], W: W1, H: H1 });
      const png = await render(S, cam, { W: W1, H: H1, fog: v ? [8, 90] : [25, 170], size: v ? 18 : 26 });
      await emit(name, await withHud(png, W1, H1, { tl: [`SCAN ${cfg.cat}`, cfg.name], tr: `DEPTH ${cfg.depth}`, bl: `POINTS ${S.count.toLocaleString('en-US')} · RES 2 CM`, scale: v ? '2 M' : '10 M' }), SIZES.scan);
    }
    if (want(`sonar-${key}`)) await emit(`sonar-${key}`, await sonarMap(key, i), SIZES.scan);
  }
  for (const v of [1, 2]) if (want(`medu-${v}`)) await emit(`medu-${v}`, await mascot(v), SIZES.mascot, true);
  if (want('dot-field')) await emit('dot-field', await dotField(), SIZES.field);
  if (want('og')) {
    const og = await sharp(path.join(OUT_ORIG, 'hero-scan.png')).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
    fs.writeFileSync(path.join(OUT_SITE, 'og-image.jpg'), og);
    fs.writeFileSync(path.join(OUT_WEB, 'og-image.jpg'), og);
  }
  if (!only) fs.writeFileSync(path.join(root, 'moodul2', 'manifest.json'), JSON.stringify(manifest, null, 2));
}
