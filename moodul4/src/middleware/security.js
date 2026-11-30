// Turvakihid: sessioonid (SQLite), CSRF-kaitse, sisselogimise kontroll, päringute piiramine.
import crypto from 'node:crypto';
import session from 'express-session';
import rateLimit from 'express-rate-limit';
import { getDb } from '../db/index.js';
import { config } from '../config.js';

// ---------- Sessioonid andmebaasis ----------
export class SqliteStore extends session.Store {
  constructor() {
    super();
    const db = getDb();
    this.q = {
      get: db.prepare('SELECT sess, expires FROM sessions WHERE sid = ?'),
      set: db.prepare('INSERT INTO sessions (sid, sess, expires) VALUES (?, ?, ?) ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expires = excluded.expires'),
      destroy: db.prepare('DELETE FROM sessions WHERE sid = ?'),
      touch: db.prepare('UPDATE sessions SET expires = ? WHERE sid = ?'),
      prune: db.prepare('DELETE FROM sessions WHERE expires < ?'),
    };
    this.q.prune.run(Date.now());
  }
  expiry(sess) { return sess?.cookie?.expires ? new Date(sess.cookie.expires).getTime() : Date.now() + 2 * 3600e3; }
  get(sid, cb) {
    try {
      const row = this.q.get.get(sid);
      cb(null, row && row.expires > Date.now() ? JSON.parse(row.sess) : null);
    } catch (e) { cb(e); }
  }
  set(sid, sess, cb) { try { this.q.set.run(sid, JSON.stringify(sess), this.expiry(sess)); cb?.(null); } catch (e) { cb?.(e); } }
  destroy(sid, cb) { try { this.q.destroy.run(sid); cb?.(null); } catch (e) { cb?.(e); } }
  touch(sid, sess, cb) { try { this.q.touch.run(this.expiry(sess), sid); cb?.(null); } catch (e) { cb?.(e); } }
}

export function sessions() {
  return session({
    name: 'nautilus.sid',
    secret: config.sessionSecret,
    store: new SqliteStore(),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: { httpOnly: true, sameSite: 'lax', secure: config.cookieSecure, maxAge: 2 * 3600e3 },
  });
}

// ---------- CSRF (sünkroniseeritud token sessioonis) ----------
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);
function tokenFor(req) {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  return req.session.csrfToken;
}
function tokensMatch(a, b) {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
}
export function verifyCsrf(req, res, next) {
  const sent = req.body?._csrf || req.get('x-csrf-token');
  if (tokensMatch(sent, req.session?.csrfToken)) return next();
  res.status(403).render('error', { title: 'Turvakontroll ebaõnnestus', message: 'Vormi turvavõti (CSRF) puudub või on aegunud. Laadi leht uuesti ja proovi veel kord.' });
}
// Kõik olekut muutvad päringud vajavad tokenit. Faili üleslaadimisega vormid kontrollitakse
// marsruudis pärast multer'it (verifyCsrf), sest enne seda pole vormi sisu loetud.
export function csrf(req, res, next) {
  res.locals.csrfToken = () => tokenFor(req);
  if (SAFE.has(req.method) || req.is('multipart/form-data')) return next();
  return verifyCsrf(req, res, next);
}

// ---------- Autentimine ja rollid ----------
export function loadUser(req, res, next) {
  res.locals.user = null;
  if (req.session?.userId) {
    const user = getDb().prepare('SELECT id, email, name, role FROM users WHERE id = ?').get(req.session.userId);
    if (user) { req.user = user; res.locals.user = user; }
  }
  next();
}
export function requireLogin(req, res, next) {
  if (req.user) return next();
  req.session.returnTo = req.originalUrl;
  res.redirect('/admin/login');
}
export const requireRole = (role) => (req, res, next) => {
  if (req.user?.role === role) return next();
  res.status(403).render('error', { title: 'Õigused puuduvad', message: 'Selle toimingu jaoks on vaja administraatori õigusi.' });
};

// ---------- Päringute piiramine (jõurünnakute vastu) ----------
const limiter = (max, minutes, message) => rateLimit({
  windowMs: minutes * 60e3, limit: max, standardHeaders: 'draft-7', legacyHeaders: false,
  skip: () => config.isTest,
  handler: (req, res) => res.status(429).render('error', { title: 'Liiga palju katseid', message }),
});
export const loginLimiter = limiter(10, 15, 'Liiga palju sisselogimiskatseid. Proovi 15 minuti pärast uuesti.');
export const formLimiter = limiter(8, 10, 'Liiga palju vormi saatmisi. Proovi mõne minuti pärast uuesti.');

export const ipHash = (ip) => crypto.createHmac('sha256', config.sessionSecret).update(String(ip)).digest('hex').slice(0, 32);
