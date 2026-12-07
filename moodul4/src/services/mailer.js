// E-kirjade saatmine. Kui SMTP pole seadistatud (.env), logitakse kiri konsooli.
import nodemailer from 'nodemailer';
import { config } from '../config.js';

let transport = null;
if (config.mail.host) {
  transport = nodemailer.createTransport({
    host: config.mail.host, port: config.mail.port, secure: config.mail.port === 465,
    auth: config.mail.user ? { user: config.mail.user, pass: config.mail.pass } : undefined,
  });
}

export async function sendMail({ to, subject, text, replyTo }) {
  if (!transport) {
    if (!config.isTest) console.log(`[email, SMTP not configured] -> ${to}: ${subject}\n${text}\n`);
    return false;
  }
  try {
    await transport.sendMail({ from: config.mail.from, to, subject, text, replyTo });
    return true;
  } catch (e) {
    console.error('E-kirja saatmine ebaõnnestus:', e.message);
    return false;
  }
}
