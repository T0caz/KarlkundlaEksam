// Ekspeditsioonide leht: otsing, filtrid (asukoht, sügavus, kestus) ja sorteerimine.
// Kaardid on HTML-is olemas (renderdatud build'i ajal); JS ainult peidab ja järjestab neid.
// Filtrite olek salvestub URL-i (?region=arktika) — linki saab jagada.
// Muutused animeeritakse View Transitions API-ga (kui brauser toetab).
export function initFilters() {
  const form = document.querySelector('[data-filters]');
  const grid = document.querySelector('[data-results]');
  if (!form || !grid) return;
  const cards = [...grid.querySelectorAll('[data-id]')];
  const count = form.querySelector('[data-count-label]');
  const empty = document.querySelector('[data-empty]');
  const toggle = document.querySelector('[data-filters-toggle]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    form.classList.toggle('is-open', open);
  });

  // Back-endis (moodul 4) filtreerib server: muudatus saadab vormi (GET), JS ainult mugavdab.
  if (form.dataset.mode === 'server') {
    form.addEventListener('change', (e) => { if (e.target.type !== 'search') form.requestSubmit(); });
    form.addEventListener('reset', (e) => { e.preventDefault(); window.location.href = window.location.pathname; });
    return;
  }

  cards.forEach((c) => { c.style.viewTransitionName = `card-${c.dataset.id}`; });

  // URL -> vorm
  const params = new URLSearchParams(window.location.search);
  for (const [key, value] of params) {
    const field = form.elements.namedItem(key);
    if (field) field.value = value;
  }

  const compare = {
    date: (a, b) => a.dataset.date.localeCompare(b.dataset.date),
    'price-asc': (a, b) => a.dataset.price - b.dataset.price,
    'price-desc': (a, b) => b.dataset.price - a.dataset.price,
    'depth-desc': (a, b) => b.dataset.depthM - a.dataset.depthM,
  };

  function apply() {
    const data = new FormData(form);
    const q = String(data.get('q') || '').trim().toLowerCase();
    const region = data.get('region');
    const depth = data.get('depth');
    const duration = data.get('duration');
    const sort = data.get('sort') || 'date';

    let shown = 0;
    for (const c of cards) {
      const ok = (!q || c.dataset.search.includes(q))
        && (!region || c.dataset.region === region)
        && (!depth || c.dataset.depth === depth)
        && (!duration || c.dataset.duration === duration);
      c.hidden = !ok;
      c.classList.add('is-visible');
      if (ok) shown++;
    }
    [...cards].sort(compare[sort] || compare.date).forEach((c) => grid.append(c));

    count.textContent = shown === 1 ? '1 expedition found' : `${shown} expeditions found`;
    empty.hidden = shown > 0;
    grid.hidden = shown === 0;

    // vorm -> URL
    const out = new URLSearchParams();
    for (const [k, v] of data) if (v && !(k === 'sort' && v === 'date')) out.set(k, String(v));
    const qs = out.toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }

  const run = () => {
    if (document.startViewTransition && !reduce) document.startViewTransition(apply);
    else apply();
  };
  form.addEventListener('change', run);
  form.addEventListener('input', (e) => { if (e.target.type === 'search') apply(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); run(); });
  form.addEventListener('reset', () => setTimeout(run));
  document.querySelector('[data-reset]')?.addEventListener('click', () => form.reset());
  apply();
}
