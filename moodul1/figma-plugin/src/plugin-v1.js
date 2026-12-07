/* Nautilus — Figma disainifaili generaator (moodul 1).
 * Käivita Figma Desktopis: Plugins → Development → Import plugin from manifest… → manifest.json
 * Plugin loob: kaane, disainisüsteemi (Variables, tekstistiilid, logod, ikoonid, komponendid),
 * 5 lehte × 3 seadet (1920 / 768 / 390), mobiilimenüü, heleda teema variandi ja prototüübi lingid.
 * ASSETS (pildid base64, logod, ikoonid, andmed) lisab build.mjs faili algusesse.
 */
/* global figma, ASSETS */

// ======================================================================
// 1. Värvid ja muutujad (Figma Variables)
// ======================================================================
const C = {
  'abyss-950': '#04050D', 'abyss-900': '#080B1D', 'abyss-800': '#0E1330', 'abyss-700': '#161C44', 'abyss-600': '#222A5E', 'abyss-500': '#36407F',
  'plum-50': '#F6EEFB', 'plum-100': '#EBDDF7', 'plum-200': '#DCC2F0', 'plum-300': '#C9A0E6', 'plum-400': '#B47DD8', 'plum-500': '#9B5BC4',
  'plum-600': '#7E40A6', 'plum-700': '#622F83', 'plum-800': '#45205D', 'plum-900': '#2A1238',
  'glow-300': '#93F8D5', 'glow-400': '#3CF0B1', 'glow-500': '#19C98D', 'glow-600': '#0F9A6B',
  'coral-400': '#FF8A9B', text: '#ECEAF7', 'text-muted': '#B4B6D8', 'text-subtle': '#8C91BD',
  white: '#FFFFFF', black: '#000000', star: '#FFD27A', fold: '#FF4D6D',
};
// semantilised (teema) muutujad: [nimi, tume, hele]
const THEME = [
  ['bg/page', 'abyss-900', 'plum-50'], ['bg/deep', 'abyss-950', 'white'], ['bg/surface', 'abyss-800', 'white'],
  ['bg/raised', 'abyss-700', 'plum-100'], ['line/strong', 'abyss-600', 'plum-200'],
  ['text/primary', 'text', 'abyss-800'], ['text/muted', 'text-muted', 'plum-800'], ['text/subtle', 'text-subtle', 'abyss-500'],
  ['text/link', 'plum-200', 'plum-700'], ['text/accent', 'glow-300', 'glow-600'], ['accent/glow', 'glow-400', 'glow-500'],
];
const SEM = { 'abyss-900': 'bg/page', 'abyss-950': 'bg/deep', 'abyss-800': 'bg/surface', 'abyss-700': 'bg/raised', 'abyss-600': 'line/strong', text: 'text/primary', 'text-muted': 'text/muted', 'text-subtle': 'text/subtle', 'plum-200': 'text/link', 'glow-300': 'text/accent', 'glow-400': 'accent/glow' };
const PRIM = {}; const VARS = {};
let THEME_COLLECTION = null; let LIGHT_MODE = null;

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}
function rgba(token, a) { return Object.assign(rgb(C[token] || token), { a: a == null ? 1 : a }); }

function setupVariables() {
  try {
    const prim = figma.variables.createVariableCollection('Nautilus / Primitiivid');
    const pm = prim.modes[0].modeId; prim.renameMode(pm, 'Väärtus');
    for (const k of Object.keys(C)) {
      if (k === 'fold' || k === 'star') continue;
      const v = figma.variables.createVariable(`color/${k}`, prim, 'COLOR');
      v.setValueForMode(pm, rgba(k, 1));
      PRIM[k] = v;
    }
    const spacing = [4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 128];
    for (const s of spacing) figma.variables.createVariable(`space/${s}`, prim, 'FLOAT').setValueForMode(pm, s);
    for (const [n, r] of [['sm', 12], ['md', 20], ['lg', 28], ['pill', 999]]) figma.variables.createVariable(`radius/${n}`, prim, 'FLOAT').setValueForMode(pm, r);

    const theme = figma.variables.createVariableCollection('Nautilus / Teema');
    const dark = theme.modes[0].modeId; theme.renameMode(dark, 'Tume');
    const light = theme.addMode('Hele');
    for (const [name, d, l] of THEME) {
      const v = figma.variables.createVariable(name, theme, 'COLOR');
      v.setValueForMode(dark, figma.variables.createVariableAlias(PRIM[d]));
      v.setValueForMode(light, figma.variables.createVariableAlias(PRIM[l]));
      VARS[name] = v;
    }
    THEME_COLLECTION = theme; LIGHT_MODE = light;
  } catch (e) { log('Variables', e); }
}

function solid(token, opacity) {
  let p = { type: 'SOLID', color: rgb(C[token] || token), opacity: opacity == null ? 1 : opacity };
  const v = VARS[SEM[token]] || PRIM[token];
  if (v) { try { p = figma.variables.setBoundVariableForPaint(p, 'color', v); } catch (e) { /* jätame sidumata */ } }
  return p;
}
// angle: 'v' ülevalt alla, 'h' vasakult paremale, 'd' diagonaal
function grad(stops, dir) {
  const t = dir === 'h' ? [[1, 0, 0], [0, 1, 0]] : dir === 'd' ? [[0.5, 0.5, 0], [-0.5, 0.5, 0.5]] : [[0, 1, 0], [-1, 0, 1]];
  return { type: 'GRADIENT_LINEAR', gradientTransform: t, gradientStops: stops.map((s) => ({ position: s[0], color: rgba(s[1], s[2]) })) };
}
function imgPaint(key, opacity, mode) {
  return { type: 'IMAGE', imageHash: HASH[key], scaleMode: mode || 'FILL', opacity: opacity == null ? 1 : opacity };
}
function shadow(token, a, y, blur, spread) {
  return { type: 'DROP_SHADOW', color: rgba(token, a), offset: { x: 0, y }, radius: blur, spread: spread || 0, visible: true, blendMode: 'NORMAL' };
}
function setEffects(node, effects) {
  try { node.effects = effects; } catch (e) {
    try { node.effects = effects.map((ef) => (ef.type === 'BACKGROUND_BLUR' ? Object.assign({ blurType: 'NORMAL' }, ef) : ef)); } catch (e2) {
      try { node.effects = effects.filter((ef) => ef.type === 'DROP_SHADOW'); } catch (e3) { /* ei sea */ }
    }
  }
}

// ======================================================================
// 2. Fondid ja tekstistiilid
// ======================================================================
const FAM = { display: 'Unbounded', body: 'Manrope', mono: 'JetBrains Mono' };
const FONT = {};
async function loadFont(family, style) {
  const key = `${family}|${style}`;
  const tries = [{ family, style }, { family, style: style.replace('SemiBold', 'Semi Bold').replace('ExtraBold', 'Extra Bold') }, { family: 'Inter', style: style.replace('SemiBold', 'Semi Bold') }, { family: 'Inter', style: 'Regular' }];
  for (const f of tries) {
    try { await figma.loadFontAsync(f); FONT[key] = f; return; } catch (e) { /* proovi järgmist */ }
  }
}
const TS = {
  hero: { f: 'display', s: 'SemiBold', size: { D: 86, T: 62, M: 40 }, lh: 104, ls: -3, label: 'Pealkiri / Hero' },
  h1: { f: 'display', s: 'SemiBold', size: { D: 68, T: 52, M: 36 }, lh: 105, ls: -2.5, label: 'Pealkiri / H1' },
  h2: { f: 'display', s: 'SemiBold', size: { D: 52, T: 40, M: 30 }, lh: 110, ls: -2, label: 'Pealkiri / H2' },
  h3: { f: 'display', s: 'SemiBold', size: { D: 21, T: 21, M: 20 }, lh: 120, ls: 0, label: 'Pealkiri / H3 (kaart)' },
  h4: { f: 'display', s: 'SemiBold', size: { D: 17, T: 17, M: 17 }, lh: 125, ls: 0, label: 'Pealkiri / H4' },
  slide: { f: 'display', s: 'SemiBold', size: { D: 42, T: 34, M: 27 }, lh: 110, ls: -1, label: 'Pealkiri / Slaid' },
  stat: { f: 'display', s: 'SemiBold', size: { D: 32, T: 22, M: 20 }, lh: 115, ls: 0, label: 'Number / Statistika' },
  price: { f: 'display', s: 'SemiBold', size: { D: 22, T: 22, M: 21 }, lh: 110, ls: 0, label: 'Number / Hind' },
  priceLg: { f: 'display', s: 'SemiBold', size: { D: 32, T: 32, M: 30 }, lh: 100, ls: 0, label: 'Number / Hind suur' },
  navM: { f: 'display', s: 'SemiBold', size: { D: 24, T: 24, M: 24 }, lh: 120, ls: 0, label: 'Menüü / Mobiil' },
  lead: { f: 'body', s: 'Regular', size: { D: 20, T: 18, M: 17 }, lh: 165, ls: 0, label: 'Tekst / Juhatus' },
  body: { f: 'body', s: 'Regular', size: { D: 17, T: 16, M: 16 }, lh: 165, ls: 0, label: 'Tekst / Põhitekst' },
  small: { f: 'body', s: 'Regular', size: { D: 15, T: 15, M: 14 }, lh: 155, ls: 0, label: 'Tekst / Väike' },
  strong: { f: 'body', s: 'Bold', size: { D: 15, T: 15, M: 15 }, lh: 140, ls: 0, label: 'Tekst / Rasvane' },
  button: { f: 'body', s: 'Bold', size: { D: 15, T: 15, M: 15 }, lh: 110, ls: 1, label: 'Nupp / Silt' },
  eyebrow: { f: 'mono', s: 'Medium', size: { D: 13, T: 13, M: 12 }, lh: 130, ls: 16, upper: true, label: 'Mono / Ülapealkiri' },
  monoSm: { f: 'mono', s: 'Medium', size: { D: 12, T: 12, M: 11 }, lh: 130, ls: 10, upper: true, label: 'Mono / Silt' },
  mono: { f: 'mono', s: 'Medium', size: { D: 14, T: 14, M: 13 }, lh: 130, ls: 0, label: 'Mono / Andmed' },
};
const STYLE = {};
async function setupTextStyles() {
  for (const t of Object.values(TS)) await loadFont(FAM[t.f], t.s);
  for (const k of Object.keys(TS)) {
    const t = TS[k];
    const sizes = [...new Set(Object.values(t.size))];
    for (const bp of ['D', 'T', 'M']) {
      const size = t.size[bp];
      const id = `${k}|${size}`;
      if (!STYLE[id]) {
        try {
          const st = figma.createTextStyle();
          st.name = sizes.length > 1 ? `${t.label} — ${{ D: 'Desktop', T: 'Tablet', M: 'Mobiil' }[bp]} ${size}` : `${t.label} ${size}`;
          st.fontName = FONT[`${FAM[t.f]}|${t.s}`];
          st.fontSize = size;
          st.lineHeight = { value: t.lh, unit: 'PERCENT' };
          st.letterSpacing = { value: t.ls || 0, unit: 'PERCENT' };
          if (t.upper) st.textCase = 'UPPER';
          STYLE[id] = st;
        } catch (e) { log('TextStyle', e); }
      }
      STYLE[`${k}|${bp}`] = STYLE[id];
    }
  }
}

// ======================================================================
// 3. Sõlmede ehitajad (auto-layout DSL)
// ======================================================================
const SIZE = new WeakMap();
const PENDING = [];
let BP = null;
const BPS = {
  D: { key: 'D', name: 'Desktop', w: 1920, fold: 1080, gutter: 240, header: 84, cols: 3, gap: 32, sec: 128 },
  T: { key: 'T', name: 'Tablet', w: 768, fold: 1024, gutter: 32, header: 68, cols: 2, gap: 24, sec: 88 },
  M: { key: 'M', name: 'Mobiil', w: 390, fold: 844, gutter: 20, header: 68, cols: 1, gap: 20, sec: 64 },
};
const inner = () => BP.w - 2 * BP.gutter;
const isD = () => BP.key === 'D';
const isM = () => BP.key === 'M';
const pick = (d, t, m) => (BP.key === 'D' ? d : BP.key === 'T' ? t : m);

