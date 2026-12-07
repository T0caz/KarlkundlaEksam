// Public pages: home, expeditions (filters + pages), expedition detail, contact, booking.
import { Router } from 'express';
import { getDb, transaction } from '../db/index.js';
import * as Exp from '../services/expeditions.js';
import { sendMail } from '../services/mailer.js';
import { contactSchema, registrationSchema, fieldErrors } from '../validation.js';
import { formLimiter, ipHash } from '../middleware/security.js';
import { config } from '../config.js';
import { fmtDate } from '../shared/templates.js';

const r = Router();
const pick = (q, keys) => Object.fromEntries(keys.map((k) => [k, typeof q[k] === 'string' ? q[k].slice(0, 80) : '']));
const SITE = 'Nautilus Deep-Sea Research Station';

r.get('/', (req, res) => {
  const upcoming = Exp.upcoming();
  res.render('index', {
    page: 'index', title: 'Nautilus — Deep-Sea Research Station · Wreck expeditions',
    latest: Exp.latest(3), popular: Exp.popular(), events: Exp.events(), next: upcoming.find((e) => e.seatsLeft > 0) || null,
  });
});

r.get('/expeditions', (req, res) => {
  const f = pick(req.query, ['q', 'region', 'depth', 'duration', 'sort', 'page']);
  const result = Exp.search({ ...f, page: Number(f.page) || 1 });
  res.render('expeditions', { page: 'expeditions', title: `Expeditions — ${SITE}`, f, result });
});

r.get('/expeditions/:slug', (req, res, next) => {
  const exp = Exp.bySlug(req.params.slug);
  if (!exp) return next();
  res.render('expedition', { page: 'expedition', title: `${exp.name} — Nautilus expedition`, description: exp.tagline, exp, related: Exp.related(exp) });
});

// ---------- contact ----------
r.get('/contact', (req, res) => {
  res.render('contact', { page: 'contact', title: `Contact — ${SITE}`, errors: {}, old: { topic: req.query.topic || 'general' }, sent: req.query.sent === '1' });
});

r.post('/contact', formLimiter, async (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).render('contact', { page: 'contact', title: `Contact — ${SITE}`, errors: fieldErrors(parsed.error), old: req.body, sent: false });
  }
  const d = parsed.data;
  if (d.website) return res.redirect(303, '/contact?sent=1'); // a bot filled the honeypot — pretend it worked
  const { lastInsertRowid } = getDb().prepare('INSERT INTO contact_messages (name, email, phone, topic, message, ip_hash) VALUES (?, ?, ?, ?, ?, ?)')
    .run(d.name, d.email, d.phone, d.topic, d.message, ipHash(req.ip));
  const sent = await sendMail({
    to: config.mail.to, replyTo: d.email, subject: `Nautilus contact form: ${d.topic} — ${d.name}`,
    text: `Name: ${d.name}\nEmail: ${d.email}\nPhone: ${d.phone || '-'}\nTopic: ${d.topic}\n\n${d.message}`,
  });
  if (sent) getDb().prepare('UPDATE contact_messages SET email_sent = 1 WHERE id = ?').run(lastInsertRowid);
  res.redirect(303, '/contact?sent=1');
});

// ---------- booking & donation ----------
const regView = (res, status, extra) => res.status(status).render('register', {
  page: 'register', title: `Join & donate — ${SITE}`, expeditions: Exp.upcoming(), errors: {}, old: {}, done: null, ...extra,
});
r.get('/register', (req, res) => regView(res, 200, {
  old: { expedition: req.query.id || '', mode: 'register', amount: ['10', '25', '50', '100'].includes(req.query.amount) ? req.query.amount : '0' },
  done: ['booking', 'donation'].includes(req.query.done) ? req.query.done : null,
}));

r.post('/register', formLimiter, async (req, res) => {
  const parsed = registrationSchema.safeParse(req.body);
  const old = { ...req.body };
  if (!parsed.success) return regView(res, 422, { errors: fieldErrors(parsed.error), old });
  const d = parsed.data;
  const donation = d.amount === 'custom' ? Number(d.customAmount) : Number(d.amount);
  let exp = null;
  if (d.mode === 'register') {
    exp = Exp.bySlug(d.expedition);
    if (!exp) return regView(res, 422, { errors: { expedition: 'That expedition was not found.' }, old });
  }
  try {
    transaction((db) => {
      if (exp && !Exp.reserveSeats(db, exp.dbId, d.people)) { const err = new Error('seats'); err.code = 'SEATS'; throw err; }
      const total = (exp ? exp.price * d.people : 0) + donation;
      db.prepare(`INSERT INTO registrations (expedition_id, mode, first_name, last_name, email, phone, people, experience, donation_eur, monthly, note, total_eur)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(exp ? exp.dbId : null, d.mode, d.firstName, d.lastName, d.email, d.phone,
        exp ? d.people : 0, exp ? d.experience : '', donation, d.monthly ? 1 : 0, d.note, total);
    });
  } catch (e) {
    if (e.code !== 'SEATS') throw e;
    return regView(res, 409, { errors: { people: `Only ${exp.seatsLeft} seat(s) left. Choose fewer guests or another expedition.` }, old });
  }
  await sendMail({
    to: d.email, subject: exp ? `Nautilus: your booking — ${exp.name}` : 'Nautilus: thank you for your donation',
    text: exp
      ? `Hello ${d.firstName},\n\nWe have received your booking: ${exp.name}, ${fmtDate(exp.date)}, ${d.people} guest(s).\nWe'll send an invoice once your seat is confirmed.\n\nSee you at depth,\nNautilus`
      : `Hello ${d.firstName},\n\nThank you for supporting deep-sea research (€${donation}${d.monthly ? ' a month' : ''}).\n\nNautilus`,
  });
  res.redirect(303, `/register?done=${d.mode === 'donate' ? 'donation' : 'booking'}`);
});

// Old URLs (static site and the earlier Estonian version) -> new ones
const go = (to) => (req, res) => res.redirect(301, to);
r.get('/index.html', go('/'));
r.get(['/expeditions.html', '/ekspeditsioonid', '/ekspeditsioonid.html'], go('/expeditions'));
r.get(['/expedition.html', '/ekspeditsioon.html'], (req, res) => res.redirect(301, req.query.id ? `/expeditions/${encodeURIComponent(req.query.id)}` : '/expeditions'));
r.get('/ekspeditsioonid/:slug', (req, res) => res.redirect(301, `/expeditions/${encodeURIComponent(req.params.slug)}`));
r.get(['/contact.html', '/kontakt', '/kontakt.html'], go('/contact'));
r.get(['/register.html', '/registreeru', '/registreeru.html'], go('/register'));

export default r;
