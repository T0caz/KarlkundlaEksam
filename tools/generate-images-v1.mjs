// Nautilus — pildigeneraator (II moodul).
// Kõik pildid on loodud koodiga: SVG-illustratsioonid (seemnega juhuslikkus) ja
// pikslipõhised sonarikaardid (müra + varjutus). Renderdus: sharp (librsvg).
// Väljund: moodul2/originaalid (PNG), moodul2/veeb (WebP + AVIF), moodul3/public/img.
// Käivita: npm run images        (üksik pilt: node generate-images.mjs hero-abyss)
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
for (const d of [OUT_ORIG, OUT_WEB, OUT_SITE]) fs.mkdirSync(d, { recursive: true });

const monoBuf = fs.readFileSync(path.join(here, 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff'));
const mono = opentype.parse(monoBuf.buffer.slice(monoBuf.byteOffset, monoBuf.byteOffset + monoBuf.byteLength));
const txt = (s, x, y, size, fill, op = 1, anchor = 'start') => {
  const w = mono.getAdvanceWidth(s, size);
  const x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
  return `<path d="${mono.getPath(s, x0, y, size).toPathData(1)}" fill="${fill}" fill-opacity="${op}"/>`;
};

// ---------- abifunktsioonid ----------
const f = (n) => Math.round(n * 10) / 10;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function smooth(pts) {
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
  }
  return d;
}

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
  const fbm = (x, y, oct = 5) => { let s = 0, a = 0.5, fr = 1; for (let i = 0; i < oct; i++) { s += a * noise(x * fr, y * fr); fr *= 2; a *= 0.5; } return s; };
  return { noise, fbm };
}

// ---------- stseeni ehitaja ----------
function Scene(w, h, seed) {
  const R = rng(seed);
  let defs = '', body = '', uid = 0;
  const S = {
    w, h, R,
    id: (p = 'g') => `${p}${uid++}`,
    def: (s) => { defs += s; },
    add: (s) => { body += s; },
    svg: () => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`,
  };
  for (const b of [2, 6, 14, 30, 60]) {
    S.def(`<filter id="b${b}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${b}"/></filter>`);
  }
  return S;
}

function water(S, stops) {
  const id = S.id('w');
  S.def(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`);
  S.add(`<rect width="${S.w}" height="${S.h}" fill="url(#${id})"/>`);
}

function rays(S, { n = 6, x0 = 0, x1 = S.w, color = '#BFE6FF', op = 0.2, len = 0.9, tilt = 0.15 }) {
  const id = S.id('r');
  S.def(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${op}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient>`);
  let g = '';
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, S.R()), wt = 20 + S.R() * 60, wb = wt * (2 + S.R() * 3), L = S.h * len * (0.6 + S.R() * 0.4);
    const dx = L * tilt * (0.6 + S.R() * 0.8);
    g += `<polygon points="${f(x - wt)},-20 ${f(x + wt)},-20 ${f(x + dx + wb)},${f(L)} ${f(x + dx - wb)},${f(L)}" fill="url(#${id})" opacity="${f(0.5 + S.R() * 0.5)}"/>`;
  }
  S.add(`<g filter="url(#b30)">${g}</g>`);
}

function particles(S, { n = 200, r = [0.6, 2], op = [0.15, 0.6], color = '#DCE8FF', area = [0, 0, S.w, S.h], blur = 0 }) {
  let g = '';
  for (let i = 0; i < n; i++) {
    g += `<circle cx="${f(lerp(area[0], area[2], S.R()))}" cy="${f(lerp(area[1], area[3], S.R()))}" r="${f(lerp(r[0], r[1], S.R() ** 2))}" fill="${color}" fill-opacity="${f(lerp(op[0], op[1], S.R()) * 100) / 100}"/>`;
  }
  S.add(blur ? `<g filter="url(#b${blur})">${g}</g>` : `<g>${g}</g>`);
}

function ridge(S, { y, amp = 60, steps = 9, fill, op = 1, rough = 0.5 }) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const x = (S.w * i) / steps;
    pts.push([x, y + (S.R() - 0.5) * amp + Math.sin(i * 1.3 + S.R()) * amp * rough * 0.4]);
  }
  pts[0][0] = -20; pts[pts.length - 1][0] = S.w + 20;
  S.add(`<path d="${smooth(pts)}L${S.w + 20},${S.h + 20}L-20,${S.h + 20}Z" fill="${fill}" fill-opacity="${op}"/>`);
  return pts;
}

function rocks(S, { y, n = 14, color = '#05060E', size = [10, 50], x0 = 0, x1 = S.w }) {
  let g = '';
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, S.R()), r = lerp(size[0], size[1], S.R());
    g += `<ellipse cx="${f(x)}" cy="${f(y + S.R() * 40)}" rx="${f(r)}" ry="${f(r * (0.35 + S.R() * 0.3))}" fill="${color}"/>`;
  }
  S.add(g);
}

function seaFans(S, { y, n = 6, color = '#05060E', x0 = 0, x1 = S.w, size = 1 }) {
  let g = '';
  const branch = (x, yy, ang, len, depth) => {
    if (depth === 0 || len < 4) return '';
    const x2 = x + Math.cos(ang) * len, y2 = yy + Math.sin(ang) * len;
    let s = `<path d="M${f(x)},${f(yy)}L${f(x2)},${f(y2)}" stroke="${color}" stroke-width="${f(depth * 1.3)}" stroke-linecap="round"/>`;
    s += branch(x2, y2, ang - 0.35 - S.R() * 0.3, len * 0.72, depth - 1);
    s += branch(x2, y2, ang + 0.35 + S.R() * 0.3, len * 0.72, depth - 1);
    return s;
  };
  for (let i = 0; i < n; i++) g += branch(lerp(x0, x1, S.R()), y + S.R() * 30, -Math.PI / 2 + (S.R() - 0.5) * 0.4, (30 + S.R() * 40) * size, 5);
  S.add(`<g fill="none">${g}</g>`);
}

function jelly(S, x, y, s, color, glow = 0.35) {
  let t = '';
  for (let i = 0; i < 4; i++) {
    const tx = -12 + i * 8;
    t += `<path d="M${tx},2q-5,14 2,28q6,14 -2,30" stroke="${color}" stroke-opacity=".55" stroke-width="1.6" fill="none"/>`;
  }
  S.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})"><circle r="34" cy="-6" fill="${color}" fill-opacity="${glow}" filter="url(#b14)"/>` +
    `<path d="M-20,0Q-20,-24 0,-25Q20,-24 20,0Q10,6 0,2Q-10,6 -20,0Z" fill="${color}" fill-opacity=".85"/>` +
    `<path d="M-12,-10Q-10,-19 -2,-21" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none" stroke-linecap="round"/>${t}</g>`);
}

function fishSchool(S, { cx, cy, n = 30, rx = 200, ry = 80, dir = 1, s = 1, color = '#0A1230', op = 0.8 }) {
  let g = '';
  for (let i = 0; i < n; i++) {
    const a = S.R() * Math.PI * 2, d = Math.sqrt(S.R());
    const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, sc = s * (0.6 + S.R() * 0.6);
    g += `<path transform="translate(${f(x)} ${f(y)}) scale(${f(sc * dir)} ${f(sc)}) rotate(${f((S.R() - 0.5) * 16)})" d="M-10,0Q-2,-5 9,0Q-2,5 -10,0ZM-9,0L-16,-5L-15,0L-16,5Z"/>`;
  }
  S.add(`<g fill="${color}" fill-opacity="${op}">${g}</g>`);
}

function lightCone(S, { x, y, angle, len = 900, spread = 0.32, color = '#D8F1FF', op = 0.5 }) {
  const id = S.id('lc');
  const a = (angle * Math.PI) / 180;
  const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
  S.def(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(x)}" y1="${f(y)}" x2="${f(ex)}" y2="${f(ey)}"><stop offset="0" stop-color="${color}" stop-opacity="${op}"/><stop offset=".55" stop-color="${color}" stop-opacity="${op * 0.25}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient>`);
  const l = a - spread, r = a + spread;
  S.add(`<g filter="url(#b30)"><polygon points="${f(x)},${f(y)} ${f(x + Math.cos(l) * len)},${f(y + Math.sin(l) * len)} ${f(x + Math.cos(r) * len)},${f(y + Math.sin(r) * len)}" fill="url(#${id})"/></g>`);
  S.add(`<circle cx="${f(x)}" cy="${f(y)}" r="26" fill="${color}" fill-opacity=".7" filter="url(#b14)"/>`);
}

function lightPool(S, x, y, rx, ry, color = '#CFEFFF', op = 0.3) {
  const id = S.id('lp');
  S.def(`<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${op}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`);
  S.add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="url(#${id})"/>`);
}

