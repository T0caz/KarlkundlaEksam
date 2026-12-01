// Toob SINU enda joonistatud logo projekti: kontrollib, et SVG-d vastavad eksami nõuetele,
// teeb PNG-d, faviconid ja kontrastitesti ning kopeerib failid veebilehele.
// 1) Ekspordi Figmast/Illustratorist SVG-d kausta moodul1/logo-protsess/07-lopp/ (nimed vt LOGO-JUHEND.md)
// 2) Kontroll:   node import-own-logo.mjs --dry-run
// 3) Import:     node import-own-logo.mjs
// Vanad AI-visandi failid tõstetakse kausta moodul1/logo/_ai-visand/ (neid ei kustutata).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { palette as P, contrast } from './brand.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const dry = process.argv.includes('--dry-run');
const srcArg = process.argv.find((a) => a.startsWith('--src='));
const SRC = srcArg ? path.resolve(srcArg.slice(6)) : path.join(root, 'moodul1/logo-protsess/07-lopp');
const LOGO = path.join(root, 'moodul1/logo');

const REQUIRED = [
  'nautilus-big-horizontal-dark', 'nautilus-big-horizontal-light', 'nautilus-big-vertical-dark', 'nautilus-big-vertical-light',
  'nautilus-medium-horizontal-dark', 'nautilus-medium-horizontal-light', 'nautilus-small-dark', 'nautilus-small-light',
  'nautilus-big-horizontal-black', 'nautilus-big-horizontal-white', 'nautilus-small-black', 'nautilus-small-white',
];
const ALL = ['big', 'medium'].flatMap((sz) => ['horizontal', 'vertical'].flatMap((l) => ['dark', 'light', 'black', 'white'].map((t) => `nautilus-${sz}-${l}-${t}`)));
const OPTIONAL = [...ALL.filter((f) => !REQUIRED.includes(f)), 'favicon'];

if (!fs.existsSync(SRC)) { console.error(`Kausta ei leitud: ${SRC}`); process.exit(1); }
const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.svg')).map((f) => f.replace(/\.svg$/, ''));
const problems = [];
const warnings = [];
for (const r of REQUIRED) if (!files.includes(r)) problems.push(`puudub kohustuslik fail ${r}.svg`);
for (const f of files) {
  if (![...REQUIRED, ...OPTIONAL].includes(f)) warnings.push(`tundmatu failinimi ${f}.svg (jätan vahele)`);
  const svg = fs.readFileSync(path.join(SRC, `${f}.svg`), 'utf8');
  if (/<text[\s>]/i.test(svg)) problems.push(`${f}.svg: sisaldab <text> — teisenda tekst kontuurideks (Figma: Outline text / Illustrator: Create Outlines)`);
  if (/<image[\s>]/i.test(svg)) problems.push(`${f}.svg: sisaldab pikslipilti (<image>) — logo peab olema puhas vektor`);
  if (!/viewBox=/.test(svg)) warnings.push(`${f}.svg: viewBox puudub (skaleerimine võib olla vale)`);
}
console.log(`Allikas: ${path.relative(root, SRC)} — ${files.length} SVG-d`);
warnings.forEach((w) => console.log(`  ! ${w}`));
problems.forEach((p) => console.log(`  ✗ ${p}`));
if (problems.length) { console.log('\nParanda vead ja proovi uuesti.'); process.exit(1); }
console.log('  ✓ kõik kohustuslikud failid olemas, tekst kontuurides, pikslipilte pole');
if (dry) process.exit(0);

// 1. vanad AI-visandi failid kõrvale (ausalt alles hoitud)
const archive = path.join(LOGO, '_ai-visand');
if (!fs.existsSync(archive)) {
  fs.mkdirSync(archive, { recursive: true });
  for (const d of ['svg', 'png']) if (fs.existsSync(path.join(LOGO, d))) fs.renameSync(path.join(LOGO, d), path.join(archive, d));
  for (const f of fs.readdirSync(LOGO)) if (f.startsWith('nautilus-logo-kontrastitest')) fs.renameSync(path.join(LOGO, f), path.join(archive, f));
  fs.writeFileSync(path.join(archive, 'LOEMIND.txt'), 'Need failid on AI abil tehtud esialgne visand (Claude). Lõplik logo on kaustades ../svg ja ../png ning on autori enda kujundatud.\n');
}
fs.mkdirSync(path.join(LOGO, 'svg'), { recursive: true });
fs.mkdirSync(path.join(LOGO, 'png'), { recursive: true });

// 2. SVG + läbipaistev PNG
const ratio = {};
for (const f of files.filter((x) => [...REQUIRED, ...OPTIONAL].includes(x))) {
  const svg = fs.readFileSync(path.join(SRC, `${f}.svg`));
  fs.writeFileSync(path.join(LOGO, 'svg', `${f}.svg`), svg);
  const meta = await sharp(svg, { density: 300 }).metadata();
  ratio[f] = meta.width / meta.height;
  await sharp(svg, { density: 300 }).resize({ width: f.includes('horizontal') ? 1600 : f.includes('vertical') ? 900 : 512 }).png().toFile(path.join(LOGO, 'png', `${f}.png`));
}

