// Genereerib Nautiluse logo kõik variandid vektorina (SVG) + läbipaistvad PNG-d.
// Kõik tekstid on teisendatud kontuurideks (path), seega fonti pole vaja installida.
// Käivita: npm run logo   (kaustas tools/)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import sharp from 'sharp';
import { palette as p, contrast } from './brand.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const out = path.join(root, 'moodul1', 'logo');
fs.mkdirSync(path.join(out, 'svg'), { recursive: true });
fs.mkdirSync(path.join(out, 'png'), { recursive: true });

const loadFont = (f) => {
  const buf = fs.readFileSync(path.join(here, 'node_modules/@fontsource', f));
  return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
};
const fontBold = loadFont('big-shoulders-display/files/big-shoulders-display-latin-800-normal.woff');
const fontReg = loadFont('ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff');

// Tekst -> kontuurid, käsitsi tähevahega. Tagastab { d, width }
function outline(font, str, size, tracking = 0, x = 0, y = 0) {
  let cx = x;
  const parts = [];
  const glyphs = font.stringToGlyphs(str);
  glyphs.forEach((g, i) => {
    parts.push(g.getPath(cx, y, size).toPathData(2));
    cx += (g.advanceWidth / font.unitsPerEm) * size;
    if (i < glyphs.length - 1) cx += tracking;
  });
  return { d: parts.join(''), width: cx - x };
}

// ---- Värviteemad ----
const themes = {
  dark: { // tumedale taustale
    bellA: p.plum[300], bellB: p.plum[600], n: p.plum[50], tent: p.glow[400], dot: p.glow[400],
    word: p.text.primary, tag: p.plum[300], gloss: '#FFFFFF',
  },
  light: { // heledale taustale
    bellA: p.plum[500], bellB: p.plum[700], n: p.abyss[800], tent: p.plum[600], dot: p.glow[500],
    word: p.abyss[800], tag: p.plum[600], gloss: '#FFFFFF',
  },
  black: { mono: '#000000' },
  white: { mono: '#FFFFFF' },
};

// ---- Embleem (meduus + N-täht), viewBox 0 0 128 128 ----
// detail: 'full' (big), 'simple' (medium), 'icon' (small)
function emblem(theme, detail, id) {
  const t = themes[theme];
  const mono = t.mono;
  const bellFill = mono || (detail === 'full' ? `url(#${id}-bell)` : t.bellB === p.plum[600] ? p.plum[500] : p.plum[600]);
  const nColor = mono || t.n;
  const nWidth = detail === 'icon' ? 13 : 10;
  const bell =
    'M18 60C18 33 39 14 64 14C89 14 110 33 110 60' +
    'Q101 71 91.5 60Q82 71 73 60Q64 71 55 60Q46 71 36.5 60Q27 71 18 60Z';
  let defs = '';
  let extra = '';
  if (detail === 'full' && !mono) {
    defs = `<defs><linearGradient id="${id}-bell" x1="0" y1="0" x2="0.35" y2="1">` +
      `<stop offset="0" stop-color="${t.bellA}"/><stop offset="1" stop-color="${t.bellB}"/></linearGradient></defs>`;
    extra =
      `<path d="M32 44C34 31 45 23 57 21" fill="none" stroke="${t.gloss}" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>` +
      `<circle cx="78" cy="34" r="3" fill="${t.dot}"/><circle cx="90" cy="45" r="2.2" fill="${t.dot}"/><circle cx="66" cy="44" r="1.8" fill="${t.dot}"/>`;
  }
  if (detail === 'full') {
    const tc = mono || t.tent;
    extra +=
      `<path d="M26 70C21 80 31 88 26 98C23 104 26 109 29 112" fill="none" stroke="${tc}" stroke-width="3.2" stroke-linecap="round"/>` +
      `<path d="M102 70C107 80 97 88 102 98C105 104 102 109 99 112" fill="none" stroke="${tc}" stroke-width="3.2" stroke-linecap="round"/>`;
  }
  const n = `<path d="M41 113V78L87 113V78" fill="none" stroke="${nColor}" stroke-width="${nWidth}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `${defs}<path d="${bell}" fill="${bellFill}"/>${extra}${n}`;
}

// ---- Sõnamärk ----
const WORD_SIZE = 78;
const WORD_TRACK = 4;
const word = outline(fontBold, 'NAUTILUS', WORD_SIZE, WORD_TRACK);
const capH = (fontBold.tables.os2.sCapHeight / fontBold.unitsPerEm) * WORD_SIZE;
// Alapealkiri joondatakse täpselt sõnamärgi laiuseks
const TAG = 'DEEP-SEA RESEARCH STATION';
const TAG_SIZE = 13;
const tagRaw = outline(fontReg, TAG, TAG_SIZE, 0);
const tagTrack = (word.width - tagRaw.width) / (TAG.length - 1);
const tagCapH = (fontReg.tables.os2.sCapHeight / fontReg.unitsPerEm) * TAG_SIZE;

function textBlock(theme, withTag, x, yTop) {
  const t = themes[theme];
  const wc = t.mono || t.word;
  const tc = t.mono || t.tag;
  const w = outline(fontBold, 'NAUTILUS', WORD_SIZE, WORD_TRACK, x, yTop + capH);
  let s = `<path d="${w.d}" fill="${wc}"/>`;
  let h = capH;
  if (withTag) {
    const gap = 16;
    const tg = outline(fontReg, TAG, TAG_SIZE, tagTrack, x, yTop + capH + gap + tagCapH);
    s += `<path d="${tg.d}" fill="${tc}"/>`;
    h += gap + tagCapH;
  }
  return { svg: s, h, w: word.width };
}

function svgDoc(w, h, body, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.toFixed(1)} ${h.toFixed(1)}" width="${Math.round(w)}" height="${Math.round(h)}" role="img" aria-labelledby="t"><title id="t">${title}</title>${body}</svg>\n`;
}

