// Figma Plugin API jäljend (mock), et pluginat ilma Figmata testida.
// Kontrollib levinumaid API reegleid ja annab vea samas kohas, kus päris Figma annaks:
//  - tekst: font peab olema laaditud (loadFontAsync) enne characters/fontSize jms seadmist
//  - layoutSizing FILL ainult auto-layout vanemas, HUG ainult auto-layout raamil/tekstil
//  - SOLID värvil ainult r,g,b (alfa = opacity), gradiendi peatustel r,g,b,a
//  - instantsi sees ei saa sõlmi liigutada ega lapsi lisada
//  - dynamic-page: reactions/textStyleId/currentPage setterid on keelatud
//  - prototüübi sihtmärk peab olema samal lehel; CHANGE_TO ainult sama komplekti variandile
// Käivita: npm run figma-test
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const code = fs.readFileSync(path.join(root, 'moodul1/figma-plugin/code.js'), 'utf8');

let idc = 0;
const all = new Map();
const loadedFonts = new Set();
const AVAILABLE = {
  'Big Shoulders Display': ['Thin', 'Light', 'Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold', 'Black'],
  Newsreader: ['Regular', 'Italic', 'Medium', 'Medium Italic', 'SemiBold'],
  'IBM Plex Mono': ['Regular', 'Italic', 'Medium', 'SemiBold', 'Bold'],
  Inter: ['Regular', 'Medium', 'Semi Bold', 'Bold'],
};
const fail = (msg) => { throw new Error(msg); };
const fk = (f) => `${f.family}|${f.style}`;

function checkColor(c, alpha, where) {
  if (!c || typeof c !== 'object') fail(`${where}: värv puudub`);
  const keys = Object.keys(c).sort().join(',');
  const want = alpha ? 'a,b,g,r' : 'b,g,r';
  if (keys !== want) fail(`${where}: värvi võtmed peavad olema ${want}, saadi ${keys}`);
  for (const k of Object.keys(c)) if (typeof c[k] !== 'number' || c[k] < 0 || c[k] > 1 || Number.isNaN(c[k])) fail(`${where}: värvi ${k}=${c[k]} vigane`);
}
function checkPaints(ps, where) {
  if (!Array.isArray(ps)) fail(`${where}: paints peab olema massiiv`);
  for (const p of ps) {
    const allowed = { SOLID: ['type', 'color', 'opacity', 'visible', 'blendMode', 'boundVariables'], GRADIENT_LINEAR: ['type', 'gradientTransform', 'gradientStops', 'opacity', 'visible', 'blendMode'], IMAGE: ['type', 'imageHash', 'scaleMode', 'opacity', 'visible', 'blendMode', 'imageTransform', 'scalingFactor', 'rotation', 'filters'] }[p.type];
    if (!allowed) fail(`${where}: tundmatu paint tüüp ${p.type}`);
    for (const k of Object.keys(p)) if (!allowed.includes(k)) fail(`${where}: tundmatu paint võti ${k}`);
    if (p.opacity != null && (p.opacity < 0 || p.opacity > 1)) fail(`${where}: opacity ${p.opacity}`);
    if (p.type === 'SOLID') checkColor(p.color, false, where);
    if (p.type === 'GRADIENT_LINEAR') {
      const t = p.gradientTransform;
      if (!Array.isArray(t) || t.length !== 2 || t.some((r) => r.length !== 3)) fail(`${where}: gradientTransform vigane`);
      for (const s of p.gradientStops) { checkColor(s.color, true, where); if (s.position < 0 || s.position > 1) fail(`${where}: stop position`); }
    }
    if (p.type === 'IMAGE') { if (typeof p.imageHash !== 'string') fail(`${where}: imageHash puudub (pilt ei laadinud?)`); if (!['FILL', 'FIT', 'CROP', 'TILE'].includes(p.scaleMode)) fail(`${where}: scaleMode`); }
  }
}
function checkEffects(es, where) {
  for (const e of es) {
    if (e.type === 'DROP_SHADOW' || e.type === 'INNER_SHADOW') {
      for (const k of ['color', 'offset', 'radius', 'visible', 'blendMode']) if (!(k in e)) fail(`${where}: efekt ilma ${k}`);
      checkColor(e.color, true, where);
    } else if (e.type === 'BACKGROUND_BLUR' || e.type === 'LAYER_BLUR') {
      for (const k of Object.keys(e)) if (!['type', 'radius', 'visible', 'blurType'].includes(k)) fail(`${where}: blur võti ${k}`);
    } else fail(`${where}: tundmatu efekt ${e.type}`);
  }
}

