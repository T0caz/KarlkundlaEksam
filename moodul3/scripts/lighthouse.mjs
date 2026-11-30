// Käivitab Lighthouse'i kõigil 5 lehel (mobiil + desktop) ja salvestab raportid kausta lighthouse/.
// Eeldus: `npm run build` on tehtud. Skript käivitab ise `vite preview` serveri.
// Käivita: npm run lighthouse
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'lighthouse');
fs.mkdirSync(outDir, { recursive: true });
const PORT = 4173;
const pages = ['index.html', 'ekspeditsioonid.html', 'ekspeditsioon.html?id=jaalind', 'kontakt.html', 'registreeru.html'];

const server = spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2000));

const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new', '--no-sandbox'] });
const rows = [];
try {
  for (const formFactor of ['mobile', 'desktop']) {
    for (const page of pages) {
      const url = `http://localhost:${PORT}/${page}`;
      const config = formFactor === 'desktop'
        ? (await import('lighthouse/core/config/desktop-config.js')).default
        : undefined;
      const result = await lighthouse(url, { port: chrome.port, output: 'html', logLevel: 'error' }, config);
      const cats = result.lhr.categories;
      const score = (k) => Math.round((cats[k]?.score ?? 0) * 100);
      const name = page.replace(/\.html.*$/, '');
      fs.writeFileSync(path.join(outDir, `${name}-${formFactor}.html`), result.report);
      const a = result.lhr.audits;
      rows.push({ name, formFactor, perf: score('performance'), a11y: score('accessibility'), bp: score('best-practices'), seo: score('seo'), lcp: a['largest-contentful-paint'].displayValue, cls: a['cumulative-layout-shift'].displayValue });
      console.log(`${formFactor.padEnd(8)} ${name.padEnd(16)} P ${score('performance')}  A ${score('accessibility')}  BP ${score('best-practices')}  SEO ${score('seo')}  LCP ${a['largest-contentful-paint'].displayValue}  CLS ${a['cumulative-layout-shift'].displayValue}`);
    }
  }
} finally {
  await chrome.kill();
  server.kill();
}

const md = ['# Lighthouse tulemused', '', `Kuupäev: ${new Date().toISOString().slice(0, 10)} · Lighthouse ${lighthouse.version ?? '12'} · build (\`vite preview\`)`, '',
  '| Leht | Seade | Performance | Accessibility | Best Practices | SEO | LCP | CLS |', '|---|---|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.name} | ${r.formFactor} | ${r.perf} | ${r.a11y} | ${r.bp} | ${r.seo} | ${r.lcp} | ${r.cls} |`), '',
  'Iga rea täisraport on samas kaustas HTML-failina (nt `index-mobile.html`).', ''];
fs.writeFileSync(path.join(outDir, 'README.md'), md.join('\n'));
console.log('Raportid: lighthouse/');