const ERRORS = [];
function log(where, e) { ERRORS.push(`${where}: ${e && e.message ? e.message : e}`); }

function pad(p) {
  if (p == null) return [0, 0, 0, 0];
  if (typeof p === 'number') return [p, p, p, p];
  if (p.length === 2) return [p[0], p[1], p[0], p[1]];
  return p;
}
function applySize(n) {
  const s = SIZE.get(n);
  if (!s) return;
  const auto = n.parent && n.parent.layoutMode && n.parent.layoutMode !== 'NONE';
  try {
    if (s.abs && auto) { n.layoutPositioning = 'ABSOLUTE'; n.x = s.abs[0]; n.y = s.abs[1]; }
    else if (s.abs) { n.x = s.abs[0]; n.y = s.abs[1]; }
    if (s.w === 'fill' && auto && !s.abs) n.layoutSizingHorizontal = 'FILL';
    if (s.h === 'fill' && auto && !s.abs) n.layoutSizingVertical = 'FILL';
    if (n.type === 'TEXT') n.textAutoResize = s.w === 'fill' || typeof s.w === 'number' ? 'HEIGHT' : 'WIDTH_AND_HEIGHT';
    if (s.grow && auto) n.layoutGrow = 1;
  } catch (e) { log(`size ${n.name}`, e); }
}
function add(parent, kids) {
  for (const k of [].concat(kids).flat(3)) {
    if (!k) continue;
    parent.appendChild(k);
    applySize(k);
  }
  return parent;
}
function paints(fill) {
  if (!fill) return [];
  return (Array.isArray(fill) ? fill : [fill]).map((p) => (typeof p === 'string' ? solid(p) : p));
}
// F = raam (frame). o: dir 'H'|'V', gap, pad, w, h ('fill'|'hug'|number), align, cross, fill, radius, stroke [token, opacity, weight], dash, effects, clip, wrap, abs [x,y]
function F(name, o, kids) {
  o = o || {};
  const f = o.component ? figma.createComponent() : figma.createFrame();
  f.name = name;
  f.fills = paints(o.fill);
  if (o.dir) {
    f.layoutMode = o.dir === 'H' ? 'HORIZONTAL' : 'VERTICAL';
    f.itemSpacing = o.gap || 0;
    const p = pad(o.pad);
    f.paddingTop = p[0]; f.paddingRight = p[1]; f.paddingBottom = p[2]; f.paddingLeft = p[3];
    f.primaryAxisAlignItems = { start: 'MIN', center: 'CENTER', end: 'MAX', between: 'SPACE_BETWEEN' }[o.align || 'start'];
    f.counterAxisAlignItems = { start: 'MIN', center: 'CENTER', end: 'MAX', baseline: 'BASELINE' }[o.cross || 'start'];
    if (o.wrap && o.dir === 'H') { f.layoutWrap = 'WRAP'; f.counterAxisSpacing = o.wrapGap != null ? o.wrapGap : o.gap || 0; }
  }
  f.resize(typeof o.w === 'number' ? o.w : 100, typeof o.h === 'number' ? o.h : 100);
  if (o.dir) {
    f.layoutSizingHorizontal = typeof o.w === 'number' || o.w === 'fill' ? 'FIXED' : 'HUG';
    f.layoutSizingVertical = typeof o.h === 'number' || o.h === 'fill' ? 'FIXED' : 'HUG';
  }
  if (o.radius != null) f.cornerRadius = o.radius;
  if (o.stroke) { f.strokes = [solid(o.stroke[0], o.stroke[1])]; f.strokeWeight = o.stroke[2] || 1; f.strokeAlign = 'INSIDE'; if (o.dash) f.dashPattern = o.dash; }
  if (o.effects) setEffects(f, o.effects);
  f.clipsContent = !!o.clip;
  if (o.opacity != null) f.opacity = o.opacity;
  add(f, kids || []);
  SIZE.set(f, { w: o.w, h: o.h, abs: o.abs, grow: o.grow });
  return f;
}
const H = (name, o, kids) => F(name, Object.assign({ dir: 'H' }, o), kids);
const V = (name, o, kids) => F(name, Object.assign({ dir: 'V' }, o), kids);

// T = tekst. key = tekstistiil, o: color, opacity, w ('fill'|number), align, name
function T(str, key, o) {
  o = o || {};
  const st = TS[key];
  const t = figma.createText();
  t.fontName = FONT[`${FAM[st.f]}|${st.s}`];
  t.characters = String(str);
  t.fontSize = st.size[BP.key];
  t.lineHeight = { value: st.lh, unit: 'PERCENT' };
  t.letterSpacing = { value: st.ls || 0, unit: 'PERCENT' };
  if (st.upper) t.textCase = 'UPPER';
  t.fills = [solid(o.color || 'text', o.opacity)];
  if (o.align) t.textAlignHorizontal = o.align;
  t.name = o.name || String(str).slice(0, 48);
  if (typeof o.w === 'number') { t.resize(o.w, t.height); t.textAutoResize = 'HEIGHT'; }
  const style = STYLE[`${key}|${BP.key}`];
  if (style) PENDING.push(applyTextStyle(t, style));
  SIZE.set(t, { w: o.w, abs: o.abs, grow: o.grow });
  return t;
}
async function applyTextStyle(t, style) {
  try {
    if (t.setTextStyleIdAsync) await t.setTextStyleIdAsync(style.id);
    else t.textStyleId = style.id;
  } catch (e) { /* stiil jääb sidumata, väärtused on juba seatud */ }
}
function R(name, w, h, o) {
  o = o || {};
  const r = figma.createRectangle();
  r.name = name;
  r.resize(w, h);
  r.fills = paints(o.fill);
  if (o.radius != null) r.cornerRadius = o.radius;
  if (o.stroke) { r.strokes = [solid(o.stroke[0], o.stroke[1])]; r.strokeWeight = o.stroke[2] || 1; }
  if (o.effects) setEffects(r, o.effects);
  SIZE.set(r, { w: o.w, h: o.h, abs: o.abs });
  return r;
}
function IMG(key, w, h, o) { return R(`Pilt / ${key}`, w, h, Object.assign({}, o, { fill: [imgPaint(key)] })); }
function E(name, d, o) {
  o = o || {};
  const e = figma.createEllipse();
  e.name = name; e.resize(d, d);
  e.fills = paints(o.fill);
  if (o.stroke) { e.strokes = [solid(o.stroke[0], o.stroke[1])]; e.strokeWeight = o.stroke[2] || 1; }
  if (o.effects) setEffects(e, o.effects);
  SIZE.set(e, { abs: o.abs });
  return e;
}

// ======================================================================
// 4. Varad: pildid, logod, ikoonid
// ======================================================================
const HASH = {};
const ICON = {};
const LOGO = {};
function setupImages() {
  for (const k of Object.keys(ASSETS.images)) {
    try { HASH[k] = figma.createImage(figma.base64Decode(ASSETS.images[k])).hash; } catch (e) { log(`pilt ${k}`, e); }
  }
}
function logoNode(key, width) {
  const n = figma.createNodeFromSvg(ASSETS.logos[key]);
  n.name = `Logo / ${key}`;
  n.rescale(width / n.width);
  n.fills = [];
  SIZE.set(n, {});
  return n;
}
function I(name, size, color) {
  const comp = ICON[name];
  if (!comp) return R(`ikoon-puudub-${name}`, size || 20, size || 20, {});
  const inst = comp.createInstance();
  inst.name = `ikoon/${name}`;
  inst.rescale((size || 20) / 24);
  if (color) {
    for (const v of inst.findAll((n) => 'strokes' in n && n.strokes && n.strokes.length > 0)) {
      try { v.strokes = [solid(color)]; } catch (e) { /* jätame */ }
    }
  }
  SIZE.set(inst, {});
  return inst;
}

// ======================================================================
// 5. Komponendid
// ======================================================================
const COMP = {};
function variantSet(page, comps, name, x, y) {
  const set = figma.combineAsVariants(comps, page);
  set.name = name;
  try {
    set.layoutMode = 'HORIZONTAL'; set.layoutWrap = 'WRAP'; set.itemSpacing = 32; set.counterAxisSpacing = 32;
    set.paddingTop = set.paddingRight = set.paddingBottom = set.paddingLeft = 32;
    set.layoutSizingHorizontal = 'HUG'; set.layoutSizingVertical = 'HUG';
    set.strokes = [solid('plum-400')]; set.dashPattern = [8, 6]; set.cornerRadius = 16; set.fills = [solid('abyss-950')];
  } catch (e) { log(`set ${name}`, e); }
  set.x = x; set.y = y;
  return set;
}
async function hoverSwap(from, to) {
  try {
    await from.setReactionsAsync([{ trigger: { type: 'ON_HOVER' }, actions: [{ type: 'NODE', destinationId: to.id, navigation: 'CHANGE_TO', transition: { type: 'SMART_ANIMATE', easing: { type: 'EASE_OUT' }, duration: 0.2 } }] }]);
  } catch (e) { log('hover', e); }
}

