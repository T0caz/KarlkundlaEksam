// Nautilus — shared JavaScript for every page. Page-specific modules load on demand.
import { observeReveal } from './reveal.js';
import { initClock, initCountdown, initCounters, initReticle } from './live.js';

document.documentElement.classList.add('js');

// ---------- header state, depth readout and depth scale while scrolling ----------
const header = document.querySelector('[data-header]');
const readout = document.querySelector('[data-depth-readout]');
const marker = document.querySelector('[data-depth-marker]');
const stops = [[0, 0], [0.2, 200], [0.4, 1000], [0.6, 4000], [0.8, 6000], [1, 11000]];
const depthAt = (p) => {
  for (let i = 1; i < stops.length; i++) {
    const [p1, d1] = stops[i];
    const [p0, d0] = stops[i - 1];
    if (p <= p1) return d0 + ((p - p0) / (p1 - p0)) * (d1 - d0);
  }
  return 11000;
};
const nf = new Intl.NumberFormat('en-GB');
let ticking = false;
function update() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
  header?.classList.toggle('is-scrolled', y > 24);
  if (readout) readout.textContent = nf.format(Math.round(depthAt(p) / 10) * 10);
  marker?.style.setProperty('--p', p.toFixed(4));
  ticking = false;
}
window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
update();

// ---------- mobile / tablet menu ----------
const toggle = document.querySelector('[data-menu-toggle]');
const nav = document.querySelector('[data-nav]');
if (toggle && nav) {
  const label = toggle.querySelector('[data-menu-label]');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open);
    if (label) label.textContent = open ? 'Close menu' : 'Open menu';
    if (open) nav.querySelector('a')?.focus();
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); } });
  matchMedia('(min-width: 1200px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
}

// ---------- reveal, live instruments ----------
observeReveal(document);
initClock();
initCountdown();
initCounters();
initReticle();

// ---------- footer ----------
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
const newsletter = document.querySelector('[data-newsletter]');
newsletter?.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = newsletter.querySelector('input[type="email"]');
  const msg = newsletter.querySelector('[data-newsletter-msg]');
  const ok = input.value.trim() !== '' && input.checkValidity();
  input.setAttribute('aria-invalid', String(!ok));
  msg.classList.toggle('is-error', !ok);
  msg.textContent = ok ? 'Thank you — check your inbox to confirm.' : 'Enter a valid email address.';
  if (ok) newsletter.reset();
});

// ---------- the living ocean: start after the page has loaded (keeps first paint fast) ----------
const canvas = document.querySelector('[data-ocean]');
const startOcean = () => import('./ocean.js').then((m) => m.initOcean(canvas));
if (canvas) {
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
  if (document.readyState === 'complete') idle(startOcean);
  else window.addEventListener('load', () => idle(startOcean), { once: true });
}

// ---------- page modules ----------
const page = document.body.dataset.page;
if (page === 'index') import('./slider.js').then((m) => m.initSlider(document.querySelector('[data-slider]')));
if (page === 'expeditions') import('./filters.js').then((m) => m.initFilters());
if (page === 'expedition') import('./detail.js').then((m) => m.initDetail());
if (page === 'contact' || page === 'register') import('./forms.js').then((m) => m.initForms());

// ---------- PWA: offline support (production build of the static site only) ----------
if (import.meta.env.PROD && document.documentElement.dataset.sw === 'on' && 'serviceWorker' in navigator && window.location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}
