// Kustutamise kinnitus (inline JS on CSP-ga keelatud, seepärast eraldi fail)
document.querySelectorAll('form[data-confirm]').forEach((form) => {
  form.addEventListener('submit', (e) => {
    if (!window.confirm(form.dataset.confirm)) e.preventDefault();
  });
});