function buildButton(type, state, size) {
  const hover = state === 'Hover';
  const lg = size === 'Large';
  const fill = type === 'Primary' ? grad([[0, hover ? 'plum-500' : 'plum-600'], [1, hover ? 'plum-600' : 'plum-700']], 'd')
    : type === 'Accent' ? solid(hover ? 'glow-300' : 'glow-400')
      : solid(hover ? 'plum-500' : 'abyss-900', hover ? 0.22 : 0.35);
  const color = type === 'Accent' ? 'abyss-950' : type === 'Ghost' ? 'plum-100' : 'white';
  const c = H(`Tüüp=${type}, Olek=${state}, Suurus=${size}`, {
    component: true, gap: 10, pad: lg ? [18, 30] : [14, 24], radius: 999, align: 'center', cross: 'center', fill: [fill],
    stroke: type === 'Ghost' ? [hover ? 'plum-200' : 'plum-300', hover ? 1 : 0.5, 1.5] : null,
    effects: type === 'Primary' ? [shadow('plum-500', hover ? 0.9 : 0.6, hover ? 16 : 10, hover ? 40 : 30, -10)] : type === 'Accent' ? [shadow('glow-400', 0.6, 10, 30, -12)] : null,
  }, [T('Nupu tekst', 'button', { color, name: 'label' }), I('arrow-right', 18, color)]);
  c.children[1].name = 'icon';
  return c;
}
function buildBadge(kind) {
  const map = { Vaba: ['glow-300', 'glow-400'], Vähe: ['coral-400', 'coral-400'], 'Välja müüdud': ['text-subtle', 'text-subtle'], Uudis: ['plum-200', 'plum-300'] };
  const [col, line] = map[kind];
  return H(`Tüüp=${kind}`, { component: true, gap: 7, pad: [6, 12], radius: 999, cross: 'center', fill: [solid(line, 0.1)], stroke: [line, 0.4, 1] },
    [E('täpp', 6, { fill: col }), T(kind === 'Vähe' ? 'Viimased kohad' : kind === 'Vaba' ? 'Kohti vaba' : kind, 'strong', { color: col, name: 'label' })]);
}
function buildChip(selected) {
  return H(`Olek=${selected ? 'Valitud' : 'Vaikimisi'}`, { component: true, pad: [10, 16], radius: 999, cross: 'center', fill: selected ? 'plum-600' : null, stroke: [selected ? 'plum-400' : 'plum-400', selected ? 1 : 0.35, 1.5] },
    [T('Valik', 'strong', { color: selected ? 'white' : 'text-muted', name: 'label' })]);
}
function buildInput(state) {
  const err = state === 'Viga';
  const focus = state === 'Fookus';
  return V(`Olek=${state}`, { component: true, gap: 8, w: 340 }, [
    T('Välja nimi', 'strong', { name: 'label' }),
    H('väli', { w: 'fill', h: 52, pad: [0, 16], cross: 'center', radius: 14, fill: [solid('abyss-950', 0.6)], stroke: [err ? 'coral-400' : focus ? 'glow-400' : 'plum-400', err || focus ? 1 : 0.3, 1.5], effects: focus ? [shadow('glow-400', 0.25, 0, 0, 4)] : null },
      [T(focus ? 'karl@näide.ee' : 'Kohatäide', 'body', { color: focus ? 'text' : 'text-subtle', name: 'value' })]),
    err ? T('See väli on kohustuslik.', 'strong', { color: 'coral-400', name: 'error' }) : null,
  ]);
}
function buildCard(state, width) {
  const hover = state === 'Hover';
  const c = V(`Olek=${state}`, {
    component: true, w: width, radius: 24, clip: true, fill: [solid('abyss-700', 0.55)],
    stroke: [hover ? 'glow-400' : 'plum-400', hover ? 0.5 : 0.2, 1],
    effects: hover ? [shadow('glow-400', 0.35, 24, 60, -24)] : null,
  }, [
    F('media', { w: 'fill', h: Math.round(width / 1.6), fill: [imgPaint('exp-hobelovi-1'), grad([[0.6, 'abyss-800', 0], [1, 'abyss-800', 0.9]])], clip: true }, [
      H('depth', { pad: [7, 12], gap: 6, radius: 999, cross: 'center', fill: [solid('abyss-950', 0.75)], stroke: ['glow-400', 0.3, 1], abs: [14, 14] }, [I('depth', 16, 'glow-300'), T('118 m', 'mono', { color: 'glow-300', name: 'depth-text' })]),
      H('seats', { pad: [7, 12], radius: 999, cross: 'center', fill: [solid('abyss-950', 0.75)], abs: [width - 150, 14] }, [T('Viimased 2 kohta', 'strong', { color: 'coral-400', name: 'seats-text' })]),
    ]),
    V('body', { w: 'fill', pad: [20, 24, 24, 24], gap: 10 }, [
      H('place', { gap: 6, cross: 'center' }, [I('pin', 15, 'plum-300'), T('Läänemeri · Gotlandi süvik', 'monoSm', { color: 'plum-300', name: 'place-text' })]),
      T('Hõbelõvi galeon', 'h3', { w: 'fill', name: 'title' }),
      T('17. sajandi kaubalaev, mida Läänemere külm ja magedavõitu vesi on 370 aastat puutumatuna hoidnud.', 'small', { w: 'fill', color: 'text-muted', name: 'text' }),
      H('meta', { gap: 18, cross: 'center' }, [
        H('kestus', { gap: 6, cross: 'center' }, [I('clock', 17, 'plum-300'), T('1 päev', 'small', { color: 'text-muted', name: 'days' })]),
        H('kuupäev', { gap: 6, cross: 'center' }, [I('calendar', 17, 'plum-300'), T('15. mai 2027', 'small', { color: 'text-muted', name: 'date' })]),
      ]),
      R('joon', 10, 1, { fill: [solid('white', 0.08)], w: 'fill' }),
      H('foot', { w: 'fill', align: 'between', cross: 'end' }, [
        V('hind', { gap: 4 }, [T('Hind', 'monoSm', { color: 'text-subtle' }), T('890 €', 'price', { name: 'price' })]),
        H('vaata', { gap: 6, cross: 'center' }, [T('Vaata', 'strong', { color: 'plum-200' }), I('arrow-right', 18, 'plum-200')]),
      ]),
    ]),
  ]);
  const seats = c.findOne((n) => n.name === 'seats');
  if (seats) { seats.x = width - seats.width - 14; seats.constraints = { horizontal: 'MAX', vertical: 'MIN' }; }
  return c;
}

const NAV = ['Avaleht', 'Ekspeditsioonid', 'Registreeru ja toeta', 'Kontakt'];
function buildHeader(bpKey) {
  BP = BPS[bpKey];
  const kids = [logoNode('medium-horizontal-dark', pick(190, 160, 152))];
  if (isD()) kids.push(H('nav', { gap: 4, cross: 'center' }, NAV.map((n, i) => H(`nav/${n}`, { pad: [10, 16], radius: 999, cross: 'center' }, [T(n, 'button', { color: i === 0 ? 'text' : 'text-muted' })]))));
  const actions = H('actions', { gap: 14, cross: 'center' }, [
    !isM() ? V('sügavus', { gap: 2, cross: 'end' }, [T('Sügavus', 'monoSm', { color: 'text-subtle' }), T('0 m', 'mono', { color: 'glow-300' })]) : null,
    !isM() ? inst(COMP.btn.Primary, 'Broneeri', { icon: false, name: 'cta' }) : null,
    !isD() ? H('menu-button', { w: 48, h: 48, align: 'center', cross: 'center', radius: 14, fill: [solid('abyss-900', 0.55)], stroke: ['plum-300', 0.35, 1.5] }, [I('menu', 24, 'text')]) : null,
  ]);
  kids.push(actions);
  return H(`Seade=${BP.name}`, { component: true, w: BP.w, h: BP.header, pad: [0, BP.gutter], align: 'between', cross: 'center', fill: [solid('abyss-900', 0.84)], effects: [{ type: 'BACKGROUND_BLUR', radius: 14, visible: true }] }, kids);
}
function buildFooter(bpKey) {
  BP = BPS[bpKey];
  const link = (t) => H(`f/${t}`, { pad: [5, 0] }, [T(t, 'small', { color: 'text-muted' })]);
  const title = (t) => T(t, 'eyebrow', { color: 'glow-400' });
  const colW = pick(null, (inner() - 40) / 2, inner());
  const cols = [
    V('bränd', { gap: 20, w: pick(420, colW, colW) }, [
      logoNode('big-horizontal-dark', 240),
      T('Kaardistame maailma vrakke ja viime uudishimulikud sinna, kuhu päikesevalgus ei ulatu. Iga ekspeditsioon toetab avatud mereteadust.', 'small', { color: 'text-muted', w: 'fill' }),
      H('sotsiaal', { gap: 10 }, ['instagram', 'youtube', 'facebook'].map((n) => H(`sotsiaal/${n}`, { w: 44, h: 44, radius: 22, align: 'center', cross: 'center', stroke: ['plum-400', 0.25, 1] }, [I(n, 20, 'text')]))),
    ]),
    V('lehed', { gap: 6, w: pick(200, colW, colW) }, [title('Lehed'), ...['Avaleht', 'Ekspeditsioonid', 'Registreeru', 'Toeta uuringuid', 'Kontakt'].map(link)]),
    V('ekspeditsioonid', { gap: 6, w: pick(260, colW, colW) }, [title('Ekspeditsioonid'), ...ASSETS.data.expeditions.slice(0, 4).map((e) => link(e.name))]),
    V('kontakt', { gap: 12, w: pick(380, colW, colW) }, [
      title('Kontakt'),
      T('Süvamere tee 1\n10111 Tallinn, Eesti', 'small', { color: 'text-muted' }),
      T('+372 600 4040\ninfo@nautilus-uurimisjaam.ee', 'small', { color: 'text-muted' }),
      T('Liitu uudiskirjaga', 'strong', {}),
      H('uudiskiri', { gap: 8, w: 'fill', cross: 'center' }, [
        H('e-post', { h: 44, pad: [0, 14], cross: 'center', radius: 12, fill: [solid('abyss-950', 0.6)], stroke: ['plum-400', 0.3, 1.5], grow: true }, [T('sinu@email.ee', 'small', { color: 'text-subtle' })]),
        inst(COMP.btn.Accent, 'Liitu', { icon: false }),
      ]),
    ]),
  ];
  const grid = isD() ? H('veerud', { w: 'fill', gap: 56 }, cols) : H('veerud', { w: 'fill', gap: 40, wrap: true }, cols);
  return V(`Seade=${BP.name}`, { component: true, w: BP.w, pad: [pick(88, 64, 56), BP.gutter, 0, BP.gutter], gap: 48, fill: [solid('abyss-950'), imgPaint('tekstuur', 0.16, 'FILL')], stroke: ['plum-400', 0.15, 1] }, [
    grid,
    F('alumine riba', { dir: isM() ? 'V' : 'H', w: 'fill', pad: [24, 0], gap: 8, align: 'between', stroke: ['white', 0.08, 1] }, [
      T('© 2026 Nautilus — süvamere uurimisjaam', 'small', { color: 'text-subtle' }),
      T('Illustratsioonid on AI-genereeritud (Claude) · Fondid: Unbounded, Manrope, JetBrains Mono (SIL OFL)', 'small', { color: 'text-subtle', w: isM() ? 'fill' : undefined }),
    ]),
  ]);
}

// Komponendi eksemplar koos tekstiga
function inst(comp, label, o) {
  o = o || {};
  const i = comp.createInstance();
  if (o.name) i.name = o.name;
  if (label != null) setText(i, 'label', label);
  if (o.icon === false) { const ic = i.findOne((n) => n.name === 'icon'); if (ic) ic.visible = false; }
  SIZE.set(i, { w: o.w, abs: o.abs });
  return i;
}
function setText(node, name, value) {
  const t = node.findOne((n) => n.type === 'TEXT' && n.name === name);
  if (t) { try { t.characters = String(value); } catch (e) { log(`tekst ${name}`, e); } }
}
function btn(type, label, o) { return inst(COMP.btn[type], label, o); }
function card(e, width) {
  const i = COMP.card.createInstance();
  i.name = `Kaart / ${e.name}`;
  if (width) { i.resize(width, i.height); try { i.layoutSizingVertical = 'HUG'; } catch (er) { /* */ } }
  const media = i.findOne((n) => n.name === 'media');
  if (media) media.fills = [imgPaint(e.image), grad([[0.6, 'abyss-800', 0], [1, 'abyss-800', 0.9]])];
  setText(i, 'depth-text', e.depth); setText(i, 'seats-text', e.seats); setText(i, 'place-text', `${e.region} · ${e.place}`);
  setText(i, 'title', e.name); setText(i, 'text', e.tagline); setText(i, 'days', e.days); setText(i, 'date', e.date); setText(i, 'price', e.price);
  const st = i.findOne((n) => n.name === 'seats-text');
  if (st) st.fills = [solid(e.seatsCls === 'free' ? 'glow-300' : e.seatsCls === 'few' ? 'coral-400' : 'text-muted')];
  LINKS.push([i, 'detail']);
  SIZE.set(i, {});
  return i;
}

