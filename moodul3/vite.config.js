// Vite config: multi-page site plus a small HTML plugin that
//  1) inlines shared partials (<!-- @include header -->),
//  2) renders cards/tables from data at build time (<!-- @render latest -->),
//  3) marks the current page in the menu (aria-current="page").
import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expeditions, events } from './src/js/data.js';
import * as T from './src/js/templates.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const pages = ['index', 'expeditions', 'expedition', 'contact', 'register'];
const activeFor = { expedition: 'expeditions' };

const byDate = (a, b) => a.date.localeCompare(b.date);
const popular = () => expeditions.filter((e) => e.popular);
const renderers = {
  latest: () => [...expeditions].sort((a, b) => b.added.localeCompare(a.added)).slice(0, 3).map((e) => T.card(e)).join('\n'),
  all: () => [...expeditions].sort(byDate).map((e) => T.card(e, { heading: 'h2' })).join('\n'),
  popular: () => popular().map((e, i, list) => T.slide(e, i, list.length)).join('\n'),
  'popular-dots': () => popular().map((e, i) => `<button class="reel__dot" type="button" data-dot="${i}" aria-label="Show slide ${i + 1}: ${T.esc(e.name)}"${i === 0 ? ' aria-current="true"' : ''}></button>`).join(''),
  events: () => events.map(T.eventRow).join('\n'),
  'detail-hero': () => T.detailHero(expeditions[0]),
  'detail-body': () => T.detailBody(expeditions[0]),
  'detail-related': () => expeditions.slice(1, 4).map((e) => T.card(e)).join('\n'),
  'expedition-options': () => [...expeditions].sort(byDate)
    .map((e) => `<option value="${e.id}" data-price="${e.price}" data-date="${e.date}"${e.seatsLeft <= 0 ? ' disabled' : ''}>${T.esc(e.name)} — ${T.fmtDate(e.date)}${e.seatsLeft <= 0 ? ' (sold out)' : ''}</option>`).join(''),
  'next-dive': () => {
    const next = [...expeditions].filter((e) => e.seatsLeft > 0).sort(byDate)[0];
    return `<a class="next__link" href="expedition.html?id=${next.id}"><span class="next__label">Next descent · ${T.esc(T.catOf(next))}</span><strong class="next__name">${T.esc(next.name)}</strong></a>
      <p class="next__clock" data-countdown="${next.date}T07:30:00+02:00" aria-hidden="true">— d — h — m — s</p>
      <p class="sr-only">Departs ${T.fmtDate(next.date)}.</p>
      <dl class="next__data"><div><dt>Depth</dt><dd>${T.fmtDepth(next.depth)}</dd></div><div><dt>Seats</dt><dd>${next.seatsLeft} / ${next.seats}</dd></div><div><dt>From</dt><dd>${T.fmtPrice(next.price)}</dd></div></dl>`;
  },
  'footer-expeditions': () => [...expeditions].sort(byDate).slice(0, 4)
    .map((e) => `<li><a href="expedition.html?id=${e.id}">${T.esc(e.name)}</a></li>`).join(''),
};

function nautilusHtml() {
  const partial = (name) => fs.readFileSync(path.join(root, 'src/partials', `${name}.html`), 'utf8');
  return {
    name: 'nautilus-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const page = path.basename(ctx.filename, '.html');
        html = html.replace(/<!--\s*@include\s+([\w-]+)\s*-->/g, (_, n) => partial(n));
        html = html.replace(/<!--\s*@render\s+([\w-]+)\s*-->/g, (_, n) => {
          if (!renderers[n]) throw new Error(`Unknown @render: ${n}`);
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
    rollupOptions: { input: Object.fromEntries(pages.map((p) => [p, path.join(root, `${p}.html`)])) },
  },
});
