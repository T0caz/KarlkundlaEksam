// Toob moodul 3 (front-end) build'i back-endi:
//  - public/assets (CSS, JS, fondid), public/img (WebP/AVIF), favicon'id, logod
//  - src/shared/templates.js + data.js (samad HTML-mallid serveris)
//  - src/views/partials/icons.ejs (ikoonide sprait)
//  - public/admin/pico.min.css (admini lihtne stiil)
// Käivita pärast moodul 3 muutmist: npm run sync-assets
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const m3 = path.resolve(root, '../moodul3');
if (!fs.existsSync(m3)) { console.error('moodul3 kausta ei leitud kõrvalt.'); process.exit(1); }

console.log('→ ehitan moodul 3 (vite build)…');
execSync('npm run build', { cwd: m3, stdio: 'inherit' });

const pub = path.join(root, 'public');
const copyDir = (from, to) => { fs.rmSync(to, { recursive: true, force: true }); fs.cpSync(from, to, { recursive: true }); };
copyDir(path.join(m3, 'dist/assets'), path.join(pub, 'assets'));
copyDir(path.join(m3, 'dist/img'), path.join(pub, 'img'));
for (const f of ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'robots.txt']) fs.copyFileSync(path.join(m3, 'dist', f), path.join(pub, f));
fs.mkdirSync(path.join(pub, 'logo'), { recursive: true });
for (const f of fs.readdirSync(path.join(m3, 'src/assets/logo'))) fs.copyFileSync(path.join(m3, 'src/assets/logo', f), path.join(pub, 'logo', f));
fs.mkdirSync(path.join(pub, 'admin'), { recursive: true });
fs.copyFileSync(path.join(root, 'node_modules/@picocss/pico/css/pico.min.css'), path.join(pub, 'admin/pico.min.css'));

// CSS/JS failinimed (räsiga) index.html-ist
const html = fs.readFileSync(path.join(m3, 'dist/index.html'), 'utf8');
const css = html.match(/assets\/(main-[\w-]+\.css)/)[1];
const js = html.match(/assets\/(main-[\w-]+\.js)/)[1];
const fonts = [...html.matchAll(/href="\.\/assets\/([\w-]+\.woff2)"/g)].map((m) => m[1]);
fs.writeFileSync(path.join(root, 'src/shared/assets.json'), JSON.stringify({ css, js, fonts }, null, 2));

fs.copyFileSync(path.join(m3, 'src/js/templates.js'), path.join(root, 'src/shared/templates.js'));
fs.copyFileSync(path.join(m3, 'src/js/data.js'), path.join(root, 'src/shared/data.js'));
fs.copyFileSync(path.join(m3, 'src/partials/icons.html'), path.join(root, 'src/views/partials/icons.ejs'));
console.log(`✓ varad sünkroonitud (css: ${css}, js: ${js})`);
