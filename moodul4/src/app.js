// Expressi rakendus (eraldi server.js-ist, et teste saaks käivitada ilma porti avamata).
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import { config, ROOT } from './config.js';
import { migrate } from './db/migrate.js';
import { sessions, csrf, loadUser } from './middleware/security.js';
import * as T from './shared/templates.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import apiRoutes from './routes/api.js';

export function createApp() {
  migrate({ quiet: true });
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(ROOT, 'src', 'views'));
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: config.isProd ? [] : null,
      },
    },
  }));

  // staatilised failid (front-endi CSS/JS/pildid) ja üleslaaditud pildid
  app.use('/img/u', express.static(config.uploadDir, { maxAge: '30d', immutable: true }));
  app.use(express.static(path.join(ROOT, 'public'), { maxAge: config.isProd ? '7d' : 0, index: false, redirect: false }));
  app.use('/api', apiRoutes);

  app.use(express.urlencoded({ extended: false, limit: '100kb' }));
  app.use(sessions());
  app.use(loadUser);
  app.use(csrf);

  // mallidele kättesaadavad abifunktsioonid
  const assets = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/shared/assets.json'), 'utf8'));
  const urls = {
    detail: (id) => `/ekspeditsioonid/${encodeURIComponent(id)}`,
    register: (id) => `/registreeru?id=${encodeURIComponent(id)}`,
    contact: () => '/kontakt?teema=ekspeditsioon',
    list: () => '/ekspeditsioonid',
    home: () => '/',
  };
  app.locals.T = T;
  app.locals.assets = assets;
  app.locals.urls = urls;
  app.locals.tpl = { base: '/', urls };

  app.use('/admin', adminRoutes);
  app.use('/', publicRoutes);

  app.use((req, res) => res.status(404).render('404', { page: '404', title: 'Lehte ei leitud — Nautilus' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).render('error', { page: 'error', title: 'Fail on liiga suur', message: 'Pildi suurus võib olla kuni 8 MB.' });
    console.error(err);
    res.status(500).render('error', { page: 'error', title: 'Midagi läks valesti', message: config.isProd ? 'Serveris tekkis viga. Proovi hiljem uuesti.' : err.message });
  });
  return app;
}
