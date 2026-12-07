// Integratsioonitestid: käivita `npm test`. Kasutab mälus olevat andmebaasi (:memory:).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nautilus-test-'));
Object.assign(process.env, { NODE_ENV: 'test', DB_FILE: ':memory:', UPLOAD_DIR: uploadDir, NAUTILUS_SKIP_DOTENV: '1' });

const { default: request } = await import('supertest');
const { default: sharp } = await import('sharp');
const { default: bcrypt } = await import('bcryptjs');
const { createApp } = await import('../src/app.js');
const { seed } = await import('../src/db/seed.js');
const { getDb } = await import('../src/db/index.js');

const ADMIN = { email: 'admin@test.ee', password: 'Sügavus-11000m' };
let app;
before(async () => {
  app = createApp();
  await seed({ quiet: true, adminEmail: ADMIN.email, adminPassword: ADMIN.password });
  getDb().prepare("INSERT INTO users (email, name, password_hash, role) VALUES ('toimetaja@test.ee', 'Toimetaja', ?, 'editor')").run(bcrypt.hashSync('Toimetaja-2027', 4));
});
after(() => fs.rmSync(uploadDir, { recursive: true, force: true }));

const csrfFrom = (html) => html.match(/name="_csrf" value="([a-f0-9]{64})"/)?.[1];
async function login(agent, email, password) {
  const page = await agent.get('/admin/login');
  return agent.post('/admin/login').type('form').send({ email, password, _csrf: csrfFrom(page.text) });
}

test('public pages open', async () => {
  for (const url of ['/', '/expeditions', '/expeditions/silver-lion', '/contact', '/register']) {
    const res = await request(app).get(url);
    assert.equal(res.status, 200, url);
    assert.match(res.text, /<html lang="en">/);
  }
  const res = await request(app).get('/expeditions/does-not-exist');
  assert.equal(res.status, 404);
});

test('security headers (CSP, X-Content-Type-Options) are set', async () => {
  const res = await request(app).get('/');
  assert.match(res.headers['content-security-policy'], /default-src 'self'/);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['x-powered-by'], undefined);
});

test('server-side filters and paging work', async () => {
  const arktika = await request(app).get('/expeditions?region=arctic');
  assert.match(arktika.text, /1 expedition found/);
  const deep = await request(app).get('/expeditions?depth=deep');
  assert.match(deep.text, /2 expeditions found/);
});

test('REST API: list, filters, paging and single item', async () => {
  const all = await request(app).get('/api/expeditions?pageSize=4');
  assert.equal(all.status, 200);
  assert.equal(all.body.meta.total, 6);
  assert.equal(all.body.data.length, 4);
  assert.equal(all.body.meta.pages, 2);
  const one = await request(app).get('/api/expeditions/ice-bird');
  assert.equal(one.body.data.name, 'The Ice Bird');
  assert.equal((await request(app).get('/api/expeditions/puudub')).status, 404);
});