function vignette(S, strength = 0.75, leftFade = 0) {
  const id = S.id('v');
  S.def(`<radialGradient id="${id}" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="${P.abyss[950]}" stop-opacity="0"/><stop offset="1" stop-color="${P.abyss[950]}" stop-opacity="${strength}"/></radialGradient>`);
  S.add(`<rect width="${S.w}" height="${S.h}" fill="url(#${id})"/>`);
  if (leftFade) {
    const id2 = S.id('lf');
    S.def(`<linearGradient id="${id2}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${P.abyss[950]}" stop-opacity="${leftFade}"/><stop offset=".55" stop-color="${P.abyss[950]}" stop-opacity="0"/></linearGradient>`);
    S.add(`<rect width="${S.w}" height="${S.h}" fill="url(#${id2})"/>`);
  }
}

// paigutus: lokaalsed koordinaadid -> pildi koordinaadid
function place(x, y, s, tilt, cx, cy) {
  const a = (tilt * Math.PI) / 180;
  return {
    attr: `translate(${f(x)} ${f(y)}) rotate(${f(tilt)}) scale(${f(s)}) translate(${-cx} ${-cy})`,
    pt: (px, py) => {
      const lx = (px - cx) * s, ly = (py - cy) * s;
      return [x + lx * Math.cos(a) - ly * Math.sin(a), y + lx * Math.sin(a) + ly * Math.cos(a)];
    },
  };
}

// ---------- objektid ----------
function submersible(S, { x, y, s = 1, dir = 1 }) {
  const g = S.id('sub');
  S.def(`<linearGradient id="${g}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.plum[300]}"/><stop offset=".5" stop-color="${P.plum[500]}"/><stop offset="1" stop-color="${P.plum[800]}"/></linearGradient>` +
    `<radialGradient id="${g}v" cx=".4" cy=".35"><stop offset="0" stop-color="#E6FBFF"/><stop offset=".45" stop-color="#5FD3F0"/><stop offset="1" stop-color="#0E2A55"/></radialGradient>`);
  S.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * dir)} ${f(s)})">` +
    `<path d="M-70,44L70,44M-50,36L-56,46M40,36L46,46" stroke="${P.abyss[600]}" stroke-width="5" stroke-linecap="round"/>` +
    `<rect x="-132" y="-14" width="30" height="28" rx="8" fill="${P.plum[700]}"/><rect x="-140" y="-22" width="10" height="44" rx="4" fill="${P.abyss[600]}"/>` +
    `<path d="M-104,-30Q-122,0 -104,32L60,38Q112,38 118,0Q112,-38 60,-40Z" fill="url(#${g}h)"/>` +
    `<path d="M-96,8L96,12" stroke="${P.glow[400]}" stroke-width="3" stroke-opacity=".9"/>` +
    `<rect x="-44" y="-64" width="70" height="30" rx="12" fill="${P.plum[600]}"/><path d="M-10,-64V-86" stroke="${P.abyss[500]}" stroke-width="3"/>` +
    `<circle cx="-10" cy="-88" r="9" fill="${P.glow[400]}" filter="url(#b6)"/><circle cx="-10" cy="-88" r="4" fill="#E9FFF7"/>` +
    `<circle cx="-60" cy="-6" r="8" fill="#9BE7F7" fill-opacity=".8"/><circle cx="-30" cy="-8" r="8" fill="#9BE7F7" fill-opacity=".8"/><circle cx="0" cy="-9" r="8" fill="#9BE7F7" fill-opacity=".8"/>` +
    `<circle cx="84" cy="-2" r="32" fill="url(#${g}v)" stroke="${P.plum[100]}" stroke-width="4"/>` +
    `<path d="M70,-22Q80,-30 94,-26" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" stroke-opacity=".8"/>` +
    `<circle cx="116" cy="-26" r="7" fill="#fff"/><circle cx="116" cy="24" r="7" fill="#fff"/>` +
    `<circle cx="116" cy="-26" r="16" fill="#E8F8FF" fill-opacity=".8" filter="url(#b6)"/><circle cx="116" cy="24" r="16" fill="#E8F8FF" fill-opacity=".8" filter="url(#b6)"/>` +
    `</g>`);
  return { front: [x + 120 * s * dir, y] };
}

function rov(S, { x, y, s = 1, dir = 1, tether = true }) {
  if (tether) S.add(`<path d="M${f(x)},${f(y - 50 * s)}C${f(x + 40 * dir)},${f(y - 300)} ${f(x - 60 * dir)},${f(y - 500)} ${f(x + 20)},-20" stroke="${P.glow[500]}" stroke-opacity=".6" stroke-width="${f(3 * s)}" fill="none"/>`);
  S.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * dir)} ${f(s)})">` +
    `<rect x="-70" y="-52" width="140" height="44" rx="8" fill="${P.glow[500]}"/><rect x="-70" y="-52" width="140" height="10" rx="5" fill="${P.glow[300]}" fill-opacity=".7"/>` +
    `<rect x="-66" y="-8" width="132" height="50" fill="none" stroke="${P.abyss[500]}" stroke-width="7"/>` +
    `<rect x="-40" y="0" width="70" height="34" rx="6" fill="${P.abyss[700]}"/>` +
    `<circle cx="78" cy="4" r="12" fill="#0B1734" stroke="${P.abyss[500]}" stroke-width="4"/><circle cx="82" cy="2" r="4" fill="#5FD3F0"/>` +
    `<path d="M60,40L96,58L112,50" stroke="${P.abyss[500]}" stroke-width="6" fill="none" stroke-linecap="round"/>` +
    `<circle cx="72" cy="-30" r="6" fill="#fff"/><circle cx="72" cy="-30" r="16" fill="#E8F8FF" fill-opacity=".8" filter="url(#b6)"/>` +
    `<rect x="-86" y="-30" width="18" height="30" rx="6" fill="${P.abyss[600]}"/></g>`);
  return { front: [x + 80 * s * dir, y - 20 * s] };
}

const GALLEON_HULL = 'M0,0L92,4L108,58L330,66L520,70L600,58L662,34L668,78Q652,196 505,252Q300,292 118,250Q32,226 10,128Z';
function sailingShip(S, { x, y, s = 1, tilt = 0, intact = false, lit = null, op = 1, colors = {} }) {
  const c = { hull: '#24183A', light: '#4E3A6E', dark: '#0E0918', edge: '#8A72B8', ...colors };
  const T = place(x, y, s, tilt, 340, 130);
  const clip = S.id('hc');
  S.def(`<clipPath id="${clip}"><path d="${GALLEON_HULL}"/></clipPath>`);
  let g = '';
  // mastid
  const mast = (mx, top, w, broken, lean = 0) => {
    let m = `<g transform="rotate(${lean} ${mx} 62)">`;
    if (broken) m += `<polygon points="${mx - w / 2},64 ${mx + w / 2},64 ${mx + w / 2 - 1},${top + 12} ${mx + 2},${top} ${mx - 2},${top + 14} ${mx - w / 2 + 1},${top + 6}" fill="${c.hull}"/>`;
    else {
      m += `<rect x="${mx - w / 2}" y="${top}" width="${w}" height="${64 - top}" fill="${c.hull}"/>`;
      for (let k = 0; k < 3; k++) {
        const yy = top + 30 + k * ((64 - top) * 0.25);
        const half = 70 - k * 12 + (k === 0 ? -20 : 0);
        m += `<rect x="${mx - half}" y="${f(yy)}" width="${half * 2}" height="6" fill="${c.hull}" transform="rotate(${k === 1 ? -4 : 3} ${mx} ${f(yy)})"/>`;
      }
    }
    return m + '</g>';
  };
  if (intact) {
    g += mast(150, -190, 12, false) + mast(330, -270, 16, false) + mast(540, -230, 14, false);
    g += `<path d="M330,-268L668,40M330,-268L0,2M540,-228L760,-10M150,-188L0,2M540,-228L330,-268" stroke="${c.hull}" stroke-width="2" fill="none" stroke-opacity=".8"/>`;
  } else {
    g += mast(150, -150, 12, false, -6) + mast(330, -150, 16, true) + mast(552, -90, 14, true, 18);
    g += `<path d="M150,-140Q60,-40 0,2M330,-130Q470,-40 668,40" stroke="${c.hull}" stroke-width="2" fill="none" stroke-opacity=".7"/>`;
  }
  g += `<path d="M662,40L770,-14" stroke="${c.hull}" stroke-width="9" stroke-linecap="round"/>`;
  g += `<path d="${GALLEON_HULL}" fill="${c.hull}"/>`;
  g += `<g clip-path="url(#${clip})">` +
    `<path d="M14,118Q300,168 664,92M28,170Q300,214 640,128M60,220Q300,252 600,170" stroke="${c.light}" stroke-width="5" fill="none" stroke-opacity=".7"/>` +
    `<path d="M0,0L92,4L108,58L330,66L520,70L600,58L662,34" stroke="${c.edge}" stroke-width="5" fill="none" stroke-opacity=".7"/>`;
  for (let gx = 150; gx < 600; gx += 52) g += `<rect x="${gx}" y="${f(96 + (gx - 150) * 0.004)}" width="17" height="13" rx="2" fill="${c.dark}"/>`;
  g += `<rect x="16" y="16" width="16" height="22" rx="3" fill="${c.dark}"/><rect x="42" y="16" width="16" height="22" rx="3" fill="${c.dark}"/><rect x="68" y="18" width="14" height="20" rx="3" fill="${c.dark}"/>`;
  if (!intact) {
    g += `<path d="M380,140Q430,120 482,150Q472,214 420,218Q384,202 380,140Z" fill="${c.dark}"/>`;
    for (let rx = 394; rx < 476; rx += 15) g += `<path d="M${rx},${140 + Math.abs(rx - 430) * 0.2}L${rx + 2},${212 - Math.abs(rx - 430) * 0.3}" stroke="${c.light}" stroke-width="5"/>`;
  }
  if (lit) {
    const id = S.id('hl');
    S.def(`<radialGradient id="${id}"><stop offset="0" stop-color="#D6F2FF" stop-opacity=".45"/><stop offset="1" stop-color="#D6F2FF" stop-opacity="0"/></radialGradient>`);
    g += `<ellipse cx="${lit[0]}" cy="${lit[1]}" rx="${lit[2]}" ry="${lit[2] * 0.7}" fill="url(#${id})"/>`;
  }
  g += '</g>';
  S.add(`<g transform="${T.attr}" opacity="${op}">${g}</g>`);
  return T;
}

