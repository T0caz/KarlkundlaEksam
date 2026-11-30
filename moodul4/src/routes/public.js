// Avalikud lehed: avaleht, ekspeditsioonid (filtrid + leheküljed), detailleht, kontakt, registreerimine.
import { Router } from 'express';
import { getDb, transaction } from '../db/index.js';
import * as Exp from '../services/expeditions.js';
import { sendMail } from '../services/mailer.js';
import { contactSchema, registrationSchema, fieldErrors } from '../validation.js';
import { formLimiter, ipHash } from '../middleware/security.js';
import { config } from '../config.js';

const r = Router();
const pick = (q, keys) => Object.fromEntries(keys.map((k) => [k, typeof q[k] === 'string' ? q[k].slice(0, 80) : '']));

r.get('/', (req, res) => {
  res.render('index', { page: 'index', title: 'Nautilus — süvamere uurimisjaam | Vrakiekspeditsioonid', latest: Exp.latest(3), popular: Exp.popular(), events: Exp.events() });
});

r.get('/ekspeditsioonid', (req, res) => {
  const f = pick(req.query, ['q', 'region', 'depth', 'duration', 'sort', 'page']);
  const result = Exp.search({ ...f, page: Number(f.page) || 1 });
  res.render('expeditions', { page: 'ekspeditsioonid', title: 'Ekspeditsioonid — Nautilus süvamere uurimisjaam', f, result });
});

r.get('/ekspeditsioonid/:slug', (req, res, next) => {
  const exp = Exp.bySlug(req.params.slug);
  if (!exp) return next();
  res.render('expedition', { page: 'ekspeditsioon', title: `${exp.name} — Nautiluse ekspeditsioon`, description: exp.tagline, exp, related: Exp.related(exp) });
});

// ---------- Kontakt ----------
r.get('/kontakt', (req, res) => {
  res.render('contact', { page: 'kontakt', title: 'Kontakt — Nautilus süvamere uurimisjaam', errors: {}, old: { topic: req.query.teema || 'uldine' }, sent: req.query.saadetud === '1' });
});

r.post('/kontakt', formLimiter, async (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).render('contact', { page: 'kontakt', title: 'Kontakt — Nautilus', errors: fieldErrors(parsed.error), old: req.body, sent: false });
  }
  const d = parsed.data;
  if (d.website) return res.redirect(303, '/kontakt?saadetud=1'); // robot täitis meepoti — teeskleme edu
  const { lastInsertRowid } = getDb().prepare('INSERT INTO contact_messages (name, email, phone, topic, message, ip_hash) VALUES (?, ?, ?, ?, ?, ?)')
    .run(d.name, d.email, d.phone, d.topic, d.message, ipHash(req.ip));
  const sent = await sendMail({
    to: config.mail.to, replyTo: d.email, subject: `Nautilus kontaktivorm: ${d.topic} — ${d.name}`,
    text: `Nimi: ${d.name}\nE-post: ${d.email}\nTelefon: ${d.phone || '-'}\nTeema: ${d.topic}\n\n${d.message}`,
  });
  if (sent) getDb().prepare('UPDATE contact_messages SET email_sent = 1 WHERE id = ?').run(lastInsertRowid);
  res.redirect(303, '/kontakt?saadetud=1');
});

// ---------- Registreerimine ja annetus ----------
const regView = (res, status, extra) => res.status(status).render('register', {
  page: 'registreeru', title: 'Registreeru ja toeta — Nautilus süvamere uurimisjaam', expeditions: Exp.upcoming(), errors: {}, old: {}, done: null, ...extra,
});
r.get('/registreeru', (req, res) => regView(res, 200, { old: { expedition: req.query.id || '', mode: 'register', amount: '0' }, done: req.query.valmis || null }));

r.post('/registreeru', formLimiter, async (req, res) => {
  const parsed = registrationSchema.safeParse(req.body);
  const old = { ...req.body };
  if (!parsed.success) return regView(res, 422, { errors: fieldErrors(parsed.error), old });
  const d = parsed.data;
  const donation = d.amount === 'custom' ? Number(d.customAmount) : Number(d.amount);
  let exp = null;
  if (d.mode === 'register') {
    exp = Exp.bySlug(d.expedition);
    if (!exp) return regView(res, 422, { errors: { expedition: 'Valitud ekspeditsiooni ei leitud.' }, old });
  }
  try {
    transaction((db) => {
      if (exp && !Exp.reserveSeats(db, exp.dbId, d.people)) {
        const err = new Error('seats'); err.code = 'SEATS'; throw err;
      }
      const total = (exp ? exp.price * d.people : 0) + donation;
      db.prepare(`INSERT INTO registrations (expedition_id, mode, first_name, last_name, email, phone, people, experience, donation_eur, monthly, note, total_eur)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(exp ? exp.dbId : null, d.mode, d.firstName, d.lastName, d.email, d.phone,
        exp ? d.people : 0, exp ? d.experience : '', donation, d.monthly ? 1 : 0, d.note, total);
    });
  } catch (e) {
    if (e.code !== 'SEATS') throw e;
    return regView(res, 409, { errors: { people: `Vabu kohti on alles ${exp.seatsLeft}. Vähenda osalejate arvu või vali teine ekspeditsioon.` }, old });
  }
  await sendMail({
    to: d.email, subject: exp ? `Nautilus: registreerimine — ${exp.name}` : 'Nautilus: aitäh annetuse eest!',
    text: exp
      ? `Tere, ${d.firstName}!\n\nSinu registreerimine on vastu võetud: ${exp.name}, ${exp.date}, ${d.people} osalejat.\nArve saadame pärast koha kinnitamist.\n\nKohtumiseni sügavuses!\nNautilus`
      : `Tere, ${d.firstName}!\n\nAitäh, et toetad süvamere uuringuid (${donation} €${d.monthly ? ' kuus' : ''}).\n\nNautilus`,
  });
  res.redirect(303, `/registreeru?valmis=${d.mode === 'donate' ? 'annetus' : 'registreerimine'}`);
});

// Vanad staatilise saidi aadressid -> uued
r.get('/index.html', (req, res) => res.redirect(301, '/'));
r.get('/ekspeditsioonid.html', (req, res) => res.redirect(301, '/ekspeditsioonid'));
r.get('/ekspeditsioon.html', (req, res) => res.redirect(301, req.query.id ? `/ekspeditsioonid/${encodeURIComponent(req.query.id)}` : '/ekspeditsioonid'));
r.get('/kontakt.html', (req, res) => res.redirect(301, '/kontakt'));
r.get('/registreeru.html', (req, res) => res.redirect(301, '/registreeru'));

export default r;