// 3. favicon (sinu favicon.svg või väike logo tumedal ümarnurksel ruudul)
let fav;
if (files.includes('favicon')) fav = fs.readFileSync(path.join(SRC, 'favicon.svg'));
else {
  const icon = await sharp(path.join(SRC, 'nautilus-small-dark.svg'), { density: 400 }).resize(100, 100, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  fav = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="${P.abyss[900]}"/><image x="14" y="14" width="100" height="100" xlink:href="data:image/png;base64,${icon.toString('base64')}"/></svg>`);
  fs.writeFileSync(path.join(LOGO, 'svg', 'favicon.svg'), fav);
}
const png = {};
for (const s of [16, 32, 48, 180, 192, 512]) {
  png[s] = await sharp(fav, { density: 400 }).resize(s, s).png().toBuffer();
  fs.writeFileSync(path.join(LOGO, 'png', s === 180 ? 'apple-touch-icon.png' : `favicon-${s}.png`), png[s]);
}
{ // ICO (16/32/48)
  const sizes = [16, 32, 48]; const head = Buffer.alloc(6); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let off = 6 + 16 * sizes.length; const ents = []; const datas = [];
  for (const s of sizes) { const e = Buffer.alloc(16); e.writeUInt8(s, 0); e.writeUInt8(s, 1); e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(png[s].length, 8); e.writeUInt32LE(off, 12); off += png[s].length; ents.push(e); datas.push(png[s]); }
  fs.writeFileSync(path.join(LOGO, 'png', 'favicon.ico'), Buffer.concat([head, ...ents, ...datas]));
}

// 4. kontrastitest: logo heledal, tumedal ja brändivärvil
{
  const panels = [['#FFFFFF', 'nautilus-big-horizontal-light'], [P.plum[50], 'nautilus-big-horizontal-light'], [P.plum[600], 'nautilus-big-horizontal-white'],
    [P.abyss[900], 'nautilus-big-horizontal-dark'], ['#FFFFFF', 'nautilus-big-horizontal-black'], [P.abyss[950], 'nautilus-big-horizontal-white']];
  const comps = [];
  for (const [i, [bg, f]] of panels.entries()) {
    const logo = await sharp(path.join(LOGO, 'png', `${f}.png`)).resize({ width: 640, height: 200, fit: 'inside' }).toBuffer();
    comps.push({ input: { create: { width: 960, height: 360, channels: 4, background: bg } }, left: (i % 2) * 960, top: Math.floor(i / 2) * 360 });
    comps.push({ input: logo, left: (i % 2) * 960 + 80, top: Math.floor(i / 2) * 360 + 80 });
  }
  await sharp({ create: { width: 1920, height: 1080, channels: 4, background: '#000' } }).composite(comps).png().toFile(path.join(LOGO, 'nautilus-logo-kontrastitest.png'));
  console.log('  Kontrastid (tausta vs teksti värv sinu failides kontrolli ise, nt webaim.org/resources/contrastchecker):');
  for (const [bg] of panels) console.log(`    taust ${bg}: valge ${contrast('#FFFFFF', bg).toFixed(1)}:1, tume ${contrast(P.abyss[800], bg).toFixed(1)}:1`);
}

// 5. veebilehele (moodul 3) + päise/jaluse pildimõõdud vastavalt sinu logo proportsioonile
const m3 = path.join(root, 'moodul3');
for (const f of ['nautilus-medium-horizontal-dark', 'nautilus-big-horizontal-dark', 'nautilus-big-vertical-dark', 'nautilus-small-dark']) {
  if (fs.existsSync(path.join(LOGO, 'svg', `${f}.svg`))) fs.copyFileSync(path.join(LOGO, 'svg', `${f}.svg`), path.join(m3, 'src/assets/logo', `${f}.svg`));
}
fs.copyFileSync(path.join(LOGO, 'svg', 'favicon.svg'), path.join(m3, 'public/favicon.svg'));
fs.copyFileSync(path.join(LOGO, 'png', 'favicon.ico'), path.join(m3, 'public/favicon.ico'));
fs.copyFileSync(path.join(LOGO, 'png', 'apple-touch-icon.png'), path.join(m3, 'public/apple-touch-icon.png'));
fs.copyFileSync(path.join(LOGO, 'png', 'favicon-192.png'), path.join(m3, 'public/icon-192.png'));
fs.copyFileSync(path.join(LOGO, 'png', 'favicon-512.png'), path.join(m3, 'public/icon-512.png'));
const setDims = (file, name, h) => {
  if (!fs.existsSync(file) || !ratio[name]) return;
  const w = Math.round(h * ratio[name]);
  const re = new RegExp(`(${name}\\.svg"[^>]*?)width="\\d+" height="\\d+"`);
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(re, `$1width="${w}" height="${h}"`));
};
for (const [file] of [[path.join(m3, 'src/partials/header.html')], [path.join(root, 'moodul4/src/views/partials/header.ejs')]]) setDims(file, 'nautilus-medium-horizontal-dark', 42);
for (const [file] of [[path.join(m3, 'src/partials/footer.html')], [path.join(root, 'moodul4/src/views/partials/footer.ejs')]]) setDims(file, 'nautilus-big-horizontal-dark', 58);

console.log(`
✓ Sinu logo on imporditud (moodul1/logo/svg, png, kontrastitest; moodul3 varad ja favicon).
Järgmised sammud:
  cd moodul3 && npm run build          # veebileht uue logoga
  cd moodul4 && npm run sync-assets    # back-end uue logoga
  cd tools && npm run figma            # Figma plugin uue logoga (käivita plugin Figmas uuesti)`);