// ======================================================================
// 6. Ühised lehe osad
// ======================================================================
const LINKS = [];
function eyebrow(text, color) {
  return H('ülapealkiri', { gap: 12, cross: 'center' }, [R('joon', 28, 1, { fill: [solid(color || 'glow-400')] }), T(text, 'eyebrow', { color: color || 'glow-400', w: isM() ? inner() - 40 : undefined })]);
}
function section(name, o, kids) {
  return V(name, Object.assign({ w: 'fill', pad: [BP.sec, BP.gutter, BP.sec, BP.gutter], gap: pick(56, 40, 32) }, o), kids);
}
function sectionHead(eb, title, right) {
  const left = V('pealkiri', { gap: 14, w: isM() ? 'fill' : undefined }, [eyebrow(eb), T(title, 'h2', { w: isM() ? 'fill' : undefined })]);
  if (!right) return left;
  return isM() ? V('sektsiooni päis', { w: 'fill', gap: 20 }, [left, right]) : H('sektsiooni päis', { w: 'fill', align: 'between', cross: 'end' }, [left, right]);
}
function linkArrow(text) { return H('link-arrow', { gap: 8, cross: 'center' }, [T(text, 'strong', { color: 'plum-200' }), I('arrow-right', 18, 'plum-200')]); }
function grid(name, items, cols, gap) {
  return H(name, { w: 'fill', gap, wrap: true, wrapGap: gap }, items);
}
function colW(cols, gap) { return Math.floor((inner() - gap * (cols - 1)) / cols); }
function cards(list) {
  const cols = BP.cols; const gap = BP.gap; const w = colW(cols, gap);
  return grid('kaardid', list.map((e) => card(e, w)), cols, gap);
}
function headerInstance(page) {
  const i = COMP.header[BP.key].createInstance();
  i.name = 'Päis';
  SIZE.set(i, { abs: [0, 0] });
  if (!isD()) LINKS.push([i.findOne((n) => n.name === 'menu-button'), 'menu']);
  else NAV.forEach((n, k) => LINKS.push([i.findOne((x) => x.name === `nav/${n}`), ['home', 'list', 'register', 'contact'][k]]));
  const cta = i.findOne((n) => n.name === 'cta'); if (cta) LINKS.push([cta, 'register']);
  return i;
}
function footerInstance() {
  const i = COMP.footer[BP.key].createInstance();
  i.name = 'Jalus';
  SIZE.set(i, {});
  [['Avaleht', 'home'], ['Ekspeditsioonid', 'list'], ['Registreeru', 'register'], ['Toeta uuringuid', 'register'], ['Kontakt', 'contact']].forEach(([n, k]) => LINKS.push([i.findOne((x) => x.name === `f/${n}`), k]));
  return i;
}
function foldLine() {
  return F('Above the fold', { w: BP.w, h: 24, abs: [0, BP.fold - 12] }, [
    R('joon', BP.w, 2, { fill: [solid('fold')], abs: [0, 11] }),
    H('silt', { pad: [4, 10], radius: 6, fill: [solid('fold')], abs: [BP.w - pick(330, 300, 250), 0] }, [T(`ABOVE THE FOLD — ${BP.fold} px`, 'monoSm', { color: 'white' })]),
  ]);
}
function pageFrame(name, kids) {
  const f = V(`${name} — ${BP.name} ${BP.w}`, { w: BP.w, fill: 'abyss-900', clip: true }, kids);
  add(f, [headerInstance(), foldLine()]);
  return f;
}
function pageHero(eb, title, lead, crumbs, extra) {
  return V('Lehe päis', { w: 'fill', pad: [BP.header + pick(64, 48, 28), BP.gutter, pick(72, 56, 40), BP.gutter], gap: 0, fill: [solid('abyss-900'), imgPaint('tekstuur', 0.4), grad([[0, 'plum-500', 0.25], [0.6, 'plum-500', 0]], 'v')], stroke: ['plum-400', 0.12, 1] }, [
    H('leivapuru', { gap: 8, cross: 'center' }, crumbs.map((c, i) => T(i ? `/  ${c}` : c, 'mono', { color: i === crumbs.length - 1 ? 'text' : 'text-muted' }))),
    R('vahe', 1, 28, {}),
    eyebrow(eb),
    T(title, 'h1', { w: isD() ? 1000 : 'fill' }),
    R('vahe', 1, 16, {}),
    T(lead, 'lead', { color: 'text-muted', w: isD() ? 760 : 'fill' }),
    extra || null,
  ]);
}
function surface(name, o, kids) { return V(name, Object.assign({ w: 'fill', pad: pick(40, 32, 24), gap: 20, radius: 28, fill: [solid('abyss-800', 0.88)], stroke: ['plum-400', 0.2, 1] }, o), kids); }
function field(label, placeholder, o) {
  o = o || {};
  return V(`väli/${label}`, { w: o.w || 'fill', gap: 8, grow: o.grow }, [
    T(label + (o.req ? ' *' : ''), 'strong', {}),
    H('sisend', { w: 'fill', h: o.area ? 140 : 52, pad: [o.area ? 14 : 0, 16], cross: o.area ? 'start' : 'center', align: 'between', radius: 14, fill: [solid('abyss-950', 0.6)], stroke: ['plum-400', 0.3, 1.5] }, [
      T(placeholder || '', 'body', { color: 'text-subtle' }), o.select ? I('chevron-down', 20, 'plum-300') : null,
    ]),
    o.hint ? T(o.hint, 'small', { color: 'text-subtle' }) : null,
  ]);
}
function formRow(fields) {
  if (isM()) return V('rida', { w: 'fill', gap: 20 }, fields);
  return H('rida', { w: 'fill', gap: 20 }, fields.map((f) => { SIZE.get(f).grow = true; SIZE.get(f).w = undefined; return f; }));
}
function check(label) {
  return H('märkeruut', { w: 'fill', gap: 12 }, [F('ruut', { w: 24, h: 24, radius: 8, fill: [solid('abyss-950', 0.6)], stroke: ['plum-300', 0.55, 1.5] }), T(label, 'small', { color: 'text-muted', w: 'fill' })]);
}
function chips(labels, selected) {
  return H('valikud', { gap: 8, wrap: true, w: 'fill' }, labels.map((l, i) => inst(i === (selected || 0) ? COMP.chipOn : COMP.chipOff, l)));
}
function specRow(label, value) { return H(label, { w: 'fill', align: 'between', pad: [12, 0], stroke: ['white', 0.12, 1], dash: [4, 4] }, [T(label, 'small', { color: 'text-subtle' }), T(value, 'strong', {})]); }

// ======================================================================
// 7. Lehed
// ======================================================================
const EXP = () => ASSETS.data.expeditions;

