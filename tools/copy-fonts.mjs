// Kopeerib veebifondid (OFL-litsents) moodul1/fonts ja moodul3/src/assets/fonts kausta.
// Ainult latin + latin-ext alamhulgad (eesti tähed õ ä ö ü š ž).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const pkgs = {
  unbounded: '@fontsource-variable/unbounded',
  manrope: '@fontsource-variable/manrope',
  'jetbrains-mono': '@fontsource-variable/jetbrains-mono',
};
const targets = [path.join(root, 'moodul1', 'fonts'), path.join(root, 'moodul3', 'src', 'assets', 'fonts')];
for (const t of targets) fs.mkdirSync(t, { recursive: true });
for (const [name, pkg] of Object.entries(pkgs)) {
  const dir = path.join(here, 'node_modules', pkg);
  for (const sub of ['latin', 'latin-ext']) {
    const f = `${name}-${sub}-wght-normal.woff2`;
    for (const t of targets) fs.copyFileSync(path.join(dir, 'files', f), path.join(t, f));
  }
  fs.copyFileSync(path.join(dir, 'LICENSE'), path.join(targets[0], `${name}-OFL-LICENSE.txt`));
}
console.log('Fondid kopeeritud.');
