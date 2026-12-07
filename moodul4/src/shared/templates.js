// HTML templates (pure functions that return strings).
// Used by vite.config.js at build time, by the browser (detail page) and by the module 4 server.
import { regions, depthCategory, durationCategory } from './data.js';

export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const nf = new Intl.NumberFormat('en-GB');
export const fmtPrice = (n) => `€${nf.format(n)}`;
export const fmtDepth = (m) => `${nf.format(m)} m`;
export const fmtDays = (d) => `${d} ${d === 1 ? 'day' : 'days'}`;
export const fmtDate = (iso) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
export const fmtDateShort = (iso) => new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
export const catOf = (e) => e.cat || `NX-${String(e.depth).padStart(4, '0')}`;
// depth on a log scale 0–100 (so 62 m and 6,100 m both read on the same gauge)
export const depthScale = (m) => Math.round((Math.log10(Math.max(10, m)) - 1) / (Math.log10(11000) - 1) * 100);

export const icon = (name, cls = '') => `<svg class="icon${cls ? ` ${cls}` : ''}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;

const defaultUrls = {
  detail: (id) => `expedition.html?id=${encodeURIComponent(id)}`,
  register: (id) => `register.html?id=${encodeURIComponent(id)}`,
  contact: () => 'contact.html?topic=expedition',
  list: () => 'expeditions.html',
  home: () => 'index.html',
};

const WIDTHS = { hero: [640, 1024, 1600, 2400], medu: [400, 800], field: [960, 1920], scan: [480, 800, 1200, 1600] };
const widthsFor = (n) => (n.startsWith('hero') ? WIDTHS.hero : n.startsWith('medu') ? WIDTHS.medu : n.startsWith('dot-field') ? WIDTHS.field : WIDTHS.scan);

// <picture> with AVIF + WebP srcset. Files live in public/img (uploads: /img/u/…).
export function picture(name, { alt = '', sizes = '100vw', eager = false, priority = false, width = 1600, height = 1000, cls = '', imgCls = '', base = '/', widths } = {}) {
  const ws = widths || widthsFor(name);
  const set = (ext) => ws.map((w) => `${base}img/${name}-${w}.${ext} ${w}w`).join(', ');
  const fallback = ws[Math.min(1, ws.length - 1)];
  return `<picture${cls ? ` class="${cls}"` : ''}>` +
    `<source type="image/avif" srcset="${set('avif')}" sizes="${sizes}">` +
    `<source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">` +
    `<img${imgCls ? ` class="${imgCls}"` : ''} src="${base}img/${name}-${fallback}.webp" alt="${esc(alt)}" width="${width}" height="${height}"` +
    `${eager ? '' : ' loading="lazy"'} decoding="async"${priority ? ' fetchpriority="high"' : ''}></picture>`;
}

export function seatsInfo(e) {
  if (e.seatsLeft <= 0) return { cls: 'sold', text: 'Sold out' };
  if (e.seatsLeft === 1) return { cls: 'few', text: 'Last seat' };
  if (e.seatsLeft <= 2) return { cls: 'few', text: `${e.seatsLeft} seats left` };
  return { cls: 'free', text: `${e.seatsLeft} seats open` };
}

const altFor = (e, i) =>
  i === 2 ? `Multibeam sonar map of ${e.name}: the wreck seen from above as a relief on the seabed`
    : i === 1 ? `Close-up point-cloud scan of ${e.name}`
      : `Point-cloud scan of ${e.name} lying on the seabed at ${fmtDepth(e.depth)}`;

// ---------- expedition log card ----------
export function card(e, { base = '/', urls = defaultUrls, heading = 'h3', reveal = true } = {}) {
  const s = seatsInfo(e);
  const search = `${e.name} ${e.place} ${regions[e.region]} ${catOf(e)}`.toLowerCase();
  return `<article class="entry"${reveal ? ' data-reveal' : ''} data-id="${esc(e.id)}" data-region="${esc(e.region)}" data-depth="${depthCategory(e.depth)}" data-duration="${durationCategory(e.days)}" data-price="${e.price}" data-date="${esc(e.date)}" data-depth-m="${e.depth}" data-search="${esc(search)}">
  <div class="entry__media">
    ${picture(e.images[0], { alt: altFor(e, 0), sizes: '(min-width: 1200px) 30vw, (min-width: 768px) 46vw, 92vw', base })}
    <span class="entry__cat">${esc(catOf(e))}</span>
  </div>
  <div class="entry__body">
    <p class="entry__place">${esc(regions[e.region])} — ${esc(e.place)}</p>
    <${heading} class="entry__title"><a href="${urls.detail(e.id)}">${esc(e.name)}</a></${heading}>
    <p class="entry__text">${esc(e.tagline)}</p>
    <dl class="entry__data">
      <div><dt>Depth</dt><dd>${fmtDepth(e.depth)}</dd></div>
      <div><dt>Duration</dt><dd>${fmtDays(e.days)}</dd></div>
      <div><dt>Date</dt><dd><time datetime="${esc(e.date)}">${fmtDateShort(e.date)}</time></dd></div>
      <div><dt>From</dt><dd>${fmtPrice(e.price)}</dd></div>
    </dl>
    <meter class="gauge" min="0" max="100" value="${depthScale(e.depth)}" aria-label="Depth ${fmtDepth(e.depth)} on a 0–11,000 m scale">${fmtDepth(e.depth)}</meter>
    <div class="entry__foot"><span class="tag tag--${s.cls}">${s.text}</span><span class="entry__go" aria-hidden="true">Open log ${icon('arrow-right')}</span></div>
  </div>
</article>`;
}