function pageHome() {
  const stats = [['1 247', 'kaardistatud vrakki'], ['6 100 m', 'sügavaim laskumine'], ['3 800+', 'külalist vee all'], ['4,9 / 5', 'osalejate hinnang']];
  const statW = isM() ? (inner() - 1) / 2 : (inner() - 3) / 4;
  const hero = V('Hero', {
    w: 'fill', h: isD() ? 1080 : 'hug', align: 'end', pad: [BP.header + pick(40, 160, 110), BP.gutter, pick(64, 40, 40), BP.gutter], gap: pick(64, 40, 40), clip: true,
    fill: [imgPaint('hero'), grad([[0, 'abyss-950', 0.6], [0.6, 'abyss-950', 0]], 'h'), grad([[0, 'abyss-900', 0.35], [0.3, 'abyss-900', 0], [0.75, 'abyss-900', isD() ? 0 : 0.6], [1, 'abyss-900', 1]])],
  }, [
    V('sisu', { gap: 0, w: isD() ? 820 : 'fill' }, [
      eyebrow('Süvamere uurimisjaam · vrakkide kaardistamine'),
      R('vahe', 1, 18, {}),
      H('pealkiri', { gap: 0, w: 'fill', wrap: true }, [T('Sukeldu sinna, kuhu ', 'hero', { w: 'fill', name: 'H1' })]),
      R('vahe', 1, 22, {}),
      T('Nautilus kaardistab maailma vrakke ja viib sind uurimisallveelaevaga nende juurde — Läänemere galeonidest Filipiini süviku mustade suitsetajateni. Iga ekspeditsioon toetab avatud mereteadust.', 'lead', { color: 'text-muted', w: isD() ? 620 : 'fill' }),
      R('vahe', 1, 32, {}),
      F('nupud', { dir: isM() ? 'V' : 'H', gap: 14 }, [btn('Primary', 'Vaata ekspeditsioone', { name: 'cta-list' }), btn('Ghost', 'Toeta uuringuid', { icon: false, name: 'cta-donate' })]),
    ]),
    H('statistika', { w: 'fill', gap: 1, wrap: true, wrapGap: 1, radius: 20, clip: true, fill: [solid('white', 0.08)], stroke: ['white', 0.08, 1] },
      stats.map(([n, l]) => V(`stat/${l}`, { w: statW, pad: [18, 20], gap: 2, fill: [solid('abyss-900', 0.72)] }, [T(n, 'stat'), T(l, 'small', { color: 'text-muted' })]))),
  ]);
  // pealkirja teine osa rohelisena: lihtsuse mõttes eraldi tekstisõlm segatud värviga
  const h1 = hero.findOne((n) => n.name === 'H1');
  try {
    h1.characters = 'Sukeldu sinna, kuhu valgus ei ulatu';
    h1.setRangeFills(20, 26, [solid('glow-300')]);
  } catch (e) { log('h1', e); }
  LINKS.push([hero.findOne((n) => n.name === 'cta-list'), 'list'], [hero.findOne((n) => n.name === 'cta-donate'), 'register']);

  const featW = isM() ? inner() : isD() ? (760 - 32) / 3 : (inner() - 32) / 3;
  const features = [['sonar', 'Kaardistame', 'Mitmekiire sonar ja ROV-robotid teevad igast vrakist sentimeetri täpsusega 3D-mudeli.'], ['shield', 'Kaitseme', 'Me ei too pinnale ühtegi eset. Vrakid jäävad puutumata veealusteks mälestisteks.'], ['users', 'Kaasame', 'Iga külaline on meeskonna liige — sinu laskumise andmed lähevad avatud andmebaasi.']];
  const mascotS = pick(520, 440, 300);
  const mission = section('Missioon', { dir: isD() ? 'H' : 'V', gap: pick(80, 48, 40), cross: 'center' }, [
    V('tekst', { gap: 20, w: isD() ? 760 : 'fill' }, [
      eyebrow('Meie missioon'), T('Iga vrakk on ajalookapsel', 'h2', { w: 'fill' }),
      T('Merepõhjas on üle kolme miljoni vraki ja enamikku neist pole keegi näinud. Nautilus on 2019. aastal loodud süvamere uurimisjaam, mis kaardistab vrakke sonari ja robotite abil ning avaldab kõik andmed tasuta.', 'lead', { color: 'text-muted', w: 'fill' }),
      T('Uurimistööd rahastame ekspeditsioonidega: sina saad istuda allveelaeva ja näha vrakki oma silmaga, teadlased saavad iga laskumisega uusi andmeid.', 'body', { color: 'text-muted', w: 'fill' }),
      F('omadused', { dir: isM() ? 'V' : 'H', gap: 16, w: 'fill' }, features.map(([ic, t, d]) => V(`omadus/${t}`, { w: isM() ? 'fill' : featW, pad: 22, gap: 14, radius: 20, fill: [solid('abyss-700', 0.5)], stroke: ['plum-400', 0.16, 1] }, [
        H('ikoon', { w: 48, h: 48, radius: 14, align: 'center', cross: 'center', fill: [grad([[0, 'plum-500', 0.38], [1, 'glow-400', 0.14]], 'd')], stroke: ['plum-300', 0.3, 1] }, [I(ic, 24, 'glow-300')]),
        T(t, 'h4', {}), T(d, 'small', { color: 'text-muted', w: 'fill' }),
      ]))),
    ]),
    V('maskott', { gap: 8, cross: 'center', w: isD() ? mascotS : 'fill' }, [
      F('maskoti ala', { w: mascotS, h: mascotS }, [
        E('sonar 1', mascotS * 0.5, { stroke: ['glow-400', 0.5, 1], abs: [mascotS * 0.25, mascotS * 0.25] }),
        E('sonar 2', mascotS * 0.8, { stroke: ['glow-400', 0.3, 1], abs: [mascotS * 0.1, mascotS * 0.1] }),
        E('sonar 3', mascotS, { stroke: ['glow-400', 0.15, 1], abs: [0, 0] }),
        IMG('meduus-tervitab', mascotS, mascotS, { abs: [0, 0] }),
      ]),
      T('Tere, mina olen Medu! Nautiluse maskott ja sinu giid süvamerre.', 'small', { color: 'text-muted', align: 'CENTER', w: isD() ? mascotS : 'fill' }),
    ]),
  ]);

  const latest = section('Uusimad ekspeditsioonid', {}, [
    sectionHead('Uusimad ekspeditsioonid', 'Värskelt kaardile lisatud', linkArrow('Kõik ekspeditsioonid')),
    cards([...EXP()].sort((a, b) => b.added.localeCompare(a.added)).slice(0, 3)),
  ]);

  const colWd = { date: pick(150, 120, 0), place: pick(250, 150, 0), status: pick(170, 150, 0) };
  const tableRows = ASSETS.data.events.map((ev) => (isM()
    ? V(`rida/${ev.title}`, { w: 'fill', pad: [18, 20], gap: 6, stroke: ['white', 0.08, 1] }, [
      H('ülemine', { w: 'fill', align: 'between', cross: 'center' }, [T(ev.dateShort, 'mono', { color: 'glow-300' }), badge(ev.status, ev.statusLabel)]),
      T(ev.title, 'strong', { w: 'fill' }), T(ev.place, 'small', { color: 'text-muted' }),
    ])
    : H(`rida/${ev.title}`, { w: 'fill', pad: [18, 20], gap: 16, cross: 'center', stroke: ['white', 0.06, 1] }, [
      T(ev.dateShort, 'mono', { color: 'glow-300', w: colWd.date }), T(ev.title, 'strong', { w: 'fill', grow: true }),
      T(ev.place, 'small', { color: 'text-muted', w: colWd.place }), H('staatus', { w: colWd.status }, [badge(ev.status, ev.statusLabel)]),
    ])));
  const schedule = section('Ajakava', { dir: isD() ? 'H' : 'V', gap: pick(64, 40, 32), fill: [solid('abyss-950'), imgPaint('tekstuur', 0.32)] }, [
    V('sissejuhatus', { gap: 20, w: isD() ? 420 : 'fill' }, [
      eyebrow('Ajakava ja uudised'), T('Mis toimub jaamas', 'h2', { w: 'fill' }),
      T('Avalikud loengud, uued 3D-mudelid ja eelseisvad laskumised. Kohad täituvad kiiresti — registreeri aegsasti.', 'body', { color: 'text-muted', w: 'fill' }),
      btn('Ghost', 'Broneeri koht', { icon: false, name: 'cta-book' }),
    ]),
    V('tabel', { w: isD() ? 'fill' : 'fill', grow: isD(), radius: 24, clip: true, fill: [solid('abyss-800', 0.78)], stroke: ['plum-400', 0.2, 1] }, [
      isM() ? null : H('tabeli päis', { w: 'fill', pad: [18, 20], gap: 16, stroke: ['white', 0.08, 1] }, [T('Kuupäev', 'monoSm', { color: 'text-subtle', w: colWd.date }), T('Sündmus', 'monoSm', { color: 'text-subtle', w: 'fill' }), T('Asukoht', 'monoSm', { color: 'text-subtle', w: colWd.place }), T('Staatus', 'monoSm', { color: 'text-subtle', w: colWd.status })]),
      ...tableRows,
    ]),
  ]);
  const sh = schedule.findOne((n) => n.name === 'tabeli päis');
  if (sh) SIZE.set(sh.children[1], { w: 'fill', grow: true }), applySize(sh.children[1]);
  LINKS.push([schedule.findOne((n) => n.name === 'cta-book'), 'register']);

  const pop = EXP().filter((e) => e.popular);
  const slideW = pick(1100, 640, 340);
  const slides = pop.slice(0, 3).map((e, i) => {
    const content = V('sisu', { gap: 12, w: isM() ? 'fill' : pick(560, 420, 0), pad: pick(56, 40, 24) }, [
      eyebrow(`${e.region} · ${e.place}`), T(e.name, 'slide', { w: 'fill' }), T(e.tagline, 'body', { color: 'text-muted', w: 'fill' }),
      H('pillid', { gap: 8, wrap: true, w: 'fill' }, [[`depth`, e.depth], ['clock', e.days], ['star', `${e.rating} (${e.reviews})`]].map(([ic, t]) => H('pill', { gap: 7, pad: [8, 12], radius: 999, cross: 'center', fill: [solid('abyss-950', 0.45)], stroke: ['white', 0.14, 1] }, [I(ic, 16, 'glow-400'), T(t, 'mono', {})]))),
      H('jalus', { gap: 24, cross: 'center', wrap: true }, [V('hind', { gap: 4 }, [T('Hind', 'monoSm', { color: 'text-subtle' }), T(e.price, 'priceLg')]), btn('Primary', 'Vaata lähemalt', { name: `slaid-btn-${i}` })]),
    ]);
    LINKS.push([content.findOne((n) => n.name === `slaid-btn-${i}`), 'detail']);
    return V(`Slaid ${i + 1} — ${e.name}`, {
      w: slideW, h: pick(540, 520, 580), align: isM() ? 'end' : 'center', radius: 28, clip: true, stroke: ['plum-400', 0.22, 1],
      fill: [imgPaint(i % 2 ? e.image2 : e.image), isM() ? grad([[0.2, 'abyss-950', 0], [0.7, 'abyss-950', 0.92]]) : grad([[0, 'abyss-950', 0.94], [0.45, 'abyss-950', 0.6], [0.78, 'abyss-950', 0]], 'h')],
    }, [content]);
  });
  const popular = V('Populaarsed (slaider)', { w: 'fill', pad: [BP.sec, 0, BP.sec, 0], gap: pick(56, 40, 32) }, [
    V('päis', { w: 'fill', pad: [0, BP.gutter] }, [sectionHead('Populaarseimad', 'Külaliste lemmikud', H('nupud', { gap: 10 }, ['pause', 'arrow-left', 'arrow-right'].map((ic) => H(`nupp/${ic}`, { w: 48, h: 48, radius: 24, align: 'center', cross: 'center', fill: [solid('abyss-900', 0.55)], stroke: ['plum-300', 0.35, 1.5] }, [I(ic, 22, 'text')]))))]),
    H('rada', { w: 'fill', gap: 24, pad: [0, BP.gutter], clip: true }, slides),
    H('täpid', { pad: [0, BP.gutter], gap: 10, cross: 'center' }, pop.map((e, i) => R(`täpp ${i + 1}`, i === 0 ? 44 : 34, 6, { radius: 3, fill: [solid(i === 0 ? 'glow-400' : 'white', i === 0 ? 1 : 0.22)] }))),
  ]);

  const cta = section('Annetus', { pad: [0, BP.gutter, BP.sec, BP.gutter] }, [
    F('Annetuse riba', { dir: isM() ? 'V' : 'H', w: 'fill', pad: pick(72, 40, 28), gap: 24, cross: 'center', radius: 32, clip: true, fill: [grad([[0, 'plum-800'], [0.7, 'abyss-700']], 'd')], stroke: ['plum-300', 0.28, 1] }, [
      V('tekst', { gap: 20, w: 'fill', grow: !isM() }, [
        eyebrow('Toeta teadust'), T('Iga annetus viib meid sügavamale', 'h2', { w: 'fill' }),
        T('25 eurost piisab, et kaardistada sonariga üks ruutkilomeeter merepõhja. Kõik annetused lähevad otse uurimistööle ja andmed avaldame tasuta.', 'body', { color: 'plum-100', w: 'fill' }),
        F('nupud', { dir: isM() ? 'V' : 'H', gap: 14 }, [btn('Accent', 'Anneta', { icon: false, name: 'cta-anneta' }), btn('Ghost', 'Koostöö ettevõtetele', { icon: false })]),
      ]),
      IMG('meduus-avastaja', pick(340, 240, 240), pick(340, 240, 240)),
    ]),
  ]);
  LINKS.push([cta.findOne((n) => n.name === 'cta-anneta'), 'register']);
  return pageFrame('Avaleht', [hero, mission, latest, schedule, popular, cta, footerInstance()]);
}

function badge(status, label) {
  const map = { free: 'Vaba', few: 'Vähe', sold: 'Välja müüdud', news: 'Uudis' };
  return inst(COMP.badge[map[status]], label);
}

function pageList() {
  const filters = surface('Filtrid', { gap: 20, pad: pick(28, 24, 20) }, [
    F('ülemine rida', { dir: isM() ? 'V' : 'H', w: 'fill', gap: 16 }, [
      field('Otsi', 'Vraki nimi või koht', { grow: !isM() }), field('Asukoht', 'Kõik asukohad', { select: true, w: isM() ? 'fill' : pick(300, 200, 0) }), field('Sorteeri', 'Kuupäev (varasem enne)', { select: true, w: isM() ? 'fill' : pick(300, 200, 0) }),
    ]),
    F('valikud', { dir: isD() ? 'H' : 'V', w: 'fill', gap: 20 }, [
      V('Sügavus', { gap: 10, w: isD() ? 'fill' : 'fill', grow: isD() }, [T('Sügavus', 'strong'), chips(['Kõik', 'Kuni 200 m', '200–1000 m', 'Üle 1000 m'])]),
      V('Kestus', { gap: 10, w: 'fill', grow: isD() }, [T('Kestus', 'strong'), chips(['Kõik', '1 päev', '2–3 päeva', '4+ päeva'])]),
    ]),
    H('olekuriba', { w: 'fill', align: 'between', cross: 'center', pad: [16, 0, 0, 0], stroke: ['white', 0.08, 1] }, [T('Leitud 6 ekspeditsiooni', 'mono', { color: 'text-muted' }), T('Tühjenda filtrid', 'strong', { color: 'plum-200' })]),
  ]);
  const body = section('Nimekiri', { pad: [pick(72, 48, 40), BP.gutter, BP.sec, BP.gutter], gap: 36 }, [
    isM() ? btn('Ghost', 'Filtrid ja sorteerimine', { icon: false }) : null,
    filters,
    cards([...EXP()].sort((a, b) => a.dateIso.localeCompare(b.dateIso))),
  ]);
  return pageFrame('Ekspeditsioonid', [
    pageHero('2027. aasta hooaeg', 'Ekspeditsioonid', 'Kuus vrakki, viis merd, 62 kuni 6100 meetrit sügavust. Vali endale sobiv laskumine — iga ekspeditsioon aitab vraki täpselt kaardile kanda.', ['Avaleht', 'Ekspeditsioonid']),
    body, footerInstance(),
  ]);
}

