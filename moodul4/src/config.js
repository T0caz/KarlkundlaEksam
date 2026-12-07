// Seaded tulevad keskkonnamuutujatest (.env). Saladusi koodis ega Gitis ei hoita.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Node 21.7+ oskab .env faili ise lugeda (dotenv paketti pole vaja)
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile) && !process.env.NAUTILUS_SKIP_DOTENV) process.loadEnvFile(envFile);

const env = process.env;
const isTest = env.NODE_ENV === 'test';

export const config = {
  env: env.NODE_ENV || 'development',
  isProd: env.NODE_ENV === 'production',
  isTest,
  port: Number(env.PORT) || 3000,
  dbFile: env.DB_FILE || path.join(ROOT, 'database', 'nautilus.sqlite'),
  sessionSecret: env.SESSION_SECRET || (isTest ? 'test-secret-test-secret-test-secret' : ''),
  uploadDir: env.UPLOAD_DIR || path.join(ROOT, 'uploads'),
  admin: { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD, name: env.ADMIN_NAME || 'Administraator' },
  mail: {
    host: env.SMTP_HOST, port: Number(env.SMTP_PORT) || 587, user: env.SMTP_USER, pass: env.SMTP_PASS,
    from: env.MAIL_FROM || 'Nautilus <no-reply@nautilus-uurimisjaam.ee>', to: env.MAIL_TO || 'info@nautilus-uurimisjaam.ee',
  },
  trustProxy: env.TRUST_PROXY === '1',
  // https-i taga true; kohalikus Dockeris (http) saab välja lülitada: COOKIE_SECURE=0
  cookieSecure: env.COOKIE_SECURE ? env.COOKIE_SECURE === '1' : env.NODE_ENV === 'production',
};

if (!config.sessionSecret || config.sessionSecret.length < 32) {
  console.error('ERROR: SESSION_SECRET is missing or shorter than 32 characters. Copy .env.example to .env and fill it in.');
  process.exit(1);
}
