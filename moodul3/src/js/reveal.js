// Elemendid [data-reveal] ilmuvad sujuvalt, kui need kerimisel vaatevälja jõuavad.
let io;
export function observeReveal(root = document) {
  const items = [...root.querySelectorAll('[data-reveal]:not(.is-visible)')];
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  io ??= new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
  items.forEach((el, i) => {
    // kaardiruudustikus väike järjestikune viivitus
    if (el.classList.contains('card')) el.style.transitionDelay = `${(i % 3) * 90}ms`;
    io.observe(el);
  });
}
