// Vite seadistus: mitmeleheline sait + väike HTML-plugin, mis
//  1) lisab ühised osad (<!-- @include header -->),
//  2) renderdab andmetest kaardid/tabelid juba build'i ajal (<!-- @render latest -->),
//  3) märgib menüüs aktiivse lehe (aria-current="page").
import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expeditions, events } from './src/js/data.js';
import * as T from './src/js/templates.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const pages = ['index', 'ekspeditsioonid', 'ekspeditsioon', 'kontakt', 'registreeru'];
const activeFor = { ekspeditsioon: 'ekspeditsioonid' };

const byDate = (a, b) => a.date.localeCompare(b.date);
const renderers = {
  latest: () => [...expeditions].sort((a, b) => b.added.localeCompare(a.added)).slice(0, 3).map((e) => T.card(e)).join('\n'),
  all: () => [...expeditions].sort(byDate).map((e) => T.card(e, { heading: 'h2' })).join('\n'),
  popular: () => {
    const list = expeditions.filter((e) => e.popular);
    return list.map((e, i) => T.slide(e, i, list.length)).join('\n');
  },
  'popular-dots': () => expeditions.filter((e) => e.popular)
    .map((e, i) => `<button class="slider__dot" type="button" data-dot="${i}" aria-label="Näita slaidi ${i + 1}: ${T.esc(e.name)}"${i === 0 ? ' aria-current="true"' : ''}></button>`).join(''),
  events: () => events.map(T.eventRow).join('\n'),
  'detail-hero': () => T.detailHero(expeditions[0]),
  'detail-body': () => T.detailBody(expeditions[0]),
  'detail-related': () => expeditions.slice(1, 4).map((e) => T.card(e)).join('\n'),
  'expedition-options': () => [...expeditions].sort(byDate)
    .map((e) => `<option value="${e.id}" data-price="${e.price}" data-date="${e.date}"${e.seatsLeft <= 0 ? ' disabled' : ''}>${T.esc(e.name)} — ${T.fmtDate(e.date)}${e.seatsLeft <= 0 ? ' (välja müüdud)' : ''}</option>`).join(''),
  'footer-expeditions': () => [...expeditions].sort(byDate).slice(0, 4)
    .map((e) => `<li><a href="ekspeditsioon.html?id=${e.id}">${T.esc(e.name)}</a></li>`).join(''),
};

function nautilusHtml() {
  const partial = (name) => fs.readFileSync(path.join(root, 'src/partials', `${name}.html`), 'utf8');
  return {
    name: 'nautilus-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const page = path.basename(ctx.filename, '.html');
        // include'id võivad sisaldada render-märke, seega kõigepealt include
        html = html.replace(/<!--\s*@include\s+([\w-]+)\s*-->/g, (_, n) => partial(n));
        html = html.replace(/<!--\s*@render\s+([\w-]+)\s*-->/g, (_, n) => {
          if (!renderers[n]) throw new Error(`Tundmatu @render: ${n}`);
          return renderers[n]();
        });
        const active = activeFor[page] || page;
        html = html.replace(`data-page="${active}"`, `data-page="${active}" aria-current="page"`);
        return html;
      },
    },
    handleHotUpdate({ file, server }) {
      if (file.includes(`${path.sep}partials${path.sep}`)) server.ws.send({ type: 'full-reload' });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [nautilusHtml()],
  build: {
    target: 'es2020',
    cssMinify: true,
    rollupOptions: {
      input: Object.fromEntries(pages.map((p) => [p, path.join(root, `${p}.html`)])),
    },
  },
});
