// Teeb build'itud lehest täislehe kuvatõmmised: 5 lehte × 3 seadet (1920 / 768 / 390),
// punase "above the fold" joonega. Väljund: moodul1/renderdused/veebileht/
// Käivita: npm run build && npm run screenshots
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import * as chromeLauncher from 'chrome-launcher';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(root, '../moodul1/renderdused/website');
fs.mkdirSync(out, { recursive: true });
const PORT = 4174;
const server = spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1500));

const pages = { home: 'index.html', expeditions: 'expeditions.html', detail: 'expedition.html?id=silver-lion', contact: 'contact.html', register: 'register.html' };
const devices = { desktop: [1920, 1080], tablet: [768, 1024], mobile: [390, 844] };
const browser = await puppeteer.launch({ executablePath: chromeLauncher.Launcher.getInstallations()[0], headless: true, args: ['--no-sandbox'] });
try {
  for (const [dev, [w, h]] of Object.entries(devices)) {
    for (const [name, url] of Object.entries(pages)) {
      const page = await browser.newPage();
      await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
      await page.goto(`http://localhost:${PORT}/${url}`, { waitUntil: 'networkidle0' });
      await page.evaluate((fold) => {
        document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-visible'));
        document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
        const st = document.createElement('style');
        st.textContent = '*{animation:none!important;transition:none!important}.site-header{position:absolute!important}.depth-scale{display:none!important}.reticle{display:none!important}';
        document.head.append(st);
        const line = document.createElement('div');
        line.style.cssText = `position:absolute;left:0;right:0;top:${fold}px;height:0;border-top:2px dashed #ff4d6d;z-index:9999`;
        const label = document.createElement('span');
        label.textContent = `ABOVE THE FOLD — ${fold} px`;
        label.style.cssText = 'position:absolute;right:12px;top:-24px;background:#ff4d6d;color:#fff;font:600 11px/1 monospace;padding:5px 8px;border-radius:4px';
        line.append(label);
        document.body.style.position = 'relative';
        document.body.append(line);
      }, h);
      await new Promise((r) => setTimeout(r, 1800));
      await page.screenshot({ path: path.join(out, `${dev}-${w}-${name}.png`), fullPage: true });
      await page.close();
      console.log(`${dev} ${name}`);
    }
  }
} finally {
  await browser.close();
  server.kill();
}
