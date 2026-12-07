// Live instrument details: station clock, countdown to the next descent, counters, sonar reticle.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nf = new Intl.NumberFormat('en-GB');

export function initClock() {
  const els = document.querySelectorAll('[data-clock]');
  if (!els.length) return;
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Tallinn', hour: '2-digit', minute: '2-digit' });
  const tick = () => els.forEach((el) => { el.textContent = fmt.format(new Date()); });
  tick();
  setInterval(tick, 20000);
}

export function initCountdown() {
  document.querySelectorAll('[data-countdown]').forEach((el) => {
    const target = new Date(el.dataset.countdown).getTime();
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
      const d = Math.floor(s / 86400); s -= d * 86400;
      const h = Math.floor(s / 3600); s -= h * 3600;
      const m = Math.floor(s / 60); s -= m * 60;
      el.textContent = `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`;
    };
    tick();
    setInterval(tick, 1000);
  });
}

export function initCounters() {
  const items = [...document.querySelectorAll('[data-count]')];
  if (!items.length || reduce || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      const el = entry.target;
      const end = Number(el.dataset.count);
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 1600);
        el.textContent = nf.format(Math.round(end * (1 - (1 - k) ** 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  items.forEach((el) => io.observe(el));
}

export function initReticle() {
  const el = document.querySelector('[data-reticle]');
  if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const label = el.querySelector('[data-reticle-label]');
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
  const move = () => {
    x += (tx - x) * (reduce ? 1 : 0.35); y += (ty - y) * (reduce ? 1 : 0.35);
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(move) : 0;
  };
  window.addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    el.classList.add('is-on');
    el.classList.toggle('is-link', !!e.target.closest('a, button, input, select, textarea, label, summary'));
    if (!raf) raf = requestAnimationFrame(move);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => el.classList.remove('is-on'));
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button, input, select, textarea, label, summary')) return;
    el.classList.add('is-ping');
    if (label) label.textContent = `Ping · ${Math.round((e.clientY / window.innerHeight) * 100 + window.scrollY / 10)} m`;
    setTimeout(() => el.classList.remove('is-ping'), 900);
  });
}