const CONTAINERS = new Set(['FRAME', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE', 'PAGE', 'GROUP']);
const TEXT_PROPS = new Set(['characters', 'fontSize', 'fontName', 'lineHeight', 'letterSpacing', 'textCase', 'textAlignHorizontal', 'textAutoResize']);
const ENUM = {
  layoutMode: ['NONE', 'HORIZONTAL', 'VERTICAL'], primaryAxisAlignItems: ['MIN', 'CENTER', 'MAX', 'SPACE_BETWEEN'],
  counterAxisAlignItems: ['MIN', 'CENTER', 'MAX', 'BASELINE'], layoutWrap: ['NO_WRAP', 'WRAP'], layoutSizingHorizontal: ['FIXED', 'HUG', 'FILL'],
  layoutSizingVertical: ['FIXED', 'HUG', 'FILL'], layoutPositioning: ['AUTO', 'ABSOLUTE'], textAutoResize: ['NONE', 'WIDTH_AND_HEIGHT', 'HEIGHT', 'TRUNCATE'],
  textAlignHorizontal: ['LEFT', 'CENTER', 'RIGHT', 'JUSTIFIED'], textCase: ['ORIGINAL', 'UPPER', 'LOWER', 'TITLE'], strokeAlign: ['INSIDE', 'OUTSIDE', 'CENTER'],
};
const SETTABLE = new Set(['name', 'x', 'y', 'visible', 'opacity', 'fills', 'strokes', 'strokeWeight', 'strokeAlign', 'dashPattern', 'effects', 'cornerRadius', 'clipsContent',
  'layoutMode', 'itemSpacing', 'counterAxisSpacing', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'primaryAxisAlignItems', 'counterAxisAlignItems', 'layoutWrap',
  'layoutSizingHorizontal', 'layoutSizingVertical', 'layoutPositioning', 'layoutGrow', 'constraints', 'flowStartingPoints',
  'strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight', 'exportSettings', ...TEXT_PROPS]);

const isAuto = (n) => n && n.layoutMode && n.layoutMode !== 'NONE';
const insideInstance = (n) => { let p = n.parent; while (p) { if (p.type === 'INSTANCE') return true; p = p.parent; } return false; };

function makeNode(type, extra) {
  const n = Object.assign({
    id: `${++idc}:1`, type, name: type, parent: null, children: CONTAINERS.has(type) ? [] : undefined, width: 100, height: 100, x: 0, y: 0, visible: true, opacity: 1,
    fills: type === 'FRAME' || type === 'COMPONENT' ? [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }] : [], strokes: [], effects: [], layoutMode: 'NONE', reactions: [],
    fontName: type === 'TEXT' ? { family: 'Inter', style: 'Regular' } : undefined, characters: '', layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED',
  }, extra || {});
  const store = {};
  const proxy = new Proxy(n, {
    set(t, prop, value) {
      if (typeof prop === 'symbol' || prop.startsWith('_')) { t[prop] = value; return true; }
      if (prop === 'reactions') fail(`${t.name}: dynamic-page režiimis kasuta setReactionsAsync`);
      if (prop === 'textStyleId') fail(`${t.name}: dynamic-page režiimis kasuta setTextStyleIdAsync`);
      if (!SETTABLE.has(prop)) fail(`${t.type} ${t.name}: tundmatu/keelatud omadus ${prop}`);
      if (ENUM[prop] && !ENUM[prop].includes(value)) fail(`${t.name}: ${prop}=${value} pole lubatud`);
      if (TEXT_PROPS.has(prop)) {
        if (t.type !== 'TEXT') fail(`${t.name}: ${prop} ainult tekstil`);
        const font = prop === 'fontName' ? value : t.fontName;
        if (!loadedFonts.has(fk(font))) fail(`${t.name}: font ${fk(font)} pole laaditud (${prop})`);
        if ((prop === 'characters') && t.fontName && !loadedFonts.has(fk(t.fontName))) fail('font');
      }
      if ((prop === 'x' || prop === 'y') && insideInstance(t)) fail(`${t.name}: instantsi sees ei saa sõlme liigutada (${prop})`);
      if (prop === 'fills' || prop === 'strokes') checkPaints(value, `${t.name}.${prop}`);
      if (prop === 'effects') checkEffects(value, `${t.name}.effects`);
      if (prop === 'layoutSizingHorizontal' || prop === 'layoutSizingVertical') {
        if (value === 'FILL' && !isAuto(t.parent)) fail(`${t.name}: FILL nõuab auto-layout vanemat`);
        if (value === 'HUG' && !(isAuto(t) || t.type === 'TEXT' || (t.type === 'INSTANCE' && isAuto(t.mainComponent)))) fail(`${t.name}: HUG nõuab auto-layout raami`);
      }
      if (prop === 'layoutPositioning' && value === 'ABSOLUTE' && !isAuto(t.parent)) fail(`${t.name}: ABSOLUTE nõuab auto-layout vanemat`);
      if (prop === 'layoutWrap' && value === 'WRAP' && t.layoutMode !== 'HORIZONTAL') fail(`${t.name}: WRAP ainult HORIZONTAL`);
      if (prop === 'characters') { const lines = String(value).split('\n').length; t.height = (t.fontSize || 12) * 1.4 * lines; t.width = Math.max(t.width, String(value).length * (t.fontSize || 12) * 0.55); }
      t[prop] = value;
      return true;
    },
  });
  Object.assign(n, {
    resize(w, h) { if (!(w >= 0.01 && h >= 0.01)) fail(`${n.name}: resize(${w},${h}) vigane`); n.width = w; n.height = h; },
    rescale(s) { if (!(s > 0)) fail(`${n.name}: rescale ${s}`); n.width *= s; n.height *= s; },
    appendChild(c) {
      if (!n.children) fail(`${n.type} ei saa lapsi`);
      if (n.type === 'INSTANCE') fail(`${n.name}: instantsile ei saa lapsi lisada`);
      if (c.parent) { const i = c.parent.children.indexOf(c); if (i >= 0) c.parent.children.splice(i, 1); }
      n.children.push(c); c._set('parent', proxy);
    },
    findAll(fn) { const out = []; const walk = (x) => { for (const ch of x.children || []) { if (fn(ch)) out.push(ch); walk(ch); } }; walk(n); return out; },
    findOne(fn) { return n.findAll(fn)[0] || null; },
    async setReactionsAsync(rs) {
      for (const r of rs) {
        if (!['ON_CLICK', 'ON_HOVER', 'ON_PRESS', 'ON_DRAG', 'AFTER_TIMEOUT', 'MOUSE_ENTER', 'MOUSE_LEAVE'].includes(r.trigger.type)) fail('trigger');
        for (const a of r.actions) {
          for (const k of Object.keys(a)) if (!['type', 'destinationId', 'navigation', 'transition', 'preserveScrollPosition', 'resetScrollPosition'].includes(k)) fail(`action võti ${k}`);
          const d = all.get(a.destinationId);
          if (!d) fail('sihtmärk puudub');
          const pageOf = (x) => { let p = x; while (p && p.type !== 'PAGE') p = p.parent; return p; };
          if (pageOf(d) !== pageOf(proxy)) fail(`${n.name}: prototüübi sihtmärk teisel lehel`);
          for (let p = proxy.parent; p; p = p.parent) if (p === d) fail(`${n.name}: prototype destination is its own ancestor (Figma rejects it)`);
          if (a.navigation === 'CHANGE_TO' && (n.type !== 'COMPONENT' || !n.parent || n.parent.type !== 'COMPONENT_SET' || d.parent !== n.parent)) fail(`${n.name}: CHANGE_TO ainult sama komplekti variantide vahel`);
          const tr = a.transition;
          if (tr) {
            const base = ['type', 'easing', 'duration'];
            const ok = tr.type === 'SMART_ANIMATE' || tr.type === 'DISSOLVE' ? base : base.concat(['direction', 'matchLayers']);
            for (const k of Object.keys(tr)) if (!ok.includes(k)) fail(`transition ${tr.type} võti ${k}`);
          }
        }
      }
      n.reactions = rs;
    },
    async setTextStyleIdAsync(id) { if (n.type !== 'TEXT') fail('stiil'); if (!STYLES.has(id)) fail('tundmatu stiil'); },
    setRangeFontName(s, e, f) { if (n.type !== 'TEXT') fail('range'); if (e > n.characters.length || s < 0 || s >= e) fail(`setRangeFontName ${s}-${e}`); if (!loadedFonts.has(fk(f))) fail(`range font ${fk(f)} pole laaditud`); },
    setRangeFontSize(s, e, v) { if (n.type !== 'TEXT') fail('range'); if (e > n.characters.length || s < 0 || s >= e || !(v > 0)) fail(`setRangeFontSize ${s}-${e}`); },
    setRangeFills(s, e, p) { if (n.type !== 'TEXT') fail('range'); if (e > n.characters.length || s < 0 || s >= e) fail(`setRangeFills ${s}-${e} / ${n.characters.length}`); checkPaints(p, 'rangeFills'); },
    createInstance() {
      if (n.type !== 'COMPONENT') fail(`${n.name}: createInstance ainult komponendil`);
      const inst = cloneNode(proxy, 'INSTANCE'); inst._set('mainComponent', proxy); PAGES.current.appendChild(inst); return inst;
    },
    clone() { const c = cloneNode(proxy); if (n.parent) n.parent.appendChild(c); return c; },
    setExplicitVariableModeForCollection(col, mode) { if (!col || !col.modes.some((m) => m.modeId === mode)) fail('variable mode'); },
    async loadAsync() {},
    remove() { if (n.type === 'PAGE') { PAGES.list.splice(PAGES.list.indexOf(proxy), 1); return; } if (n.parent) n.parent.children.splice(n.parent.children.indexOf(proxy), 1); },
    _set(k, v) { n[k] = v; },
  });
  all.set(n.id, proxy);
  return proxy;
}
const CLONE_KEYS = ['name', 'width', 'height', 'layoutMode', 'fills', 'strokes', 'characters', 'fontName', 'fontSize', 'x', 'y', 'visible', 'layoutSizingHorizontal', 'layoutSizingVertical', 'mainComponent'];
function cloneNode(src, asType) {
  const c = makeNode(asType || src.type);
  for (const k of CLONE_KEYS) c._set(k, src[k]);
  for (const ch of src.children || []) { const cc = cloneNode(ch); c.children.push(cc); cc._set('parent', c); }
  return c;
}

// ---- figma globaal ----
const STYLES = new Set();
const PAGES = { list: [], current: null };
function makePage(name) { const p = makeNode('PAGE', { name }); PAGES.list.push(p); return p; }
const first = makePage('Page 1'); PAGES.current = first;
let closed = null;
const figma = {
  root: { get children() { return PAGES.list; } },
  get currentPage() { return PAGES.current; },
  set currentPage(v) { fail('dynamic-page: kasuta setCurrentPageAsync'); },
  async setCurrentPageAsync(p) { PAGES.current = p; },
  createPage() { if (process.env.FIGMA_FREE && PAGES.list.length >= 3) throw new Error('Starter plan: 3 pages per file'); return makePage('Page'); },
  createFrame() { const f = makeNode('FRAME'); PAGES.current.appendChild(f); return f; },
  createComponent() { const f = makeNode('COMPONENT'); PAGES.current.appendChild(f); return f; },
  createText() { const f = makeNode('TEXT'); PAGES.current.appendChild(f); return f; },
  createRectangle() { const f = makeNode('RECTANGLE'); PAGES.current.appendChild(f); return f; },
  createEllipse() { const f = makeNode('ELLIPSE'); PAGES.current.appendChild(f); return f; },
  createNodeFromSvg(svg) {
    if (!svg.startsWith('<svg')) fail('SVG peab algama <svg');
    const vb = svg.match(/viewBox="([\d.\s-]+)"/); const [, , w, h] = vb ? vb[1].split(/\s+/).map(Number) : [0, 0, 24, 24];
    const f = makeNode('FRAME', { width: w, height: h, fills: [] }); PAGES.current.appendChild(f);
    const v = makeNode('VECTOR', { strokes: [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }] }); f.appendChild(v);
    return f;
  },
  createComponentFromNode(node) { const c = makeNode('COMPONENT'); for (const ch of [...node.children]) c.appendChild(ch); c.resize(node.width, node.height); node.parent.appendChild(c); return c; },
  combineAsVariants(nodes, parent) {
    if (!nodes.length || nodes.some((x) => x.type !== 'COMPONENT')) fail('combineAsVariants: ainult komponendid');
    for (const x of nodes) if (!/=/.test(x.name)) fail(`variandi nimi peab olema "Omadus=Väärtus": ${x.name}`);
    const pageOf = (x) => { let q = x; while (q && q.type !== 'PAGE') q = q.parent; return q; };
    for (const x of nodes) if (pageOf(x) !== pageOf(parent)) fail(`combineAsVariants: ${x.name} is on another page than the parent`);
    const set = makeNode('COMPONENT_SET'); parent.appendChild(set); for (const x of nodes) set.appendChild(x); return set;
  },
  async loadFontAsync(f) { if (!(AVAILABLE[f.family] || []).includes(f.style)) throw new Error(`font ${fk(f)} puudub`); loadedFonts.add(fk(f)); },
  async getLocalTextStylesAsync() { return []; },
  createTextStyle() {
    const s = { id: `S:${++idc}`, name: '', fontSize: 12 };
    STYLES.add(s.id);
    return new Proxy(s, { set(t, p, v) { if (p === 'fontName' && !loadedFonts.has(fk(v))) fail('stiili font pole laaditud'); t[p] = v; return true; } });
  },
  createImage(bytes) { if (!bytes || !bytes.length) fail('createImage tühi'); return { hash: `h${++idc}` }; },
  base64Decode(s) { return Buffer.from(s, 'base64'); },
  variables: {
    createVariableCollection(name) {
      const col = { id: `VC:${++idc}`, name, modes: [{ modeId: `M:${++idc}`, name: 'Mode 1' }] };
      col.renameMode = (id, nm) => { const m = col.modes.find((x) => x.modeId === id); if (!m) fail('mode'); m.name = nm; };
      col.addMode = (nm) => { if (process.env.FIGMA_FREE) throw new Error('Starter plan: 1 mode per collection'); const id = `M:${++idc}`; col.modes.push({ modeId: id, name: nm }); return id; };
      return col;
    },
    createVariable(name, col, type) {
      if (!col || !col.modes) fail('createVariable: kollektsioon puudub');
      if (!['COLOR', 'FLOAT', 'STRING', 'BOOLEAN'].includes(type)) fail('tüüp');
      return { id: `V:${++idc}`, name, resolvedType: type, setValueForMode(m, v) { if (!col.modes.some((x) => x.modeId === m)) fail('mode'); if (type === 'COLOR' && v.type !== 'VARIABLE_ALIAS') checkColor(v, true, name); if (type === 'FLOAT' && typeof v !== 'number') fail('float'); } };
    },
    async getLocalVariableCollectionsAsync() { return []; },
    createVariableAlias(v) { if (!v || !v.id) fail('alias'); return { type: 'VARIABLE_ALIAS', id: v.id }; },
    setBoundVariableForPaint(p, field, v) { if (p.type !== 'SOLID' || field !== 'color' || !v) fail('bind'); return Object.assign({}, p, { boundVariables: { color: { type: 'VARIABLE_ALIAS', id: v.id } } }); },
  },
  viewport: { scrollAndZoomIntoView() {} },
  notify() {},
  closePlugin(msg) { closed = msg; },
};

const warnings = [];
const context = vm.createContext({ figma, console: { log() {}, warn: (m) => warnings.push(m), error: (e) => warnings.push(`ERROR ${e && e.stack ? e.stack : e}`) }, Buffer, setTimeout, Promise });
const t0 = Date.now();
vm.runInContext(code, context);
for (let i = 0; i < 400 && closed === null; i++) await new Promise((r) => setTimeout(r, 25));
console.log(`closePlugin: ${closed}  (${Date.now() - t0} ms)`);
for (const w of warnings) console.log(w);
for (const p of PAGES.list) {
  const count = p.findAll(() => true).length;
  console.log(`  ${p.name.padEnd(20)} ${String(p.children.length).padStart(3)} ülataseme sõlme, ${count} kokku: ${p.children.map((c) => c.name).filter((x) => /—|Cover|Button|Header|Footer|card/.test(x)).slice(0, 12).join(' | ')}`);
}
const links = [...all.values()].filter((n) => n.reactions && n.reactions.length).length;
console.log(`  prototüübi/hover interaktsioone: ${links}`);
process.exit(closed && !closed.startsWith('Viga') ? 0 : 1);