const STEAMER_HULL = 'M0,62L28,60Q440,84 872,50L900,48L868,196Q500,214 130,214Q40,212 16,150Z';
function steamer(S, { x, y, s = 1, tilt = 0, cranes = false, lit = null, scan = false, op = 1 }) {
  const c = { hull: '#1A2244', light: '#3A4A7E', dark: '#0A0F26', edge: '#7D8CC4' };
  const T = place(x, y, s, tilt, 450, 120);
  const clip = S.id('sc');
  S.def(`<clipPath id="${clip}"><path d="${STEAMER_HULL}"/></clipPath>`);
  let g = '';
  g += `<path d="M760,58L752,-90M120,62L128,-60M752,-88L470,-40L128,-58" stroke="${c.hull}" stroke-width="6" fill="none"/>`;
  if (cranes) g += `<path d="M250,66L290,-30L330,66M290,-30L380,20M680,62L720,-36L760,62M720,-36L620,10" stroke="${c.hull}" stroke-width="7" fill="none" stroke-linejoin="round"/>`;
  g += `<polygon points="380,-46 432,-50 438,72 384,74" fill="${c.hull}"/><rect x="380" y="-26" width="56" height="16" fill="${P.plum[500]}" fill-opacity=".55" transform="rotate(-1 408 -18)"/>`;
  g += `<path d="M520,20L640,20L650,76L512,78Z" fill="${c.hull}"/><rect x="190" y="36" width="120" height="44" fill="${c.hull}"/>`;
  for (let wx = 530; wx < 636; wx += 15) g += `<rect x="${wx}" y="32" width="9" height="12" fill="${c.dark}"/>`;
  g += `<path d="${STEAMER_HULL}" fill="${c.hull}"/>`;
  g += `<g clip-path="url(#${clip})"><path d="M0,62L28,60Q440,84 872,50L900,48" stroke="${c.edge}" stroke-width="5" fill="none" stroke-opacity=".7"/>` +
    `<path d="M20,160Q450,186 880,140" stroke="${c.light}" stroke-width="8" fill="none" stroke-opacity=".5"/>`;
  for (let px = 90; px < 850; px += 32) {
    const py = 112 - (px - 450) * 0.012;
    g += `<circle cx="${px}" cy="${f(py)}" r="5.5" fill="${c.dark}" stroke="${c.light}" stroke-width="1.5"/>`;
    if ((px * 7) % 3 === 0) g += `<path d="M${px},${f(py + 7)}l1,${30 + (px % 40)}" stroke="#6B3E58" stroke-opacity=".55" stroke-width="3"/>`;
  }
  if (lit) {
    const id = S.id('sl');
    S.def(`<radialGradient id="${id}"><stop offset="0" stop-color="#D6F2FF" stop-opacity=".42"/><stop offset="1" stop-color="#D6F2FF" stop-opacity="0"/></radialGradient>`);
    g += `<ellipse cx="${lit[0]}" cy="${lit[1]}" rx="${lit[2]}" ry="${lit[2] * 0.6}" fill="url(#${id})"/>`;
  }
  if (scan) {
    let sg = '';
    for (let gx = 0; gx <= 900; gx += 22) sg += `M${gx},-60V230`;
    for (let gy = 40; gy <= 230; gy += 22) sg += `M0,${gy}H900`;
    g += `<path d="${sg}" stroke="${P.glow[400]}" stroke-opacity=".28" stroke-width="1.3"/>`;
    g += `<rect x="${scan - 6}" y="-60" width="12" height="300" fill="${P.glow[400]}" fill-opacity=".85" filter="url(#b6)"/><rect x="${scan - 1.5}" y="-60" width="3" height="300" fill="#E9FFF7"/>`;
  }
  g += '</g>';
  S.add(`<g transform="${T.attr}" opacity="${op}">${g}</g>`);
  return T;
}

function bathyscaphe(S, { x, y, s = 1, tilt = 0 }) {
  const T = place(x, y, s, tilt, 260, 80);
  S.add(`<g transform="${T.attr}">` +
    `<path d="M0,40Q20,0 120,-6L420,-8Q510,0 520,40Q510,82 420,86L120,88Q20,82 0,40Z" fill="#2A2140"/>` +
    `<path d="M20,30Q60,6 140,4L420,2Q490,8 506,30" stroke="#6E5A9A" stroke-width="5" fill="none" stroke-opacity=".7"/>` +
    `<rect x="220" y="-42" width="64" height="38" rx="9" fill="#2A2140"/><rect x="246" y="86" width="30" height="40" fill="#221A36"/>` +
    `<circle cx="260" cy="146" r="54" fill="#1E1730"/><path d="M220,120Q240,100 270,98" stroke="#6E5A9A" stroke-width="5" fill="none" stroke-opacity=".7"/>` +
    `<circle cx="292" cy="154" r="13" fill="#0B0816" stroke="#6E5A9A" stroke-width="3"/>` +
    `<path d="M0,40L-30,36M520,40L548,30" stroke="#2A2140" stroke-width="8" stroke-linecap="round"/></g>`);
  return T;
}

function chimney(S, { x, base, h, w, plume = true }) {
  const steps = 9;
  const left = [], right = [];
  let drift = 0;
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    drift += (S.R() - 0.5) * w * 0.12;
    const half = (w / 2) * (1 - 0.55 * t) * (0.8 + S.R() * 0.4);
    const yy = base - h * t;
    left.push([x + drift - half, yy]);
    right.unshift([x + drift + half, yy]);
  }
  const top = left[left.length - 1];
  const tr = right[0];
  const outline = smooth(left) + `L${f(tr[0])},${f(tr[1])}` + smooth(right).replace(/^M[^C]+/, '') + 'Z';
  S.add(`<path d="${outline}" fill="#110C1C" stroke="#7E40A6" stroke-opacity=".45" stroke-width="3"/>`);
  for (let k = 1; k < steps; k += 2) {
    const [lx, ly] = left[k];
    const [rx2] = right[steps - k];
    S.add(`<path d="M${f(lx + 4)},${f(ly)}Q${f((lx + rx2) / 2)},${f(ly + 8)} ${f(rx2 - 4)},${f(ly - 2)}" stroke="#3A2A55" stroke-width="3" fill="none"/>`);
  }
  const cx = (top[0] + tr[0]) / 2, cy = top[1];
  S.add(`<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(w * 0.25)}" ry="10" fill="${P.coral[400]}" fill-opacity=".6" filter="url(#b6)"/>`);
  if (plume) {
    let g = '';
    let px = cx, py = cy;
    for (let i = 0; i < 14; i++) {
      px += (S.R() - 0.4) * 22; py -= 34 + i * 4;
      g += `<circle cx="${f(px)}" cy="${f(py)}" r="${f(18 + i * 12)}" fill="#2E2645" fill-opacity="${f(0.55 * (1 - i / 15) * 100) / 100}"/>`;
    }
    S.add(`<g filter="url(#b14)">${g}</g>`);
  }
}

