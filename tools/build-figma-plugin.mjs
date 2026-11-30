// Ehitab Figma plugina faili moodul1/figma-plugin/code.js:
//  - pildid (base64), logod (SVG), ikoonid (SVG) ja andmed lisatakse ASSETS objekti,
//  - plugin.js transpileeritakse ES2017-ks (Figma liivakast).
// Käivita: npm run figma   (kaustas tools/)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { build } from 'esbuild';
import { palette as P, contrast } from './brand.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const pluginDir = path.join(root, 'moodul1', 'figma-plugin');
const orig = path.join(root, 'moodul2', 'originaalid');

// ---- pildid ----
const imgs = {
  hero: ['hero-abyss', 1920, 'jpeg'],
  'meduus-tervitab': ['meduus-tervitab', 640, 'png'],
  'meduus-avastaja': ['meduus-avastaja', 640, 'png'],
  tekstuur: ['tekstuur-kontuur', 1200, 'png'],
  'sonar-hobelovi': ['sonar-hobelovi', 900, 'jpeg'],
  'sonar-pohjataht': ['sonar-pohjataht', 900, 'jpeg'],
  'exp-hobelovi-2': ['exp-hobelovi-2', 900, 'jpeg'],
  'exp-jaalind-2': ['exp-jaalind-2', 900, 'jpeg'],
};
const { expeditions, events, regions } = await import(pathToFileURL(path.join(root, 'moodul3/src/js/data.js')).href);
const T = await import(pathToFileURL(path.join(root, 'moodul3/src/js/templates.js')).href);
for (const e of expeditions) imgs[`exp-${e.id}-1`] = [`exp-${e.id}-1`, 900, 'jpeg'];

const images = {};
let total = 0;
for (const [key, [file, width, fmt]] of Object.entries(imgs)) {
  let s = sharp(path.join(orig, `${file}.png`)).resize({ width });
  s = fmt === 'jpeg' ? s.jpeg({ quality: 80, mozjpeg: true }) : s.png({ palette: true, quality: 90, compressionLevel: 9 });
  const buf = await s.toBuffer();
  images[key] = buf.toString('base64');
  total += buf.length;
}

// ---- logod ----
const logos = {};
for (const f of fs.readdirSync(path.join(root, 'moodul1/logo/svg'))) {
  if (!f.endsWith('.svg')) continue;
  logos[f.replace('nautilus-', '').replace('.svg', '')] = fs.readFileSync(path.join(root, 'moodul1/logo/svg', f), 'utf8');
}

// ---- ikoonid (samast spraidist, mida veebileht kasutab) ----
const icons = {};
const sprite = fs.readFileSync(path.join(root, 'moodul3/src/partials/icons.html'), 'utf8');
for (const m of sprite.matchAll(/<symbol id="i-([\w-]+)" viewBox="0 0 24 24">(.*?)<\/symbol>/g)) icons[m[1]] = m[2];

// ---- andmed ----
const data = {
  expeditions: expeditions.map((e) => ({
    id: e.id, name: e.name, tagline: e.tagline, description: e.description, program: e.program, included: e.included, wreck: e.wreck,
    region: regions[e.region], place: e.place, coords: e.coords, depth: T.fmtDepth(e.depth), days: T.fmtDays(e.days),
    date: T.fmtDate(e.date), dateIso: e.date, added: e.added, price: T.fmtPrice(e.price), rating: e.rating.toFixed(1).replace('.', ','),
    reviews: e.reviews, temperature: e.temperature, visibility: e.visibility, seats: T.seatsInfo(e).text, seatsCls: T.seatsInfo(e).cls,
    seatsLeft: e.seatsLeft, seatsTotal: e.seats, popular: e.popular,
    image: `exp-${e.id}-1`, image2: imgs[`exp-${e.id}-2`] ? `exp-${e.id}-2` : `exp-${e.id}-1`,
    images: e.id === 'hobelovi' ? ['exp-hobelovi-1', 'exp-hobelovi-2', 'sonar-hobelovi'] : [`exp-${e.id}-1`],
  })),
  events: events.map((ev) => Object.assign({}, ev, { dateShort: T.fmtDateShort(ev.date) })),
  contrast: [
    ['Põhitekst #ECEAF7', P.text.primary], ['Summutatud tekst #B4B6D8', P.text.muted], ['Peen tekst #8C91BD', P.text.subtle],
    ['Roheline aktsent #3CF0B1', P.glow[400]], ['Lilla link #C9A0E6', P.plum[300]], ['Koralli viga #FF8A9B', P.coral[400]],
  ].map(([label, c]) => { const r = contrast(c, P.abyss[900]); return [label, r.toFixed(1), r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : 'ainult suur tekst']; })
    .concat([['Valge tekst nupul plum-600 #7E40A6', contrast('#FFFFFF', P.plum[600]).toFixed(1), 'AA']]),
};

// ---- bundle ----
const result = await build({
  entryPoints: [path.join(pluginDir, 'src/plugin.js')],
  bundle: true, write: false, format: 'iife', target: 'es2017', charset: 'utf8', legalComments: 'none',
});
const header = `// GENEREERITUD FAIL — ära muuda käsitsi. Allikas: src/plugin.js, ehitaja: tools/build-figma-plugin.mjs\nconst ASSETS = ${JSON.stringify({ images, logos, icons, data })};\n`;
fs.writeFileSync(path.join(pluginDir, 'code.js'), header + result.outputFiles[0].text);
const kb = (n) => `${Math.round(n / 1024)} KB`;
console.log(`code.js valmis: ${kb(fs.statSync(path.join(pluginDir, 'code.js')).size)} (pildid ${kb(total)}, ${Object.keys(images).length} tk; ${Object.keys(logos).length} logo; ${Object.keys(icons).length} ikooni)`);
