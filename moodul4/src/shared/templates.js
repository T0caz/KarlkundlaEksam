// HTML-mallid (puhtad funktsioonid, mis tagastavad stringi).
// Kasutavad: vite.config.js (build'i ajal), brauser (detailleht) ja moodul 4 server.
import { regions, depthCategory, durationCategory } from './data.js';

export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const nf = new Intl.NumberFormat('et-EE');
export const fmtPrice = (n) => `${nf.format(n)} €`;
export const fmtDepth = (m) => `${nf.format(m)} m`;
export const fmtDays = (d) => `${d} ${d === 1 ? 'päev' : 'päeva'}`;
export const fmtDate = (iso) =>
  new Intl.DateTimeFormat('et-EE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
export const fmtDateShort = (iso) =>
  new Intl.DateTimeFormat('et-EE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));

export const icon = (name, cls = '') => `<svg class="icon${cls ? ` ${cls}` : ''}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;

// Vaikimisi lingid staatilise lehe jaoks; server (moodul 4) annab omad
const defaultUrls = {
  detail: (id) => `ekspeditsioon.html?id=${encodeURIComponent(id)}`,
  register: (id) => `registreeru.html?id=${encodeURIComponent(id)}`,
  contact: () => 'kontakt.html?teema=ekspeditsioon',
  list: () => 'ekspeditsioonid.html',
  home: () => 'index.html',
};

const WIDTHS = {
  hero: [640, 1024, 1600, 2400],
  sonar: [480, 800, 1600],
  meduus: [400, 800],
  default: [480, 800, 1200, 1600],
};
const widthsFor = (name) =>
  name.startsWith('hero') ? WIDTHS.hero : name.startsWith('sonar') ? WIDTHS.sonar : name.startsWith('meduus') ? WIDTHS.meduus : WIDTHS.default;

// <picture> AVIF + WebP srcset'iga. Pildid asuvad public/img kaustas.
export function picture(name, { alt = '', sizes = '100vw', eager = false, priority = false, width = 1600, height = 1000, cls = '', base = '/', widths } = {}) {
  const ws = widths || widthsFor(name);
  const set = (ext) => ws.map((w) => `${base}img/${name}-${w}.${ext} ${w}w`).join(', ');
  const fallback = ws[Math.min(1, ws.length - 1)];
  return `<picture${cls ? ` class="${cls}"` : ''}>` +
    `<source type="image/avif" srcset="${set('avif')}" sizes="${sizes}">` +
    `<source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">` +
    `<img src="${base}img/${name}-${fallback}.webp" alt="${esc(alt)}" width="${width}" height="${height}"` +
    `${eager ? '' : ' loading="lazy"'} decoding="async"${priority ? ' fetchpriority="high"' : ''}></picture>`;
}

export function seatsInfo(e) {
  if (e.seatsLeft <= 0) return { cls: 'sold', text: 'Välja müüdud' };
  if (e.seatsLeft === 1) return { cls: 'few', text: 'Viimane koht' };
  if (e.seatsLeft <= 2) return { cls: 'few', text: `Viimased ${e.seatsLeft} kohta` };
  return { cls: 'free', text: `${e.seatsLeft} kohta vaba` };
}

const altFor = (e, i) =>
  i === 2 ? `Sonarikaart: ${e.name} ülaltvaates, vraki 3D-skaneering merepõhjas`
    : i === 1 ? `Illustratsioon: ${e.name} lähivaates merepõhjas`
      : `Illustratsioon: ${e.name} merepõhjas, allveelaev valgustab vrakki`;

// ---------- ekspeditsiooni kaart ----------
export function card(e, { base = '/', urls = defaultUrls, heading = 'h3', reveal = true } = {}) {
  const s = seatsInfo(e);
  const search = `${e.name} ${e.place} ${regions[e.region]}`.toLowerCase();
  return `<article class="card"${reveal ? ' data-reveal' : ''} data-id="${esc(e.id)}" data-region="${esc(e.region)}" data-depth="${depthCategory(e.depth)}" data-duration="${durationCategory(e.days)}" data-price="${e.price}" data-date="${esc(e.date)}" data-depth-m="${e.depth}" data-search="${esc(search)}">
  <div class="card__media">
    ${picture(e.images[0], { alt: altFor(e, 0), sizes: '(min-width: 1200px) 440px, (min-width: 768px) 46vw, 92vw', base })}
    <span class="card__depth">${icon('depth')}${fmtDepth(e.depth)}</span>
    <span class="card__seats card__seats--${s.cls}">${s.text}</span>
  </div>
  <div class="card__body">
    <p class="card__place">${icon('pin')}${esc(regions[e.region])} · ${esc(e.place)}</p>
    <${heading} class="card__title"><a href="${urls.detail(e.id)}">${esc(e.name)}</a></${heading}>
    <p class="card__text">${esc(e.tagline)}</p>
    <ul class="card__meta">
      <li>${icon('clock')}${fmtDays(e.days)}</li>
      <li>${icon('calendar')}<time datetime="${esc(e.date)}">${fmtDate(e.date)}</time></li>
    </ul>
    <div class="card__foot">
      <p class="card__price"><span>Hind</span>${fmtPrice(e.price)}</p>
      <span class="card__more" aria-hidden="true">Vaata${icon('arrow-right')}</span>
    </div>
  </div>
</article>`;
}

// ---------- avalehe slaider ----------
export function slide(e, i, n, { base = '/', urls = defaultUrls } = {}) {
  return `<article class="slide" aria-roledescription="slaid" aria-label="${i + 1} / ${n}: ${esc(e.name)}" data-slide>
  <div class="slide__media">${picture(e.images[i % 2 === 0 ? 0 : 1], { alt: '', sizes: '(min-width: 1200px) 1100px, 92vw', base })}</div>
  <div class="slide__content">
    <p class="eyebrow">${esc(regions[e.region])} · ${esc(e.place)}</p>
    <h3 class="slide__title">${esc(e.name)}</h3>
    <p class="slide__text">${esc(e.tagline)}</p>
    <ul class="pills">
      <li>${icon('depth')}${fmtDepth(e.depth)}</li>
      <li>${icon('clock')}${fmtDays(e.days)}</li>
      <li>${icon('star')}${e.rating.toFixed(1).replace('.', ',')} (${e.reviews})</li>
    </ul>
    <div class="slide__foot">
      <p class="slide__price"><span>Hind</span>${fmtPrice(e.price)}</p>
      <a class="btn btn--primary" href="${urls.detail(e.id)}">Vaata lähemalt<span class="sr-only">: ${esc(e.name)}</span>${icon('arrow-right')}</a>
    </div>
  </div>
</article>`;
}

// ---------- ajakava tabeli rida ----------
export function eventRow(ev) {
  const title = ev.href ? `<a href="${esc(ev.href)}">${esc(ev.title)}</a>` : esc(ev.title);
  return `<tr>
  <td data-label="Kuupäev"><time datetime="${esc(ev.date)}">${fmtDateShort(ev.date)}</time></td>
  <th scope="row" data-label="Sündmus">${title}</th>
  <td data-label="Asukoht">${esc(ev.place)}</td>
  <td data-label="Staatus"><span class="badge badge--${esc(ev.status)}">${esc(ev.statusLabel)}</span></td>
</tr>`;
}

// ---------- detailleht ----------
const captions = ['Illustratsioon', 'Lähivaade', 'MBES-sonari skaneering'];

export function detailHero(e, { base = '/', urls = defaultUrls } = {}) {
  const s = seatsInfo(e);
  const n = e.images.length;
  const slides = e.images.map((img, i) => `<figure class="gallery__slide${i === 0 ? ' is-active' : ''}"${i ? ' hidden' : ''} aria-roledescription="slaid" aria-label="${i + 1} / ${n}" data-slide>
        ${picture(img, { alt: altFor(e, i), sizes: '(min-width: 1200px) 840px, 94vw', eager: i === 0, priority: i === 0, base })}
        <figcaption>${captions[i] || ''} · AI-illustratsioon</figcaption>
      </figure>`).join('');
  const thumbs = e.images.map((img, i) => `<button class="gallery__thumb" type="button" data-thumb="${i}" aria-label="Näita pilti ${i + 1}: ${captions[i] || ''}" aria-pressed="${i === 0}">
        ${picture(img, { alt: '', sizes: '160px', widths: [480], base })}
      </button>`).join('');
  const booked = e.seats - e.seatsLeft;
  return `<section class="detail-hero" aria-labelledby="detail-title">
  <div class="container">
    <nav class="breadcrumb" aria-label="Leivapuru">
      <ol><li><a href="${urls.home()}">Avaleht</a></li><li><a href="${urls.list()}">Ekspeditsioonid</a></li><li><span aria-current="page">${esc(e.name)}</span></li></ol>
    </nav>
    <div class="detail-grid">
      <div class="gallery" data-gallery aria-roledescription="karussell" aria-label="${esc(e.name)} — pildigalerii">
        <div class="gallery__viewport">
          ${slides}
          <button class="gallery__nav gallery__nav--prev" type="button" data-prev aria-label="Eelmine pilt">${icon('arrow-left')}</button>
          <button class="gallery__nav gallery__nav--next" type="button" data-next aria-label="Järgmine pilt">${icon('arrow-right')}</button>
          <p class="gallery__counter"><span data-current>1</span> / ${n}</p>
          <button class="gallery__expand" type="button" data-expand aria-label="Ava pilt täisekraanil">${icon('expand')}</button>
        </div>
        <div class="gallery__thumbs" role="group" aria-label="Pisipildid">
          ${thumbs}
        </div>
      </div>
      <aside class="detail-card">
        <p class="eyebrow">${esc(regions[e.region])} · ${esc(e.place)}</p>
        <h1 id="detail-title" class="detail-card__title">${esc(e.name)}</h1>
        <p class="detail-card__lead">${esc(e.tagline)}</p>
        <p class="rating">${icon('star')}<strong>${e.rating.toFixed(1).replace('.', ',')}</strong><span>(${e.reviews} hinnangut)</span></p>
        <dl class="specs">
          <div><dt>${icon('pin')}Asukoht</dt><dd>${esc(e.place)}<small>${esc(e.coords)}</small></dd></div>
          <div><dt>${icon('depth')}Sügavus</dt><dd>${fmtDepth(e.depth)}</dd></div>
          <div><dt>${icon('clock')}Kestus</dt><dd>${fmtDays(e.days)}</dd></div>
          <div><dt>${icon('calendar')}Kuupäev</dt><dd><time datetime="${esc(e.date)}">${fmtDate(e.date)}</time></dd></div>
          <div><dt>${icon('temp')}Vee temperatuur</dt><dd>${esc(e.temperature)}</dd></div>
          <div><dt>${icon('users')}Kohad</dt><dd>${e.seatsLeft} / ${e.seats} vaba</dd></div>
        </dl>
        <label class="seats-label" for="seats-progress">Broneeritud ${booked} kohta ${e.seats}-st <span class="badge badge--${s.cls}">${s.text}</span></label>
        <progress id="seats-progress" class="seats" max="${e.seats}" value="${booked}">${booked} / ${e.seats}</progress>
        <div class="detail-card__price"><span>Hind inimese kohta</span><strong>${fmtPrice(e.price)}</strong></div>
        <div class="detail-card__actions">
          ${e.seatsLeft > 0
    ? `<a class="btn btn--primary btn--block" href="${urls.register(e.id)}">Registreeru ekspeditsioonile${icon('arrow-right')}</a>`
    : `<p class="sold-note">${icon('info')}Kõik kohad on broneeritud. Jäta kontakt ja anname teada, kui koht vabaneb.</p>`}
          <a class="btn btn--ghost btn--block" href="${urls.contact()}">Küsi lisainfot</a>
        </div>
      </aside>
    </div>
  </div>
</section>`;
}

export function detailBody(e) {
  return `<section class="section detail-body" aria-labelledby="about-title">
  <div class="container detail-body__grid">
    <div class="prose" data-reveal>
      <h2 id="about-title">Ekspeditsioonist</h2>
      ${e.description.map((p) => `<p>${esc(p)}</p>`).join('\n      ')}
      <h2>Päevakava</h2>
      <ol class="timeline">${e.program.map(([t, txt]) => `<li><span class="timeline__time">${esc(t)}</span><span>${esc(txt)}</span></li>`).join('')}</ol>
      <h2>Hinna sees</h2>
      <ul class="checklist">${e.included.map((i) => `<li>${icon('check')}${esc(i)}</li>`).join('')}</ul>
    </div>
    <aside class="facts" aria-labelledby="facts-title" data-reveal>
      <h2 id="facts-title" class="facts__title">${icon('ship')}Vraki andmed</h2>
      <dl>
        <div><dt>Laeva tüüp</dt><dd>${esc(e.wreck.type)}</dd></div>
        <div><dt>Uppus</dt><dd>${esc(e.wreck.sank)}</dd></div>
        <div><dt>Pikkus</dt><dd>${esc(e.wreck.length)}</dd></div>
        <div><dt>Leiti</dt><dd>${esc(e.wreck.found)}</dd></div>
        <div><dt>Nähtavus</dt><dd>${esc(e.visibility)}</dd></div>
        <div><dt>Koordinaadid</dt><dd class="mono">${esc(e.coords)}</dd></div>
      </dl>
      <div class="facts__note">${icon('shield')}<p>Me ei too vrakkidelt pinnale ühtegi eset. Kõik külastatavad vrakid on kaitstud veealused mälestised.</p></div>
    </aside>
  </div>
</section>`;
}
