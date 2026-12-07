/* Nautilus v2 — Figma design file generator (module 1).
 * Run in Figma Desktop: Plugins → Development → Import plugin from manifest… → manifest.json
 * Builds: cover, design system (Variables, text styles, logo set, icons, components, motion notes),
 * 5 pages × 3 devices (1920 / 768 / 390), mobile menu, a light-theme variant and prototype links.
 * ASSETS (images as base64, logos, icons, data) are prepended by tools/build-figma-plugin.mjs.
 */
/* global figma, ASSETS */

// ======================================================================
// 1. Colours and Variables
// ======================================================================
const C = {
  ink: '#0B0812', 'ink-0': '#070509', 'ink-2': '#120D1B', 'ink-3': '#1B1428', 'ink-4': '#2A2038',
  bone: '#EDE6DF', 'bone-2': '#BCB2BD', 'bone-3': '#918699',
  'plum-50': '#F5EEF8', 'plum-200': '#D7C1E7', 'plum-300': '#C29FDB', 'plum-400': '#B085D2', 'plum-500': '#A066C4',
  'plum-600': '#8549AB', 'plum-700': '#67358A', 'plum-800': '#4A2464',
  signal: '#FF6B3D', 'signal-2': '#FFA184', 'signal-ink': '#B83E1E', coral: '#FF7D8E', white: '#FFFFFF', black: '#000000', fold: '#FF4D6D',
};
// semantic theme variables: [name, dark, light]
const THEME = [
  ['bg/page', 'ink', 'plum-50'], ['bg/deep', 'ink-0', 'white'], ['bg/panel', 'ink-2', 'white'], ['bg/raised', 'ink-3', 'plum-50'],
  ['text/primary', 'bone', 'ink'], ['text/muted', 'bone-2', 'ink-4'], ['text/subtle', 'bone-3', 'plum-700'],
  ['text/accent', 'plum-300', 'plum-700'], ['line/default', 'bone', 'ink'],
];
const SEM = { ink: 'bg/page', 'ink-0': 'bg/deep', 'ink-2': 'bg/panel', 'ink-3': 'bg/raised', bone: 'text/primary', 'bone-2': 'text/muted', 'bone-3': 'text/subtle', 'plum-300': 'text/accent' };
const PRIM = {}; const VARS = {};
let THEME_COLLECTION = null; let LIGHT_MODE = null;
const ERRORS = [];
const log = (where, e) => ERRORS.push(`${where}: ${e && e.message ? e.message : e}`);

function rgb(hex) { const n = parseInt(hex.slice(1), 16); return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 }; }
function rgba(token, a) { return Object.assign(rgb(C[token] || token), { a: a == null ? 1 : a }); }

function setupVariables() {
  try {
    const prim = figma.variables.createVariableCollection('Nautilus / Primitives');
    const pm = prim.modes[0].modeId; prim.renameMode(pm, 'Value');
    for (const k of Object.keys(C)) {
      if (k === 'fold') continue;
      const v = figma.variables.createVariable(`color/${k}`, prim, 'COLOR');
      v.setValueForMode(pm, rgba(k, 1));
      PRIM[k] = v;
    }
    for (const s of [4, 8, 12, 16, 24, 32, 48, 64, 96, 160]) figma.variables.createVariable(`space/${s}`, prim, 'FLOAT').setValueForMode(pm, s);
    figma.variables.createVariable('radius/none', prim, 'FLOAT').setValueForMode(pm, 0);
    figma.variables.createVariable('rule/opacity', prim, 'FLOAT').setValueForMode(pm, 0.14);
    const theme = figma.variables.createVariableCollection('Nautilus / Theme');
    const dark = theme.modes[0].modeId; theme.renameMode(dark, 'Dark (ocean)');
    // Figma's free plan allows one mode per collection — then the light theme is made by recolouring (see lightVariant)
    let light = null;
    try { light = theme.addMode('Light (paper)'); } catch (e) { console.log('One variable mode on this Figma plan — the light theme is a recoloured copy.'); }
    for (const [name, d, l] of THEME) {
      const v = figma.variables.createVariable(name, theme, 'COLOR');
      v.setValueForMode(dark, figma.variables.createVariableAlias(PRIM[d]));
      if (light) v.setValueForMode(light, figma.variables.createVariableAlias(PRIM[l]));
      VARS[name] = v;
    }
    THEME_COLLECTION = theme; LIGHT_MODE = light;
  } catch (e) { log('Variables', e); }
}
function solid(token, opacity) {
  const fixed = token.endsWith('!'); token = token.replace('!', '');
  let p = { type: 'SOLID', color: rgb(C[token] || token), opacity: opacity == null ? 1 : opacity };
  const v = (!fixed && VARS[SEM[token]]) || PRIM[token];
  if (v) { try { p = figma.variables.setBoundVariableForPaint(p, 'color', v); } catch (e) { /* unbound */ } }
  return p;
}
function grad(stops, dir) {
  const t = dir === 'h' ? [[1, 0, 0], [0, 1, 0]] : [[0, 1, 0], [-1, 0, 1]];
  return { type: 'GRADIENT_LINEAR', gradientTransform: t, gradientStops: stops.map((s) => ({ position: s[0], color: rgba(s[1], s[2]) })) };
}
function imgPaint(key, opacity, mode) { return { type: 'IMAGE', imageHash: HASH[key], scaleMode: mode || 'FILL', opacity: opacity == null ? 1 : opacity }; }