function build(size, layout, theme) {
  const detail = size === 'big' ? 'full' : size === 'medium' ? 'simple' : 'icon';
  const id = `nl-${size}-${layout}-${theme}`;
  const title = 'Nautilus Deep-Sea Research Station';
  if (size === 'small') {
    return svgDoc(128, 128, emblem(theme, detail, id), title);
  }
  const withTag = size === 'big';
  const E = 128;
  if (layout === 'horizontal') {
    const tb = textBlock(theme, withTag, 0, 0);
    const pad = 8;
    const gap = 26;
    const H = E + pad * 2;
    const tx = E + gap;
    const ty = (H - tb.h) / 2;
    const block = textBlock(theme, withTag, tx, ty);
    return svgDoc(tx + tb.w + pad, H, `<g transform="translate(0 ${pad})">${emblem(theme, detail, id)}</g>${block.svg}`, title);
  }
  // vertikaalne (stacked)
  const tb = textBlock(theme, withTag, 0, 0);
  const W = Math.max(tb.w, E) + 16;
  const ex = (W - E) / 2;
  const ty = E + 18;
  const block = textBlock(theme, withTag, (W - tb.w) / 2, ty);
  return svgDoc(W, ty + tb.h + 8, `<g transform="translate(${ex} 0)">${emblem(theme, detail, id)}</g>${block.svg}`, title);
}

const files = [];
async function save(name, svg, pngWidth) {
  fs.writeFileSync(path.join(out, 'svg', `${name}.svg`), svg);
  await sharp(Buffer.from(svg), { density: 300 })
    .resize({ width: pngWidth })
    .png()
    .toFile(path.join(out, 'png', `${name}.png`));
  files.push(name);
}

for (const theme of ['dark', 'light', 'black', 'white']) {
  for (const size of ['big', 'medium']) {
    for (const layout of ['horizontal', 'vertical']) {
      await save(`nautilus-${size}-${layout}-${theme}`, build(size, layout, theme), layout === 'horizontal' ? 1600 : 900);
    }
  }
  await save(`nautilus-small-${theme}`, build('small', '', theme), 512);
}

