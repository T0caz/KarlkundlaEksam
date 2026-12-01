// Logo protsessi abimaterjalid (prinditavad töölehed + fondivõrdlus).
// NB! Need on TÜHJAD töölehed ja võrdlusmaterjal — visandid, otsused ja logo teeb õpilane ise.
// Väljund: moodul1/logo-protsess/02-visandid, 03-fondid, 04-digitaalne
// Käivita: node generate-logo-worksheets.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '../moodul1/logo-protsess');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// ---------- fondid (latin + latin-ext, et eesti tähed õ ä ö ü š ž oleks olemas) ----------
function load(pkg, name, weight) {
  const fonts = [];
  for (const sub of ['latin', 'latin-ext']) {
    const f = path.join(here, 'node_modules/@fontsource', pkg, 'files', `${name}-${sub}-${weight}-normal.woff`);
    if (fs.existsSync(f)) { const b = fs.readFileSync(f); fonts.push(opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))); }
  }
  return fonts;
}
const has = (fonts, ch) => fonts.some((f) => f.charToGlyphIndex(ch) > 0);
function text(fonts, str, x, y, size, fill, { anchor = 'start', track = 0 } = {}) {
  const glyphs = [...str].map((ch) => { const f = fonts.find((ff) => ff.charToGlyphIndex(ch) > 0) || fonts[0]; return { f, g: f.charToGlyph(ch) }; });
  const width = glyphs.reduce((w, { f, g }) => w + (g.advanceWidth / f.unitsPerEm) * size + track, -track);
  let cx = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  let d = '';
  for (const { f, g } of glyphs) { d += g.getPath(cx, y, size).toPathData(1); cx += (g.advanceWidth / f.unitsPerEm) * size + track; }
  return `<path d="${d}" fill="${fill}"/>`;
}
const UNB = load('unbounded', 'unbounded', 600);
const UNB4 = load('unbounded', 'unbounded', 400);
const MAN = load('manrope', 'manrope', 400);
const MAN6 = load('manrope', 'manrope', 600);
const MONO = load('jetbrains-mono', 'jetbrains-mono', 500);