test('SQL injection in search does not work (parameterised queries)', async () => {
  const res = await request(app).get(`/api/expeditions?q=${encodeURIComponent("' OR 1=1 --")}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.meta.total, 0);
  const drop = await request(app).get(`/api/expeditions?q=${encodeURIComponent("x'; DROP TABLE expeditions; --")}`);
  assert.equal(drop.status, 200);
  assert.equal(getDb().prepare('SELECT COUNT(*) AS c FROM expeditions').get().c, 6);
});

test('contact form: CSRF, validation and saving', async () => {
  const agent = request.agent(app);
  const noToken = await agent.post('/contact').type('form').send({ name: 'Karl', email: 'karl@test.ee', message: 'Hello, this is a test.', consent: '1', topic: 'general' });
  assert.equal(noToken.status, 403);

  const page = await agent.get('/contact');
  const token = csrfFrom(page.text);
  assert.ok(token);
  const bad = await agent.post('/contact').type('form').send({ _csrf: token, name: 'K', email: 'not-an-email', message: 'short', topic: 'general' });
  assert.equal(bad.status, 422);
  assert.match(bad.text, /at least 2 characters/);
  assert.match(bad.text, /valid email address/);
  assert.match(bad.text, /may use your details/);

  const ok = await agent.post('/contact').type('form').send({ _csrf: token, name: 'Karl Kundla', email: 'Karl@Test.ee', phone: '+372 5555 5555', topic: 'expedition', message: 'Are there still seats on the Ice Bird?', consent: '1' });
  assert.equal(ok.status, 303);
  const row = getDb().prepare('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 1').get();
  assert.equal(row.email, 'karl@test.ee');
  assert.equal(row.topic, 'expedition');
});

test('booking reserves seats and prevents overbooking', async () => {
  const agent = request.agent(app);
  const token = csrfFrom((await agent.get('/register')).text);
  const base = { _csrf: token, firstName: 'Mari', lastName: 'Maasikas', email: 'mari@test.ee', terms: '1', amount: '25' };
  const before = getDb().prepare("SELECT seats_left FROM expeditions WHERE slug = 'ice-bird'").get().seats_left;
  const ok = await agent.post('/register').type('form').send({ ...base, mode: 'register', expedition: 'ice-bird', people: '2' });
  assert.equal(ok.status, 303);
  assert.equal(getDb().prepare("SELECT seats_left FROM expeditions WHERE slug = 'ice-bird'").get().seats_left, before - 2);
  const reg = getDb().prepare('SELECT * FROM registrations ORDER BY id DESC LIMIT 1').get();
  assert.equal(reg.total_eur, 7400 * 2 + 25);

  const tooMany = await agent.post('/register').type('form').send({ ...base, mode: 'register', expedition: 'ice-bird', people: '4' });
  assert.equal(tooMany.status, 409);
  const donateZero = await agent.post('/register').type('form').send({ ...base, mode: 'donate', amount: '0' });
  assert.equal(donateZero.status, 422);
});

test('admin: sign-in, password is hashed', async () => {
  const agent = request.agent(app);
  assert.equal((await agent.get('/admin')).headers.location, '/admin/login');
  const wrong = await login(agent, ADMIN.email, 'vale-parool');
  assert.equal(wrong.status, 401);
  const ok = await login(agent, ADMIN.email, ADMIN.password);
  assert.equal(ok.status, 302);
  assert.equal((await agent.get('/admin')).status, 200);
  const hash = getDb().prepare('SELECT password_hash FROM users WHERE email = ?').get(ADMIN.email).password_hash;
  assert.match(hash, /^\$2[aby]\$12\$/);
  assert.notEqual(hash, ADMIN.password);
});

test('admin: create (with image), update and delete an expedition', async () => {
  const agent = request.agent(app);
  await login(agent, ADMIN.email, ADMIN.password);
  const form = await agent.get('/admin/expeditions/new');
  const token = csrfFrom(form.text);
  const png = await sharp({ create: { width: 800, height: 500, channels: 3, background: '#7e40a6' } }).png().toBuffer();
  const fields = { name: 'Test vrakk Õismäe', description: 'Testkirjeldus, mis on piisavalt pikk, et valideerimine läbiks.', region: 'baltic', place: 'Tallinna laht', depth: '40', days: '1', price: '300', date: '2027-12-01', seats: '6', seatsLeft: '6', published: '1' };

  const invalid = await agent.post('/admin/expeditions').field('_csrf', token).field('name', 'X');
  assert.equal(invalid.status, 422);

  let req = agent.post('/admin/expeditions').field('_csrf', token);
  for (const [k, v] of Object.entries(fields)) req = req.field(k, v);
  const created = await req.attach('images', png, 'pilt.png');
  assert.equal(created.status, 302);
  const row = getDb().prepare("SELECT * FROM expeditions WHERE slug = 'test-vrakk-oismae'").get();
  assert.ok(row, 'slug loodi nimest');
  const img = getDb().prepare('SELECT base_name FROM expedition_images WHERE expedition_id = ?').get(row.id);
  assert.ok(fs.existsSync(path.join(uploadDir, `${img.base_name.slice(2)}-800.webp`)), 'WebP loodi');
  assert.ok(fs.existsSync(path.join(uploadDir, `${img.base_name.slice(2)}-800.avif`)), 'AVIF loodi');
  assert.equal((await request(app).get('/expeditions/test-vrakk-oismae')).status, 200);

  let upd = agent.post(`/admin/expeditions/${row.id}`).field('_csrf', token);
  for (const [k, v] of Object.entries({ ...fields, price: '350' })) upd = upd.field(k, v);
  assert.equal((await upd).status, 302);
  assert.equal(getDb().prepare('SELECT price_eur FROM expeditions WHERE id = ?').get(row.id).price_eur, 350);

  const noCsrf = await agent.post(`/admin/expeditions/${row.id}/delete`).type('form').send({});
  assert.equal(noCsrf.status, 403);
  const del = await agent.post(`/admin/expeditions/${row.id}/delete`).type('form').send({ _csrf: token });
  assert.equal(del.status, 302);
  assert.equal(getDb().prepare('SELECT COUNT(*) AS c FROM expeditions WHERE id = ?').get(row.id).c, 0);
  assert.ok(!fs.existsSync(path.join(uploadDir, `${img.base_name.slice(2)}-800.webp`)), 'pildifailid kustutati');
});

test('admin: editor cannot delete (roles)', async () => {
  const agent = request.agent(app);
  await login(agent, 'toimetaja@test.ee', 'Toimetaja-2027');
  const token = csrfFrom((await agent.get('/admin')).text);
  const id = getDb().prepare("SELECT id FROM expeditions WHERE slug = 'silver-lion'").get().id;
  const res = await agent.post(`/admin/expeditions/${id}/delete`).type('form').send({ _csrf: token });
  assert.equal(res.status, 403);
  assert.equal(getDb().prepare('SELECT COUNT(*) AS c FROM expeditions WHERE id = ?').get(id).c, 1);
});
