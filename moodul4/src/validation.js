// Serveripoolne sisendi valideerimine (zod). Kliendi kontrolli ei usaldata kunagi.
import { z } from 'zod';
import { regions } from './shared/data.js';

const text = (min, max, label) => z.string({ error: `${label} on kohustuslik.` }).trim()
  .min(min, min <= 1 ? `${label} on kohustuslik.` : `${label}: vähemalt ${min} tähemärki.`)
  .max(max, `${label}: kuni ${max} tähemärki.`);
const optional = (max, label) => z.string().trim().max(max, `${label}: kuni ${max} tähemärki.`).optional().default('');
const email = z.string({ error: 'E-post on kohustuslik.' }).trim().toLowerCase().max(120, 'E-post on liiga pikk.')
  .pipe(z.email('Sisesta korrektne e-posti aadress (nt nimi@domeen.ee).'));
const phone = z.string().trim().max(20, 'Telefon on liiga pikk.')
  .regex(/^(\+?[0-9 ]{7,20})?$/, 'Telefoninumber võib sisaldada ainult numbreid, tühikuid ja + märki.').optional().default('');
const int = (min, max, label) => z.coerce.number({ error: `${label} peab olema number.` }).int(`${label} peab olema täisarv.`)
  .min(min, `${label}: vähemalt ${min}.`).max(max, `${label}: kuni ${max}.`);
const checkbox = z.preprocess((v) => v === '1' || v === 'on' || v === true, z.boolean());

export const contactSchema = z.object({
  name: text(2, 80, 'Nimi'),
  email,
  phone,
  topic: z.enum(['uldine', 'ekspeditsioon', 'annetus', 'koostoo'], { error: 'Vali teema nimekirjast.' }),
  message: text(10, 2000, 'Sõnum'),
  consent: z.literal('1', { error: 'Palun kinnita, et oled andmete kasutamisega nõus.' }),
  website: z.string().optional().default(''), // meepott (honeypot) — inimene seda ei näe
});

const AMOUNTS = ['0', '10', '25', '50', '100', 'custom'];
export const registrationSchema = z.object({
  mode: z.enum(['register', 'donate'], { error: 'Vali, kas registreerud või annetad.' }),
  expedition: z.string().trim().max(80).optional().default(''),
  people: z.coerce.number().int().min(1).max(4).optional().default(1),
  experience: z.enum(['none', 'some', 'pro']).optional().default('none'),
  firstName: text(2, 60, 'Eesnimi'),
  lastName: text(2, 60, 'Perekonnanimi'),
  email,
  phone,
  amount: z.enum(AMOUNTS, { error: 'Vali annetuse summa.' }).optional().default('0'),
  customAmount: z.string().trim().optional().default(''),
  monthly: checkbox.optional().default(false),
  note: optional(500, 'Sõnum'),
  terms: z.literal('1', { error: 'Palun nõustu tingimustega.' }),
}).superRefine((d, ctx) => {
  if (d.mode === 'register' && !d.expedition) ctx.addIssue({ code: 'custom', path: ['expedition'], message: 'Vali ekspeditsioon.' });
  if (d.amount === 'custom') {
    const n = Number(d.customAmount);
    if (!Number.isInteger(n) || n < 1 || n > 10000) ctx.addIssue({ code: 'custom', path: ['customAmount'], message: 'Sisesta summa täiseurodes vahemikus 1–10 000.' });
  }
  if (d.mode === 'donate' && d.amount === '0') ctx.addIssue({ code: 'custom', path: ['amount'], message: 'Annetuse jaoks vali summa.' });
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Parool on kohustuslik.' }).min(1, 'Parool on kohustuslik.').max(200),
});

const isoDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Kuupäev kujul AAAA-KK-PP.')
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)), 'Vigane kuupäev.');
const lines = z.string().trim().max(3000).optional().default('');
export const expeditionSchema = z.object({
  name: text(2, 120, 'Nimi'),
  slug: z.string().trim().toLowerCase().max(80).regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, 'URL-nimi: väiketähed, numbrid ja sidekriipsud.').optional().default(''),
  tagline: optional(220, 'Lühikirjeldus'),
  description: text(20, 5000, 'Kirjeldus'),
  region: z.enum(Object.keys(regions), { error: 'Vali piirkond.' }),
  place: text(2, 120, 'Asukoht'),
  coords: optional(60, 'Koordinaadid'),
  depth: int(1, 11000, 'Sügavus'),
  days: int(1, 30, 'Kestus'),
  price: int(0, 100000, 'Hind'),
  date: isoDate,
  seats: int(1, 50, 'Kohtade arv'),
  seatsLeft: int(0, 50, 'Vabu kohti'),
  temperature: optional(30, 'Temperatuur'),
  visibility: optional(60, 'Nähtavus'),
  wreckType: optional(60, 'Laeva tüüp'),
  wreckSank: optional(30, 'Uppumise aeg'),
  wreckLength: optional(30, 'Pikkus'),
  wreckFound: optional(30, 'Leidmise aasta'),
  program: lines,
  included: lines,
  popular: checkbox.optional().default(false),
  published: checkbox.optional().default(false),
}).refine((d) => d.seatsLeft <= d.seats, { path: ['seatsLeft'], message: 'Vabu kohti ei saa olla rohkem kui kohti kokku.' });

// zod vead -> { väli: 'teade' } (esimene viga välja kohta)
export function fieldErrors(error) {
  const out = {};
  for (const issue of error.issues) {
    const key = issue.path[0] || '_form';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function slugify(s) {
  return s.toLowerCase().replace(/[õö]/g, 'o').replace(/ä/g, 'a').replace(/ü/g, 'u').replace(/š/g, 's').replace(/ž/g, 'z')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}