// ---------- home page reel ----------
export function slide(e, i, n, { base = '/', urls = defaultUrls } = {}) {
  const num = (k) => String(k).padStart(2, '0');
  return `<article class="frame" aria-roledescription="slide" aria-label="${i + 1} of ${n}: ${esc(e.name)}" data-slide>
  <div class="frame__media">${picture(e.images[i % 2 === 0 ? 0 : 1], { alt: '', sizes: '(min-width: 1200px) 62vw, 90vw', base })}</div>
  <div class="frame__info">
    <p class="frame__num">${num(i + 1)} / ${num(n)} · ${esc(catOf(e))}</p>
    <h3 class="frame__title">${esc(e.name)}</h3>
    <p class="frame__text">${esc(e.tagline)}</p>
    <ul class="facts">
      <li><span>Depth</span>${fmtDepth(e.depth)}</li>
      <li><span>Duration</span>${fmtDays(e.days)}</li>
      <li><span>Rating</span>${e.rating.toFixed(1)} / 5 (${e.reviews})</li>
    </ul>
    <div class="frame__foot">
      <p class="frame__price"><span>From</span>${fmtPrice(e.price)}</p>
      <a class="btn btn--plum" href="${urls.detail(e.id)}">View expedition<span class="sr-only">: ${esc(e.name)}</span>${icon('arrow-right')}</a>
    </div>
  </div>
</article>`;
}

// ---------- station log row ----------
export function eventRow(ev) {
  const title = ev.href ? `<a href="${esc(ev.href)}">${esc(ev.title)}</a>` : esc(ev.title);
  return `<tr>
  <td data-label="Date"><time datetime="${esc(ev.date)}">${fmtDateShort(ev.date)}</time></td>
  <th scope="row" data-label="Entry">${title}</th>
  <td data-label="Location">${esc(ev.place)}</td>
  <td data-label="Status"><span class="tag tag--${esc(ev.status)}">${esc(ev.statusLabel)}</span></td>
</tr>`;
}

// ---------- detail page ----------
const captions = ['Point-cloud scan', 'Close-up scan', 'Multibeam sonar'];

