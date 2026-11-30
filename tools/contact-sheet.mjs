// Abiskript: teeb kõigist piltidest ülevaatepildi (kontaktlehe)
import fs from 'node:fs'; import sharp from 'sharp';
const [dir, out, cols = 4, tw = 400] = process.argv.slice(2);
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png') && !f.startsWith('_')).sort();
const th = Math.round(tw * 0.625); const C = +cols; const rows = Math.ceil(files.length / C);
const tiles = await Promise.all(files.map(async (f, i) => ({ input: await sharp(`${dir}/${f}`).resize(+tw, th, { fit: 'contain', background: '#222' }).toBuffer(), left: (i % C) * (+tw + 6), top: Math.floor(i / C) * (th + 6) })));
await sharp({ create: { width: C * (+tw + 6), height: rows * (th + 6), channels: 3, background: '#333' } }).composite(tiles).png().toFile(out);
console.log(files.join(', '));