function tubeworms(S, { cx, cy, n = 30, spread = 60, scale = 1 }) {
  let g = '';
  for (let i = 0; i < n; i++) {
    const x = cx + (S.R() + S.R() - 1) * spread, hh = (25 + S.R() * 55) * scale, dx = (S.R() - 0.5) * 18 * scale;
    g += `<path d="M${f(x)},${f(cy)}Q${f(x + dx * 0.3)},${f(cy - hh / 2)} ${f(x + dx)},${f(cy - hh)}" stroke="#E2DAEE" stroke-width="${f((3 + S.R() * 2.5) * scale)}" fill="none" stroke-linecap="round"/>`;
    g += `<ellipse cx="${f(x + dx)}" cy="${f(cy - hh - 3 * scale)}" rx="${f(5 * scale)}" ry="${f(7 * scale)}" fill="${S.R() > 0.3 ? '#FF4F72' : P.plum[400]}"/>`;
  }
  S.add(`<g>${g}</g>`);
}

function iceCeiling(S, { y, amp = 40, brinicles = 5 }) {
  const id = S.id('ice');
  S.def(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2FBFF"/><stop offset=".6" stop-color="#A9DDF5"/><stop offset="1" stop-color="#4A8EC4"/></linearGradient>`);
  const pts = [];
  const steps = 26;
  for (let i = 0; i <= steps; i++) pts.push([(S.w * i) / steps, y + (S.R() - 0.5) * amp + Math.sin(i * 0.8) * amp * 0.3]);
  pts[0][0] = -20; pts[steps][0] = S.w + 20;
  S.add(`<path d="M-20,-20L${S.w + 20},-20L${S.w + 20},${f(pts[steps][1])}${smooth(pts.slice().reverse()).replace(/^M[^C]+/, '')}Z" fill="url(#${id})"/>`);
  let b = '';
  for (let i = 0; i < brinicles; i++) {
    const k = 2 + Math.floor(S.R() * (steps - 4));
    const [bx, by] = pts[k];
    const L = 40 + S.R() * 110;
    b += `<path d="M${f(bx - 14)},${f(by - 6)}Q${f(bx - 4)},${f(by + L * 0.6)} ${f(bx + 2)},${f(by + L)}Q${f(bx + 6)},${f(by + L * 0.5)} ${f(bx + 16)},${f(by - 6)}Z" fill="#8FC9EA" fill-opacity=".9"/>`;
  }
  S.add(b);
  let gl = '';
  for (let i = 0; i < 6; i++) gl += `<ellipse cx="${f(S.R() * S.w)}" cy="${f(y - 30)}" rx="${f(80 + S.R() * 140)}" ry="40" fill="#FFFFFF" fill-opacity=".55"/>`;
  S.add(`<g filter="url(#b30)">${gl}</g>`);
  return pts;
}

function amphora(x, y, s, rot, col, R) {
  let dots = '';
  for (let i = 0; i < 5; i++) dots += `<circle cx="${f((R() - 0.5) * 40)}" cy="${f((R() - 0.3) * 70)}" r="${f(1.5 + R() * 3)}" fill="#C7B8D6" fill-opacity=".35"/>`;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s)})">` +
    `<path d="M-7,-50Q-24,-50 -25,-28M7,-50Q24,-50 25,-28" stroke="${col}" stroke-width="6" fill="none" stroke-linecap="round"/>` +
    `<path d="M-9,-62L9,-62L7,-44Q31,-36 33,-6Q31,30 7,52L3,64L-3,64L-7,52Q-31,30 -33,-6Q-31,-36 -7,-44Z" fill="${col}"/>` +
    `<path d="M-22,-20Q-26,10 -10,38" stroke="#E9D9F2" stroke-opacity=".28" stroke-width="7" fill="none" stroke-linecap="round"/>${dots}</g>`;
}

function amphoraPile(S, { cx, cy, rx, ry, n = 40, s = 1 }) {
  S.add(`<ellipse cx="${cx}" cy="${cy + ry * 0.4}" rx="${rx * 1.15}" ry="${ry * 0.7}" fill="#22336A"/>`);
  const items = [];
  const cols = ['#8A6A8E', '#9A7088', '#7A5A86', '#A27C92', '#84638F'];
  for (let i = 0; i < n; i++) {
    const a = S.R() * Math.PI * 2, d = Math.sqrt(S.R());
    const y = cy + Math.sin(a) * ry * d;
    items.push({ x: cx + Math.cos(a) * rx * d, y, rot: 60 + S.R() * 60 * (S.R() > 0.5 ? 1 : -1) + (S.R() > 0.7 ? 90 : 0), sc: s * (0.6 + S.R() * 0.5), col: cols[Math.floor(S.R() * cols.length)] });
  }
  items.sort((a, b) => a.y - b.y);
  S.add(items.map((it) => amphora(it.x, it.y, it.sc, it.rot, it.col, S.R)).join(''));
}

function station(S, { x, y, s = 1 }) {
  const g = S.id('st');
  S.def(`<linearGradient id="${g}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.plum[500]}"/><stop offset="1" stop-color="${P.abyss[700]}"/></linearGradient>`);
  let win = '';
  for (let a = 200; a <= 340; a += 14) {
    const r = (a * Math.PI) / 180;
    win += `<rect x="${f(Math.cos(r) * 112 - 7)}" y="${f(Math.sin(r) * 92 - 9)}" width="14" height="18" rx="5" fill="${a % 28 === 4 ? P.glow[300] : P.plum[100]}"/>`;
  }
  let mwin = '';
  for (let wx = 205; wx < 380; wx += 26) mwin += `<rect x="${wx}" y="-38" width="14" height="14" rx="4" fill="${P.plum[100]}" fill-opacity=".9"/>`;
  S.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})">` +
    `<ellipse cx="120" cy="40" rx="420" ry="50" fill="${P.plum[300]}" fill-opacity=".22" filter="url(#b30)"/>` +
    `<path d="M-150,20L-180,64M150,20L180,64M300,10L300,64M480,20L500,64" stroke="${P.abyss[600]}" stroke-width="10"/>` +
    `<rect x="-24" y="-250" width="48" height="150" rx="8" fill="${P.abyss[600]}"/><path d="M0,-250V-330" stroke="${P.abyss[500]}" stroke-width="5"/>` +
    `<circle cx="0" cy="-334" r="20" fill="${P.glow[400]}" filter="url(#b14)"/><circle cx="0" cy="-334" r="7" fill="#E9FFF7"/>` +
    `<path d="M-160,8A160,128 0 0 1 160,8Z" fill="url(#${g}d)"/>` +
    `<path d="M-120,-60A140,110 0 0 1 40,-118" stroke="${P.plum[200]}" stroke-opacity=".5" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<g filter="url(#b6)" opacity=".8">${win}</g>${win}` +
    `<rect x="-184" y="0" width="368" height="28" rx="8" fill="${P.abyss[600]}"/>` +
    `<rect x="180" y="-56" width="230" height="62" rx="31" fill="${P.plum[700]}"/>${mwin}` +
    `<path d="M410,0A72,62 0 0 1 554,0Z" fill="${P.plum[600]}"/><rect x="396" y="0" width="172" height="20" rx="6" fill="${P.abyss[600]}"/>` +
    `<circle cx="482" cy="-30" r="12" fill="${P.glow[300]}"/><circle cx="482" cy="-30" r="26" fill="${P.glow[400]}" fill-opacity=".5" filter="url(#b14)"/>` +
    `</g>`);
}

function bokeh(S, n = 20, colors = ['#DCC2F0', '#93F8D5', '#FFFFFF']) {
  let g = '';
  for (let i = 0; i < n; i++) g += `<circle cx="${f(S.R() * S.w)}" cy="${f(S.R() * S.h)}" r="${f(6 + S.R() * 30)}" fill="${colors[i % colors.length]}" fill-opacity="${f((0.05 + S.R() * 0.15) * 100) / 100}"/>`;
  S.add(`<g filter="url(#b14)">${g}</g>`);
}