function pageDetail() {
  const e = EXP()[0];
  const galW = isD() ? 840 : inner();
  const galH = Math.round(galW / 1.6);
  const navBtn = (ic, name) => H(name, { w: 48, h: 48, radius: 24, align: 'center', cross: 'center', fill: [solid('abyss-950', 0.65)], stroke: ['white', 0.22, 1] }, [I(ic, 22, 'white')]);
  const gallery = V('Galerii (karussell)', { gap: 12, w: galW }, [
    F('peapilt', { w: galW, h: galH, radius: 28, clip: true, fill: [imgPaint(e.images[0])], stroke: ['plum-400', 0.2, 1] }, [
      navBtn('arrow-left', 'eelmine'), navBtn('arrow-right', 'järgmine'), navBtn('expand', 'täisekraan'),
      H('allkiri', { pad: [6, 12], radius: 999, fill: [solid('abyss-950', 0.75)] }, [T('Illustratsioon · AI-illustratsioon', 'mono', { color: 'text-muted' })]),
      H('loendur', { pad: [6, 12], radius: 999, fill: [solid('abyss-950', 0.75)] }, [T('1 / 3', 'mono')]),
    ]),
    H('pisipildid', { w: 'fill', gap: 12 }, e.images.map((img, i) => R(`pisipilt ${i + 1}`, (galW - 24) / 3, Math.round((galW - 24) / 3 / 1.6), { radius: 16, fill: [imgPaint(img, i === 0 ? 1 : 0.62)], stroke: i === 0 ? ['glow-400', 1, 2] : null }))),
  ]);
  const main = gallery.children[0];
  const place = (n, x, y) => { n.x = x; n.y = y; };
  place(main.children[0], 14, galH / 2 - 24); place(main.children[1], galW - 62, galH / 2 - 24); place(main.children[2], galW - 62, 14);
  place(main.children[3], 14, galH - 42); place(main.children[4], galW - 80, galH - 42);
  const cardW = isD() ? inner() - galW - 48 : inner();
  const specW = (cardW - pick(72, 64, 48) - 1) / 2;
  const spec = (ic, l, v, sub) => V(`spec/${l}`, { w: specW, pad: [14, 16], gap: 6, fill: [solid('abyss-900', 0.88)] }, [H('silt', { gap: 6, cross: 'center' }, [I(ic, 15, 'plum-300'), T(l, 'monoSm', { color: 'text-subtle' })]), T(v, 'strong'), sub ? T(sub, 'mono', { color: 'text-subtle' }) : null]);
  const info = surface('Ekspeditsiooni kaart', { w: cardW, gap: 16, pad: pick(36, 32, 24) }, [
    eyebrow(`${e.region} · ${e.place}`), T(e.name, 'h1', { w: 'fill' }), T(e.tagline, 'body', { color: 'text-muted', w: 'fill' }),
    H('hinnang', { gap: 8, cross: 'center' }, [I('star', 20, 'star'), T(e.rating, 'strong'), T(`(${e.reviews} hinnangut)`, 'small', { color: 'text-muted' })]),
    H('andmed', { w: 'fill', gap: 1, wrap: true, wrapGap: 1, radius: 18, clip: true, fill: [solid('white', 0.08)] }, [
      spec('pin', 'Asukoht', e.place, e.coords), spec('depth', 'Sügavus', e.depth), spec('clock', 'Kestus', e.days), spec('calendar', 'Kuupäev', e.date), spec('temp', 'Vee temperatuur', e.temperature), spec('users', 'Kohad', `${e.seatsLeft} / ${e.seatsTotal} vaba`),
    ]),
    H('kohad', { w: 'fill', align: 'between', cross: 'center' }, [T('Broneeritud 4 kohta 6-st', 'small', { color: 'text-muted' }), badge('few', e.seats)]),
    F('edenemisriba', { w: 'fill', h: 8, radius: 4, fill: [solid('white', 0.1)] }, [R('täidetud', (cardW - pick(72, 64, 48)) * 0.66, 8, { radius: 4, fill: [grad([[0, 'plum-400'], [1, 'glow-400']], 'h')] })]),
    H('hind', { w: 'fill', align: 'between', cross: 'end', pad: [18, 0, 0, 0], stroke: ['white', 0.08, 1] }, [T('Hind inimese kohta', 'small', { color: 'text-muted' }), T(e.price, 'priceLg')]),
    btn('Primary', 'Registreeru ekspeditsioonile', { name: 'cta-register' }),
    btn('Ghost', 'Küsi lisainfot', { icon: false, name: 'cta-ask' }),
  ]);
  for (const n of ['cta-register', 'cta-ask']) { const b = info.findOne((x) => x.name === n); SIZE.set(b, { w: 'fill' }); applySize(b); }
  LINKS.push([info.findOne((n) => n.name === 'cta-register'), 'register'], [info.findOne((n) => n.name === 'cta-ask'), 'contact']);
  const top = V('Detaili päis', { w: 'fill', pad: [BP.header + 28, BP.gutter, pick(72, 48, 40), BP.gutter], gap: 28, fill: [solid('abyss-900'), grad([[0, 'plum-500', 0.25], [0.5, 'plum-500', 0]], 'v')] }, [
    H('leivapuru', { gap: 8 }, ['Avaleht', '/  Ekspeditsioonid', `/  ${e.name}`].map((c, i) => T(c, 'mono', { color: i === 2 ? 'text' : 'text-muted' }))),
    F('sisu', { dir: isD() ? 'H' : 'V', w: 'fill', gap: pick(48, 28, 24) }, [gallery, info]),
  ]);
  const prose = V('Kirjeldus', { gap: 18, w: 'fill', grow: isD() }, [
    T('Ekspeditsioonist', 'h2', { w: 'fill' }), ...e.description.map((p) => T(p, 'body', { color: 'text-muted', w: 'fill' })),
    R('vahe', 1, 20, {}), T('Päevakava', 'h2', { w: 'fill' }),
    V('ajajoon', { gap: 22, w: 'fill', pad: [0, 0, 0, 28], stroke: ['plum-500', 0.4, 2] }, e.program.map(([t, d]) => F('samm', { dir: isM() ? 'V' : 'H', gap: isM() ? 4 : 16, w: 'fill' }, [T(t, 'mono', { color: 'glow-300', w: isM() ? undefined : 130 }), T(d, 'body', { w: 'fill', grow: !isM() })]))),
    R('vahe', 1, 20, {}), T('Hinna sees', 'h2', { w: 'fill' }),
    H('nimekiri', { gap: 12, wrap: true, wrapGap: 12, w: 'fill' }, e.included.map((x) => H('punkt', { gap: 12, w: isM() ? 'fill' : (pick(820, inner(), 0) - 12) / 2 }, [I('check', 20, 'glow-400'), T(x, 'body', { w: 'fill' })]))),
  ]);
  const facts = surface('Vraki andmed', { w: isD() ? 520 : 'fill', gap: 6, pad: 28, radius: 24 }, [
    H('pealkiri', { gap: 10, cross: 'center' }, [I('ship', 22, 'glow-400'), T('Vraki andmed', 'h4')]),
    specRow('Laeva tüüp', e.wreck.type), specRow('Uppus', e.wreck.sank), specRow('Pikkus', e.wreck.length), specRow('Leiti', e.wreck.found), specRow('Nähtavus', e.visibility), specRow('Koordinaadid', e.coords),
    H('märkus', { w: 'fill', gap: 12, pad: 16, radius: 16, fill: [solid('glow-400', 0.07)], stroke: ['glow-400', 0.25, 1] }, [I('shield', 22, 'glow-400'), T('Me ei too vrakkidelt pinnale ühtegi eset. Kõik külastatavad vrakid on kaitstud veealused mälestised.', 'small', { color: 'text-muted', w: 'fill' })]),
  ]);
  const body = section('Kirjeldus ja andmed', { dir: isD() ? 'H' : 'V', gap: pick(72, 40, 32) }, [prose, facts]);
  const related = section('Sarnased', { fill: 'abyss-950', pad: [pick(72, 56, 48), BP.gutter, pick(72, 56, 48), BP.gutter] }, [sectionHead('Avasta veel', 'Sarnased ekspeditsioonid', linkArrow('Kõik ekspeditsioonid')), cards(EXP().slice(1, 4))]);
  return pageFrame('Detailleht', [top, body, related, footerInstance()]);
}

function pageContact() {
  const form = surface('Kontaktivorm', { w: isD() ? 'fill' : 'fill', grow: isD(), pad: pick(44, 32, 24) }, [
    T('Saada sõnum', 'h4'), T('Tärniga * märgitud väljad on kohustuslikud.', 'small', { color: 'text-muted' }),
    formRow([field('Nimi', '', { req: true }), field('E-post', '', { req: true })]),
    formRow([field('Telefon', ''), field('Teema', 'Üldine küsimus', { select: true })]),
    field('Sõnum', '', { req: true, area: true, hint: '0 / 2000 tähemärki' }),
    check('Nõustun, et Nautilus kasutab minu andmeid ainult sellele sõnumile vastamiseks. *'),
    btn('Primary', 'Saada sõnum'),
    H('Edukas saatmine (olek)', { w: 'fill', gap: 14, pad: [18, 20], radius: 18, fill: [solid('glow-400', 0.1)], stroke: ['glow-400', 0.4, 1] }, [I('check', 28, 'glow-400'), V('tekst', { gap: 4, w: 'fill', grow: true }, [T('Aitäh, sõnum jõudis pinnale!', 'strong'), T('Vastame ühe tööpäeva jooksul aadressile, mille sisestasid.', 'small', { color: 'text-muted', w: 'fill' })])]),
  ]);
  const infoItems = [['pin', 'Külastuskeskus', 'Süvamere tee 1, 10111 Tallinn'], ['phone', 'Telefon', '+372 600 4040'], ['mail', 'E-post', 'info@nautilus-uurimisjaam.ee'], ['clock', 'Lahtiolekuajad', 'E–R 9.00–17.00']];
  const infoW = isD() ? 540 : inner();
  const info = V('Kontaktandmed', { w: infoW, gap: 14 }, [
    H('kaardid', { w: 'fill', gap: 14, wrap: true, wrapGap: 14 }, infoItems.map(([ic, t, v]) => H(`info/${t}`, { w: BP.key === 'T' ? (infoW - 14) / 2 : 'fill', gap: 16, pad: [18, 20], cross: 'center', radius: 20, fill: [solid('abyss-800', 0.78)], stroke: ['plum-400', 0.2, 1] }, [
      H('ikoon', { w: 48, h: 48, radius: 14, align: 'center', cross: 'center', fill: [grad([[0, 'plum-500', 0.38], [1, 'glow-400', 0.14]], 'd')] }, [I(ic, 24, 'glow-300')]),
      V('tekst', { gap: 4 }, [T(t, 'monoSm', { color: 'text-subtle' }), T(v, 'strong')]),
    ]))),
    V('Kaardikaart', { w: 'fill', radius: 24, clip: true, stroke: ['plum-400', 0.2, 1] }, [
      IMG('sonar-pohjataht', infoW, Math.round(infoW / 1.6), { w: 'fill' }),
      H('allkiri', { w: 'fill', gap: 10, pad: [14, 18], fill: [solid('abyss-900', 0.92)] }, [I('compass', 20, 'glow-400'), T('Meie lähim vrakk asub vaid 40 km kaugusel: aurik Põhjatäht, 86 m.', 'small', { color: 'text-muted', w: 'fill' })]),
    ]),
  ]);
  const grid2 = section('Vorm ja andmed', { dir: isD() ? 'H' : 'V', gap: pick(48, 32, 28), pad: [pick(72, 48, 40), BP.gutter, pick(72, 48, 40), BP.gutter] }, [form, info]);
  const faqItems = [['Kas mul on vaja sukeldumiskogemust?', 'Ei. Sa istud kuiva ja sooja allveelaeva sees, rõhk on sama mis pinnal. Enne laskumist teeb meie piloot põhjaliku ohutuskoolituse.'], ['Kui vana pean olema?', ''], ['Mis saab halva ilma korral?', ''], ['Kuidas annetusi kasutatakse?', '']];
  const faq = section('KKK', { dir: isD() ? 'H' : 'V', fill: 'abyss-950', gap: pick(64, 24, 24) }, [
    V('pealkiri', { gap: 14, w: isD() ? 440 : 'fill' }, [eyebrow('KKK'), T('Korduma kippuvad küsimused', 'h2', { w: 'fill' })]),
    V('küsimused', { w: 'fill', grow: isD() }, faqItems.map(([q, a]) => V(`küsimus/${q}`, { w: 'fill', pad: [22, 0], gap: 14, stroke: ['white', 0.1, 1] }, [
      H('rida', { w: 'fill', align: 'between', cross: 'center', gap: 16 }, [T(q, 'strong', { w: 'fill', grow: true }), I(a ? 'chevron-down' : 'chevron-down', 22, 'glow-400')]),
      a ? T(a, 'body', { color: 'text-muted', w: 'fill' }) : null,
    ]))),
  ]);
  faq.findAll((n) => n.name === 'rida').forEach((r) => { SIZE.set(r.children[0], { w: 'fill', grow: true }); applySize(r.children[0]); });
  return pageFrame('Kontakt', [
    pageHero('Võta ühendust', 'Kirjuta meile pinnale', 'Küsimus ekspeditsiooni, kingituse või koostöö kohta? Meie meeskond vastab ühe tööpäeva jooksul.', ['Avaleht', 'Kontakt']),
    grid2, faq, footerInstance(),
  ]);
}

