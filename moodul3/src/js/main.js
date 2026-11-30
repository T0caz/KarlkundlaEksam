// Nautilus — ühine JavaScript kõigile lehtedele.
// Lehepõhine kood laaditakse dünaamiliselt (väiksem esmane allalaadimine).
import { observeReveal } from './reveal.js';

document.documentElement.classList.add('js');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Päis, sügavusmõõtur ja parallaks kerimisel ----------
const header = document.querySelector('[data-header]');
const readout = document.querySelector('[data-depth-readout]');
const marker = document.querySelector('[data-depth-marker]');
const parallax = document.querySelector('[data-parallax]');

// kerimise osakaal (0..1) -> sügavus meetrites (ookeani vööndid)
const stops = [[0, 0], [0.2, 200], [0.4, 1000], [0.6, 4000], [0.8, 6000], [1, 11000]];
function depthAt(p) {
  for (let i = 1; i < stops.length; i++) {
    const [p1, d1] = stops[i];
    const [p0, d0] = stops[i - 1];
    if (p <= p1) return d0 + ((p - p0) / (p1 - p0)) * (d1 - d0);
  }
  return 11000;
}
const nf = new Intl.NumberFormat('et-EE');
let ticking = false;
function update() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
  header?.classList.toggle('is-scrolled', y > 24);
  if (readout) readout.textContent = nf.format(Math.round(depthAt(p) / 10) * 10);
  marker?.style.setProperty('--p', p.toFixed(4));
  if (parallax && !reduceMotion && y < window.innerHeight * 1.2) {
    parallax.style.transform = `translate3d(0, ${(y * 0.22).toFixed(1)}px, 0)`;
  }
  ticking = false;
}
window.addEventListener('scroll', () => {
  if (!ticking) { ticking = true; requestAnimationFrame(update); }
}, { passive: true });
update();

// ---------- Mobiilimenüü ----------
const toggle = document.querySelector('[data-menu-toggle]');
const nav = document.querySelector('[data-nav]');
if (toggle && nav) {
  const label = toggle.querySelector('[data-menu-label]');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open);
    if (label) label.textContent = open ? 'Sulge menüü' : 'Ava menüü';
    if (open) nav.querySelector('a')?.focus();
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });
  matchMedia('(min-width: 1200px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
}

// ---------- Ilmumisanimatsioonid ----------
observeReveal(document);

// ---------- Jalus: aasta ja uudiskiri ----------
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
const newsletter = document.querySelector('[data-newsletter]');
newsletter?.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = newsletter.querySelector('input[type="email"]');
  const msg = newsletter.querySelector('[data-newsletter-msg]');
  const ok = input.value.trim() !== '' && input.checkValidity();
  input.setAttribute('aria-invalid', String(!ok));
  msg.classList.toggle('is-error', !ok);
  msg.textContent = ok ? 'Aitäh! Kinnituskiri on teel sinu postkasti.' : 'Sisesta korrektne e-posti aadress.';
  if (ok) newsletter.reset();
});

// ---------- Lehepõhised moodulid ----------
const page = document.body.dataset.page;
if (page === 'index') import('./slider.js').then((m) => m.initSlider(document.querySelector('[data-slider]')));
if (page === 'ekspeditsioonid') import('./filters.js').then((m) => m.initFilters());
if (page === 'ekspeditsioon') import('./detail.js').then((m) => m.initDetail());
if (page === 'kontakt' || page === 'registreeru') import('./forms.js').then((m) => m.initForms());

// ---------- PWA: offline-tugi (ainult toodangu build'is) ----------
if (import.meta.env.PROD && document.documentElement.dataset.sw === 'on' && 'serviceWorker' in navigator && window.location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}