export function detailHero(e, { base = '/', urls = defaultUrls } = {}) {
  const s = seatsInfo(e);
  const n = e.images.length;
  const booked = e.seats - e.seatsLeft;
  const slides = e.images.map((img, i) => `<figure class="gallery__slide${i === 0 ? ' is-active' : ''}"${i ? ' hidden' : ''} aria-roledescription="slide" aria-label="${i + 1} of ${n}" data-slide>
        ${picture(img, { alt: altFor(e, i), sizes: '(min-width: 1200px) 60vw, 94vw', eager: i === 0, priority: i === 0, base })}
        <figcaption>${captions[i] || 'Image'}</figcaption>
      </figure>`).join('');
  const thumbs = e.images.map((img, i) => `<button class="gallery__thumb" type="button" data-thumb="${i}" aria-label="Show image ${i + 1}: ${captions[i] || 'image'}" aria-pressed="${i === 0}">
        ${picture(img, { alt: '', sizes: '200px', widths: [480], base })}
      </button>`).join('');
  return `<section class="dossier" aria-labelledby="detail-title">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb">
      <ol><li><a href="${urls.home()}">Station</a></li><li><a href="${urls.list()}">Expeditions</a></li><li><span aria-current="page">${esc(e.name)}</span></li></ol>
    </nav>
    <header class="dossier__head">
      <p class="kicker"><span>${esc(catOf(e))}</span><span>${esc(regions[e.region])} — ${esc(e.place)}</span><span>${esc(e.coords)}</span></p>
      <h1 id="detail-title" class="dossier__title">${esc(e.name)}</h1>
      <p class="dossier__lead">${esc(e.tagline)}</p>
    </header>
    <div class="dossier__grid">
      <div class="gallery" data-gallery aria-roledescription="carousel" aria-label="${esc(e.name)} — image gallery">
        <div class="gallery__viewport">
          ${slides}
          <button class="gallery__nav gallery__nav--prev" type="button" data-prev aria-label="Previous image">${icon('arrow-left')}</button>
          <button class="gallery__nav gallery__nav--next" type="button" data-next aria-label="Next image">${icon('arrow-right')}</button>
          <p class="gallery__counter"><span data-current>1</span> / ${n}</p>
          <button class="gallery__expand" type="button" data-expand aria-label="Open image full screen">${icon('expand')}</button>
        </div>
        <div class="gallery__thumbs" role="group" aria-label="Thumbnails">
          ${thumbs}
        </div>
      </div>
      <aside class="sheet" aria-labelledby="sheet-title">
        <h2 class="sheet__title" id="sheet-title">Dive sheet</h2>
        <dl class="sheet__rows">
          <div><dt>Depth</dt><dd>${fmtDepth(e.depth)}</dd></div>
          <div><dt>Duration</dt><dd>${fmtDays(e.days)}</dd></div>
          <div><dt>Departure</dt><dd><time datetime="${esc(e.date)}">${fmtDate(e.date)}</time></dd></div>
          <div><dt>Location</dt><dd>${esc(e.place)}<small>${esc(e.coords)}</small></dd></div>
          <div><dt>Water</dt><dd>${esc(e.temperature)}</dd></div>
          <div><dt>Visibility</dt><dd>${esc(e.visibility)}</dd></div>
          <div><dt>Rating</dt><dd>${e.rating.toFixed(1)} / 5 <small>${e.reviews} reviews</small></dd></div>
        </dl>
        <meter class="gauge gauge--lg" min="0" max="100" value="${depthScale(e.depth)}" aria-label="Depth ${fmtDepth(e.depth)} on a 0–11,000 m scale">${fmtDepth(e.depth)}</meter>
        <label class="sheet__seats" for="seats-progress"><span>${booked} of ${e.seats} seats booked</span><span class="tag tag--${s.cls}">${s.text}</span></label>
        <progress id="seats-progress" class="seats" max="${e.seats}" value="${booked}">${booked} / ${e.seats}</progress>
        <p class="sheet__price"><span>Per person</span><strong>${fmtPrice(e.price)}</strong></p>
        <div class="sheet__actions">
          ${e.seatsLeft > 0
    ? `<a class="btn btn--plum btn--block" href="${urls.register(e.id)}">Book this dive${icon('arrow-right')}</a>`
    : `<p class="sold-note">All seats are taken. Leave your details and we'll tell you if one opens up.</p>`}
          <a class="btn btn--line btn--block" href="${urls.contact()}">Ask the crew</a>
        </div>
      </aside>
    </div>
  </div>
</section>`;
}

export function detailBody(e) {
  return `<section class="section dossier-body" aria-labelledby="about-title">
  <div class="wrap dossier-body__grid">
    <div class="prose" data-reveal>
      <h2 id="about-title">About the dive</h2>
      ${e.description.map((p) => `<p>${esc(p)}</p>`).join('\n      ')}
      <h2>Dive plan</h2>
      <ol class="plan">${e.program.map(([t, txt]) => `<li><span class="plan__time">${esc(t)}</span><span>${esc(txt)}</span></li>`).join('')}</ol>
      <h2>Included</h2>
      <ul class="ticks">${e.included.map((i) => `<li>${icon('check')}${esc(i)}</li>`).join('')}</ul>
    </div>
    <aside class="record" aria-labelledby="record-title" data-reveal>
      <h2 id="record-title" class="record__title">Wreck record</h2>
      <dl>
        <div><dt>Vessel</dt><dd>${esc(e.wreck.type)}</dd></div>
        <div><dt>Lost</dt><dd>${esc(e.wreck.sank)}</dd></div>
        <div><dt>Length</dt><dd>${esc(e.wreck.length)}</dd></div>
        <div><dt>Found</dt><dd>${esc(e.wreck.found)}</dd></div>
        <div><dt>Catalogue</dt><dd>${esc(catOf(e))}</dd></div>
        <div><dt>Position</dt><dd>${esc(e.coords)}</dd></div>
      </dl>
      <p class="record__note">${icon('shield')}Nothing is ever brought to the surface. Every wreck we visit stays a protected underwater monument.</p>
    </aside>
  </div>
</section>`;
}
