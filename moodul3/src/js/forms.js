// Vormide valideerimine (kontakt + registreerimine) ja registreerimise kokkuvõte.
// Kliendipoolne kontroll on ainult mugavuseks — päris kontroll toimub serveris (moodul 4).
// Kui vormil on data-submit="native", saadetakse see pärast kontrolli serverisse.

const nf = new Intl.NumberFormat('et-EE');
const eur = (n) => `${nf.format(n)} €`;

function messageFor(el) {
  const v = el.validity;
  if (v.valid) return '';
  if (v.valueMissing) {
    if (el.type === 'checkbox') return 'Palun kinnita, et oled tingimustega nõus.';
    if (el.tagName === 'SELECT') return 'Palun tee valik.';
    return 'See väli on kohustuslik.';
  }
  if (v.typeMismatch && el.type === 'email') return 'Sisesta korrektne e-posti aadress (nt nimi@domeen.ee).';
  if (v.patternMismatch && el.type === 'tel') return 'Sisesta telefoninumber ainult numbritega (nt +372 5555 5555).';
  if (v.tooShort) return `Sisesta vähemalt ${el.minLength} tähemärki (praegu ${el.value.length}).`;
  if (v.tooLong) return `Maksimaalselt ${el.maxLength} tähemärki.`;
  if (v.rangeUnderflow || v.rangeOverflow || v.badInput) return `Sisesta arv vahemikus ${el.min}–${el.max}.`;
  return 'Kontrolli selle välja väärtust.';
}

function validateField(el) {
  const err = document.getElementById(`${el.id}-err`);
  if (el.disabled || el.closest('[hidden]')) {
    el.removeAttribute('aria-invalid');
    if (err) err.textContent = '';
    return true;
  }
  if (el.value && typeof el.value === 'string' && el.type !== 'checkbox' && el.type !== 'radio') {
    const trimmed = el.value.trim();
    if (trimmed === '' && el.required) el.value = '';
  }
  const msg = messageFor(el);
  if (msg) el.setAttribute('aria-invalid', 'true');
  else el.removeAttribute('aria-invalid');
  if (err) err.textContent = msg;
  return !msg;
}

function setupForm(form, onValid) {
  const fields = () => [...form.querySelectorAll('input[id], select[id], textarea[id]')].filter((el) => el.type !== 'radio');
  let submitted = false;
  form.addEventListener('focusout', (e) => {
    if (e.target.matches('input[id], select[id], textarea[id]') && (submitted || e.target.value)) validateField(e.target);
  });
  form.addEventListener('input', (e) => {
    if (submitted && e.target.matches('[aria-invalid="true"]')) validateField(e.target);
  });
  form.addEventListener('submit', (e) => {
    submitted = true;
    const invalid = fields().filter((el) => !validateField(el));
    if (invalid.length) {
      e.preventDefault();
      invalid[0].focus();
      return;
    }
    if (form.dataset.submit === 'native') return; // server võtab üle
    e.preventDefault();
    onValid();
  });
}

function showSuccess(form) {
  const box = form.querySelector('[data-success]');
  if (!box) return;
  box.hidden = false;
  box.setAttribute('tabindex', '-1');
  box.focus({ preventScroll: false });
}

// ---------- Kontaktivorm ----------
function initContact(form) {
  const msg = form.querySelector('#c-message');
  const counter = form.querySelector('[data-counter]');
  msg?.addEventListener('input', () => { counter.textContent = String(msg.value.length); });
  const topic = new URLSearchParams(window.location.search).get('teema');
  if (topic && form.querySelector(`#c-topic option[value="${CSS.escape(topic)}"]`)) form.querySelector('#c-topic').value = topic;
  setupForm(form, () => {
    form.reset();
    counter.textContent = '0';
    showSuccess(form);
  });
}