function pageRegister() {
  const steps = H('sammud', { gap: 10, wrap: true, wrapGap: 10 }, ['Ekspeditsioon', 'Sinu andmed', 'Annetus', 'Kinnitus'].map((s, i) => H(`samm/${s}`, { gap: 10, pad: [7, 16, 7, 7], radius: 999, cross: 'center', fill: [solid('white', 0.04)], stroke: [i === 0 ? 'glow-400' : 'white', i === 0 ? 0.45 : 0.08, 1] }, [
    H('nr', { w: 28, h: 28, radius: 14, align: 'center', cross: 'center', fill: [solid(i === 0 ? 'glow-400' : 'plum-500', i === 0 ? 1 : 0.28)] }, [T(String(i + 1), 'mono', { color: i === 0 ? 'abyss-950' : 'plum-100' })]),
    T(s, 'small', { color: i === 0 ? 'text' : 'text-muted' }),
  ])));
  const stepTitle = (n, t) => H('pealkiri', { gap: 12, cross: 'center' }, [H('nr', { w: 34, h: 34, radius: 17, align: 'center', cross: 'center', fill: 'plum-600' }, [T(String(n), 'mono', { color: 'white' })]), T(t, 'h4')]);
  const seg = (ic, t, on) => H(`režiim/${t}`, { w: 'fill', grow: !isM(), gap: 12, pad: [18, 20], radius: 18, cross: 'center', fill: on ? [solid('glow-400', 0.08)] : [], stroke: [on ? 'glow-400' : 'plum-400', on ? 1 : 0.32, 1.5] }, [I(ic, 26, on ? 'glow-400' : 'plum-300'), T(t, 'strong')]);
  const mainCol = V('Vorm', { gap: 24, w: 'fill', grow: isD() }, [
    surface('Režiim', {}, [T('Mida soovid teha?', 'h4'), F('valik', { dir: isM() ? 'V' : 'H', w: 'fill', gap: 12 }, [seg('sub', 'Registreerun ekspeditsioonile', true), seg('heart', 'Soovin ainult annetada', false)])]),
    surface('1 Ekspeditsioon', {}, [stepTitle(1, 'Vali ekspeditsioon'),
      formRow([field('Ekspeditsioon', 'Hõbelõvi galeon — 15. mai 2027', { req: true, select: true }), V('Osalejate arv *', { gap: 8, w: 'fill' }, [T('Osalejate arv *', 'strong'), H('loendur', { gap: 8, cross: 'center' }, [H('−', { w: 48, h: 48, radius: 24, align: 'center', cross: 'center', stroke: ['plum-300', 0.35, 1.5] }, [T('−', 'h4')]), H('arv', { w: 84, h: 52, radius: 14, align: 'center', cross: 'center', fill: [solid('abyss-950', 0.6)], stroke: ['plum-400', 0.3, 1.5] }, [T('1', 'body')]), H('+', { w: 48, h: 48, radius: 24, align: 'center', cross: 'center', stroke: ['plum-300', 0.35, 1.5] }, [T('+', 'h4')])]), T('Ühes allveelaevas on kuni 4 külalist.', 'small', { color: 'text-subtle' })])]),
      field('Varasem kogemus', 'Pole varem sukeldunud', { select: true })]),
    surface('2 Andmed', {}, [stepTitle(2, 'Sinu andmed'), formRow([field('Eesnimi', 'Karl', { req: true }), field('Perekonnanimi', 'Kundla', { req: true })]), formRow([field('E-post', 'karl@näide.ee', { req: true }), field('Telefon', '+372 5555 5555')])]),
    surface('3 Annetus', {}, [stepTitle(3, 'Toeta uuringuid'), T('25 € kaardistab ühe ruutkilomeetri merepõhja. Annetus on vabatahtlik.', 'small', { color: 'text-muted', w: 'fill' }), chips(['Mitte praegu', '10 €', '25 €', '50 €', '100 €', 'Muu summa'], 2), check('Tee sellest igakuine annetus'), field('Sõnum teadlastele (valikuline)', '', { area: true })]),
    surface('Tingimused', {}, [check('Olen lugenud ja nõustun ekspeditsiooni tingimustega ning andmete töötlemisega. *')]),
  ]);
  const row = (l, v) => H(l, { w: 'fill', align: 'between', pad: [12, 0], stroke: ['white', 0.14, 1], dash: [4, 4] }, [T(l, 'small', { color: 'text-muted' }), T(v, 'strong')]);
  const summary = V('Kokkuvõte', { w: isD() ? 480 : 'fill', gap: 20, pad: 28, radius: 28, fill: [grad([[0, 'plum-800', 0.7], [1, 'abyss-800', 0.92]])], stroke: ['plum-300', 0.3, 1] }, [
    stepTitle(4, 'Kokkuvõte'), row('Ekspeditsioon', 'Hõbelõvi galeon'), row('Kuupäev', '15. mai 2027'), row('Osalejad', '1 × 890 €'), row('Annetus', '25 €'),
    H('kokku', { w: 'fill', align: 'between', cross: 'end' }, [T('Kokku', 'body', { color: 'text-muted' }), T('915 €', 'priceLg', { color: 'glow-300' })]),
    btn('Primary', 'Kinnita registreerimine', { icon: false, name: 'kinnita' }),
    H('märkus', { w: 'fill', gap: 10 }, [I('shield', 18, 'glow-400'), T('Makset ei võeta kohe. Saadame arve e-postiga pärast koha kinnitamist.', 'small', { color: 'text-subtle', w: 'fill' })]),
  ]);
  const k = summary.findOne((n) => n.name === 'kinnita'); SIZE.set(k, { w: 'fill' }); applySize(k);
  const body = section('Registreerimine', { dir: isD() ? 'H' : 'V', gap: pick(40, 28, 24), pad: [pick(72, 48, 40), BP.gutter, BP.sec, BP.gutter] }, [mainCol, summary]);
  return pageFrame('Registreerimine', [
    pageHero('Registreerimine ja annetus', 'Broneeri koht allveelaevas', 'Täida vorm ja saad kinnituse e-postiga. Soovi korral lisa annetus — iga euro läheb merepõhja kaardistamisele.', ['Avaleht', 'Registreeru ja toeta'], V('sammud-wrap', { pad: [32, 0, 0, 0] }, [steps])),
    body, footerInstance(),
  ]);
}

function pageMenu() {
  const items = NAV.map((n) => H(`menüü/${n}`, { w: 'fill', pad: [16, 0], stroke: ['white', 0.08, 1] }, [T(n, 'navM', { color: n === 'Avaleht' ? 'glow-300' : 'text' })]));
  const f = V(`Mobiilimenüü (avatud) — ${BP.name} ${BP.w}`, { w: BP.w, h: BP.fold, fill: 'abyss-950', pad: [BP.header + 24, BP.gutter, 40, BP.gutter], gap: 32 }, [
    V('lingid', { w: 'fill', gap: 2 }, items),
    btn('Primary', 'Broneeri koht', { icon: false, name: 'menu-cta' }),
    H('telefon', { gap: 8, cross: 'center' }, [I('phone', 20, 'text-muted'), T('+372 600 4040 · E–R 9–17', 'small', { color: 'text-muted' })]),
  ]);
  const b = f.findOne((n) => n.name === 'menu-cta'); SIZE.set(b, { w: 'fill' }); applySize(b);
  const hdr = COMP.header[BP.key].createInstance(); hdr.name = 'Päis'; add(f, [hdr]); hdr.layoutPositioning = 'ABSOLUTE'; hdr.x = 0; hdr.y = 0;
  NAV.forEach((n, k) => LINKS.push([f.findOne((x) => x.name === `menüü/${n}`), ['home', 'list', 'register', 'contact'][k]]));
  LINKS.push([b, 'register'], [hdr.findOne((n) => n.name === 'menu-button'), 'home']);
  return f;
}