// ---------- kompositsioonid ----------
const W = 1600, H = 1000;
const deepWater = [[0, '#0E1F4E'], [0.45, '#0A1234'], [0.8, '#060918'], [1, '#04050D']];

const scenes = {
  'hero-abyss': () => {
    const S = Scene(2400, 1350, 7);
    water(S, [[0, '#164580'], [0.28, '#0F2258'], [0.6, '#090E2A'], [1, '#04050D']]);
    rays(S, { n: 8, x0: 800, x1: 2200, op: 0.2, len: 0.85, tilt: -0.1 });
    particles(S, { n: 520, r: [0.6, 2.2], op: [0.1, 0.55] });
    ridge(S, { y: 1010, amp: 140, steps: 10, fill: '#101845', op: 0.95 });
    sailingShip(S, { x: 1080, y: 1000, s: 0.62, tilt: -9, op: 0.75, colors: { hull: '#1A1640', light: '#2D2A5E', edge: '#4B4890', dark: '#0C0A22' } });
    ridge(S, { y: 1130, amp: 90, steps: 12, fill: '#0A0F2C' });
    lightCone(S, { x: 1280, y: 640, angle: 152, len: 820, spread: 0.3, op: 0.38 });
    submersible(S, { x: 1410, y: 640, s: 1.05, dir: -1 });
    station(S, { x: 1880, y: 1090, s: 0.95 });
    jelly(S, 2080, 300, 3.4, P.plum[300], 0.4);
    jelly(S, 1760, 180, 1.4, P.glow[400], 0.45);
    jelly(S, 2260, 620, 1.6, P.plum[400], 0.4);
    jelly(S, 1560, 380, 0.9, P.glow[300], 0.5);
    jelly(S, 980, 260, 0.8, P.plum[300], 0.3);
    ridge(S, { y: 1260, amp: 50, steps: 14, fill: '#05070F' });
    seaFans(S, { y: 1250, n: 6, x0: 1150, x1: 1640, color: '#05070F', size: 1.4 });
    particles(S, { n: 60, r: [2, 5], op: [0.1, 0.35], color: P.glow[300], area: [1200, 200, 2400, 1300], blur: 2 });
    bokeh(S, 26);
    vignette(S, 0.7, 0.75);
    return S.svg();
  },
  'exp-hobelovi-1': () => {
    const S = Scene(W, H, 11);
    water(S, [[0, '#1F5F7E'], [0.35, '#133D60'], [0.72, '#0A1632'], [1, '#05070F']]);
    rays(S, { n: 6, op: 0.22, tilt: 0.12 });
    particles(S, { n: 320 });
    ridge(S, { y: 720, amp: 90, fill: '#10224A', op: 0.9 });
    fishSchool(S, { cx: 1240, cy: 260, n: 40, rx: 220, ry: 70, dir: -1, s: 1.3, color: '#0B2140', op: 0.75 });
    lightCone(S, { x: 390, y: 340, angle: 32, len: 900, spread: 0.3, op: 0.45 });
    lightPool(S, 860, 720, 420, 160, '#CFEFFF', 0.22);
    sailingShip(S, { x: 860, y: 690, s: 1.05, tilt: -7, lit: [300, 120, 260] });
    ridge(S, { y: 880, amp: 50, steps: 10, fill: '#070B1C' });
    rocks(S, { y: 880, n: 10, color: '#05060E' });
    submersible(S, { x: 270, y: 340, s: 0.95, dir: 1 });
    jelly(S, 1420, 560, 0.9, P.plum[300], 0.4);
    bokeh(S, 16);
    vignette(S, 0.7);
    return S.svg();
  },
  'exp-hobelovi-2': () => {
    const S = Scene(W, H, 12);
    water(S, [[0, '#18496C'], [0.4, '#0F2C50'], [1, '#05070F']]);
    rays(S, { n: 4, op: 0.16, x0: 600, x1: 1600 });
    particles(S, { n: 260, r: [0.8, 2.6] });
    lightCone(S, { x: 1230, y: 300, angle: 160, len: 980, spread: 0.34, op: 0.5 });
    sailingShip(S, { x: 620, y: 700, s: 2.1, tilt: 4, lit: [180, 80, 260] });
    ridge(S, { y: 930, amp: 40, steps: 10, fill: '#060A18' });
    seaFans(S, { y: 930, n: 5, x0: 900, x1: 1600, color: '#060A18', size: 1.2 });
    rov(S, { x: 1310, y: 320, s: 1.1, dir: -1 });
    fishSchool(S, { cx: 420, cy: 220, n: 18, rx: 160, ry: 60, dir: 1, s: 1.8, color: '#0A1D3A', op: 0.7 });
    bokeh(S, 14);
    vignette(S, 0.75);
    return S.svg();
  },
  'exp-pohjataht-1': () => {
    const S = Scene(W, H, 21);
    water(S, [[0, '#1A4870'], [0.4, '#0E2650'], [0.8, '#070C22'], [1, '#04050D']]);
    rays(S, { n: 5, op: 0.15 });
    particles(S, { n: 300 });
    ridge(S, { y: 700, amp: 80, fill: '#0E1B44', op: 0.9 });
    steamer(S, { x: 760, y: 660, s: 1.25, tilt: 4, lit: [600, 100, 300], scan: 560 });
    ridge(S, { y: 860, amp: 40, steps: 10, fill: '#070B1C' });
    rocks(S, { y: 860, n: 8 });
    const r = rov(S, { x: 1320, y: 270, s: 0.95, dir: -1 });
    let beams = '';
    for (let i = 0; i < 7; i++) beams += `<path d="M${f(r.front[0])},${f(r.front[1])}L${f(820 + i * 40)},${f(560 + i * 18)}" stroke="${P.glow[400]}" stroke-opacity=".3" stroke-width="1.5"/>`;
    S.add(beams);
    jelly(S, 260, 260, 1.2, P.glow[400], 0.4);
    bokeh(S, 14);
    vignette(S, 0.7);
    return S.svg();
  },
  'exp-pohjataht-2': () => {
    const S = Scene(W, H, 22);
    water(S, [[0, '#14395E'], [0.5, '#0B1D40'], [1, '#04050D']]);
    particles(S, { n: 260, r: [0.8, 2.4] });
    lightCone(S, { x: 1400, y: 220, angle: 150, len: 1100, spread: 0.32, op: 0.45 });
    steamer(S, { x: 360, y: 640, s: 2.5, tilt: -6, lit: [760, 90, 220] });
    ridge(S, { y: 920, amp: 40, steps: 10, fill: '#060A18' });
    submersible(S, { x: 1460, y: 220, s: 0.85, dir: -1 });
    jelly(S, 1180, 560, 1.6, P.plum[300], 0.45);
    jelly(S, 1320, 760, 0.8, P.glow[400], 0.45);
    bokeh(S, 14);
    vignette(S, 0.75);
    return S.svg();
  },
  'exp-kuristiku-kroon-1': () => {
    const S = Scene(W, H, 31);
    water(S, [[0, '#0B1236'], [0.5, '#070A1E'], [1, '#04050D']]);
    particles(S, { n: 360, r: [0.5, 1.8], op: [0.1, 0.45] });
    ridge(S, { y: 640, amp: 160, fill: '#0C0F2A', op: 0.95 });
    chimney(S, { x: 1100, base: 840, h: 460, w: 120 });
    chimney(S, { x: 1290, base: 860, h: 330, w: 100 });
    chimney(S, { x: 960, base: 860, h: 260, w: 80 });
    lightCone(S, { x: 1360, y: 260, angle: 155, len: 1000, spread: 0.3, op: 0.4 });
    lightPool(S, 600, 780, 360, 140, '#CFEFFF', 0.2);
    bathyscaphe(S, { x: 560, y: 760, s: 0.95, tilt: -14 });
    ridge(S, { y: 860, amp: 50, steps: 10, fill: '#06060F' });
    tubeworms(S, { cx: 1120, cy: 872, n: 34, spread: 120 });
    tubeworms(S, { cx: 860, cy: 880, n: 16, spread: 60, scale: 0.8 });
    rov(S, { x: 1440, y: 260, s: 0.9, dir: -1 });
    jelly(S, 300, 300, 1.2, P.glow[400], 0.5);
    jelly(S, 420, 180, 0.7, P.plum[300], 0.45);
    vignette(S, 0.75);
    return S.svg();
  },
  'exp-kuristiku-kroon-2': () => {
    const S = Scene(W, H, 32);
    water(S, [[0, '#0A0F30'], [1, '#04050D']]);
    particles(S, { n: 300, r: [0.5, 2], op: [0.1, 0.45] });
    lightCone(S, { x: 200, y: 260, angle: 25, len: 1200, spread: 0.32, op: 0.42 });
    chimney(S, { x: 760, base: 980, h: 760, w: 220 });
    chimney(S, { x: 1150, base: 1000, h: 520, w: 170 });
    ridge(S, { y: 960, amp: 40, steps: 10, fill: '#06060F' });
    tubeworms(S, { cx: 760, cy: 990, n: 40, spread: 240, scale: 1.8 });
    tubeworms(S, { cx: 1250, cy: 1000, n: 20, spread: 130, scale: 1.5 });
    rov(S, { x: 200, y: 260, s: 1, dir: 1 });
    jelly(S, 1400, 300, 1.4, P.glow[400], 0.5);
    vignette(S, 0.75);
    return S.svg();
  },
  'exp-jaalind-1': () => {
    const S = Scene(W, H, 41);
    water(S, [[0, '#2F86B4'], [0.25, '#16507E'], [0.6, '#0A1C3E'], [1, '#04060F']]);
    rays(S, { n: 7, op: 0.3, color: '#D9F4FF', tilt: 0.05 });
    iceCeiling(S, { y: 150, amp: 50, brinicles: 6 });
    particles(S, { n: 280, color: '#E8F6FF' });
    ridge(S, { y: 760, amp: 100, fill: '#0D2148', op: 0.9 });
    lightPool(S, 900, 780, 460, 160, '#CFEFFF', 0.18);
    sailingShip(S, { x: 920, y: 790, s: 0.95, tilt: -4, intact: true, colors: { hull: '#1E2546', light: '#3E4C80', edge: '#8AA6D8', dark: '#0B1026' } });
    ridge(S, { y: 900, amp: 40, steps: 10, fill: '#060B1A' });
    lightCone(S, { x: 420, y: 470, angle: 40, len: 700, spread: 0.28, op: 0.35 });
    submersible(S, { x: 330, y: 470, s: 0.8, dir: 1 });
    jelly(S, 1350, 440, 1, P.plum[300], 0.4);
    vignette(S, 0.65);
    return S.svg();
  },
  'exp-jaalind-2': () => {
    const S = Scene(W, H, 42);
    water(S, [[0, '#3A93C0'], [0.35, '#1A5A88'], [0.75, '#0B2148'], [1, '#05081A']]);
    rays(S, { n: 6, op: 0.32, color: '#E2F7FF', tilt: -0.05 });
    iceCeiling(S, { y: 260, amp: 70, brinicles: 8 });
    particles(S, { n: 240, color: '#E8F6FF' });
    sailingShip(S, { x: 700, y: 1130, s: 1.5, tilt: 3, intact: true, colors: { hull: '#16203F', light: '#2E3C6E', edge: '#6F88C0', dark: '#0A0F24' } });
    submersible(S, { x: 1050, y: 470, s: 1.2, dir: -1 });
    fishSchool(S, { cx: 380, cy: 520, n: 30, rx: 200, ry: 60, dir: 1, s: 1.2, color: '#0E2A50', op: 0.7 });
    jelly(S, 1380, 700, 1.3, P.glow[400], 0.45);
    vignette(S, 0.6);
    return S.svg();
  },
  'exp-polaris-1': () => {
    const S = Scene(W, H, 51);
    water(S, deepWater);
    particles(S, { n: 360, r: [0.5, 2], op: [0.1, 0.5] });
    ridge(S, { y: 700, amp: 120, fill: '#0C1638', op: 0.95 });
    lightCone(S, { x: 1290, y: 340, angle: 158, len: 1000, spread: 0.3, op: 0.42 });
    steamer(S, { x: 760, y: 700, s: 1.2, tilt: -10, cranes: true, lit: [700, 100, 280] });
    ridge(S, { y: 880, amp: 50, steps: 10, fill: '#05070F' });
    rocks(S, { y: 880, n: 12 });
    submersible(S, { x: 1410, y: 340, s: 0.95, dir: -1 });
    jelly(S, 260, 300, 1.4, P.plum[300], 0.45);
    jelly(S, 420, 520, 0.7, P.glow[400], 0.5);
    bokeh(S, 12);
    vignette(S, 0.75);
    return S.svg();
  },
  'exp-polaris-2': () => {
    const S = Scene(W, H, 52);
    water(S, deepWater);
    particles(S, { n: 260 });
    steamer(S, { x: 900, y: 640, s: 2.3, tilt: -10, cranes: true, lit: [300, 80, 240], scan: 360 });
    ridge(S, { y: 930, amp: 40, steps: 10, fill: '#05070F' });
    const r = rov(S, { x: 260, y: 220, s: 0.9, dir: 1 });
    let beams = '';
    for (let i = 0; i < 8; i++) beams += `<path d="M${f(r.front[0])},${f(r.front[1])}L${f(520 + i * 50)},${f(480 + i * 28)}" stroke="${P.glow[400]}" stroke-opacity=".3" stroke-width="1.5"/>`;
    S.add(beams);
    bokeh(S, 10);
    vignette(S, 0.75);
    return S.svg();
  },
  'exp-amfoorad-1': () => {
    const S = Scene(W, H, 61);
    water(S, [[0, '#2C86BE'], [0.3, '#1B5E96'], [0.65, '#10336A'], [1, '#0A1838']]);
    rays(S, { n: 9, op: 0.32, color: '#E6F8FF', tilt: 0.1 });
    particles(S, { n: 260, color: '#EAF6FF' });
    fishSchool(S, { cx: 400, cy: 300, n: 60, rx: 260, ry: 90, dir: 1, s: 1.1, color: '#123A6E', op: 0.8 });
    ridge(S, { y: 720, amp: 60, fill: '#183A73', op: 0.9 });
    ridge(S, { y: 800, amp: 30, steps: 8, fill: '#1F4380' });
    amphoraPile(S, { cx: 820, cy: 800, rx: 330, ry: 80, n: 26, s: 1.3 });
    ridge(S, { y: 930, amp: 30, steps: 10, fill: '#13285A' });
    submersible(S, { x: 1360, y: 300, s: 0.8, dir: -1 });
    fishSchool(S, { cx: 1250, cy: 560, n: 20, rx: 140, ry: 50, dir: -1, s: 1.6, color: '#0F2D5C', op: 0.75 });
    vignette(S, 0.55);
    return S.svg();
  },
  'exp-amfoorad-2': () => {
    const S = Scene(W, H, 62);
    water(S, [[0, '#2A80B6'], [0.4, '#18568C'], [1, '#0C1F48']]);
    rays(S, { n: 7, op: 0.3, color: '#E6F8FF', tilt: -0.08 });
    particles(S, { n: 220, color: '#EAF6FF', r: [0.8, 2.6] });
    ridge(S, { y: 640, amp: 60, fill: '#1A4A86', op: 0.9 });
    amphoraPile(S, { cx: 800, cy: 820, rx: 620, ry: 150, n: 24, s: 2.1 });
    fishSchool(S, { cx: 1200, cy: 260, n: 34, rx: 240, ry: 80, dir: -1, s: 1.5, color: '#123A6E', op: 0.8 });
    vignette(S, 0.55);
    return S.svg();
  },
};