async function save(dir, name, svg, w, h, pdf) {
  const d = path.join(out, dir);
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, `${name}.svg`), svg);
  await sharp(Buffer.from(svg)).png().toFile(path.join(d, `${name}.png`));
  if (pdf && fs.existsSync(CHROME)) {
    const html = path.join(d, `${name}.tmp.html`);
    fs.writeFileSync(html, `<!doctype html><html><head><style>@page{size:A4;margin:0}html,body{margin:0}svg{width:210mm;height:297mm;display:block}</style></head><body>${svg}</body></html>`);
    execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${path.join(d, `${name}.pdf`)}`, html], { stdio: 'ignore' });
    fs.rmSync(html);
  }
  console.log(`✓ ${dir}/${name} (${w}×${h})`);
}

// ---------- 1. Visandileht (A4, 6 kasti) ----------
{
  const W = 1240, H = 1754, M = 70;
  const ink = '#1d1d2b', guide = '#c9c9d6', faint = '#e6e6ee';
  let s = `<rect width="${W}" height="${H}" fill="#fff"/>`;
  s += text(UNB, 'NAUTILUS · LOGO VISANDID', M, M + 34, 34, ink);
  s += text(MAN, 'Nimi: ______________________     Kuupäev: ____________     Leht nr: ____', M, M + 84, 20, ink);
  s += text(MAN, 'Joonista 20 minutiga vähemalt 6 erinevat ideed. Ära tee ilusaks — eesmärk on ideede hulk.', M, M + 128, 19, '#55556a');
  s += text(MAN, 'Märgi kolm parimat tärniga ja kirjuta igaühe alla märksõnad (mida see väljendab?).', M, M + 156, 19, '#55556a');
  const cols = 2, rows = 3, gap = 40, top = M + 200;
  const bw = (W - 2 * M - gap) / cols, bh = 360;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = M + c * (bw + gap), y = top + r * (bh + 105);
    const cx = x + bw / 2, cy = y + bh / 2;
    s += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="10" fill="none" stroke="${guide}" stroke-width="2"/>`;
    s += `<path d="M${cx},${y + 14}V${y + bh - 14}M${x + 14},${cy}H${x + bw - 14}" stroke="${faint}" stroke-width="2" stroke-dasharray="6 8"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="140" fill="none" stroke="${faint}" stroke-width="2"/>`;
    s += `<rect x="${cx - 125}" y="${cy - 125}" width="250" height="250" fill="none" stroke="${faint}" stroke-width="2"/>`;
    s += text(MONO, `IDEE ${r * cols + c + 1}`, x + 14, y + 30, 15, '#9a9ab0');
    s += text(MAN, 'Märksõnad: ___________________________', x, y + bh + 38, 18, ink);
    s += `<rect x="${x}" y="${y + bh + 55}" width="18" height="18" rx="3" fill="none" stroke="#55556a" stroke-width="2"/><rect x="${x + 110}" y="${y + bh + 55}" width="18" height="18" rx="3" fill="none" stroke="#55556a" stroke-width="2"/>`;
    s += text(MAN, 'parim', x + 28, y + bh + 70, 16, '#55556a') + text(MAN, 'teine valik', x + 138, y + bh + 70, 16, '#55556a');
  }
  s += text(MAN, 'Pildista leht telefoniga ja salvesta: moodul1/logo-protsess/02-visandid/visandid-1.jpg', M, H - M + 10, 17, '#55556a');
  await save('02-visandid', 'visandileht-A4', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${s}</svg>`, W, H, true);
}

// ---------- 2. Täpsustamise leht (A4, ruudustik + väikese suuruse test) ----------
{
  const W = 1240, H = 1754, M = 70;
  const ink = '#1d1d2b', line = '#dcdce6', strong = '#a8a8bd';
  let s = `<rect width="${W}" height="${H}" fill="#fff"/>`;
  s += text(UNB, 'NAUTILUS · VALITUD IDEE TÄPSUSTAMINE', M, M + 34, 30, ink);
  s += text(MAN, 'Idee nr: ____     Versioon: ____     Kuupäev: ____________', M, M + 82, 20, ink);
  const G = 960, gx = (W - G) / 2, gy = M + 120, step = G / 16;
  for (let i = 0; i <= 16; i++) {
    const w = i === 8 ? 2.5 : i % 4 === 0 ? 1.6 : 1;
    const col = i === 8 || i % 4 === 0 ? strong : line;
    s += `<path d="M${gx + i * step},${gy}V${gy + G}M${gx},${gy + i * step}H${gx + G}" stroke="${col}" stroke-width="${w}"/>`;
  }
  s += `<circle cx="${gx + G / 2}" cy="${gy + G / 2}" r="${G * 0.42}" fill="none" stroke="${strong}" stroke-width="1.6" stroke-dasharray="8 8"/>`;
  s += `<circle cx="${gx + G / 2}" cy="${gy + G / 2}" r="${G * 0.25}" fill="none" stroke="${strong}" stroke-width="1.6" stroke-dasharray="8 8"/>`;
  s += `<path d="M${gx},${gy}L${gx + G},${gy + G}M${gx + G},${gy}L${gx},${gy + G}" stroke="${line}" stroke-width="1"/>`;
  const ty = gy + G + 60;
  s += text(MAN6, 'Väikese suuruse test — joonista märk ka väikeseks. Kas on veel äratuntav?', M, ty, 20, ink);
  [[160, '64 px'], [80, '32 px'], [40, '16 px (favicon)']].reduce((x, [size, label]) => {
    s += `<rect x="${x}" y="${ty + 30}" width="${size}" height="${size}" fill="none" stroke="${strong}" stroke-width="1.6"/>`;
    s += text(MONO, label, x, ty + 30 + 160 + 30, 15, '#55556a');
    return x + size + 70;
  }, M);
  const ny = ty + 270;
  s += text(MAN6, 'Mida muutsin võrreldes visandiga ja miks:', M, ny, 20, ink);
  for (let i = 1; i <= 4; i++) s += `<path d="M${M},${ny + i * 44}H${W - M}" stroke="${line}" stroke-width="1.5"/>`;
  await save('04-digitaalne', 'taepsustamise-leht-A4', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${s}</svg>`, W, H, true);
}