// ======================================================================
// 2. Fonts and text styles
// ======================================================================
const FAM = { display: 'Big Shoulders Display', serif: 'Newsreader', mono: 'IBM Plex Mono' };
const FONT = {};
async function loadFont(family, style) {
  const key = `${family}|${style}`;
  const tries = [{ family, style }, { family, style: style.replace('ExtraBold', 'Extra Bold').replace('SemiBold', 'Semi Bold') }];
  if (family === 'Big Shoulders Display') tries.push({ family: 'Big Shoulders', style }, { family: 'Big Shoulders', style: 'Bold' });
  tries.push({ family: 'Inter', style: style.includes('Italic') ? 'Italic' : style.includes('Bold') ? 'Bold' : 'Regular' }, { family: 'Inter', style: 'Regular' });
  for (const f of tries) { try { await figma.loadFontAsync(f); FONT[key] = f; return; } catch (e) { /* try next */ } }
}
const TS = {
  hero: { f: 'display', s: 'ExtraBold', size: { D: 208, T: 96, M: 56 }, lh: 84, ls: 0, label: 'Display / Hero' },
  h1: { f: 'display', s: 'ExtraBold', size: { D: 168, T: 104, M: 60 }, lh: 86, ls: 0, label: 'Display / Page title' },
  h2: { f: 'display', s: 'ExtraBold', size: { D: 96, T: 64, M: 44 }, lh: 90, ls: 0, label: 'Display / Section' },
  xl: { f: 'display', s: 'ExtraBold', size: { D: 132, T: 84, M: 50 }, lh: 90, ls: 0, label: 'Display / XL statement' },
  sub: { f: 'display', s: 'ExtraBold', size: { D: 44, T: 38, M: 33 }, lh: 100, ls: 0, label: 'Display / Subhead' },
  h3: { f: 'display', s: 'ExtraBold', size: { D: 36, T: 34, M: 32 }, lh: 92, ls: 0, label: 'Display / Card title' },
  frame: { f: 'display', s: 'ExtraBold', size: { D: 60, T: 48, M: 38 }, lh: 90, ls: 0, label: 'Display / Reel title' },
  num: { f: 'display', s: 'ExtraBold', size: { D: 60, T: 44, M: 40 }, lh: 100, ls: 0, label: 'Display / Number' },
  price: { f: 'display', s: 'ExtraBold', size: { D: 40, T: 40, M: 36 }, lh: 100, ls: 0, label: 'Display / Price' },
  navM: { f: 'display', s: 'ExtraBold', size: { D: 56, T: 56, M: 44 }, lh: 100, ls: 0, label: 'Display / Menu' },
  lead: { f: 'serif', s: 'Regular', size: { D: 23, T: 20, M: 19 }, lh: 145, ls: 0, label: 'Serif / Lead' },
  body: { f: 'serif', s: 'Regular', size: { D: 18, T: 17, M: 17 }, lh: 160, ls: 0, label: 'Serif / Body' },
  small: { f: 'serif', s: 'Regular', size: { D: 16, T: 16, M: 15 }, lh: 150, ls: 0, label: 'Serif / Small' },
  italic: { f: 'serif', s: 'Italic', size: { D: 18, T: 17, M: 17 }, lh: 160, ls: 0, label: 'Serif / Italic' },
  mono: { f: 'mono', s: 'Medium', size: { D: 14, T: 14, M: 13 }, lh: 130, ls: 2, label: 'Mono / Data' },
  label: { f: 'mono', s: 'Medium', size: { D: 12, T: 12, M: 11 }, lh: 130, ls: 10, upper: true, label: 'Mono / Label' },
  button: { f: 'mono', s: 'Medium', size: { D: 13, T: 13, M: 13 }, lh: 100, ls: 10, upper: true, label: 'Mono / Button' },
};
const STYLE = {};
async function setupTextStyles() {
  for (const t of Object.values(TS)) await loadFont(FAM[t.f], t.s);
  await loadFont(FAM.serif, 'Italic');
  for (const k of Object.keys(TS)) {
    const t = TS[k];
    const sizes = [...new Set(Object.values(t.size))];
    for (const bp of ['D', 'T', 'M']) {
      const id = `${k}|${t.size[bp]}`;
      if (!STYLE[id]) {
        try {
          const st = figma.createTextStyle();
          st.name = sizes.length > 1 ? `${t.label} — ${{ D: 'Desktop', T: 'Tablet', M: 'Mobile' }[bp]} ${t.size[bp]}` : `${t.label} ${t.size[bp]}`;
          st.fontName = FONT[`${FAM[t.f]}|${t.s}`];
          st.fontSize = t.size[bp];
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
// 3. Node builders (auto-layout DSL)
// ======================================================================
const SIZE = new WeakMap();
const PENDING = [];
let BP = null;
const BPS = {
  D: { key: 'D', name: 'Desktop', w: 1920, fold: 1080, gutter: 200, header: 64, cols: 3, sec: 160 },
  T: { key: 'T', name: 'Tablet', w: 768, fold: 1024, gutter: 32, header: 64, cols: 2, sec: 96 },
  M: { key: 'M', name: 'Mobile', w: 390, fold: 844, gutter: 20, header: 64, cols: 1, sec: 72 },
};
const inner = () => BP.w - 2 * BP.gutter;
const isD = () => BP.key === 'D';
const isM = () => BP.key === 'M';
const pick = (d, t, m) => (BP.key === 'D' ? d : BP.key === 'T' ? t : m);

function pad(p) { if (p == null) return [0, 0, 0, 0]; if (typeof p === 'number') return [p, p, p, p]; if (p.length === 2) return [p[0], p[1], p[0], p[1]]; return p; }
function applySize(n) {
  const s = SIZE.get(n); if (!s) return;
  const auto = n.parent && n.parent.layoutMode && n.parent.layoutMode !== 'NONE';
  try {
    if (s.abs && auto) { n.layoutPositioning = 'ABSOLUTE'; n.x = s.abs[0]; n.y = s.abs[1]; } else if (s.abs) { n.x = s.abs[0]; n.y = s.abs[1]; }
    if (s.w === 'fill' && auto && !s.abs) n.layoutSizingHorizontal = 'FILL';
    if (s.h === 'fill' && auto && !s.abs) n.layoutSizingVertical = 'FILL';
    if (n.type === 'TEXT') n.textAutoResize = s.w === 'fill' || typeof s.w === 'number' ? 'HEIGHT' : 'WIDTH_AND_HEIGHT';
    if (s.grow && auto) n.layoutGrow = 1;
  } catch (e) { log(`size ${n.name}`, e); }
}
function add(parent, kids) { for (const k of [].concat(kids).flat(3)) { if (!k) continue; parent.appendChild(k); applySize(k); } return parent; }
function paints(fill) { if (!fill) return []; return (Array.isArray(fill) ? fill : [fill]).map((p) => (typeof p === 'string' ? solid(p) : p)); }
// F = frame. o: dir 'H'|'V', gap, pad, w, h ('fill'|'hug'|number), align, cross, fill, stroke [token, opacity, weight], sides {t,r,b,l}, dash, clip, wrap, abs, grow
function F(name, o, kids) {
  o = o || {};
  const f = o.component ? figma.createComponent() : figma.createFrame();
  f.name = name;
  f.fills = paints(o.fill);
  if (o.dir) {
    f.layoutMode = o.dir === 'H' ? 'HORIZONTAL' : 'VERTICAL';
    f.itemSpacing = o.gap || 0;
    const p = pad(o.pad); f.paddingTop = p[0]; f.paddingRight = p[1]; f.paddingBottom = p[2]; f.paddingLeft = p[3];
    f.primaryAxisAlignItems = { start: 'MIN', center: 'CENTER', end: 'MAX', between: 'SPACE_BETWEEN' }[o.align || 'start'];
    f.counterAxisAlignItems = { start: 'MIN', center: 'CENTER', end: 'MAX', baseline: 'BASELINE' }[o.cross || 'start'];
    if (o.wrap && o.dir === 'H') { f.layoutWrap = 'WRAP'; f.counterAxisSpacing = o.wrapGap != null ? o.wrapGap : o.gap || 0; }
  }
  f.resize(typeof o.w === 'number' ? o.w : 100, typeof o.h === 'number' ? o.h : 100);
  if (o.dir) {
    f.layoutSizingHorizontal = typeof o.w === 'number' || o.w === 'fill' ? 'FIXED' : 'HUG';
    f.layoutSizingVertical = typeof o.h === 'number' || o.h === 'fill' ? 'FIXED' : 'HUG';
  }
  f.cornerRadius = 0;
  if (o.stroke) {
    f.strokes = [solid(o.stroke[0], o.stroke[1])]; f.strokeAlign = 'INSIDE';
    if (o.sides) { try { f.strokeTopWeight = o.sides.t || 0; f.strokeRightWeight = o.sides.r || 0; f.strokeBottomWeight = o.sides.b || 0; f.strokeLeftWeight = o.sides.l || 0; } catch (e) { f.strokeWeight = 1; } } else f.strokeWeight = o.stroke[2] || 1;
    if (o.dash) f.dashPattern = o.dash;
  }
  f.clipsContent = !!o.clip;
  if (o.opacity != null) f.opacity = o.opacity;
  add(f, kids || []);
  SIZE.set(f, { w: o.w, h: o.h, abs: o.abs, grow: o.grow });
  return f;
}
const H = (name, o, kids) => F(name, Object.assign({ dir: 'H' }, o), kids);
const V = (name, o, kids) => F(name, Object.assign({ dir: 'V' }, o), kids);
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
  t.fills = [solid(o.color || 'bone', o.opacity)];
  if (o.align) t.textAlignHorizontal = o.align;
  t.name = o.name || String(str).slice(0, 48);
  if (typeof o.w === 'number') { t.resize(o.w, t.height); t.textAutoResize = 'HEIGHT'; }
  const style = STYLE[`${key}|${BP.key}`];
  if (style) PENDING.push(applyTextStyle(t, style).then(() => { if (o.after) o.after(t); }));
  else if (o.after) o.after(t);
  SIZE.set(t, { w: o.w, abs: o.abs, grow: o.grow });
  return t;
}
async function applyTextStyle(t, style) { try { if (t.setTextStyleIdAsync) await t.setTextStyleIdAsync(style.id); else t.textStyleId = style.id; } catch (e) { /* keep values */ } }
// display text with one serif-italic word (e.g. "light")
function mixed(str, key, italicWord, o) {
  const i = str.indexOf(italicWord);
  const size = Math.round(TS[key].size[BP.key] * 0.9);
  return T(str, key, Object.assign({}, o, {
    after: (t) => {
      if (i < 0) return;
      try {
        t.setRangeFontName(i, i + italicWord.length, FONT[`${FAM.serif}|Italic`]);
        t.setRangeFontSize(i, i + italicWord.length, size);
        t.setRangeFills(i, i + italicWord.length, [solid('plum-300')]);
      } catch (e) { log('mixed', e); }
    },
  }));
}
function R(name, w, h, o) {
  o = o || {};
  const r = figma.createRectangle();
  r.name = name; r.resize(w, h); r.fills = paints(o.fill);
  if (o.stroke) { r.strokes = [solid(o.stroke[0], o.stroke[1])]; r.strokeWeight = o.stroke[2] || 1; }
  SIZE.set(r, { w: o.w, h: o.h, abs: o.abs });
  return r;
}
function IMG(key, w, h, o) { return R(`Image / ${key}`, w, h, Object.assign({}, o, { fill: [imgPaint(key)] })); }
const line = (w) => R('rule', 10, 1, { fill: [solid('bone', 0.14)], w: w || 'fill' });

// ======================================================================
// 4. Assets: images, logos, icons
// ======================================================================
const HASH = {}; const ICON = {};
function setupImages() { for (const k of Object.keys(ASSETS.images)) { try { HASH[k] = figma.createImage(figma.base64Decode(ASSETS.images[k])).hash; } catch (e) { log(`image ${k}`, e); } } }
function logoNode(key, width) {
  const n = figma.createNodeFromSvg(ASSETS.logos[key]);
  n.name = `Logo / ${key}`; n.rescale(width / n.width); n.fills = [];
  SIZE.set(n, {});
  return n;
}
function I(name, size, color) {
  const comp = ICON[name];
  if (!comp) return R(`missing-icon-${name}`, size || 20, size || 20, {});
  const inst = comp.createInstance();
  inst.name = `icon/${name}`;
  inst.rescale((size || 20) / 24);
  if (color) for (const v of inst.findAll((n) => 'strokes' in n && n.strokes && n.strokes.length > 0)) { try { v.strokes = [solid(color)]; } catch (e) { /* */ } }
  SIZE.set(inst, {});
  return inst;
}

// ======================================================================
// 5. Components
// ======================================================================
const COMP = {};
function variantSet(page, comps, name, x, y) {
  const set = figma.combineAsVariants(comps, page);
  set.name = name;
  try {
    set.layoutMode = 'HORIZONTAL'; set.layoutWrap = 'WRAP'; set.itemSpacing = 32; set.counterAxisSpacing = 32;
    set.paddingTop = set.paddingRight = set.paddingBottom = set.paddingLeft = 32;
    set.layoutSizingHorizontal = 'HUG'; set.layoutSizingVertical = 'HUG';
    set.strokes = [solid('plum-400')]; set.dashPattern = [8, 6]; set.fills = [solid('ink-0')];
  } catch (e) { log(`set ${name}`, e); }
  set.x = x; set.y = y;
  return set;
}
async function hoverSwap(from, to) {
  try { await from.setReactionsAsync([{ trigger: { type: 'ON_HOVER' }, actions: [{ type: 'NODE', destinationId: to.id, navigation: 'CHANGE_TO', transition: { type: 'SMART_ANIMATE', easing: { type: 'EASE_OUT' }, duration: 0.25 } }] }]); } catch (e) { log('hover', e); }
}
function buildButton(type, state) {
  const hover = state === 'Hover';
  const plum = type === 'Plum';
  const c = H(`Type=${type}, State=${state}`, {
    component: true, gap: 12, pad: [0, 24], h: 52, align: 'center', cross: 'center',
    fill: plum ? [solid(hover ? 'bone!' : 'plum-400')] : [solid('ink', 0.4)],
    stroke: plum ? null : [hover ? 'bone' : 'bone', hover ? 1 : 0.3, 1],
  }, [T('Button', 'button', { color: plum ? 'ink!' : 'bone', name: 'label' }), I('arrow-right', 18, plum ? 'ink!' : 'bone')]);
  c.children[1].name = 'icon';
  return c;
}
function buildTag(kind) {
  const col = { Open: 'bone-2', Few: 'signal', Sold: 'bone-3', News: 'plum-300' }[kind];
  return H(`Status=${kind}`, { component: true, gap: 7, pad: [5, 9], cross: 'center', stroke: [col, 1, 1] },
    [R('dot', 5, 5, { fill: [solid(col)] }), T({ Open: '4 seats open', Few: '2 seats left', Sold: 'Sold out', News: 'News' }[kind], 'label', { color: col, name: 'label' })]);
}
function buildChip(on) {
  return H(`State=${on ? 'Selected' : 'Default'}`, { component: true, pad: [0, 14], h: 40, cross: 'center', fill: on ? 'plum-400' : null, stroke: [on ? 'plum-400' : 'bone', on ? 1 : 0.3, 1] },
    [T('Option', 'label', { color: on ? 'ink!' : 'bone-2', name: 'label' })]);
}
function buildInput(state) {
  const err = state === 'Error'; const focus = state === 'Focus';
  return V(`State=${state}`, { component: true, gap: 8, w: 360 }, [
    T('Field label', 'label', { color: 'bone-2', name: 'label' }),
    H('line', { w: 'fill', h: 50, cross: 'end', pad: [0, 0, 10, 0], stroke: [err ? 'coral' : focus ? 'signal' : 'bone', err || focus ? 1 : 0.3, 1], sides: { b: 1 } },
      [T(focus ? 'you@example.com' : 'Placeholder', 'body', { color: focus ? 'bone' : 'bone-3', name: 'value' })]),
    err ? T('This field is required.', 'mono', { color: 'coral', name: 'error' }) : null,
  ]);
}
function buildCard(state, width) {
  const hover = state === 'Hover';
  const cell = ([k, v, n]) => V(`d/${k}`, { gap: 3, grow: true }, [T(k, 'label', { color: 'bone-3' }), T(v, 'mono', { name: n })]);
  const c = V(`State=${state}`, { component: true, w: width, clip: true, fill: [solid(hover ? 'ink-3' : 'ink', hover ? 0.95 : 0.86)], stroke: ['bone', 0.14, 1], sides: { r: 1, b: 1 } }, [
    F('media', { w: 'fill', h: Math.round(width / 1.6), fill: [imgPaint('scan-silver-lion-1')], clip: true }, [
      H('cat', { pad: [7, 9], fill: 'ink', abs: [0, 0] }, [T('NX-0118', 'label', { color: 'bone', name: 'cat-text' })]),
      hover ? R('sweep', width, 60, { fill: [grad([[0, 'signal', 0], [0.5, 'signal', 0.25], [1, 'signal', 0]])], abs: [0, 70] }) : null,
    ]),
    V('body', { w: 'fill', pad: [22, 22, 24, 22], gap: 12 }, [
      T('Baltic Sea — Gotland Deep', 'label', { color: 'plum-300', name: 'place' }),
      T('THE SILVER LION', 'h3', { w: 'fill', name: 'title' }),
      T('A 17th-century merchant galleon the cold, brackish Baltic has kept untouched for 370 years.', 'small', { w: 'fill', color: 'bone-2', name: 'text' }),
      V('data', { w: 'fill', gap: 10, pad: [14, 0, 0, 0], stroke: ['bone', 0.3, 1], sides: { t: 1 }, dash: [3, 3] }, [
        H('row 1', { w: 'fill', gap: 12 }, [['Depth', '118 m', 'depth'], ['Duration', '1 day', 'days']].map(cell)),
        H('row 2', { w: 'fill', gap: 12 }, [['Date', '15 May 2027', 'date'], ['From', '€890', 'price']].map(cell)),
      ]),
      F('gauge', { w: 'fill', h: 3, fill: [solid('bone', 0.14)] }, [R('value', Math.round((width - 44) * 0.43), 3, { fill: [grad([[0, 'plum-400'], [1, 'signal']], 'h')], abs: [0, 0] })]),
      H('foot', { w: 'fill', align: 'between', cross: 'center' }, [inst(COMP.tag.Few, '2 seats left', { name: 'seats' }), H('go', { gap: 6, cross: 'center' }, [T('Open log', 'label', { color: hover ? 'signal' : 'bone-2' }), I('arrow-right', 16, hover ? 'signal' : 'bone-2')])]),
    ]),
  ]);
  return c;
}
const NAV = [['01', 'Station', 'home'], ['02', 'Expeditions', 'list'], ['03', 'Join & donate', 'register'], ['04', 'Contact', 'contact']];
function buildHeader(bpKey) {
  BP = BPS[bpKey];
  const light = logoNode('medium-horizontal-light', 150); light.visible = false;
  const kids = [logoNode('medium-horizontal-dark', 150), light];
  if (isD()) kids.push(H('nav', { gap: 4, cross: 'center', grow: true }, NAV.map(([n, l], i) => H(`nav/${l}`, { gap: 7, pad: [10, 12], cross: 'center', stroke: i === 0 ? ['signal', 1, 1] : null, sides: i === 0 ? { b: 1 } : null }, [T(n, 'label', { color: i === 0 ? 'signal' : 'bone-3' }), T(l, 'label', { color: i === 0 ? 'bone' : 'bone-2' })]))));
  else kids.push(R('spacer', 10, 10, { grow: true }));
  const sp = kids[kids.length - 1]; SIZE.get(sp).grow = true;
  kids.push(H('actions', { gap: 18, cross: 'center' }, [
    !isM() ? V('readout', { gap: 2 }, [T('Depth 0 m', 'label', { color: 'bone-3' }), T('Station 09:41', 'label', { color: 'bone-3' })]) : null,
    !isM() ? inst(COMP.btn.Plum, 'Book a dive', { icon: false, name: 'cta' }) : null,
    !isD() ? H('menu-button', { w: 46, h: 46, align: 'center', cross: 'center', fill: [solid('ink', 0.6)], stroke: ['bone', 0.3, 1] }, [I('menu', 22, 'bone')]) : null,
  ]));
  return H(`Device=${BP.name}`, { component: true, w: BP.w, h: BP.header, pad: [0, pick(140, 28, 20)], gap: 24, cross: 'center', fill: [solid('ink', 0.92)], stroke: ['bone', 0.14, 1], sides: { b: 1 } }, kids);
}
function buildFooter(bpKey) {
  BP = BPS[bpKey];
  const link = (t) => H(`f/${t}`, { pad: [4, 0] }, [T(t, 'small', { color: 'bone-2' })]);
  const title = (t) => T(t, 'label', { color: 'signal' });
  const cw = pick(null, Math.floor((inner() - 40) / 2), inner());
  const cols = [
    V('about', { gap: 18, w: pick(440, cw, cw) }, [T('Nautilus is a deep-sea research station. We map shipwrecks with sonar and robots, publish every scan for free, and take curious people down with us.', 'small', { color: 'bone-2', w: 'fill' }),
      H('social', { gap: 18 }, ['Instagram', 'YouTube', 'Facebook'].map((n) => H(`social/${n}`, { pad: [8, 0], stroke: ['bone', 0.3, 1], sides: { b: 1 } }, [T(n, 'label', { color: 'bone-2' })])))]),
    V('station', { gap: 4, w: pick(200, cw, cw) }, [title('Station'), ...['Home', 'Expeditions', 'Book a dive', 'Fund the map', 'Contact'].map(link)]),
    V('next', { gap: 4, w: pick(280, cw, cw) }, [title('Next descents'), ...ASSETS.data.expeditions.slice(0, 4).map((e) => link(e.name))]),
    V('visit', { gap: 10, w: pick(400, cw, cw) }, [title('Visit'), T('Süvamere tee 1\n10111 Tallinn, Estonia', 'small', { color: 'bone-2' }), T('+372 600 4040\nhello@nautilus-station.ee', 'small', { color: 'bone-2' }),
      T('Dispatches from the deep', 'label', { color: 'bone-2' }),
      H('newsletter', { w: 'fill', gap: 10, cross: 'end' }, [H('email', { h: 40, cross: 'end', pad: [0, 0, 8, 0], grow: true, stroke: ['bone', 0.3, 1], sides: { b: 1 } }, [T('you@example.com', 'small', { color: 'bone-3' })]), inst(COMP.btn.Plum, 'Subscribe', { icon: false })])]),
  ];
  return V(`Device=${BP.name}`, { component: true, w: BP.w, pad: [pick(120, 72, 56), BP.gutter, 0, BP.gutter], gap: 40, fill: [solid('ink-0')], stroke: ['bone', 0.14, 1], sides: { t: 1 } }, [
    mark(),
    isD() ? H('columns', { w: 'fill', gap: 56 }, cols) : H('columns', { w: 'fill', gap: 40, wrap: true }, cols),
    F('bottom', { dir: isM() ? 'V' : 'H', w: 'fill', pad: [22, 0, 30, 0], gap: 8, align: 'between', stroke: ['bone', 0.14, 1], sides: { t: 1 } }, [
      T('© 2026 Nautilus Deep-Sea Research Station', 'label', { color: 'bone-3' }),
      T('All imagery: point-cloud renders generated with AI (Claude)', 'label', { color: 'bone-3', w: isM() ? 'fill' : undefined }),
    ]),
  ]);
}
function mark() {
  const size = Math.round(inner() * 0.3); // "NAUTILUS" in Big Shoulders ExtraBold is ~3.28 × the font size wide
  return T('NAUTILUS', 'xl', { color: 'bone', name: 'footer mark', after: (t) => { try { t.fontSize = size; t.fills = []; t.strokes = [solid('bone', 0.3)]; t.strokeWeight = 1; } catch (e) { log('mark', e); } } });
}
function inst(comp, label, o) {
  o = o || {};
  const i = comp.createInstance();
  if (o.name) i.name = o.name;
  if (label != null) setText(i, 'label', label);
  if (o.icon === false) { const ic = i.findOne((n) => n.name === 'icon'); if (ic) ic.visible = false; }
  SIZE.set(i, { w: o.w, abs: o.abs });
  return i;
}
function setText(node, name, value) { const t = node.findOne((n) => n.type === 'TEXT' && n.name === name); if (t) { try { t.characters = String(value); } catch (e) { log(`text ${name}`, e); } } }
const btn = (type, label, o) => inst(COMP.btn[type], label, o);
const tag = (cls, text) => inst(COMP.tag[{ free: 'Open', few: 'Few', sold: 'Sold', news: 'News' }[cls]], text);
function card(e, width) {
  const i = COMP.card.createInstance();
  i.name = `Entry / ${e.name}`;
  if (width) { i.resize(width, i.height); try { i.layoutSizingVertical = 'HUG'; } catch (er) { /* */ } }
  const media = i.findOne((n) => n.name === 'media'); if (media) media.fills = [imgPaint(e.image)];
  setText(i, 'cat-text', e.cat); setText(i, 'place', `${e.region} — ${e.place}`); setText(i, 'title', e.name.toUpperCase()); setText(i, 'text', e.tagline);
  setText(i, 'depth', e.depth); setText(i, 'days', e.days); setText(i, 'date', e.dateShort); setText(i, 'price', e.price);
  const seats = i.findOne((n) => n.name === 'seats');
  if (seats) { setText(seats, 'label', e.seats); const lab = seats.findOne((n) => n.name === 'label'); const col = e.seatsCls === 'few' ? 'signal' : e.seatsCls === 'sold' ? 'bone-3' : 'bone-2'; if (lab) lab.fills = [solid(col)]; try { seats.strokes = [solid(col)]; } catch (er) { /* */ } }
  LINKS.push([i, 'detail']);
  SIZE.set(i, {});
  return i;
}

// ======================================================================
// 6. Shared page parts
// ======================================================================
const LINKS = [];
const EXP = () => ASSETS.data.expeditions;
const colW = (cols, gap) => Math.floor((inner() - gap * (cols - 1)) / cols);
function kicker(parts, fill) { return H('kicker', { gap: 22, wrap: true, wrapGap: 6, w: fill ? 'fill' : undefined }, parts.map((p, i) => T(p, 'label', { color: i === 0 ? 'signal' : 'bone-3' }))); }
function rule(num, a, b) { return H('rule', { w: 'fill', gap: 20, pad: [14, 0, 0, 0], stroke: ['bone', 0.14, 1], sides: { t: 1 } }, [T(num, 'label', { color: 'signal' }), T(a, 'label', { color: 'bone-3', grow: true }), T(b, 'label', { color: 'bone-3' })]); }
function section(name, kids, o) { return V(name, Object.assign({ w: 'fill', pad: [BP.sec, BP.gutter, BP.sec, BP.gutter], gap: pick(64, 48, 36) }, o), kids); }
function headRow(title, right) { const t = T(title, 'h2', { w: isM() ? 'fill' : undefined }); return isM() ? V('head', { w: 'fill', gap: 20 }, [t, right]) : H('head', { w: 'fill', align: 'between', cross: 'end' }, [t, right]); }
function arrowLink(text) { return H('link', { gap: 8, pad: [6, 0], cross: 'center', stroke: ['bone', 0.3, 1], sides: { b: 1 } }, [T(text, 'label'), I('arrow-right', 16, 'bone')]); }
function entries(list) {
  const cols = BP.cols; const w = colW(cols, 0);
  return H('entries', { w: 'fill', wrap: true, stroke: ['bone', 0.14, 1], sides: { t: 1, l: 1 } }, list.map((e) => card(e, w)));
}
function headerInstance() {
  const i = COMP.header[BP.key].createInstance(); i.name = 'Header'; SIZE.set(i, { abs: [0, 0] });
  if (!isD()) LINKS.push([i.findOne((n) => n.name === 'menu-button'), 'menu']);
  else NAV.forEach(([, l, k]) => LINKS.push([i.findOne((x) => x.name === `nav/${l}`), k]));
  const cta = i.findOne((n) => n.name === 'cta'); if (cta) LINKS.push([cta, 'register']);
  return i;
}
function footerInstance() {
  const i = COMP.footer[BP.key].createInstance(); i.name = 'Footer'; SIZE.set(i, {});
  [['Home', 'home'], ['Expeditions', 'list'], ['Book a dive', 'register'], ['Fund the map', 'register'], ['Contact', 'contact']].forEach(([n, k]) => LINKS.push([i.findOne((x) => x.name === `f/${n}`), k]));
  return i;
}
function foldLine() {
  return F('Above the fold', { w: BP.w, h: 24, abs: [0, BP.fold - 12] }, [
    R('line', BP.w, 2, { fill: [solid('fold')], abs: [0, 11] }),
    H('tag', { pad: [4, 10], fill: [solid('fold')], abs: [BP.w - pick(330, 300, 250), 0] }, [T(`ABOVE THE FOLD — ${BP.fold} PX`, 'label', { color: 'white' })]),
  ]);
}
function corners() {
  const c = (x, y, sx, sy) => F('corner', { w: 16, h: 16, stroke: ['bone', 0.4, 1], sides: { t: sy, b: 1 - sy, l: sx, r: 1 - sx }, abs: [x, y] });
  return [c(10, 10, 1, 1), c(BP.w - 26, 10, 0, 1)];
}
function pageFrame(name, kids) {
  const f = V(`${name} — ${BP.name} ${BP.w}`, { w: BP.w, fill: [solid('ink'), Object.assign(imgPaint('dot-field', 0.9, 'TILE'), { scalingFactor: 1 })], clip: true }, kids);
  add(f, [...corners(), headerInstance(), foldLine()]);
  return f;
}
function intro(title, lead, crumb, extra) {
  return V('Intro', { w: 'fill', pad: [BP.header + pick(112, 72, 48), BP.gutter, pick(64, 48, 40), BP.gutter], gap: 0 }, [
    H('crumbs', { gap: 10 }, ['Station', '/', crumb].map((c, i) => T(c, 'label', { color: i === 2 ? 'bone' : 'bone-3' }))),
    R('gap', 1, 32, {}),
    T(title.toUpperCase(), 'h1', { w: 'fill' }),
    R('gap', 1, 36, {}),
    F('row', { dir: isM() ? 'V' : 'H', w: 'fill', gap: 24, align: 'between', cross: isM() ? 'start' : 'end', pad: [22, 0, 0, 0], stroke: ['bone', 0.14, 1], sides: { t: 1 } }, [T(lead, 'lead', { w: isD() ? 760 : 'fill' }), extra || null]),
  ]);
}
function panel(name, kids, o) { return V(name, Object.assign({ w: 'fill', pad: pick(40, 32, 22), gap: 24, fill: [solid('ink', 0.86)], stroke: ['bone', 0.14, 1] }, o), kids); }
function field(label, value, o) {
  o = o || {};
  return V(`field/${label}`, { w: o.w || 'fill', gap: 8, grow: o.grow }, [
    T(label + (o.req ? ' *' : ''), 'label', { color: 'bone-2' }),
    H('input', { w: 'fill', h: o.area ? 150 : 48, pad: o.area ? [12, 12] : [0, 0, 10, 0], cross: o.area ? 'start' : 'end', align: 'between', stroke: ['bone', 0.3, 1], sides: o.area ? null : { b: 1 } },
      [T(value || '', 'body', { color: value ? 'bone' : 'bone-3' }), o.select ? I('chevron-down', 18, 'bone') : null]),
  ]);
}
function row2(fields) {
  if (isM()) return V('row', { w: 'fill', gap: 24 }, fields);
  return H('row', { w: 'fill', gap: 32 }, fields.map((f) => { const s = SIZE.get(f); s.grow = true; s.w = undefined; return f; }));
}
function check(label) { return H('check', { w: 'fill', gap: 14 }, [F('box', { w: 22, h: 22, stroke: ['bone', 0.3, 1] }), T(label, 'small', { color: 'bone-2', w: 'fill', grow: true })]); }
function chips(labels, sel) { return H('chips', { gap: 6, wrap: true, w: 'fill' }, labels.map((l, i) => inst(i === (sel || 0) ? COMP.chipOn : COMP.chipOff, l))); }
function dataRows(rows, o) { return V('rows', Object.assign({ w: 'fill' }, o), rows.map(([k, v, sub]) => H(`row/${k}`, { w: 'fill', align: 'between', cross: 'start', pad: [12, 0], stroke: ['bone', 0.14, 1], sides: { b: 1 } }, [T(k, 'label', { color: 'bone-3' }), V('v', { gap: 2, cross: 'end' }, [T(v, 'mono', { align: 'RIGHT' }), sub ? T(sub, 'label', { color: 'bone-3', align: 'RIGHT' }) : null])]))); }

// ======================================================================
// 7. Pages
// ======================================================================
function pageHome() {
  const next = EXP().find((e) => e.seatsLeft > 0) || EXP()[0];
  const nextPanel = V('Next descent', { w: isD() ? 560 : 'fill', pad: [22, 24], gap: 14, fill: [solid('ink', 0.72)], stroke: ['bone', 0.3, 1] }, [
    T(`Next descent · ${next.cat}`, 'label', { color: 'signal' }), T(next.name.toUpperCase(), 'h3'), T('158d 21h 57m 01s', 'lead', { name: 'countdown' }),
    H('data', { w: 'fill', gap: 16, pad: [14, 0, 0, 0], stroke: ['bone', 0.3, 1], sides: { t: 1 }, dash: [3, 3] }, [['Depth', next.depth], ['Seats', `${next.seatsLeft} / ${next.seatsTotal}`], ['From', next.price]].map(([k, v]) => V(`d/${k}`, { gap: 4, grow: true }, [T(k, 'label', { color: 'bone-3' }), T(v, 'mono')]))),
  ]);
  LINKS.push([nextPanel, 'detail']);
  const side = V('side', { gap: 28, w: 'fill', grow: isD() }, [
    T('Nautilus scans shipwrecks with sonar and robots, publishes every model for free — and takes curious people down with us in a research submersible.', 'lead', { w: isD() ? 700 : 'fill' }),
    F('actions', { dir: isM() ? 'V' : 'H', gap: 12 }, [btn('Plum', 'Choose an expedition', { name: 'cta-list' }), btn('Line', 'Fund the map', { icon: false, name: 'cta-fund' })]),
  ]);
  const statW = isM() ? Math.floor(inner() / 2) : Math.floor(inner() / 4);
  const hero = V('Hero', { w: 'fill', pad: [BP.header + pick(48, 120, 88), BP.gutter, 40, BP.gutter], gap: pick(40, 36, 28) }, [
    kicker(['Deep-sea research station', 'Est. 2019', '57°41′ N · 19°02′ E'], true),
    mixed('WE MAP\nTHE WRECKS\nTHE light FORGOT.', 'hero', 'light', { w: 'fill', name: 'H1' }),
    F('lower', { dir: isD() ? 'H' : 'V', w: 'fill', gap: pick(64, 36, 28), cross: 'end' }, [side, nextPanel]),
    isD() ? H('hint', { gap: 10, cross: 'center' }, [R('dot', 7, 7, { fill: [solid('signal')] }), T('Move to steer the current · click to send a sonar ping', 'label', { color: 'bone-3' })]) : null,
    H('stats', { w: 'fill', wrap: true, stroke: ['bone', 0.3, 1], sides: { t: 1 } }, [['Wrecks mapped', '1,247'], ['Deepest descent', '6,100 m'], ['Guests below', '3,800+'], ['Guest rating', '4.9/5']].map(([k, v], i) =>
      V(`stat/${k}`, { w: statW, gap: 8, pad: [16, 16, 0, i % (isM() ? 2 : 4) ? 16 : 0], stroke: ['bone', 0.14, 1], sides: { l: i % (isM() ? 2 : 4) ? 1 : 0 } }, [T(k, 'label', { color: 'bone-3' }), T(v, 'num')]))),
  ]);
  LINKS.push([hero.findOne((n) => n.name === 'cta-list'), 'list'], [hero.findOne((n) => n.name === 'cta-fund'), 'register']);

  const pW = isM() ? inner() : Math.floor(inner() / 3);
  const station = section('01 Station', [
    rule('01', 'The station', 'Mission'),
    F('station', { dir: isD() ? 'H' : 'V', w: 'fill', gap: pick(64, 40, 32) }, [
      mixed('EVERY WRECK\nIS A time capsule.', 'h2', 'time capsule', { w: isD() ? 560 : 'fill' }),
      V('text', { gap: 18, w: 'fill', grow: isD() }, [T('There are more than three million shipwrecks on the seabed and almost nobody has seen them. Nautilus is a deep-sea research station founded in 2019 to map them with sonar and robots — and to publish every scan for free.', 'lead', { w: 'fill' }), T('We fund the science with expeditions. You get a seat in the submersible and see a wreck with your own eyes; the science team gets new data from every descent.', 'body', { color: 'bone-2', w: 'fill' })]),
      V('Specimen', { w: isD() ? 440 : 'fill', stroke: ['bone', 0.14, 1], fill: [solid('ink-0', 0.6)] }, [IMG('medu-1', isD() ? 440 : inner(), isD() ? 440 : inner(), { w: 'fill' }), V('caption', { w: 'fill', pad: [14, 16], gap: 6, stroke: ['bone', 0.14, 1], sides: { t: 1 } }, [T('Specimen 001', 'label', { color: 'signal' }), T('Medu — our mascot and your guide to the deep.', 'small', { color: 'bone-2', w: 'fill' })])]),
    ]),
    F('principles', { dir: isM() ? 'V' : 'H', w: 'fill', stroke: ['bone', 0.14, 1], sides: { t: 1 } }, [['P.01', 'MAP', 'Multibeam sonar and ROVs turn every wreck into a centimetre-accurate 3D model.'], ['P.02', 'PROTECT', 'Nothing is ever brought to the surface. Wrecks stay untouched underwater monuments.'], ['P.03', 'INCLUDE', 'Every guest is crew. The data from your descent goes into the open archive.']].map(([n, h, p], i) =>
      V(`principle/${h}`, { w: isM() ? 'fill' : pW, gap: 12, pad: [26, 26, 8, isM() || i === 0 ? 0 : 26], stroke: ['bone', 0.14, 1], sides: { l: isM() || i === 0 ? 0 : 1 } }, [T(n, 'label', { color: 'signal' }), T(h, 'h3'), T(p, 'body', { color: 'bone-2', w: 'fill' })]))),
  ]);

  const latest = section('02 Latest', [rule('02', 'Log', 'Latest entries'), headRow('FRESH ON THE MAP', arrowLink('All expeditions')), entries([...EXP()].sort((a, b) => b.added.localeCompare(a.added)).slice(0, 3))]);

  const cw = { date: pick(160, 120, 0), place: pick(260, 160, 0), status: pick(150, 130, 0) };
  const rows = ASSETS.data.events.map((ev) => (isM()
    ? V(`row/${ev.title}`, { w: 'fill', pad: [16, 16], gap: 6, stroke: ['bone', 0.14, 1], sides: { b: 1 } }, [H('top', { w: 'fill', align: 'between', cross: 'center' }, [T(ev.dateShort, 'mono', { color: 'bone-2' }), tag(ev.status, ev.statusLabel)]), T(ev.title, 'body', { w: 'fill' }), T(ev.place, 'label', { color: 'bone-3' })])
    : H(`row/${ev.title}`, { w: 'fill', pad: [18, 20], gap: 16, cross: 'center', stroke: ['bone', 0.14, 1], sides: { b: 1 } }, [T(ev.dateShort, 'mono', { color: 'bone-2', w: cw.date }), T(ev.title, 'body', { w: 'fill', grow: true }), T(ev.place, 'label', { color: 'bone-3', w: cw.place }), H('status', { w: cw.status }, [tag(ev.status, ev.statusLabel)])])));
  const logSection = section('03 Station log', [rule('03', 'Station log', 'Schedule & news'),
    F('log', { dir: isD() ? 'H' : 'V', w: 'fill', gap: pick(64, 40, 32) }, [
      V('intro', { gap: 22, w: isD() ? 480 : 'fill' }, [T("WHAT'S HAPPENING ON BOARD", 'h2', { w: 'fill' }), T('Public lectures, new 3D models and upcoming descents. Seats go quickly — book early.', 'body', { color: 'bone-2', w: 'fill' }), btn('Line', 'Book a seat', { name: 'cta-book' })]),
      V('table', { w: 'fill', grow: isD(), fill: [solid('ink', 0.86)], stroke: ['bone', 0.14, 1] }, [
        isM() ? null : H('thead', { w: 'fill', pad: [16, 20], gap: 16, stroke: ['bone', 0.3, 1], sides: { b: 1 } }, [T('Date', 'label', { color: 'bone-3', w: cw.date }), T('Entry', 'label', { color: 'bone-3', w: 'fill', grow: true }), T('Location', 'label', { color: 'bone-3', w: cw.place }), T('Status', 'label', { color: 'bone-3', w: cw.status })]),
        ...rows]),
    ])]);
  LINKS.push([logSection.findOne((n) => n.name === 'cta-book'), 'register']);

  const pop = EXP().filter((e) => e.popular);
  const fw = pick(1180, 680, 350);
  const frames = pop.slice(0, 2).map((e, i) => {
    const media = IMG(i % 2 ? e.image2 : e.image, isD() ? 690 : fw, isD() ? 560 : Math.round(fw / 1.6));
    const info = V('info', { w: 'fill', grow: isD(), pad: pick(40, 32, 22), gap: 16 }, [
      T(`0${i + 1} / 0${pop.length} · ${e.cat}`, 'label', { color: 'signal' }), T(e.name.toUpperCase(), 'frame', { w: 'fill' }), T(e.tagline, 'body', { color: 'bone-2', w: 'fill' }),
      dataRows([['Depth', e.depth], ['Duration', e.days], ['Rating', `${e.rating} / 5 (${e.reviews})`]]),
      H('foot', { w: 'fill', align: 'between', cross: 'end', wrap: true, wrapGap: 12 }, [V('price', { gap: 6 }, [T('From', 'label', { color: 'bone-3' }), T(e.price, 'price')]), btn('Plum', 'View expedition', { name: `reel-btn-${i}` })]),
    ]);
    LINKS.push([info.findOne((n) => n.name === `reel-btn-${i}`), 'detail']);
    return F(`Frame ${i + 1} — ${e.name}`, { dir: isD() ? 'H' : 'V', w: fw, fill: [solid('ink-2', 0.92)], stroke: ['bone', 0.3, 1] }, [media, info]);
  });
  const reel = V('04 Reel', { w: 'fill', pad: [BP.sec, 0], gap: pick(48, 36, 28) }, [
    V('top', { w: 'fill', pad: [0, BP.gutter], gap: pick(64, 48, 36) }, [rule('04', 'Most requested', 'Dive reel'), headRow("GUESTS' FAVOURITES", H('controls', { gap: 6 }, ['pause', 'arrow-left', 'arrow-right'].map((ic) => H(`btn/${ic}`, { w: 46, h: 46, align: 'center', cross: 'center', fill: [solid('ink', 0.6)], stroke: ['bone', 0.3, 1] }, [I(ic, 20, 'bone')]))))]),
    H('track', { w: 'fill', gap: 20, pad: [0, BP.gutter], clip: true }, frames),
    H('dots', { pad: [0, BP.gutter], gap: 12, cross: 'center' }, pop.map((e, i) => R(`dot ${i + 1}`, i === 0 ? 44 : 32, 2, { fill: [solid(i === 0 ? 'signal' : 'bone', i === 0 ? 1 : 0.3)] }))),
  ]);

  const fund = section('05 Fund', [rule('05', 'Fund the map', 'Donations'),
    F('fund', { dir: isD() ? 'H' : 'V', w: 'fill', gap: pick(80, 40, 32), cross: 'end' }, [
      mixed('€25 MAPS ONE\nSQUARE KILOMETRE\nOF SEABED.', 'xl', '€25', { w: isD() ? 1000 : 'fill' }),
      V('side', { gap: 22, w: isD() ? 'fill' : 'fill', grow: isD() }, [V('count', { gap: 8 }, [T('18,420 km²', 'num', { color: 'plum-300' }), T('Mapped this year with donations', 'label', { color: 'bone-3' })]), T('Every euro goes to sonar time and publishing the data. We report where the money went every year.', 'body', { color: 'bone-2', w: 'fill' }),
        H('amounts', { gap: 6 }, ['€10', '€25', '€50', '€100'].map((a) => H(`amount ${a}`, { h: 44, pad: [0, 16], cross: 'center', stroke: ['bone', 0.3, 1] }, [T(a, 'mono')]))), btn('Plum', 'Donate', { name: 'cta-donate' })]),
    ])]);
  LINKS.push([fund.findOne((n) => n.name === 'cta-donate'), 'register']);
  return pageFrame('Home', [hero, station, latest, logSection, reel, fund, footerInstance()]);
}

function pageList() {
  const filters = panel('Filters', [
    F('top', { dir: isM() ? 'V' : 'H', w: 'fill', gap: pick(32, 24, 22) }, [field('Search', 'Wreck, sea or catalogue no.', { grow: !isM() }), field('Region', 'All regions', { select: true, w: isM() ? 'fill' : pick(300, 180, 0) }), field('Sort by', 'Date (soonest first)', { select: true, w: isM() ? 'fill' : pick(300, 180, 0) })]),
    F('chips', { dir: isD() ? 'H' : 'V', w: 'fill', gap: 24 }, [V('Depth', { gap: 10, w: 'fill', grow: isD() }, [T('Depth', 'label', { color: 'bone-2' }), chips(['Any', 'Under 200 m', '200–1,000 m', 'Over 1,000 m'])]), V('Duration', { gap: 10, w: 'fill', grow: isD() }, [T('Duration', 'label', { color: 'bone-2' }), chips(['Any', '1 day', '2–3 days', '4+ days'])])]),
    H('bar', { w: 'fill', align: 'between', cross: 'center', pad: [16, 0, 0, 0], stroke: ['bone', 0.14, 1], sides: { t: 1 } }, [T('6 expeditions found', 'label', { color: 'bone-2' }), T('Clear filters', 'label', { color: 'bone-2' })]),
  ], { pad: pick(32, 24, 20) });
  const body = section('List', [isM() ? btn('Line', 'Filter & sort', { icon: false }) : null, filters, entries([...EXP()].sort((a, b) => a.dateIso.localeCompare(b.dateIso)))], { pad: [pick(48, 40, 32), BP.gutter, BP.sec, BP.gutter], gap: 32 });
  return pageFrame('Expeditions', [intro('Expeditions', 'Six wrecks, five seas, 62 to 6,100 metres. Pick your descent — every expedition helps put another wreck on the map.', 'Expeditions', kicker(['Season 2027', '6 entries', 'Log NX'], isM())), body, footerInstance()]);
}

function pageDetail() {
  const e = EXP()[0];
  const gw = isD() ? 960 : inner(); const gh = Math.round(gw / 1.6);
  const navBtn = (ic, name) => H(name, { w: 46, h: 46, align: 'center', cross: 'center', fill: [solid('ink', 0.8)], stroke: ['bone', 0.3, 1] }, [I(ic, 20, 'bone')]);
  const viewer = F('viewport', { w: gw, h: gh, fill: [imgPaint(e.images[0])], stroke: ['bone', 0.3, 1], clip: true }, [navBtn('arrow-left', 'prev'), navBtn('arrow-right', 'next'), navBtn('expand', 'expand'), H('caption', { pad: [8, 10], fill: 'ink' }, [T('Point-cloud scan', 'label', { color: 'bone-2' })]), H('counter', { pad: [8, 10], fill: 'ink' }, [T('1 / 3', 'label')])]);
  const at = (n, x, y) => { n.x = x; n.y = y; };
  at(viewer.children[0], 12, gh / 2 - 23); at(viewer.children[1], gw - 58, gh / 2 - 23); at(viewer.children[2], gw - 58, 12); at(viewer.children[3], 0, gh - 30); at(viewer.children[4], gw - 60, gh - 30);
  const thumbW = Math.floor((gw - 20) / 3);
  const gallery = V('Gallery (carousel)', { w: gw, gap: 10 }, [viewer, H('thumbs', { w: 'fill', gap: 10 }, e.images.map((img, i) => R(`thumb ${i + 1}`, thumbW, Math.round(thumbW / 1.6), { fill: [imgPaint(img, i ? 0.55 : 1)], stroke: i ? ['bone', 0.14, 1] : ['signal', 1, 1] })))]);
  const sheet = panel('Dive sheet', [
    T('Dive sheet', 'label', { color: 'signal' }),
    dataRows([['Depth', e.depth], ['Duration', e.days], ['Departure', e.date], ['Location', e.place, e.coords], ['Water', e.temperature], ['Visibility', e.visibility], ['Rating', `${e.rating} / 5`, `${e.reviews} reviews`]]),
    F('gauge', { w: 'fill', h: 6, fill: [solid('bone', 0.14)] }, [R('value', Math.round((isD() ? 480 : inner() - 44) * e.depthScale / 100), 6, { fill: [grad([[0, 'plum-400'], [1, 'signal']], 'h')], abs: [0, 0] })]),
    H('seats', { w: 'fill', align: 'between', cross: 'center' }, [T('4 of 6 seats booked', 'label', { color: 'bone-2' }), tag(e.seatsCls, e.seats)]),
    H('price', { w: 'fill', align: 'between', cross: 'end', pad: [14, 0, 0, 0], stroke: ['bone', 0.3, 1], sides: { t: 1 } }, [T('Per person', 'label', { color: 'bone-3' }), T(e.price, 'num')]),
    btn('Plum', 'Book this dive', { name: 'cta-book', w: 'fill' }), btn('Line', 'Ask the crew', { icon: false, name: 'cta-ask', w: 'fill' }),
  ], { w: isD() ? 'fill' : 'fill', grow: isD(), gap: 18, pad: pick(32, 28, 22) });
  LINKS.push([sheet.findOne((n) => n.name === 'cta-book'), 'register'], [sheet.findOne((n) => n.name === 'cta-ask'), 'contact']);
  const top = V('Dossier', { w: 'fill', pad: [BP.header + pick(80, 56, 40), BP.gutter, pick(56, 40, 32), BP.gutter], gap: 0 }, [
    H('crumbs', { gap: 10 }, ['Station', '/', 'Expeditions', '/', e.name].map((c, i) => T(c, 'label', { color: i === 4 ? 'bone' : 'bone-3' }))),
    R('gap', 1, 28, {}), kicker([e.cat, `${e.region} — ${e.place}`, e.coords], true), R('gap', 1, 18, {}),
    T(e.name.toUpperCase(), 'h1', { w: 'fill' }), R('gap', 1, 22, {}), T(e.tagline, 'lead', { color: 'bone-2', w: isD() ? 900 : 'fill' }), R('gap', 1, pick(48, 36, 28), {}),
    F('grid', { dir: isD() ? 'H' : 'V', w: 'fill', gap: pick(32, 24, 20) }, [gallery, sheet]),
  ]);
  const prose = V('Prose', { gap: 18, w: 'fill', grow: isD() }, [
    T('ABOUT THE DIVE', 'sub', { w: 'fill' }), ...e.description.map((p) => T(p, 'body', { color: 'bone-2', w: 'fill' })),
    R('gap', 1, 24, {}), T('DIVE PLAN', 'sub', { w: 'fill' }),
    V('plan', { w: 'fill', stroke: ['bone', 0.14, 1], sides: { t: 1 } }, e.program.map(([t, d]) => F('step', { dir: isM() ? 'V' : 'H', w: 'fill', gap: isM() ? 4 : 24, pad: [14, 0], stroke: ['bone', 0.14, 1], sides: { b: 1 } }, [T(t, 'mono', { color: 'signal', w: isM() ? undefined : 140 }), T(d, 'body', { w: 'fill', grow: !isM() })]))),
    R('gap', 1, 24, {}), T('INCLUDED', 'sub', { w: 'fill' }),
    H('ticks', { w: 'fill', gap: 12, wrap: true, wrapGap: 12 }, e.included.map((x) => H('tick', { gap: 12, w: isM() ? 'fill' : Math.floor((pick(920, inner(), 0) - 12) / 2) }, [I('check', 18, 'plum-300'), T(x, 'body', { w: 'fill', grow: true })]))),
  ]);
  const record = panel('Wreck record', [T('Wreck record', 'label', { color: 'signal' }), dataRows([['Vessel', e.wreck.type], ['Lost', e.wreck.sank], ['Length', e.wreck.length], ['Found', e.wreck.found], ['Catalogue', e.cat], ['Position', e.coords]]),
    H('note', { w: 'fill', gap: 12 }, [I('shield', 18, 'plum-300'), T('Nothing is ever brought to the surface. Every wreck we visit stays a protected underwater monument.', 'small', { color: 'bone-2', w: 'fill', grow: true })])], { w: isD() ? 520 : 'fill', gap: 16 });
  const body = section('About', [F('grid', { dir: isD() ? 'H' : 'V', w: 'fill', gap: pick(80, 40, 32) }, [prose, record])]);
  const related = section('Related', [rule('+', 'Related', 'Nearby depths'), headRow('MORE DESCENTS', arrowLink('All expeditions')), entries(EXP().slice(1, 4))], { pad: [pick(64, 56, 48), BP.gutter, pick(96, 72, 56), BP.gutter] });
  return pageFrame('Expedition', [top, body, related, footerInstance()]);
}

function pageContact() {
  const form = panel('Contact form', [
    T('SEND A MESSAGE', 'h3'), T('Fields marked * are required.', 'small', { color: 'bone-2' }),
    row2([field('Name', '', { req: true }), field('Email', '', { req: true })]),
    row2([field('Phone', ''), field('Topic', 'General question', { select: true })]),
    field('Message', '', { req: true, area: true }), T('0 / 2,000 characters', 'label', { color: 'bone-3' }),
    check('I agree that Nautilus may use my details only to reply to this message. *'),
    btn('Plum', 'Send message'),
    H('Success state', { w: 'fill', pad: [16, 18], gap: 10, fill: [solid('plum-400', 0.12)], stroke: ['plum-400', 1, 1], sides: { l: 3 } }, [T('Message received at the surface. We will reply within one working day.', 'body', { w: 'fill', grow: true })]),
  ], { grow: isD() });
  const sw = isD() ? 560 : inner();
  const side = V('Details', { w: sw, gap: 22 }, [
    panel('Coordinates', [dataRows([['Visitor centre', 'Süvamere tee 1, Tallinn'], ['Phone', '+372 600 4040'], ['Email', 'hello@nautilus-station.ee'], ['Hours', 'Mon–Fri 9:00–17:00'], ['Position', '59°26′ N · 24°45′ E']])], { pad: pick(28, 24, 20) }),
    V('Map card', { w: 'fill', stroke: ['bone', 0.14, 1], fill: [solid('ink-0')] }, [IMG('sonar-northern-star', sw, Math.round(sw / 1.6), { w: 'fill' }), H('caption', { w: 'fill', pad: [14, 16], stroke: ['bone', 0.14, 1], sides: { t: 1 } }, [T('Our nearest wreck is only 40 km away: SS Northern Star, 86 m.', 'small', { color: 'bone-2', w: 'fill', grow: true })])]),
  ]);
  const grid = section('Form', [F('grid', { dir: isD() ? 'H' : 'V', w: 'fill', gap: pick(48, 32, 28) }, [form, side])], { pad: [pick(48, 40, 32), BP.gutter, pick(96, 72, 56), BP.gutter] });
  const faq = section('FAQ', [rule('?', 'Questions', 'Before you dive'), F('faq', { dir: isD() ? 'H' : 'V', w: 'fill', gap: pick(64, 32, 24) }, [
    T('FREQUENTLY ASKED', 'h2', { w: isD() ? 520 : 'fill' }),
    V('items', { w: 'fill', grow: isD() }, [['Do I need diving experience?', 'No. You sit inside a dry, warm submersible at surface pressure. Our pilot gives a full safety briefing before every descent.'], ['How old do I need to be?'], ['What if the weather turns?'], ['How are donations used?']].map(([q, a]) => V(`q/${q}`, { w: 'fill', pad: [22, 0], gap: 14, stroke: ['bone', 0.14, 1], sides: { t: 1 } }, [H('q', { w: 'fill', align: 'between', cross: 'center', gap: 16 }, [T(q, 'lead', { w: 'fill', grow: true }), I('chevron-down', 20, 'signal')]), a ? T(a, 'body', { color: 'bone-2', w: 'fill' }) : null]))),
  ])]);
  return pageFrame('Contact', [intro('Signal the surface', 'A question about an expedition, a gift or a partnership? The crew replies within one working day.', 'Contact', kicker(['Channel 04', 'Open Mon–Fri 9–17'], isM())), grid, faq, footerInstance()]);
}

function pageRegister() {
  const steps = H('steps', { gap: 8, wrap: true, wrapGap: 8, w: isM() ? 'fill' : undefined }, ['Expedition', 'Your details', 'Donation', 'Confirm'].map((s, i) => H(`step/${s}`, { gap: 10, pad: [6, 12, 6, 6], cross: 'center', stroke: [i === 0 ? 'plum-400' : 'bone', i === 0 ? 1 : 0.14, 1] }, [H('n', { w: 22, h: 22, align: 'center', cross: 'center', fill: i === 0 ? 'plum-400' : null, stroke: i ? ['bone', 0.3, 1] : null }, [T(String(i + 1), 'label', { color: i === 0 ? 'ink!' : 'bone-2' })]), T(s, 'label', { color: i === 0 ? 'bone' : 'bone-3' })])));
  const num = (n, t) => H('title', { gap: 12, cross: 'center' }, [H('n', { w: 30, h: 30, align: 'center', cross: 'center', fill: 'plum-400' }, [T(String(n), 'mono', { color: 'ink!' })]), T(t, 'h3')]);
  const seg = (k, t, on) => H(`mode/${t}`, { w: 'fill', grow: !isM(), h: 64, gap: 14, pad: [0, 18], cross: 'center', fill: on ? [solid('plum-400', 0.12)] : [], stroke: [on ? 'plum-400' : 'bone', on ? 1 : 0.3, 1] }, [H('k', { w: 28, h: 28, align: 'center', cross: 'center', fill: on ? 'plum-400' : null, stroke: on ? null : ['bone', 0.3, 1] }, [T(k, 'label', { color: on ? 'ink!' : 'bone-2' })]), T(t.toUpperCase(), 'h3')]);
  const main = V('Form', { gap: 18, w: 'fill', grow: isD() }, [
    panel('Mode', [T('WHAT WOULD YOU LIKE TO DO?', 'h3'), F('options', { dir: isM() ? 'V' : 'H', w: 'fill', gap: 10 }, [seg('A', 'Book an expedition', true), seg('B', 'Only donate', false)])]),
    panel('1 Expedition', [num(1, 'CHOOSE AN EXPEDITION'), row2([field('Expedition', 'The Silver Lion — 15 May 2027', { req: true, select: true }), V('Guests', { gap: 8, w: 'fill' }, [T('Guests *', 'label', { color: 'bone-2' }), H('stepper', { gap: 8, cross: 'center' }, [H('-', { w: 46, h: 46, align: 'center', cross: 'center', stroke: ['bone', 0.3, 1] }, [T('−', 'mono')]), H('value', { w: 72, h: 46, align: 'center', cross: 'center', stroke: ['bone', 0.3, 1], sides: { b: 1 } }, [T('1', 'mono')]), H('+', { w: 46, h: 46, align: 'center', cross: 'center', stroke: ['bone', 0.3, 1] }, [T('+', 'mono')])])])]), field('Diving experience', 'I’ve never dived', { select: true })]),
    panel('2 Details', [num(2, 'YOUR DETAILS'), row2([field('First name', 'Karl', { req: true }), field('Last name', 'Kundla', { req: true })]), row2([field('Email', 'karl@example.com', { req: true }), field('Phone', '+372 5555 5555')])]),
    panel('3 Donation', [num(3, 'FUND THE MAP'), T('€25 maps one square kilometre of seabed. A donation is optional.', 'body', { color: 'bone-2', w: 'fill' }), chips(['Not now', '€10', '€25', '€50', '€100', 'Other'], 2), check('Make it a monthly donation'), field('A note for the science team (optional)', '', { area: true })]),
    panel('Terms', [check('I have read and accept the expedition terms and how my data is handled. *')]),
  ]);
  const row = (l, v) => H(l, { w: 'fill', align: 'between', pad: [12, 0], stroke: ['ink', 0.16, 1], sides: { b: 1 } }, [T(l, 'label', { color: 'ink-4' }), T(v, 'body', { color: 'ink' })]);
  const ticket = V('Ticket (boarding pass)', { w: isD() ? 520 : 'fill', pad: pick(32, 28, 22), gap: 18, fill: 'bone' }, [
    H('head', { w: 'fill', align: 'between', pad: [0, 0, 20, 0], stroke: ['ink', 0.4, 1], sides: { b: 1 }, dash: [5, 5] }, [T('Nautilus · boarding pass', 'label', { color: 'ink-4' }), T('No. 0001', 'label', { color: 'ink-4' })]),
    H('title', { gap: 12, cross: 'center' }, [H('n', { w: 30, h: 30, align: 'center', cross: 'center', fill: 'plum-400' }, [T('4', 'mono', { color: 'ink!' })]), T('SUMMARY', 'h3', { color: 'ink' })]),
    row('Expedition', 'The Silver Lion'), row('Departure', '15 May 2027'), row('Guests', '1 × €890'), row('Donation', '€25'),
    H('total', { w: 'fill', align: 'between', cross: 'end' }, [T('Total', 'label', { color: 'ink' }), T('€915', 'num', { color: 'plum-700' })]),
    btn('Plum', 'Confirm booking', { icon: false, name: 'confirm', w: 'fill' }),
    T('No payment is taken now. We’ll email an invoice once your seat is confirmed.', 'label', { color: 'ink-4', w: 'fill' }),
  ]);
  const body = section('Booking', [F('grid', { dir: isD() ? 'H' : 'V', w: 'fill', gap: pick(32, 24, 20) }, [main, ticket])], { pad: [pick(48, 40, 32), BP.gutter, BP.sec, BP.gutter] });
  return pageFrame('Join & donate', [intro('Book a seat below', 'Fill in the form and we’ll confirm by email. Add a donation if you like — every euro goes to mapping the seabed.', 'Join & donate', steps), body, footerInstance()]);
}

function pageMenu() {
  const items = NAV.map(([n, l, k]) => H(`menu/${l}`, { w: 'fill', gap: 14, pad: [14, 0], cross: 'baseline', stroke: ['bone', 0.14, 1], sides: { b: 1 } }, [T(n, 'label', { color: 'signal' }), T(l.toUpperCase(), 'navM', { color: k === 'home' ? 'plum-300' : 'bone' })]));
  const f = V(`Mobile menu (open) — ${BP.name} ${BP.w}`, { w: BP.w, h: BP.fold, fill: 'ink-0', pad: [BP.header + 28, BP.gutter, 40, BP.gutter], gap: 28, align: 'between' }, [V('links', { w: 'fill' }, items), V('extra', { w: 'fill', gap: 14 }, [btn('Plum', 'Book a dive', { name: 'menu-cta', w: 'fill' }), T('+372 600 4040 · Mon–Fri 9–17', 'label', { color: 'bone-3' })])]);
  const hdr = COMP.header[BP.key].createInstance(); hdr.name = 'Header'; add(f, [hdr]); hdr.layoutPositioning = 'ABSOLUTE'; hdr.x = 0; hdr.y = 0;
  NAV.forEach(([, l, k]) => LINKS.push([f.findOne((x) => x.name === `menu/${l}`), k]));
  LINKS.push([f.findOne((n) => n.name === 'menu-cta'), 'register'], [hdr.findOne((n) => n.name === 'menu-button'), 'home']);
  return f;
}

// ======================================================================
// 8. Design system page and cover
// ======================================================================
function dsSection(title, desc, kids) {
  BP = BPS.D;
  return V(title, { w: 1840, pad: 56, gap: 32, fill: 'ink', stroke: ['bone', 0.14, 1] }, [V('head', { gap: 12 }, [T(title.toUpperCase(), 'h2'), desc ? T(desc, 'body', { color: 'bone-2', w: 1200 }) : null]), ...kids]);
}
function buildDesignSystemContent(page) {
  BP = BPS.D;
  const sw = (k) => V(`colour/${k}`, { w: 196, gap: 8 }, [R(k, 196, 110, { fill: [solid(k)], stroke: ['bone', 0.14, 1] }), T(k, 'label'), T(C[k], 'mono', { color: 'bone-3' })]);
  const palette = dsSection('Colour', `Built around the client’s plum-lilac (plum-500 #A066C4). Ink is the violet-black of water at depth, bone is a warm paper white for text, and signal orange — the colour of ROVs and life jackets — is used only for live data, pings and urgency. All colours are Figma Variables; ${LIGHT_MODE ? 'the Theme collection has Dark (ocean) and Light (paper) modes.' : 'the Theme collection has a Dark (ocean) mode, and the light (paper) theme is a copy of Contact bound to the light tokens (Figma’s free plan allows one mode).'}`, [
    H('ink', { gap: 16 }, ['ink-0', 'ink', 'ink-2', 'ink-3', 'ink-4'].map(sw)),
    H('bone', { gap: 16 }, ['bone', 'bone-2', 'bone-3'].map(sw)),
    H('plum', { gap: 16, wrap: true, w: 1720 }, ['plum-50', 'plum-200', 'plum-300', 'plum-400', 'plum-500', 'plum-600', 'plum-700', 'plum-800'].map(sw)),
    H('signal', { gap: 16 }, ['signal', 'signal-2', 'coral'].map(sw)),
    V('contrast', { gap: 8, pad: 24, fill: 'ink-0', w: 1720 }, [T('WCAG contrast (text on ink #0B0812)', 'label', { color: 'signal' }), ...ASSETS.data.contrast.map((c) => T(`${c[0]} — ${c[1]}:1 ${c[2]}`, 'mono', { color: 'bone-2' }))]),
  ]);
  const typo = dsSection('Type', 'Big Shoulders Display (condensed, industrial — like stencilled ship markings) for headlines and numbers; Newsreader (an editorial serif with a true italic) for reading and the single plum italic word in each headline; IBM Plex Mono for instrument data, labels and buttons. All SIL Open Font License.',
    Object.keys(TS).map((k) => H(`style/${k}`, { w: 1720, gap: 32, cross: 'center', pad: [14, 0], stroke: ['bone', 0.14, 1], sides: { b: 1 } }, [
      V('info', { w: 380, gap: 4 }, [T(TS[k].label, 'label', { color: 'plum-300' }), T(`${FAM[TS[k].f]} ${TS[k].s} · ${[...new Set(Object.values(TS[k].size))].join(' / ')} px`, 'mono', { color: 'bone-3' })]),
      T(['hero', 'h1', 'h2', 'xl', 'h3', 'frame', 'navM'].includes(k) ? 'THE WRECKS THE LIGHT FORGOT' : k === 'num' || k === 'price' ? '6,100 m · €890' : k === 'label' || k === 'button' || k === 'mono' ? 'Depth 118 m · NX-0118' : 'Every wreck is a time capsule.', k, { w: 1280 }),
    ])));
  const logoRow = (keys, bg) => H('row', { gap: 48, pad: 40, fill: [solid(bg)], cross: 'center', wrap: true, w: 1720 }, keys.map((k) => V(k, { gap: 10, cross: 'center' }, [logoNode(k, k.startsWith('small') ? 110 : 300), T(k, 'mono', { color: bg === 'white' || bg === 'plum-50' ? 'ink' : 'bone-3' })])));
  const logos = dsSection('Logo (placeholder)', 'Lettermark sketch: an N under a jellyfish bell. Placeholder only — the exam requires the student to draw the final logo by hand (see logo-protsess/LOGO-GUIDE.md).', [
    logoRow(['big-horizontal-dark', 'medium-horizontal-dark', 'small-dark'], 'ink'), logoRow(['big-horizontal-light', 'small-light'], 'white'), logoRow(['big-horizontal-white', 'small-white'], 'plum-600'), logoRow(['big-vertical-dark', 'favicon'], 'ink-0'),
  ]);
  const icons = dsSection('Icons', '1.6 px line icons on a 24 px grid, square caps — every icon is a component (Icon/…).', [H('icons', { gap: 18, wrap: true, w: 1720 }, Object.keys(ICON).map((n) => V(n, { gap: 8, w: 96, cross: 'center', pad: 12, stroke: ['bone', 0.14, 1] }, [I(n, 30, 'bone'), T(n, 'label', { color: 'bone-3' })])))]);
  const motion = dsSection('Motion & interaction', 'How the live page behaves (micro-interactions for the prototype and the build).', [
    H('cards', { gap: 20, wrap: true, w: 1720 }, [
      ['Living ocean', '~44,000 plankton dots drift in three Bézier currents that sway on 24–52 s cycles. WebGL, one draw call.'],
      ['Diver’s lamp', 'Dots near the pointer brighten and part; the whole field leans with the pointer (parallax by depth).'],
      ['Sonar ping', 'Click on empty water: a ring travels outward through the dots and lights them signal orange. Ambient ping every 7 s.'],
      ['Descent', 'Scrolling is diving: the field rises and thins out, the depth readout counts 0 → 11,000 m, the scale marker moves.'],
      ['Log entry hover', 'Background lifts to ink-3, image scales 1.05, an orange scan line sweeps the scan; “Open log” turns signal.'],
      ['Reduced motion', 'prefers-reduced-motion: one still frame of the ocean, no sweeps, no counters, no reel autoplay.'],
    ].map(([h, p]) => V(h, { w: 540, gap: 10, pad: 24, stroke: ['bone', 0.14, 1], fill: 'ink-2' }, [T(h.toUpperCase(), 'h3'), T(p, 'small', { color: 'bone-2', w: 'fill' })]))),
    IMG('dot-field', 1720, 968, {}),
  ]);
  const spacing = dsSection('Grid & spacing', 'Desktop 1920: content 1520, gutter 200, 3 columns. Tablet 768: gutter 32, 2 columns. Mobile 390: gutter 20, 1 column. Square corners everywhere; 1 px rules at 14 % bone.', [
    H('scale', { gap: 20, cross: 'end' }, [4, 8, 12, 16, 24, 32, 48, 64, 96, 160].map((s) => V(`space/${s}`, { gap: 8, cross: 'center' }, [R(`${s}`, 28, s, { fill: [solid('plum-400')] }), T(String(s), 'mono', { color: 'bone-3' })]))),
  ]);
  let y = 0;
  for (const s of [palette, typo, logos, icons, motion, spacing]) { page.appendChild(s); s.x = 0; s.y = y; y += s.height + 120; }
}
function buildCover() {
  BP = BPS.D;
  return V('Cover', { w: 1920, h: 1080, pad: [120, 160], gap: 30, align: 'end', fill: [solid('ink'), imgPaint('dot-field')] }, [
    logoNode('big-horizontal-dark', 520),
    mixed('NAUTILUS\nWEB DESIGN, v2', 'h1', 'v2', { w: 1500 }),
    T('Module 1 · Theme: deep-sea research station, wreck mapping · Client: Nautilus · Preferred colour: plum-lilac', 'lead', { color: 'bone-2', w: 1200 }),
    kicker(['Karl Kundla', 'Exam code 8F3E5A', '5 pages × 3 devices', 'Clickable prototype', 'Dark + light theme']),
  ]);
}

// Light (paper) theme: switch the Variables mode when the plan allows it, otherwise swap every themed paint
// for its light counterpart. Signal orange gets a darker tone so it keeps AA contrast on paper.
function lightVariant(frame) {
  const map = {};
  if (!LIGHT_MODE) for (const [name, , l] of THEME) if (VARS[name]) map[VARS[name].id] = l;
  if (PRIM.signal) map[PRIM.signal.id] = 'signal-ink';
  const swap = (ps) => ps.map((p) => {
    const id = p.type === 'SOLID' && p.boundVariables && p.boundVariables.color && p.boundVariables.color.id;
    return id && map[id] ? solid(`${map[id]}!`, p.opacity) : p;
  });
  if (LIGHT_MODE) frame.setExplicitVariableModeForCollection(THEME_COLLECTION, LIGHT_MODE);
  for (const n of [frame, ...frame.findAll(() => true)]) {
    for (const k of ['fills', 'strokes']) {
      try { const v = n[k]; if (Array.isArray(v) && v.length) n[k] = swap(v); } catch (e) { /* mixed or locked */ }
    }
    if (n.name && n.name.startsWith('Logo / medium-horizontal-')) n.visible = n.name.endsWith('light');
  }
}

// ======================================================================
// 9. Main
// ======================================================================
// Running again in the same file rebuilds it. Only files that contain nothing but an earlier Nautilus build are
// cleared; any other content stops the plugin, so it can never wipe someone's own design.
const OWN_PAGE = (n) => n === 'Page 1' || n === '📘 Cover' || n === '🎨 Design system' || n.startsWith('📐 Layouts') || /^(🖥️|📟|📱) /.test(n);
async function resetPreviousBuild() {
  const pages = figma.root.children;
  if (!pages.every((pg) => OWN_PAGE(pg.name))) return false;
  await figma.setCurrentPageAsync(pages[0]);
  for (const pg of pages.slice(1)) pg.remove();
  for (const n of [...pages[0].children]) n.remove();
  for (const c of await figma.variables.getLocalVariableCollectionsAsync()) if (c.name.startsWith('Nautilus')) c.remove();
  for (const st of await figma.getLocalTextStylesAsync()) if (/^(Display|Serif|Mono) \//.test(st.name)) st.remove();
  return true;
}

async function main() {
  if (!(await resetPreviousBuild())) { figma.closePlugin('Run Nautilus in a new, empty design file (this file has other pages).'); return; }
  figma.notify('Nautilus: building the design file… (1–3 min)', { timeout: 8000 });
  setupVariables();
  await setupTextStyles();
  setupImages();
  const pCover = figma.root.children[0]; pCover.name = '📘 Cover';
  const pDS = figma.createPage(); pDS.name = '🎨 Design system';
  // all layouts on one page (Figma's free plan allows 3 pages per file): one row per device
  const pL = figma.createPage(); pL.name = '📐 Layouts — Desktop 1920 · Tablet 768 · Mobile 390';
  // build every node on the page it belongs to (Figma will not combine variants across pages)
  await figma.setCurrentPageAsync(pDS);

  BP = BPS.D;
  let ix = 0;
  for (const name of Object.keys(ASSETS.icons)) {
    try {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="none" stroke="#EDE6DF" stroke-width="1.6" stroke-linecap="square">${ASSETS.icons[name]}</g></svg>`;
      const comp = figma.createComponentFromNode(figma.createNodeFromSvg(svg));
      comp.name = `Icon/${name}`;
      for (const ch of comp.findAll(() => true)) { try { ch.constraints = { horizontal: 'SCALE', vertical: 'SCALE' }; } catch (e) { /* */ } }
      pDS.appendChild(comp); comp.x = 2000 + (ix % 8) * 48; comp.y = Math.floor(ix / 8) * 48; ix++;
      ICON[name] = comp;
    } catch (e) { log(`icon ${name}`, e); }
  }

  const cx = 2000; let cy = 400;
  const place = (n) => { n.x = cx; n.y = cy; cy += n.height + 80; };
  COMP.btn = {};
  const btns = [];
  for (const type of ['Plum', 'Line']) { const d = buildButton(type, 'Default'); const h = buildButton(type, 'Hover'); btns.push(d, h); COMP.btn[type] = d; }
  place(variantSet(pDS, btns, 'Button', cx, cy));
  for (let k = 0; k < btns.length; k += 2) await hoverSwap(btns[k], btns[k + 1]);
  COMP.tag = {};
  place(variantSet(pDS, ['Open', 'Few', 'Sold', 'News'].map((k) => { const c = buildTag(k); COMP.tag[k] = c; return c; }), 'Status tag', cx, cy));
  COMP.chipOff = buildChip(false); COMP.chipOn = buildChip(true);
  place(variantSet(pDS, [COMP.chipOff, COMP.chipOn], 'Chip', cx, cy));
  place(variantSet(pDS, ['Default', 'Focus', 'Error'].map(buildInput), 'Input (underline)', cx, cy));
  const cardD = buildCard('Default', 480); const cardH = buildCard('Hover', 480);
  COMP.card = cardD;
  place(variantSet(pDS, [cardD, cardH], 'Log entry (expedition card)', cx, cy));
  await hoverSwap(cardD, cardH);
  COMP.header = {}; COMP.footer = {};
  place(variantSet(pDS, ['D', 'T', 'M'].map((k) => { const c = buildHeader(k); COMP.header[k] = c; return c; }), 'Header', cx, cy));
  place(variantSet(pDS, ['D', 'T', 'M'].map((k) => { const c = buildFooter(k); COMP.footer[k] = c; return c; }), 'Footer', cx, cy));
  try { buildDesignSystemContent(pDS); } catch (e) { log('Design system', e); }
  await Promise.all(PENDING.splice(0));
  await figma.setCurrentPageAsync(pCover);
  try { pCover.appendChild(buildCover()); } catch (e) { log('Cover', e); }
  await Promise.all(PENDING.splice(0));
  await figma.setCurrentPageAsync(pL);

  const builders = [['home', pageHome], ['list', pageList], ['detail', pageDetail], ['contact', pageContact], ['register', pageRegister]];
  const page = pL; const flows = []; let rowY = 0;
  for (const bpKey of ['D', 'T', 'M']) {
    const frames = {}; LINKS.length = 0; let x = 0; let rowH = 0;
    BP = BPS[bpKey];
    const label = H(`Row label — ${BP.name}`, { gap: 24, cross: 'baseline' }, [T(`${BP.name.toUpperCase()} ${BP.w}`, 'h1'), T(`${BP.w} × ${BP.fold} · fold line at ${BP.fold} px · ${BP.cols} column${BP.cols > 1 ? 's' : ''}`, 'mono', { color: 'bone-3' })]);
    page.appendChild(label); label.x = 0; label.y = rowY;
    const top = rowY + 320;
    for (const [key, fn] of builders) {
      BP = BPS[bpKey];
      try { const fr = fn(); page.appendChild(fr); fr.x = x; fr.y = top; x += fr.width + 200; rowH = Math.max(rowH, fr.height); frames[key] = fr; } catch (e) { log(`${key} ${bpKey}`, e); }
      await Promise.all(PENDING.splice(0));
    }
    if (bpKey !== 'D') { BP = BPS[bpKey]; try { const m = pageMenu(); page.appendChild(m); m.x = x; m.y = top; x += m.width + 200; frames.menu = m; } catch (e) { log(`menu ${bpKey}`, e); } }
    for (const [node, target] of LINKS) {
      const dest = frames[target];
      if (!node || !dest) continue;
      // Figma rejects a link to the frame the node is already in (e.g. "Station" on the Home page)
      let inside = false; for (let p = node.parent; p; p = p.parent) if (p === dest) { inside = true; break; }
      if (inside) continue;
      const transition = target === 'menu' ? { type: 'MOVE_IN', direction: 'LEFT', matchLayers: false, easing: { type: 'EASE_OUT' }, duration: 0.35 } : { type: 'SMART_ANIMATE', easing: { type: 'EASE_OUT' }, duration: 0.4 };
      try { await node.setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'NODE', destinationId: dest.id, navigation: 'NAVIGATE', transition }] }]); } catch (e) {
        try { await node.setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'NODE', destinationId: dest.id, navigation: 'NAVIGATE', transition: { type: 'DISSOLVE', easing: { type: 'EASE_OUT' }, duration: 0.3 } }] }]); } catch (e2) { log('link', e2); }
      }
    }
    if (frames.home) flows.push({ nodeId: frames.home.id, name: `Nautilus ${BPS[bpKey].name}` });
    if (bpKey === 'D' && frames.contact) {
      try { const light = frames.contact.clone(); light.name = 'Contact — Desktop 1920 (light theme)'; page.appendChild(light); light.x = x; light.y = top; light.fills = [solid('ink')]; lightVariant(light); } catch (e) { log('light theme', e); }
    }
    rowY = top + rowH + 600;
  }
  try { page.flowStartingPoints = flows; } catch (e) { log('flow', e); }
  // PNG export settings, so File → Export… renders every screen in one go
  const png = (n, scale) => { try { n.exportSettings = [{ format: 'PNG', suffix: '', constraint: { type: 'SCALE', value: scale || 1 } }]; } catch (e) { log(`export ${n.name}`, e); } };
  for (const n of pL.children) if (n.type === 'FRAME' && !n.name.startsWith('Row label')) png(n);
  for (const n of pCover.children) if (n.type === 'FRAME' && n.name === 'Cover') png(n);
  for (const n of pDS.children) if (n.type === 'FRAME') png(n);
  await figma.setCurrentPageAsync(pL);
  figma.viewport.scrollAndZoomIntoView(pL.children.slice(0, 2));
  if (ERRORS.length) { console.warn('Nautilus plugin warnings:\n' + ERRORS.join('\n')); await canvasLog(pCover, ERRORS.join('\n')); }
  figma.closePlugin(ERRORS.length ? `Done with ${ERRORS.length} warnings (see console).` : 'Done! Save it: File → Save local copy… (.fig)');
}

// errors are also written onto the canvas, so they can be read without the developer console
async function canvasLog(page, text) {
  try {
    await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
    const t = figma.createText();
    t.fontName = { family: 'Inter', style: 'Regular' };
    t.characters = `Nautilus plugin log\n${text}`;
    t.fontSize = 14; t.fills = [{ type: 'SOLID', color: { r: 1, g: 0.3, b: 0.43 } }];
    t.name = 'Plugin log';
    page.appendChild(t); t.x = 0; t.y = -400;
  } catch (e) { /* nothing else to do */ }
}

main().catch(async (e) => {
  console.error(e);
  await canvasLog(figma.currentPage, `${e && e.stack ? e.stack : e}\n\nWarnings:\n${ERRORS.join('\n')}`);
  figma.closePlugin(`Error: ${e.message}`);
});
