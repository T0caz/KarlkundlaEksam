// Admin: sisselogimine + ekspeditsioonide lisamine / muutmine / kustutamine, sõnumid, registreerimised.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../db/index.js';
import * as Exp from '../services/expeditions.js';
import { upload, processImage, deleteImageFiles } from '../services/images.js';
import { loginSchema, expeditionSchema, fieldErrors, slugify } from '../validation.js';
import { requireLogin, requireRole, verifyCsrf, loginLimiter } from '../middleware/security.js';
import { regions } from '../shared/data.js';

const r = Router();
// Ajastusrünnaku vastu: ka tundmatu e-posti korral võrdleme räsiga (sama kestus)
const DUMMY_HASH = bcrypt.hashSync('nautilus-dummy-password', 12);

r.get('/login', (req, res) => {
  if (req.user) return res.redirect('/admin');
  res.render('admin/login', { title: 'Sign in', errors: {}, old: {} });
});

r.post('/login', loginLimiter, async (req, res, next) => {
  const parsed = loginSchema.safeParse(req.body);
  const fail = (status, errors) => res.status(status).render('admin/login', { title: 'Sign in', errors, old: { email: req.body.email || '' } });
  if (!parsed.success) return fail(422, fieldErrors(parsed.error));
  const user = getDb().prepare('SELECT * FROM users WHERE email = ?').get(parsed.data.email);
  const ok = await bcrypt.compare(parsed.data.password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) return fail(401, { _form: 'Wrong email or password.' });
  const returnTo = req.session.returnTo || '/admin';
  // uus sessiooni ID pärast sisselogimist (session fixation kaitse)
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.userId = user.id;
    res.redirect(returnTo.startsWith('/admin') ? returnTo : '/admin');
  });
});

r.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('nautilus.sid');
    res.redirect('/admin/login');
  });
});

r.use(requireLogin);

r.get('/', (req, res) => {
  const db = getDb();
  res.render('admin/dashboard', {
    title: 'Expeditions',
    expeditions: Exp.all(),
    stats: {
      expeditions: db.prepare('SELECT COUNT(*) AS c FROM expeditions').get().c,
      unread: db.prepare('SELECT COUNT(*) AS c FROM contact_messages WHERE is_read = 0').get().c,
      registrations: db.prepare("SELECT COUNT(*) AS c FROM registrations WHERE mode = 'register'").get().c,
      donations: db.prepare('SELECT COALESCE(SUM(donation_eur), 0) AS s FROM registrations').get().s,
    },
    flash: popFlash(req),
  });
});

const emptyForm = { region: 'baltic', seats: 6, seatsLeft: 6, published: true, days: 1 };
const formView = (res, status, exp, values, errors) => res.status(status).render('admin/form', { title: exp ? `Edit: ${exp.name}` : 'New expedition', exp, values, errors, regions });

r.get('/expeditions/new', (req, res) => formView(res, 200, null, emptyForm, {}));

r.get('/expeditions/:id/edit', (req, res) => {
  const exp = Exp.byId(Number(req.params.id));
  if (!exp) return res.status(404).render('404', { title: 'Not found' });
  formView(res, 200, exp, toForm(exp), {});
});

async function handleSave(req, res, exp) {
  const parsed = expeditionSchema.safeParse(req.body);
  const errors = parsed.success ? {} : fieldErrors(parsed.error);
  const files = req.files || [];
  if (req.fileValidationError) errors.images = req.fileValidationError;
  let slug = '';
  if (parsed.success) {
    slug = parsed.data.slug || slugify(parsed.data.name);
    if (!slug) errors.slug = 'Could not build a URL slug from the name — enter one by hand.';
    else if (Exp.slugTaken(slug, exp ? exp.dbId : 0)) errors.slug = 'An expedition with this URL slug already exists.';
  }
  const remove = [].concat(req.body.removeImages || []).map(Number).filter(Number.isInteger);
  const keptImages = exp ? exp.imageRows.filter((i) => !remove.includes(i.id)).length : 0;
  if (keptImages + files.length === 0) errors.images = 'Add at least one image.';
  if (Object.keys(errors).length) return formView(res, 422, exp, { ...req.body, popular: !!req.body.popular, published: !!req.body.published }, errors);

  const names = [];
  try {
    for (const f of files) names.push(await processImage(f.buffer));
  } catch (e) {
    names.forEach(deleteImageFiles);
    return formView(res, 422, exp, req.body, { images: `Image processing failed: ${e.message}` });
  }
  if (exp) {
    const removed = Exp.update(exp.dbId, parsed.data, slug, names, remove);
    removed.forEach((i) => deleteImageFiles(i.base_name));
    flash(req, `Expedition “${parsed.data.name}” saved.`);
  } else {
    Exp.create(parsed.data, slug, names);
    flash(req, `Expedition “${parsed.data.name}” added.`);
  }
  res.redirect('/admin');
}

// multer loeb vormi (koos failidega), alles siis saab CSRF-tokenit kontrollida
r.post('/expeditions', upload.array('images', 6), verifyCsrf, (req, res) => handleSave(req, res, null));
r.post('/expeditions/:id', upload.array('images', 6), verifyCsrf, (req, res) => {
  const exp = Exp.byId(Number(req.params.id));
  if (!exp) return res.status(404).render('404', { title: 'Not found' });
  return handleSave(req, res, exp);
});

r.post('/expeditions/:id/delete', requireRole('admin'), (req, res) => {
  const removed = Exp.remove(Number(req.params.id));
  if (removed) { removed.forEach((i) => deleteImageFiles(i.base_name)); flash(req, 'Expedition deleted.'); }
  res.redirect('/admin');
});

r.get('/messages', (req, res) => {
  res.render('admin/messages', { title: 'Contact form messages', messages: getDb().prepare('SELECT * FROM contact_messages ORDER BY created_at DESC, id DESC LIMIT 200').all() });
});
r.post('/messages/:id/read', (req, res) => {
  getDb().prepare('UPDATE contact_messages SET is_read = 1 WHERE id = ?').run(Number(req.params.id));
  res.redirect('/admin/messages');
});
r.get('/bookings', (req, res) => {
  const rows = getDb().prepare(`SELECT r.*, e.name AS expedition_name FROM registrations r LEFT JOIN expeditions e ON e.id = r.expedition_id
    ORDER BY r.created_at DESC, r.id DESC LIMIT 200`).all();
  res.render('admin/registrations', { title: 'Bookings and donations', rows });
});

function toForm(e) {
  return {
    name: e.name, slug: e.id, tagline: e.tagline, description: e.description.join('\n\n'), region: e.region, place: e.place, coords: e.coords,
    depth: e.depth, days: e.days, price: e.price, date: e.date, seats: e.seats, seatsLeft: e.seatsLeft, temperature: e.temperature, visibility: e.visibility,
    wreckType: e.wreck.type, wreckSank: e.wreck.sank, wreckLength: e.wreck.length, wreckFound: e.wreck.found,
    program: e.program.map(([t, d]) => (t ? `${t} | ${d}` : d)).join('\n'), included: e.included.join('\n'), popular: e.popular, published: e.published,
  };
}
function flash(req, msg) { req.session.flash = msg; }
function popFlash(req) { const m = req.session.flash; delete req.session.flash; return m; }

export default r;