// ---------- 3. Fondivõrdlus (sõnamärgi jaoks) ----------
{
  const list = [
    ['Unbounded', 'unbounded', 'unbounded', 'lai, geomeetriline (veebilehe pealkirjad)'],
    ['Space Grotesk', 'space-grotesk', 'space-grotesk', 'tehniline groteskkiri, veidi „teaduslik”'],
    ['Syne', 'syne', 'syne', 'iseloomukas, kunstiline, laiad tähed'],
    ['Sora', 'sora', 'sora', 'ümar ja sõbralik, hea väikeses suuruses'],
    ['Outfit', 'outfit', 'outfit', 'puhas geomeetriline, neutraalne'],
    ['Lexend', 'lexend', 'lexend', 'loetavusele disainitud, rahulik'],
    ['Manrope', 'manrope', 'manrope', 'moodne, kitsam (veebilehe põhitekst)'],
  ];
  const W = 1920, rowH = 250, top = 230, H = top + list.length * rowH + 110;
  let s = `<rect width="${W}" height="${H}" fill="#0E1330"/>`;
  s += text(UNB, 'SÕNAMÄRGI FONDIVÕRDLUS — NAUTILUS', 60, 90, 40, '#ECEAF7');
  s += text(MAN, 'Kõik fondid: Google Fonts, SIL Open Font License (vaba ka äriliseks kasutuseks). Kirjuta oma valik ja põhjendus faili PROTSESS.md.', 60, 140, 22, '#B4B6D8');
  s += text(MAN, 'Vaata: loetavus väikeses suuruses · iseloom (sobib süvamere teemaga?) · eesti tähed · kuidas sobib sinu märgiga.', 60, 175, 22, '#B4B6D8');
  list.forEach(([label, pkg, file, note], i) => {
    const y = top + i * rowH;
    const f6 = load(pkg, file, 600);
    const f4 = load(pkg, file, 400);
    const et = [...'õäöüšž'].every((ch) => has(f6, ch));
    s += `<rect x="40" y="${y}" width="${W - 80}" height="${rowH - 20}" rx="18" fill="#080B1D" stroke="#36407F" stroke-width="1.5"/>`;
    s += text(MAN6, `${i + 1}. ${label}`, 70, y + 52, 28, '#ECEAF7');
    s += text(MONO, 'SEMIBOLD 600', 70, y + 86, 15, '#3CF0B1');
    s += text(MAN, note, 70, y + 122, 18, '#8C91BD');
    s += text(MAN6, et ? 'Eesti tähed: kõik olemas' : 'Eesti tähed: osa puudub!', 70, y + 158, 18, et ? '#93F8D5' : '#FF8A9B');
    s += `<rect x="560" y="${y + 20}" width="640" height="${rowH - 60}" rx="12" fill="#04050D"/>`;
    s += text(f6, 'NAUTILUS', 880, y + 128, 74, '#ECEAF7', { anchor: 'middle', track: 4 });
    s += text(f4, 'Süvamere uurimisjaam · õ ä ö ü š ž', 880, y + 172, 21, '#C9A0E6', { anchor: 'middle' });
    s += `<rect x="1220" y="${y + 20}" width="640" height="${rowH - 60}" rx="12" fill="#F6EEFB"/>`;
    s += text(f6, 'Nautilus', 1540, y + 128, 74, '#0E1330', { anchor: 'middle' });
    s += text(f6, 'NAUTILUS', 1540, y + 172, 18, '#622F83', { anchor: 'middle', track: 6 });
  });
  s += text(MAN, 'Abimaterjal: see võrdlusleht on genereeritud AI abil (Claude). Fondi valik ja põhjendus on sinu oma.', 60, H - 45, 20, '#8C91BD');
  await save('03-fondid', 'fondivordlus', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${s}</svg>`, W, H, false);
}