// ---------- Registreerimine ja annetus ----------
function initRegister(form) {
  const select = form.querySelector('#r-expedition');
  const people = form.querySelector('#r-people');
  const expFields = form.querySelector('[data-expedition-fields]');
  const customWrap = form.querySelector('[data-custom-amount]');
  const custom = form.querySelector('#r-custom');
  const zeroAmount = form.querySelector('#a-0');
  const submitBtn = form.querySelector('[data-submit-label]');
  const sum = (k) => form.querySelector(`[data-sum="${k}"]`);
  const steps = [...document.querySelectorAll('.steps__item')];

  const params = new URLSearchParams(window.location.search);
  if (params.get('id')) {
    const opt = select.querySelector(`option[value="${CSS.escape(params.get('id'))}"]`);
    if (opt && !opt.disabled) select.value = opt.value;
  }

  const mode = () => form.querySelector('input[name="mode"]:checked')?.value || 'register';
  const amount = () => {
    const v = form.querySelector('input[name="amount"]:checked')?.value || '0';
    return v === 'custom' ? Math.max(0, Number(custom.value) || 0) : Number(v);
  };

  function applyMode() {
    const donateOnly = mode() === 'donate';
    expFields.hidden = donateOnly;
    expFields.querySelectorAll('select, input').forEach((el) => { el.disabled = donateOnly; });
    form.querySelectorAll('[data-sum-row="expedition"]').forEach((r) => { r.hidden = donateOnly; });
    zeroAmount.disabled = donateOnly;
    if (donateOnly && zeroAmount.checked) form.querySelector('#a-25').checked = true;
    submitBtn.textContent = donateOnly ? 'Kinnita annetus' : 'Kinnita registreerimine';
    steps[0]?.classList.toggle('is-done', donateOnly);
    applyAmount();
  }
  function applyAmount() {
    const isCustom = form.querySelector('#a-custom').checked;
    customWrap.hidden = !isCustom;
    custom.required = isCustom;
    updateSummary();
  }
  function updateSummary() {
    const opt = select.selectedOptions[0];
    const price = opt && opt.value ? Number(opt.dataset.price) : 0;
    const n = Math.min(4, Math.max(1, Number(people.value) || 1));
    const donateOnly = mode() === 'donate';
    const trip = donateOnly ? 0 : price * n;
    const don = amount();
    const monthly = form.querySelector('#r-monthly').checked;
    sum('expedition').textContent = opt && opt.value ? opt.textContent.split(' — ')[0] : 'Valimata';
    sum('date').textContent = opt && opt.value ? opt.textContent.split(' — ')[1] : '—';
    sum('people').textContent = `${n} × ${eur(price)}`;
    sum('donation').textContent = don ? `${eur(don)}${monthly ? ' / kuus' : ''}` : '0 €';
    sum('total').textContent = eur(trip + don);
  }

  form.querySelector('[data-step-down]')?.addEventListener('click', () => { people.value = Math.max(1, (Number(people.value) || 1) - 1); updateSummary(); });
  form.querySelector('[data-step-up]')?.addEventListener('click', () => { people.value = Math.min(4, (Number(people.value) || 1) + 1); updateSummary(); });
  form.addEventListener('change', (e) => {
    if (e.target.name === 'mode') applyMode();
    else if (e.target.name === 'amount') applyAmount();
    else updateSummary();
  });
  form.addEventListener('input', updateSummary);

  // sammude indikaator järgib, millises vormi osas kasutaja on
  form.addEventListener('focusin', (e) => {
    const step = Number(e.target.closest('[data-step]')?.dataset.step || (e.target.closest('.summary') ? 4 : 0));
    if (!step) return;
    steps.forEach((s, i) => {
      s.classList.toggle('is-current', i + 1 === step);
      s.classList.toggle('is-done', i + 1 < step);
    });
  });

  // "Toeta uuringuid" lingid (#annetus) avavad annetuse režiimi
  if (window.location.hash === '#annetus') form.querySelector('#m-donate').checked = true;
  applyMode();

  setupForm(form, () => {
    showSuccess(form);
    form.querySelectorAll('input, select, textarea, button[type="submit"]').forEach((el) => { el.disabled = true; });
  });
}

export function initForms() {
  const contact = document.querySelector('[data-form="contact"]');
  const register = document.querySelector('[data-form="register"]');
  if (contact) initContact(contact);
  if (register) initRegister(register);
}