// ---------- maskott ----------
function mascot(variant) {
  const S = Scene(1200, 1200, variant === 'avastaja' ? 72 : 71);
  const g = S.id('m');
  S.def(`<radialGradient id="${g}b" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${P.plum[100]}"/><stop offset=".35" stop-color="${P.plum[300]}"/><stop offset=".75" stop-color="${P.plum[500]}"/><stop offset="1" stop-color="${P.plum[700]}"/></radialGradient>` +
    `<radialGradient id="${g}h"><stop offset="0" stop-color="${P.plum[300]}" stop-opacity=".55"/><stop offset=".6" stop-color="${P.plum[500]}" stop-opacity=".18"/><stop offset="1" stop-color="${P.plum[500]}" stop-opacity="0"/></radialGradient>`);
  S.add(`<circle cx="600" cy="520" r="520" fill="url(#${g}h)"/>`);
  // kombitsad
  let t = '';
  for (let i = 0; i < 7; i++) {
    const x = 400 + i * 66, len = 330 + (i % 3) * 60;
    let d = `M${x},640`;
    for (let k = 1; k <= 5; k++) d += `Q${x + (k % 2 ? 26 : -26)},${640 + (len / 5) * (k - 0.5)} ${x + (k === 5 ? 10 : 0)},${640 + (len / 5) * k}`;
    t += `<path d="${d}" stroke="${i % 2 ? P.plum[200] : P.plum[300]}" stroke-width="7" stroke-opacity=".75" fill="none" stroke-linecap="round"/>`;
    t += `<circle cx="${x + 10}" cy="${640 + len}" r="9" fill="${P.glow[400]}"/><circle cx="${x + 10}" cy="${640 + len}" r="22" fill="${P.glow[400]}" fill-opacity=".45" filter="url(#b6)"/>`;
  }
  if (variant === 'avastaja') {
    // lehvitav kombits + latern
    t += `<path d="M300,600Q200,560 190,460Q185,400 230,380" stroke="${P.plum[200]}" stroke-width="14" fill="none" stroke-linecap="round"/>`;
    t += `<path d="M900,600Q990,640 1000,720L1000,760" stroke="${P.plum[200]}" stroke-width="12" fill="none" stroke-linecap="round"/>` +
      `<circle cx="1000" cy="820" r="90" fill="${P.glow[400]}" fill-opacity=".45" filter="url(#b30)"/>` +
      `<rect x="962" y="760" width="76" height="110" rx="20" fill="${P.abyss[600]}"/><rect x="974" y="776" width="52" height="78" rx="14" fill="${P.glow[300]}"/>` +
      `<circle cx="1000" cy="815" r="18" fill="#F4FFFB"/>`;
  }
  // suukäpad
  let arms = '';
  for (let i = 0; i < 3; i++) {
    const x = 540 + i * 60;
    arms += `<path d="M${x},630C${x - 40},720 ${x + 40},780 ${x},880C${x - 30},940 ${x + 20},990 ${x + 6},1030" stroke="${P.plum[400]}" stroke-width="30" stroke-opacity=".55" fill="none" stroke-linecap="round"/>`;
  }
  S.add(`<g>${t}${arms}</g>`);
  // kelluke
  const bell = 'M250,600C240,330 400,170 600,170C800,170 960,330 950,600Q895,650 832,606Q775,660 716,610Q658,664 600,612Q542,664 484,610Q425,660 368,606Q305,650 250,600Z';
  S.add(`<path d="${bell}" fill="url(#${g}b)" fill-opacity=".96"/>` +
    `<path d="M330,520C330,360 440,260 600,250" stroke="#fff" stroke-opacity=".5" stroke-width="22" fill="none" stroke-linecap="round"/>` +
    `<path d="M300,590Q440,540 600,560Q760,540 900,590" stroke="${P.plum[700]}" stroke-opacity=".35" stroke-width="10" fill="none"/>`);
  for (const [x, y, r] of [[760, 300, 14], [820, 380, 10], [700, 250, 8], [430, 340, 7]]) {
    S.add(`<circle cx="${x}" cy="${y}" r="${r * 2.4}" fill="${P.glow[400]}" fill-opacity=".45" filter="url(#b6)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${P.glow[300]}"/>`);
  }
  // nägu
  const eye = (x, wink) => wink
    ? `<path d="M${x - 34},462Q${x},432 ${x + 34},462" stroke="${P.abyss[900]}" stroke-width="16" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="${x}" cy="460" rx="34" ry="44" fill="${P.abyss[900]}"/><circle cx="${x + 11}" cy="442" r="13" fill="#fff"/><circle cx="${x - 12}" cy="476" r="6" fill="#fff" fill-opacity=".8"/>`;
  S.add(eye(500, false) + eye(700, variant === 'avastaja'));
  S.add(`<ellipse cx="432" cy="520" rx="38" ry="22" fill="${P.coral[400]}" fill-opacity=".55"/><ellipse cx="768" cy="520" rx="38" ry="22" fill="${P.coral[400]}" fill-opacity=".55"/>`);
  S.add(`<path d="M560,520Q600,560 640,520" stroke="${P.abyss[900]}" stroke-width="12" fill="none" stroke-linecap="round"/>`);
  if (variant === 'avastaja') {
    S.add(`<path d="M360,300Q600,190 840,300" stroke="${P.abyss[700]}" stroke-width="26" fill="none" stroke-linecap="round"/>` +
      `<circle cx="600" cy="232" r="38" fill="${P.abyss[600]}"/><circle cx="600" cy="232" r="24" fill="#F4FFFB"/>` +
      `<circle cx="600" cy="232" r="70" fill="${P.glow[300]}" fill-opacity=".45" filter="url(#b14)"/>`);
  }
  return S.svg();
}

