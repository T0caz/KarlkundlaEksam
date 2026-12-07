// Piltide üleslaadimine ja serveripoolne optimeerimine (sharp):
// iga pilt -> 4 laiust (480/800/1200/1600) × WebP + AVIF, metaandmed eemaldatakse.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import sharp from 'sharp';
import { config } from '../config.js';

const WIDTHS = [480, 800, 1200, 1600];
const TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 6, fields: 60 },
  fileFilter: (req, file, cb) => {
    if (TYPES.has(file.mimetype)) return cb(null, true);
    req.fileValidationError = 'Only JPG, PNG, WebP and AVIF images are allowed.';
    return cb(null, false);
  },
});

// Tagastab baasnime (nt "u/1733412345-ab12cd"), mida mall kasutab: /img/u/<nimi>-800.webp
export async function processImage(buffer) {
  const meta = await sharp(buffer).metadata(); // viskab vea, kui fail pole päris pilt
  if (!meta.width || meta.width < 300) throw new Error('Image is too small (at least 300 px wide).');
  fs.mkdirSync(config.uploadDir, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  for (const w of WIDTHS) {
    const base = sharp(buffer).rotate().resize({ width: w, height: Math.round(w / 1.6), fit: 'cover', withoutEnlargement: false });
    await base.clone().webp({ quality: 78 }).toFile(path.join(config.uploadDir, `${name}-${w}.webp`));
    await base.clone().avif({ quality: 52, effort: 4 }).toFile(path.join(config.uploadDir, `${name}-${w}.avif`));
  }
  return `u/${name}`;
}

export function deleteImageFiles(baseName) {
  if (!baseName.startsWith('u/')) return; // staatilisi pilte ei kustuta
  const name = path.basename(baseName.slice(2));
  for (const w of WIDTHS) for (const ext of ['webp', 'avif']) fs.rmSync(path.join(config.uploadDir, `${name}-${w}.${ext}`), { force: true });
}
