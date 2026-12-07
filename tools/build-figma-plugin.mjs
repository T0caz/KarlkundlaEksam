// Builds the Figma plugin file moodul1/figma-plugin/code.js:
//  - images (base64), logos (SVG), icons (SVG) and site data are put into one ASSETS object,
//  - src/plugin.js is bundled down to ES2017 (the Figma plugin sandbox).
// Run: npm run figma   (in tools/)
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

const { expeditions, events, regions } = await import(pathToFileURL(path.join(root, 'moodul3/src/js/data.js')).href);
const T = await import(pathToFileURL(path.join(root, 'moodul3/src/js/templates.js')).href);

// ---- images: [source file, width] ----
const imgs = {
  'dot-field': ['dot-field', 1920],
  'medu-1': ['medu-1', 720],
  'sonar-northern-star': ['sonar-northern-star', 900],
};
for (const e of expeditions) {
  imgs[`scan-${e.id}-1`] = [`scan-${e.id}-1`, 960];
  if (e.popular || e === expeditions[0]) imgs[`scan-${e.id}-2`] = [`scan-${e.id}-2`, 960];
}
imgs[`sonar-${expeditions[0].id}`] = [`sonar-${expeditions[0].id}`, 960];

const images = {};
let total = 0;
for (const [key, [file, width]] of Object.entries(imgs)) {
  const buf = await sharp(path.join(orig, `${file}.png`)).resize({ width }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  images[key] = buf.toString('base64');
  total += buf.length;
}

// ---- logos ----
const logos = {};
for (const f of fs.readdirSync(path.join(root, 'moodul1/logo/svg'))) {
  if (!f.endsWith('.svg')) continue;
  logos[f.replace('nautilus-', '').replace('.svg', '')] = fs.readFileSync(path.join(root, 'moodul1/logo/svg', f), 'utf8');
}

// ---- icons (the same sprite the website uses) ----
const icons = {};
const sprite = fs.readFileSync(path.join(root, 'moodul3/src/partials/icons.html'), 'utf8');
for (const m of sprite.matchAll(/<symbol id="i-([\w-]+)" viewBox="0 0 24 24">(.*?)<\/symbol>/g)) icons[m[1]] = m[2];

// ---- data ----
const has = (k) => Boolean(images[k]);
const data = {
  expeditions: expeditions.map((e) => {
    const seats = T.seatsInfo(e);
    return {
      id: e.id, cat: T.catOf(e), name: e.name, tagline: e.tagline, description: e.description, program: e.program, included: e.included, wreck: e.wreck,
      region: regions[e.region], place: e.place, coords: e.coords, depth: T.fmtDepth(e.depth), depthScale: T.depthScale(e.depth), days: T.fmtDays(e.days),
      date: T.fmtDate(e.date), dateShort: T.fmtDateShort(e.date), dateIso: e.date, added: e.added, price: T.fmtPrice(e.price), rating: e.rating.toFixed(1),
      reviews: e.reviews, temperature: e.temperature, visibility: e.visibility, seats: seats.text, seatsCls: seats.cls,
      seatsLeft: e.seatsLeft, seatsTotal: e.seats, popular: e.popular,
      image: `scan-${e.id}-1`, image2: has(`scan-${e.id}-2`) ? `scan-${e.id}-2` : `scan-${e.id}-1`,
      images: (e.images || []).filter(has),
    };
  }),
  events: events.map((ev) => Object.assign({}, ev, { dateShort: T.fmtDateShort(ev.date) })),
  contrast: [
    ['Bone text #EDE6DF', P.text.primary], ['Muted text #BCB2BD', P.text.muted], ['Subtle text #918699', P.text.subtle],
    ['Plum accent #C29FDB', P.plum[300]], ['Plum core #A066C4', P.plum[500]], ['Signal orange #FF6B3D', P.glow[400]], ['Coral error #FF7D8E', P.coral[400]],
  ].map(([label, c]) => { const r = contrast(c, P.abyss[900]); return [label, r.toFixed(2), r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : 'large text only']; })
    .concat([['Ink text on plum-400 button #B085D2', contrast(P.abyss[900], P.plum[400]).toFixed(2), 'AA'], ['Ink text on bone ticket #EDE6DF', contrast(P.abyss[900], P.text.primary).toFixed(2), 'AAA']]),
};
for (const e of data.expeditions) for (const k of [e.image, e.image2, ...e.images]) if (!images[k]) throw new Error(`missing image ${k}`);

// ---- bundle ----
const result = await build({
  entryPoints: [path.join(pluginDir, 'src/plugin.js')],
  bundle: true, write: false, format: 'iife', target: 'es2017', charset: 'utf8', legalComments: 'none',
});
const header = `// GENERATED FILE — do not edit. Source: src/plugin.js, built by tools/build-figma-plugin.mjs\nconst ASSETS = ${JSON.stringify({ images, logos, icons, data })};\n`;
fs.writeFileSync(path.join(pluginDir, 'code.js'), header + result.outputFiles[0].text);
const kb = (n) => `${Math.round(n / 1024)} KB`;
console.log(`code.js ready: ${kb(fs.statSync(path.join(pluginDir, 'code.js')).size)} (images ${kb(total)}, ${Object.keys(images).length}; ${Object.keys(logos).length} logos; ${Object.keys(icons).length} icons)`);
