// Avalehe karussell: CSS scroll-snap + nupud, täpid, klaviatuur ja automaatne vahetus.
// Ligipääsetavus: pausinupp (WCAG 2.2.2), automaatne vahetus peatub hiire/fookuse ajal
// ega käivitu üldse, kui kasutaja eelistab vähendatud liikumist.
export function initSlider(root) {
  if (!root) return;
  const section = root.closest('section');
  const track = root.querySelector('[data-slider-track]');
  const slides = [...root.querySelectorAll('[data-slide]')];
  const dots = [...root.querySelectorAll('[data-dot]')];
  const prev = section.querySelector('[data-slider-prev]');
  const next = section.querySelector('[data-slider-next]');
  const pauseBtn = section.querySelector('[data-slider-pause]');
  if (!track || slides.length < 2) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let userPaused = reduce;
  let hovering = false;
  let timer;

  const padLeft = () => parseFloat(getComputedStyle(track).paddingLeft) || 0;
  const go = (i) => {
    index = (i + slides.length) % slides.length;
    track.scrollTo({ left: slides[index].offsetLeft - padLeft(), behavior: reduce ? 'auto' : 'smooth' });
    setActive(index);
  };
  const setActive = (i) => {
    dots.forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
  };

  // aktiivne slaid kerimise põhjal (ka sõrmega pühkides)
  let scrollTimer;
  track.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      const x = track.scrollLeft + padLeft();
      let best = 0;
      slides.forEach((s, k) => { if (Math.abs(s.offsetLeft - x) < Math.abs(slides[best].offsetLeft - x)) best = k; });
      index = best;
      setActive(best);
    }, 90);
  }, { passive: true });

  prev?.addEventListener('click', () => { go(index - 1); restart(); });
  next?.addEventListener('click', () => { go(index + 1); restart(); });
  dots.forEach((d) => d.addEventListener('click', () => { go(Number(d.dataset.dot)); restart(); }));
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); restart(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); restart(); }
  });

  // automaatne vahetus
  const tick = () => {
    if (!userPaused && !hovering && document.visibilityState === 'visible') go(index + 1);
  };
  function restart() {
    clearInterval(timer);
    if (!userPaused) timer = setInterval(tick, 6500);
  }
  const updatePauseBtn = () => {
    pauseBtn?.classList.toggle('is-paused', userPaused);
    pauseBtn?.setAttribute('aria-label', userPaused ? 'Käivita automaatne vahetus' : 'Peata automaatne vahetus');
  };
  pauseBtn?.addEventListener('click', () => { userPaused = !userPaused; updatePauseBtn(); restart(); });
  root.addEventListener('pointerenter', () => { hovering = true; });
  root.addEventListener('pointerleave', () => { hovering = false; });
  root.addEventListener('focusin', () => { hovering = true; });
  root.addEventListener('focusout', () => { hovering = false; });

  updatePauseBtn();
  restart();
}
