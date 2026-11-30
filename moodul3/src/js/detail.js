// Detailleht: sisu valitakse ?id= parameetri järgi, galerii-karussell ja täisekraanvaade.
import { expeditions } from './data.js';
import { detailHero, detailBody, card } from './templates.js';
import { observeReveal } from './reveal.js';

export function initDetail() {
  const main = document.querySelector('[data-detail]');
  if (!main) return;
  const id = new URLSearchParams(window.location.search).get('id');
  const exp = expeditions.find((e) => e.id === id);
  const base = import.meta.env.BASE_URL;

  // Vaikimisi (build'i ajal) on lehel esimene ekspeditsioon; vajadusel vahetame sisu.
  if (exp && exp.id !== expeditions[0].id) {
    main.querySelector('.detail-hero').outerHTML = detailHero(exp, { base });
    main.querySelector('.detail-body').outerHTML = detailBody(exp);
    const related = expeditions
      .filter((e) => e.id !== exp.id)
      .sort((a, b) => Math.abs(a.depth - exp.depth) - Math.abs(b.depth - exp.depth))
      .slice(0, 3);
    main.querySelector('[data-related]').innerHTML = related.map((e) => card(e, { base })).join('');
    document.title = `${exp.name} — Nautiluse ekspeditsioon`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', exp.tagline);
    observeReveal(main);
  }
  initGallery(main.querySelector('[data-gallery]'));
}

function initGallery(gallery) {
  if (!gallery) return;
  const slides = [...gallery.querySelectorAll('[data-slide]')];
  const thumbs = [...gallery.querySelectorAll('[data-thumb]')];
  const current = gallery.querySelector('[data-current]');
  let index = 0;

  const show = (i) => {
    index = (i + slides.length) % slides.length;
    slides.forEach((s, k) => {
      s.hidden = k !== index;
      s.classList.toggle('is-active', k === index);
      // laisalt laaditud pilt laaditakse kohe, kui slaid nähtavaks muutub
      if (k === index) s.querySelector('img')?.setAttribute('loading', 'eager');
    });
    thumbs.forEach((t, k) => t.setAttribute('aria-pressed', String(k === index)));
    if (current) current.textContent = String(index + 1);
  };

  gallery.querySelector('[data-prev]')?.addEventListener('click', () => show(index - 1));
  gallery.querySelector('[data-next]')?.addEventListener('click', () => show(index + 1));
  thumbs.forEach((t) => t.addEventListener('click', () => show(Number(t.dataset.thumb))));
  gallery.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select')) return;
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'ArrowLeft') show(index - 1);
  });

  // pühkimine puuteekraanil
  const viewport = gallery.querySelector('.gallery__viewport');
  let startX = null;
  viewport.addEventListener('pointerdown', (e) => { startX = e.clientX; });
  viewport.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    startX = null;
  });

  // täisekraanvaade <dialog> elemendiga (fookus ja Esc on brauseri poolt hallatud)
  const dialog = document.querySelector('[data-lightbox]');
  const body = dialog?.querySelector('[data-lightbox-body]');
  gallery.querySelector('[data-expand]')?.addEventListener('click', () => {
    if (!dialog) return;
    const pic = slides[index].querySelector('picture').cloneNode(true);
    pic.querySelectorAll('source').forEach((s) => s.setAttribute('sizes', '96vw'));
    pic.querySelector('img').setAttribute('loading', 'eager');
    body.replaceChildren(pic);
    dialog.showModal();
  });
  dialog?.querySelector('[data-lightbox-close]')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}