// ---- Favicon: embleem tumedal ümarnurksel ruudul ----
const favSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="${p.abyss[900]}"/><g transform="translate(10 6) scale(.845)">${emblem('dark', 'icon', 'fav')}</g></svg>\n`;
fs.writeFileSync(path.join(out, 'svg', 'favicon.svg'), favSvg);
const favPng = {};
for (const s of [16, 32, 48, 180, 192, 512]) {
  favPng[s] = await sharp(Buffer.from(favSvg), { density: 400 }).resize(s, s).png().toBuffer();
  fs.writeFileSync(path.join(out, 'png', s === 180 ? 'apple-touch-icon.png' : `favicon-${s}.png`), favPng[s]);
}
// favicon.ico (PNG-põhine ICO: 16, 32, 48)
{
  const sizes = [16, 32, 48];
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
  let offset = 6 + 16 * sizes.length;
  const entries = []; const datas = [];
  for (const s of sizes) {
    const d = favPng[s]; const e = Buffer.alloc(16);
    e.writeUInt8(s, 0); e.writeUInt8(s, 1); e.writeUInt8(0, 2); e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(d.length, 8); e.writeUInt32LE(offset, 12);
    offset += d.length; entries.push(e); datas.push(d);
  }
  fs.writeFileSync(path.join(out, 'png', 'favicon.ico'), Buffer.concat([header, ...entries, ...datas]));
}

// ---- Kontrastitest: logo heledal, tumedal ja brändivärvil ----
{
  const W = 1920, H = 1240;
  const panels = [
    { bg: '#FFFFFF', theme: 'light', name: 'Light background #FFFFFF', fg: themes.light.word },
    { bg: p.plum[50], theme: 'light', name: `Pale lilac ${p.plum[50]}`, fg: themes.light.word },
    { bg: p.plum[600], theme: 'white', name: `Brand colour ${p.plum[600]}`, fg: '#FFFFFF' },
    { bg: p.abyss[900], theme: 'dark', name: `Dark background ${p.abyss[900]}`, fg: themes.dark.word },
    { bg: '#FFFFFF', theme: 'black', name: 'One colour, black', fg: '#000000' },
    { bg: p.abyss[950], theme: 'white', name: 'One colour, white', fg: '#FFFFFF' },
  ];
  const pw = 960, ph = 360;
  let body = `<rect width="${W}" height="${H}" fill="${p.abyss[800]}"/>`;
  const title = outline(fontBold, 'NAUTILUS — LOGO CONTRAST TEST (WCAG)', 30, 1.5, 60, 72);
  body += `<path d="${title.d}" fill="${p.text.primary}"/>`;
  panels.forEach((pn, i) => {
    const x = (i % 2) * pw, y = 120 + Math.floor(i / 2) * (ph + 13);
    body += `<rect x="${x}" y="${y}" width="${pw}" height="${ph}" fill="${pn.bg}"/>`;
    const logo = build('big', 'horizontal', pn.theme).replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title[^>]*>.*?<\/title>/, '');
    body += `<g transform="translate(${x + 80} ${y + 100}) scale(.92)">${logo}</g>`;
    const ratio = contrast(pn.fg, pn.bg);
    const label = outline(fontReg, `${pn.name}   CONTRAST ${ratio.toFixed(1)}:1   ${ratio >= 4.5 ? 'AA OK' : 'CHECK'}`, 17, 1, x + 80, y + ph - 44);
    const lc = contrast('#000000', pn.bg) > contrast('#FFFFFF', pn.bg) ? '#000000' : '#FFFFFF';
    body += `<path d="${label.d}" fill="${lc}" fill-opacity=".75"/>`;
  });
  const sheet = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`;
  fs.writeFileSync(path.join(out, 'nautilus-logo-kontrastitest.svg'), sheet);
  await sharp(Buffer.from(sheet)).png().toFile(path.join(out, 'nautilus-logo-kontrastitest.png'));
}

// ---- Kopeeri veebilehele vajalikud failid ----
const m3 = path.join(root, 'moodul3');
const pub = path.join(m3, 'public');
const assetsLogo = path.join(m3, 'src', 'assets', 'logo');
fs.mkdirSync(pub, { recursive: true });
fs.mkdirSync(assetsLogo, { recursive: true });
fs.copyFileSync(path.join(out, 'svg', 'favicon.svg'), path.join(pub, 'favicon.svg'));
fs.copyFileSync(path.join(out, 'png', 'favicon.ico'), path.join(pub, 'favicon.ico'));
fs.copyFileSync(path.join(out, 'png', 'apple-touch-icon.png'), path.join(pub, 'apple-touch-icon.png'));
fs.copyFileSync(path.join(out, 'png', 'favicon-192.png'), path.join(pub, 'icon-192.png'));
fs.copyFileSync(path.join(out, 'png', 'favicon-512.png'), path.join(pub, 'icon-512.png'));
for (const n of ['nautilus-medium-horizontal-dark', 'nautilus-big-horizontal-dark', 'nautilus-big-vertical-dark', 'nautilus-small-dark']) {
  fs.copyFileSync(path.join(out, 'svg', `${n}.svg`), path.join(assetsLogo, `${n}.svg`));
}
console.log(`Done: ${files.length} logo variants + favicon + contrast test -> ${path.relative(root, out)}`);
