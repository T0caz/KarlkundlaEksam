// REST API (ainult lugemine): GET /api/expeditions?q=&region=&depth=&duration=&sort=&page=&pageSize=
import { Router } from 'express';
import * as Exp from '../services/expeditions.js';

const r = Router();
const strip = ({ imageRows, dbId, ...rest }) => ({ ...rest, images: rest.images.map((n) => ({ name: n, webp: `/img/${n}-800.webp`, avif: `/img/${n}-800.avif` })) });

r.get('/expeditions', (req, res) => {
  const q = (k) => (typeof req.query[k] === 'string' ? req.query[k].slice(0, 80) : '');
  const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize) || 10));
  const result = Exp.search({ q: q('q'), region: q('region'), depth: q('depth'), duration: q('duration'), sort: q('sort'), page: Number(req.query.page) || 1, pageSize });
  res.json({ data: result.items.map(strip), meta: { total: result.total, page: result.page, pages: result.pages, pageSize } });
});

r.get('/expeditions/:slug', (req, res) => {
  const exp = Exp.bySlug(req.params.slug);
  if (!exp) return res.status(404).json({ error: 'Ekspeditsiooni ei leitud' });
  res.json({ data: strip(exp) });
});

r.use((req, res) => res.status(404).json({ error: 'Tundmatu API aadress' }));
export default r;