// ======================================================================
// 8. Disainisüsteemi leht ja kaas
// ======================================================================
function dsSection(title, desc, kids, w) {
  BP = BPS.D;
  return V(title, { w: w || 1840, pad: 56, gap: 32, radius: 32, fill: 'abyss-900', stroke: ['plum-400', 0.2, 1] }, [
    V('pealkiri', { gap: 10 }, [T(title, 'h2'), desc ? T(desc, 'body', { color: 'text-muted', w: 1200 }) : null]), ...kids,
  ]);
}
function buildDesignSystemContent(page) {
  BP = BPS.D;
  const swatch = (k) => V(`värv/${k}`, { w: 196, gap: 10 }, [
    R(k, 196, 110, { radius: 16, fill: [solid(k)], stroke: ['white', 0.12, 1] }),
    T(k, 'strong'), T(C[k], 'mono', { color: 'text-muted' }),
  ]);
  const palette = dsSection('Värvipalett', 'Kliendi eelisvärv on ploomililla (plum-500 #9B5BC4). Selle ümber on ehitatud 10-astmeline lilla skaala, tumedad süvamere sinised taustad ja bioluminestsentsi meenutav roheline aktsent. Kõik värvid on Figma Variables\'itena (kollektsioonid „Primitiivid” ja „Teema” — režiimid Tume ja Hele).', [
    V('Süvameri', { gap: 12 }, [T('Süvameri — taustad', 'h4'), H('rida', { gap: 16 }, ['abyss-950', 'abyss-900', 'abyss-800', 'abyss-700', 'abyss-600', 'abyss-500'].map(swatch))]),
    V('Ploomililla', { gap: 12 }, [T('Ploomililla — põhivärv ja toonid', 'h4'), H('rida', { gap: 16, wrap: true, w: 1720 }, ['plum-50', 'plum-100', 'plum-200', 'plum-300', 'plum-400', 'plum-500', 'plum-600', 'plum-700', 'plum-800', 'plum-900'].map(swatch))]),
    V('Aktsent', { gap: 12 }, [T('Aktsent, tekst ja olekud', 'h4'), H('rida', { gap: 16, wrap: true, w: 1720 }, ['glow-300', 'glow-400', 'glow-500', 'coral-400', 'text', 'text-muted', 'text-subtle'].map(swatch))]),
    V('Kontrast', { gap: 8, pad: 24, radius: 20, fill: [solid('abyss-950')], w: 1720 }, [T('WCAG kontrastid (tekst tumedal taustal #080B1D)', 'h4'), ...ASSETS.data.contrast.map((c) => T(`${c[0]} — ${c[1]}:1 ${c[2]}`, 'mono', { color: 'text-muted' }))]),
  ]);
  const typo = dsSection('Tüpograafia', 'Unbounded (pealkirjad, numbrid) — lai ja sõbralik geomeetriline kiri meenutab tehnilisi silte. Manrope (põhitekst) — hästi loetav. JetBrains Mono (andmed: sügavus, koordinaadid). Kõik fondid on Google Fonts / SIL OFL litsentsiga ja toetavad eesti tähti õ ä ö ü š ž.',
    Object.keys(TS).map((k) => H(`stiil/${k}`, { w: 1720, gap: 32, cross: 'center', pad: [16, 0], stroke: ['white', 0.08, 1] }, [
      V('info', { w: 360, gap: 4 }, [T(TS[k].label, 'strong'), T(`${FAM[TS[k].f]} ${TS[k].s} · ${[...new Set(Object.values(TS[k].size))].join(' / ')} px · ${TS[k].lh}%`, 'mono', { color: 'text-muted' })]),
      T(k.startsWith('h') || k === 'hero' || k === 'slide' ? 'Sukeldu sinna, kuhu valgus ei ulatu' : k === 'stat' || k.startsWith('price') ? '6 100 m · 890 €' : k.startsWith('mono') || k === 'eyebrow' ? 'Sügavus 118 m · 57°41′ N' : 'Õhtuti analüüsime koos teadlastega sonariandmeid.', k, { w: 1300 }),
    ])));
  const logoRow = (keys, bg, w) => H('rida', { gap: 48, pad: 40, radius: 20, fill: [solid(bg)], cross: 'center', wrap: true, w: 1720 }, keys.map((k) => V(k, { gap: 12, cross: 'center' }, [logoNode(k, k.startsWith('small') ? 120 : w || 320), T(k, 'mono', { color: bg === 'white' || bg === 'plum-50' ? 'abyss-800' : 'text-muted' })])));
  const logos = dsSection('Logo', 'Lettermark: N-täht, mille kohal on meduusi kelluke ja külgedel kombitsad. Kolm suurust: big (sümbol + nimi + alapealkiri), medium (lihtsustatud sümbol + nimi), small (ikoon). Paigutused: horisontaalne ja vertikaalne. Tekstid on teisendatud kontuurideks.', [
    logoRow(['big-horizontal-dark', 'medium-horizontal-dark', 'small-dark'], 'abyss-900'),
    logoRow(['big-vertical-dark', 'medium-vertical-dark'], 'abyss-950', 260),
    logoRow(['big-horizontal-light', 'medium-horizontal-light', 'small-light'], 'white'),
    logoRow(['big-horizontal-white', 'small-white'], 'plum-600'),
    logoRow(['big-horizontal-black', 'big-horizontal-white'], 'plum-50'),
    H('favicon', { gap: 24, cross: 'center' }, [logoNode('favicon', 128), logoNode('favicon', 64), logoNode('favicon', 32), T('Favicon 128 / 64 / 32 px', 'mono', { color: 'text-muted' })]),
  ]);
  const icons = dsSection('Ikoonikomplekt', '2 px joonega ikoonid 24×24 ruudustikul, ümarad otsad. Iga ikoon on komponent (Ikoon/…).', [
    H('ikoonid', { gap: 24, wrap: true, w: 1720 }, Object.keys(ICON).map((n) => V(n, { gap: 8, w: 96, cross: 'center', pad: 12, radius: 16, fill: [solid('abyss-800')] }, [I(n, 32, 'plum-200'), T(n, 'monoSm', { color: 'text-subtle' })]))),
  ]);
  const spacing = dsSection('Vahed, ruudustik ja ümarused', 'Vahede skaala 4 px baasil. Desktop: 1920 px, sisu laius 1440 px, 3 veergu, vahe 32. Tablet: 768 px, servad 32, 2 veergu. Mobiil: 390 px, servad 20, 1 veerg. Ümarused 12 / 20 / 28 / 999.', [
    H('skaala', { gap: 20, cross: 'end' }, [4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 128].map((s) => V(`space/${s}`, { gap: 8, cross: 'center' }, [R(`${s}`, 32, s, { fill: [solid('plum-500')], radius: 4 }), T(String(s), 'mono', { color: 'text-muted' })]))),
    H('ümarused', { gap: 24 }, [12, 20, 28, 999].map((r) => V(`radius/${r}`, { gap: 8, cross: 'center' }, [R(`r${r}`, 120, 80, { radius: Math.min(r, 40), stroke: ['glow-400', 1, 2] }), T(`${r} px`, 'mono', { color: 'text-muted' })]))),
  ]);
  const sections = [palette, typo, logos, icons, spacing];
  let y = 0;
  for (const s of sections) { page.appendChild(s); s.x = 0; s.y = y; y += s.height + 120; }
  return y;
}

function buildCover() {
  BP = BPS.D;
  const f = V('Kaas', { w: 1920, h: 1080, pad: [120, 160], gap: 32, align: 'end', fill: [imgPaint('hero'), grad([[0, 'abyss-950', 0.92], [0.65, 'abyss-950', 0.2]], 'h')] }, [
    logoNode('big-horizontal-dark', 560),
    T('Veebikujundus — süvamere uurimisjaam „Nautilus”', 'h1', { w: 1100 }),
    T('Moodul 1 · Teema: vrakkide kaardistamine · Klient: Nautilus (mereuuringute keskus) · Eelisvärv: ploomililla', 'lead', { color: 'text-muted', w: 1100 }),
    H('info', { gap: 16, wrap: true, w: 1300 }, ['Autor: Karl Kundla', 'Eksami kood: 8F3E5A', 'Lehed: 5 × 3 seadet', 'Prototüüp: klikitav', 'Teemad: tume + hele'].map((t) => H('pill', { pad: [10, 18], radius: 999, fill: [solid('abyss-950', 0.6)], stroke: ['plum-300', 0.4, 1] }, [T(t, 'mono')]))),
  ]);
  return f;
}

// ======================================================================
// 9. Peaprogramm
// ======================================================================
async function main() {
  figma.notify('Nautilus: ehitan disainifaili… (umbes 30–60 s)', { timeout: 6000 });
  setupVariables();
  await setupTextStyles();
  setupImages();

  // Lehed (Figma "pages")
  const pCover = figma.root.children[0]; pCover.name = '📘 Kaas';
  const pDS = figma.createPage(); pDS.name = '🎨 Disainisüsteem';
  const pD = figma.createPage(); pD.name = '🖥️ Desktop 1920';
  const pT = figma.createPage(); pT.name = '📟 Tablet 768';
  const pM = figma.createPage(); pM.name = '📱 Mobiil 390';

  // Ikoonid -> komponendid
  BP = BPS.D;
  let ix = 0;
  for (const name of Object.keys(ASSETS.icons)) {
    try {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="none" stroke="#C9A0E6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ASSETS.icons[name]}</g></svg>`;
      const node = figma.createNodeFromSvg(svg);
      const comp = figma.createComponentFromNode(node);
      comp.name = `Ikoon/${name}`;
      for (const ch of comp.findAll(() => true)) { try { ch.constraints = { horizontal: 'SCALE', vertical: 'SCALE' }; } catch (e) { /* */ } }
      pDS.appendChild(comp); comp.x = 2000 + (ix % 8) * 48; comp.y = Math.floor(ix / 8) * 48; ix++;
      ICON[name] = comp;
    } catch (e) { log(`ikoon ${name}`, e); }
  }

  // Komponendid
  const compX = 2000; let compY = 400;
  const place = (n) => { n.x = compX; n.y = compY; compY += n.height + 80; };
  COMP.btn = {};
  const btnComps = [];
  for (const type of ['Primary', 'Accent', 'Ghost']) {
    for (const size of ['Default', 'Large']) {
      const d = buildButton(type, 'Default', size); const h = buildButton(type, 'Hover', size);
      btnComps.push(d, h);
      if (size === 'Default') COMP.btn[type] = d;
    }
  }
  place(variantSet(pDS, btnComps, 'Nupp', compX, compY));
  for (let k = 0; k < btnComps.length; k += 2) await hoverSwap(btnComps[k], btnComps[k + 1]);
  COMP.badge = {};
  const badges = ['Vaba', 'Vähe', 'Välja müüdud', 'Uudis'].map((k) => { const c = buildBadge(k); COMP.badge[k] = c; return c; });
  place(variantSet(pDS, badges, 'Märk', compX, compY));
  COMP.chipOff = buildChip(false); COMP.chipOn = buildChip(true);
  place(variantSet(pDS, [COMP.chipOff, COMP.chipOn], 'Valik (chip)', compX, compY));
  place(variantSet(pDS, ['Vaikimisi', 'Fookus', 'Viga'].map(buildInput), 'Sisendväli', compX, compY));
  const cardD = buildCard('Vaikimisi', 440); const cardH = buildCard('Hover', 440);
  COMP.card = cardD;
  place(variantSet(pDS, [cardD, cardH], 'Ekspeditsiooni kaart', compX, compY));
  await hoverSwap(cardD, cardH);
  COMP.header = {}; COMP.footer = {};
  const headers = ['D', 'T', 'M'].map((k) => { const c = buildHeader(k); COMP.header[k] = c; return c; });
  place(variantSet(pDS, headers, 'Päis (header)', compX, compY));
  const footers = ['D', 'T', 'M'].map((k) => { const c = buildFooter(k); COMP.footer[k] = c; return c; });
  place(variantSet(pDS, footers, 'Jalus (footer)', compX, compY));
  try { buildDesignSystemContent(pDS); } catch (e) { log('Disainisüsteem', e); }
  await Promise.all(PENDING.splice(0));

  // Kaas
  try { const cover = buildCover(); pCover.appendChild(cover); } catch (e) { log('Kaas', e); }

  // Lehed iga seadme jaoks
  const builders = [['home', pageHome], ['list', pageList], ['detail', pageDetail], ['contact', pageContact], ['register', pageRegister]];
  for (const [bpKey, page] of [['D', pD], ['T', pT], ['M', pM]]) {
    BP = BPS[bpKey];
    const frames = {};
    LINKS.length = 0;
    let x = 0;
    for (const [key, fn] of builders) {
      BP = BPS[bpKey];
      try {
        const fr = fn();
        page.appendChild(fr); fr.x = x; fr.y = 0; x += fr.width + 200;
        frames[key] = fr;
      } catch (e) { log(`${key} ${bpKey}`, e); }
      await Promise.all(PENDING.splice(0));
    }
    if (bpKey !== 'D') {
      BP = BPS[bpKey];
      try { const m = pageMenu(); page.appendChild(m); m.x = x; m.y = 0; frames.menu = m; } catch (e) { log(`menu ${bpKey}`, e); }
    }
    // prototüübi lingid (sama lehe piires)
    for (const [node, target] of LINKS) {
      const dest = frames[target];
      if (!node || !dest) continue;
      const overlay = target === 'menu';
      const transition = overlay
        ? { type: 'MOVE_IN', direction: 'LEFT', matchLayers: false, easing: { type: 'EASE_OUT' }, duration: 0.35 }
        : { type: 'SMART_ANIMATE', easing: { type: 'EASE_OUT' }, duration: 0.35 };
      try {
        await node.setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'NODE', destinationId: dest.id, navigation: 'NAVIGATE', transition }] }]);
      } catch (e) {
        try { await node.setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'NODE', destinationId: dest.id, navigation: 'NAVIGATE', transition: { type: 'DISSOLVE', easing: { type: 'EASE_OUT' }, duration: 0.3 } }] }]); } catch (e2) { log('link', e2); }
      }
    }
    try { if (frames.home) page.flowStartingPoints = [{ nodeId: frames.home.id, name: `Nautilus ${BPS[bpKey].name}` }]; } catch (e) { log('flow', e); }
    // hele teema variant (Desktop kontakt)
    if (bpKey === 'D' && frames.contact && THEME_COLLECTION) {
      try {
        const light = frames.contact.clone();
        light.name = 'Kontakt — Desktop 1920 (hele teema)';
        page.appendChild(light); light.x = x; light.y = 0;
        light.setExplicitVariableModeForCollection(THEME_COLLECTION, LIGHT_MODE);
      } catch (e) { log('hele teema', e); }
    }
  }

  await figma.setCurrentPageAsync(pD);
  figma.viewport.scrollAndZoomIntoView(pD.children.slice(0, 1));
  const msg = ERRORS.length ? `Valmis, ${ERRORS.length} hoiatust (vaata konsooli).` : 'Valmis! Salvesta: File → Save local copy… (.fig)';
  if (ERRORS.length) console.warn('Nautilus plugin hoiatused:\n' + ERRORS.join('\n'));
  figma.closePlugin(msg);
}

main().catch((e) => { console.error(e); figma.closePlugin(`Viga: ${e.message}`); });
