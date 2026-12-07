// Server-side input validation (zod). Client-side checks are never trusted.
import { z } from 'zod';
import { regions } from './shared/data.js';

const text = (min, max, label) => z.string({ error: `${label} is required.` }).trim()
  .min(min, min <= 1 ? `${label} is required.` : `${label}: at least ${min} characters.`)
  .max(max, `${label}: at most ${max} characters.`);
const optional = (max, label) => z.string().trim().max(max, `${label}: at most ${max} characters.`).optional().default('');
const email = z.string({ error: 'Email is required.' }).trim().toLowerCase().max(120, 'Email is too long.')
  .pipe(z.email('Enter a valid email address (e.g. name@example.com).'));
const phone = z.string().trim().max(20, 'Phone number is too long.')
  .regex(/^(\+?[0-9 ]{7,20})?$/, 'Phone number may contain only digits, spaces and +.').optional().default('');
const int = (min, max, label) => z.coerce.number({ error: `${label} must be a number.` }).int(`${label} must be a whole number.`)
  .min(min, `${label}: at least ${min}.`).max(max, `${label}: at most ${max}.`);
const checkbox = z.preprocess((v) => v === '1' || v === 'on' || v === true, z.boolean());

export const contactSchema = z.object({
  name: text(2, 80, 'Name'),
  email,
  phone,
  topic: z.enum(['general', 'expedition', 'donation', 'partnership'], { error: 'Choose a topic from the list.' }),
  message: text(10, 2000, 'Message'),
  consent: z.literal('1', { error: 'Please confirm that we may use your details to reply.' }),
  website: z.string().optional().default(''), // honeypot — people never see this field
});

const AMOUNTS = ['0', '10', '25', '50', '100', 'custom'];
export const registrationSchema = z.object({
  mode: z.enum(['register', 'donate'], { error: 'Choose whether you are booking or donating.' }),
  expedition: z.string().trim().max(80).optional().default(''),
  people: z.coerce.number().int().min(1).max(4).optional().default(1),
  experience: z.enum(['none', 'some', 'pro']).optional().default('none'),
  firstName: text(2, 60, 'First name'),
  lastName: text(2, 60, 'Last name'),
  email,
  phone,
  amount: z.enum(AMOUNTS, { error: 'Choose a donation amount.' }).optional().default('0'),
  customAmount: z.string().trim().optional().default(''),
  monthly: checkbox.optional().default(false),
  note: optional(500, 'Note'),
  terms: z.literal('1', { error: 'Please accept the terms.' }),
}).superRefine((d, ctx) => {
  if (d.mode === 'register' && !d.expedition) ctx.addIssue({ code: 'custom', path: ['expedition'], message: 'Choose an expedition.' });
  if (d.amount === 'custom') {
    const n = Number(d.customAmount);
    if (!Number.isInteger(n) || n < 1 || n > 10000) ctx.addIssue({ code: 'custom', path: ['customAmount'], message: 'Enter a whole amount from €1 to €10,000.' });
  }
  if (d.mode === 'donate' && d.amount === '0') ctx.addIssue({ code: 'custom', path: ['amount'], message: 'Choose an amount to donate.' });
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Password is required.' }).min(1, 'Password is required.').max(200),
});

const isoDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date as YYYY-MM-DD.')
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)), 'Invalid date.');
const lines = z.string().trim().max(3000).optional().default('');
export const expeditionSchema = z.object({
  name: text(2, 120, 'Name'),
  slug: z.string().trim().toLowerCase().max(80).regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, 'URL slug: lowercase letters, digits and hyphens.').optional().default(''),
  tagline: optional(220, 'Tagline'),
  description: text(20, 5000, 'Description'),
  region: z.enum(Object.keys(regions), { error: 'Choose a region.' }),
  place: text(2, 120, 'Location'),
  coords: optional(60, 'Coordinates'),
  depth: int(1, 11000, 'Depth'),
  days: int(1, 30, 'Duration'),
  price: int(0, 100000, 'Price'),
  date: isoDate,
  seats: int(1, 50, 'Seats'),
  seatsLeft: int(0, 50, 'Seats left'),
  temperature: optional(30, 'Water temperature'),
  visibility: optional(60, 'Visibility'),
  wreckType: optional(60, 'Vessel type'),
  wreckSank: optional(30, 'Lost'),
  wreckLength: optional(30, 'Length'),
  wreckFound: optional(30, 'Found'),
  program: lines,
  included: lines,
  popular: checkbox.optional().default(false),
  published: checkbox.optional().default(false),
}).refine((d) => d.seatsLeft <= d.seats, { path: ['seatsLeft'], message: 'Seats left cannot be more than seats in total.' });

// zod errors -> { field: 'message' } (first error per field)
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