// ---------- sonarikaardid (pikslipõhine, müra + varjutus) ----------
const colormap = [[0, [10, 14, 40]], [0.25, [30, 40, 110]], [0.45, [70, 52, 150]], [0.62, [126, 64, 166]], [0.78, [196, 140, 224]], [0.9, [60, 240, 177]], [1, [233, 255, 247]]];
function cmap(t) {
  t = clamp(t, 0, 1);
  for (let i = 1; i < colormap.length; i++) {
    if (t <= colormap[i][0]) {
      const [t0, c0] = colormap[i - 1], [t1, c1] = colormap[i];
      const k = (t - t0) / (t1 - t0);
      return c0.map((v, j) => lerp(v, c1[j], k));
    }
  }
  return colormap[colormap.length - 1][1];
}

const SONAR = {
  hobelovi: { seed: 101, len: 0.42, beam: 0.05, heading: -18, label: 'HÕBELÕVI', depth: '118 m', type: 'galeon' },
  pohjataht: { seed: 102, len: 0.56, beam: 0.042, heading: 12, label: 'PÕHJATÄHT', depth: '86 m', type: 'aurik' },
  'kuristiku-kroon': { seed: 103, len: 0.3, beam: 0.035, heading: 35, label: 'KURISTIKU KROON', depth: '6100 m', type: 'batüskaaf', vents: true },
  jaalind: { seed: 104, len: 0.46, beam: 0.055, heading: -30, label: 'JÄÄLIND', depth: '310 m', type: 'parklaev' },
  polaris: { seed: 105, len: 0.62, beam: 0.045, heading: 22, label: 'POLARIS MERIDIAN', depth: '1240 m', type: 'kaubalaev' },
  amfoorad: { seed: 106, len: 0.24, beam: 0.06, heading: -8, label: 'AMFOORADE LAEV', depth: '62 m', type: 'rooma kaubalaev' },
};

