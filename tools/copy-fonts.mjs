// Copies the self-hosted web fonts (SIL OFL) to moodul1/fonts and moodul3/src/assets/fonts.
// Latin + Latin Extended subsets only.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const files = [
  ['@fontsource-variable/big-shoulders-display', ['big-shoulders-display-latin-wght-normal.woff2', 'big-shoulders-display-latin-ext-wght-normal.woff2'], 'big-shoulders-display'],
  ['@fontsource-variable/newsreader', ['newsreader-latin-wght-normal.woff2', 'newsreader-latin-ext-wght-normal.woff2', 'newsreader-latin-wght-italic.woff2', 'newsreader-latin-ext-wght-italic.woff2'], 'newsreader'],
  ['@fontsource/ibm-plex-mono', ['ibm-plex-mono-latin-400-normal.woff2', 'ibm-plex-mono-latin-500-normal.woff2', 'ibm-plex-mono-latin-ext-400-normal.woff2', 'ibm-plex-mono-latin-ext-500-normal.woff2'], 'ibm-plex-mono'],
];
const targets = [path.join(root, 'moodul1', 'fonts'), path.join(root, 'moodul3', 'src', 'assets', 'fonts')];
for (const t of targets) { fs.rmSync(t, { recursive: true, force: true }); fs.mkdirSync(t, { recursive: true }); }
for (const [pkg, list, name] of files) {
  const dir = path.join(here, 'node_modules', pkg);
  for (const f of list) for (const t of targets) fs.copyFileSync(path.join(dir, 'files', f), path.join(t, f));
  fs.copyFileSync(path.join(dir, 'LICENSE'), path.join(targets[0], `${name}-OFL-LICENSE.txt`));
}
console.log('Fonts copied.');