async function sonarMap(key) {
  const cfg = SONAR[key];
  const w = W, h = H;
  const N = makeNoise(cfg.seed);
  const R = rng(cfg.seed + 7);
  const hd = (cfg.heading * Math.PI) / 180;
  const cx = 0.5 + (R() - 0.5) * 0.08, cy = (0.5 + (R() - 0.5) * 0.08) * (h / w);
  const debris = Array.from({ length: 26 }, () => [cx + (R() - 0.5) * 0.5, cy + (R() - 0.5) * 0.35, 0.004 + R() * 0.01, 0.15 + R() * 0.3]);
  const vents = cfg.vents ? Array.from({ length: 5 }, () => [0.2 + R() * 0.6, (0.2 + R() * 0.6) * (h / w), 0.02 + R() * 0.03]) : [];
  const height = (u, v) => {
    let z = 0.42 + 0.18 * N.fbm(u * 3, v * 3, 5) + 0.12 * (v - 0.5) + 0.03 * N.fbm(u * 18, v * 18, 2);
    // laev
    const dx = u - cx, dy = v - cy;
    const a = dx * Math.cos(hd) + dy * Math.sin(hd);
    const b = -dx * Math.sin(hd) + dy * Math.cos(hd);
    const L = cfg.len / 2;
    if (Math.abs(a) < L * 1.15) {
      const t = a / L;
      const width = cfg.beam * (t > 0.55 ? Math.max(0, 1 - ((t - 0.55) / 0.45) ** 2) : t < -0.85 ? 1 - ((-t - 0.85) / 0.3) : 1);
      const d = Math.abs(b) / Math.max(width, 1e-4);
      if (d < 1.0 && Math.abs(t) <= 1) z += 0.22 * Math.sqrt(1 - d * d) * (Math.abs(t + 0.1) < 0.06 ? 0.55 : 1) + (Math.abs(t - 0.3) < 0.08 && d < 0.5 ? 0.06 : 0);
      else if (d < 2.2) z -= 0.03 * (1 - Math.abs(d - 1.6) / 0.6);
    }
    for (const [x, y, r, hh] of debris) { const dd = ((u - x) ** 2 + (v - y) ** 2) / (r * r); if (dd < 4) z += hh * 0.12 * Math.exp(-dd); }
    for (const [x, y, r] of vents) { const dd = ((u - x) ** 2 + (v - y) ** 2) / (r * r); if (dd < 6) z += 0.3 * Math.exp(-dd); }
    return z;
  };
  const buf = Buffer.alloc(w * h * 3);
  const hf = new Float32Array((w + 1) * (h + 1));
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) hf[y * (w + 1) + x] = height(x / w, y / w);
  const L = [-0.6, -0.7, 0.6];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const z = hf[y * (w + 1) + x];
      const gx = (hf[y * (w + 1) + x + 1] - z) * w * 0.9;
      const gy = (hf[(y + 1) * (w + 1) + x] - z) * w * 0.9;
      const nl = Math.hypot(gx, gy, 1);
      const shade = clamp((-gx * L[0] - gy * L[1] + L[2]) / nl / 1.1, 0, 1);
      const c = cmap((z - 0.25) / 0.6);
      // kontuurjooned
      const k = 40;
      const fr = Math.abs(((z * k) % 1 + 1) % 1 - 0.5);
      const gm = Math.hypot(gx, gy) / w * k + 1e-6;
      const line = clamp(1.4 - (0.5 - fr) / gm, 0, 1) * 0.35;
      const m = 0.35 + shade * 0.85;
      const i = (y * w + x) * 3;
      buf[i] = clamp(c[0] * m + line * 120, 0, 255);
      buf[i + 1] = clamp(c[1] * m + line * 120, 0, 255);
      buf[i + 2] = clamp(c[2] * m + line * 140, 0, 255);
    }
  }
  // ülekate: võrk, mõõtkava, sildid (tekst kontuuridena)
  let o = '';
  for (let gx = 100; gx < w; gx += 100) o += `<path d="M${gx},0V${h}" stroke="#ECEAF7" stroke-opacity=".08"/>`;
  for (let gy = 100; gy < h; gy += 100) o += `<path d="M0,${gy}H${w}" stroke="#ECEAF7" stroke-opacity=".08"/>`;
  o += `<rect x="40" y="40" width="560" height="120" rx="14" fill="${P.abyss[950]}" fill-opacity=".72"/>`;
  o += txt(`MBES SKANN // ${cfg.label}`, 66, 88, 26, P.text.primary);
  o += txt(`SÜGAVUS ${cfg.depth}  ·  TÜÜP ${cfg.type.toUpperCase()}`, 66, 130, 18, P.glow[400]);
  o += `<rect x="${w - 340}" y="${h - 110}" width="300" height="70" rx="12" fill="${P.abyss[950]}" fill-opacity=".72"/>`;
  o += `<path d="M${w - 312},${h - 66}h200" stroke="#ECEAF7" stroke-width="4"/><path d="M${w - 312},${h - 74}v16M${w - 112},${h - 74}v16" stroke="#ECEAF7" stroke-width="4"/>`;
  o += txt('50 m', w - 96, h - 58, 20, P.text.primary);
  const lg = 'sg' + key;
  o += `<defs><linearGradient id="${lg}" x1="0" y1="1" x2="0" y2="0">${colormap.map(([t, c]) => `<stop offset="${t}" stop-color="rgb(${c.join(',')})"/>`).join('')}</linearGradient></defs>`;
  o += `<rect x="${w - 70}" y="200" width="22" height="360" rx="6" fill="url(#${lg})"/>`;
  o += txt('MADAL', w - 80, 190, 14, P.text.muted, 1, 'end') + txt('SÜGAV', w - 80, 578, 14, P.text.muted, 1, 'end');
  o += `<g transform="translate(${w - 80} 680)"><circle r="34" fill="${P.abyss[950]}" fill-opacity=".7"/><path d="M0,-24L9,8L0,2L-9,8Z" fill="${P.glow[400]}"/></g>` + txt('N', w - 80, 640, 18, P.text.primary, 1, 'middle');
  const cxp = cx * w, cyp = cy * w;
  o += `<circle cx="${f(cxp)}" cy="${f(cyp)}" r="${cfg.len * w * 0.62}" fill="none" stroke="${P.glow[400]}" stroke-opacity=".5" stroke-width="2" stroke-dasharray="10 10"/>`;
  const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${o}</svg>`);
  return sharp(buf, { raw: { width: w, height: h, channels: 3 } }).composite([{ input: overlay }]).png().toBuffer();
}

// ---------- tekstuur: kontuurjooned läbipaistval taustal ----------
async function contourTexture() {
  const w = 1600, h = 1000;
  const N = makeNoise(909);
  const buf = Buffer.alloc(w * h * 4);
  const k = 14;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const z = N.fbm(x / 520, y / 520, 4);
      const zx = N.fbm((x + 1) / 520, y / 520, 4), zy = N.fbm(x / 520, (y + 1) / 520, 4);
      const gm = Math.hypot(zx - z, zy - z) * k + 1e-6;
      const v = z * k;
      const fr = Math.abs(((v % 1) + 1) % 1 - 0.5);
      const a = clamp(1.2 - (0.5 - fr) / gm, 0, 1);
      const major = Math.abs(Math.round(v) % 5) === 0;
      const i = (y * w + x) * 4;
      const c = major ? [60, 240, 177] : [180, 125, 216];
      buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
      buf[i + 3] = Math.round(a * (major ? 150 : 90));
    }
  }
  return sharp(buf, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

// ---------- väljund ----------
const SIZES = {
  hero: [640, 1024, 1600, 2400],
  exp: [480, 800, 1200, 1600],
  mascot: [400, 800],
  sonar: [480, 800, 1600],
  texture: [800, 1600],
};
const manifest = [];
async function emit(name, input, sizes, { alpha = false } = {}) {
  const t0 = Date.now();
  const base = sharp(input, { density: 72, limitInputPixels: false });
  const png = await base.png({ compressionLevel: 9, palette: false }).toBuffer();
  fs.writeFileSync(path.join(OUT_ORIG, `${name}.png`), png);
  const meta = await sharp(png).metadata();
  const files = [];
  for (const wdt of sizes) {
    const img = sharp(png).resize({ width: wdt });
    const webp = await img.clone().webp({ quality: alpha ? 82 : 76, effort: 5, alphaQuality: 90 }).toBuffer();
    const avif = await img.clone().avif({ quality: alpha ? 60 : 52, effort: 4 }).toBuffer();
    for (const [ext, b] of [['webp', webp], ['avif', avif]]) {
      const fn = `${name}-${wdt}.${ext}`;
      fs.writeFileSync(path.join(OUT_WEB, fn), b);
      fs.writeFileSync(path.join(OUT_SITE, fn), b);
      files.push({ fn, kb: Math.round(b.length / 1024) });
    }
  }
  manifest.push({ name, width: meta.width, height: meta.height, pngKb: Math.round(png.length / 1024), files });
  console.log(`${name.padEnd(26)} ${meta.width}x${meta.height}  png ${Math.round(png.length / 1024)} KB  (${Date.now() - t0} ms)`);
}

const only = process.argv[2];
const want = (n) => !only || n.startsWith(only);
for (const [name, fn] of Object.entries(scenes)) {
  if (want(name)) await emit(name, Buffer.from(fn()), name.startsWith('hero') ? SIZES.hero : SIZES.exp);
}
for (const v of ['tervitab', 'avastaja']) if (want(`meduus-${v}`)) await emit(`meduus-${v}`, Buffer.from(mascot(v)), SIZES.mascot, { alpha: true });
for (const key of Object.keys(SONAR)) if (want(`sonar-${key}`)) await emit(`sonar-${key}`, await sonarMap(key), SIZES.sonar);
if (want('tekstuur')) await emit('tekstuur-kontuur', await contourTexture(), SIZES.texture, { alpha: true });

// sotsiaalmeedia eelvaade (Open Graph) — hero + logo
if (want('og')) {
  const hero = await sharp(path.join(OUT_ORIG, 'hero-abyss.png')).resize(1200, 630, { fit: 'cover', position: 'right' }).toBuffer();
  const logo = await sharp(path.join(root, 'moodul1/logo/png/nautilus-big-horizontal-dark.png')).resize({ width: 560 }).toBuffer();
  const og = await sharp(hero).composite([{ input: logo, left: 60, top: 60 }]).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  fs.writeFileSync(path.join(OUT_SITE, 'og-image.jpg'), og);
  fs.writeFileSync(path.join(OUT_WEB, 'og-image.jpg'), og);
}

if (!only) fs.writeFileSync(path.join(root, 'moodul2', 'manifest.json'), JSON.stringify(manifest, null, 2));
