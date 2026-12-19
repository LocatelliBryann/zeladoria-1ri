import 'server-only';
import nodemailer from 'nodemailer';
import { one } from './db';
import { CID_LOGO } from './email-modelos';
import { LOGO_EMAIL } from './logo-email';

export function emailConfigurado() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function destinatariosCompras() {
  const row = await one("SELECT valor FROM config WHERE chave = 'emails_compras'");
  return (row?.valor || '')
    .split(/[,;\s]+/)
    .map((e) => e.trim())
    .filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));
}

export async function enviarEmail({ para, assunto, html, texto }) {
  if (!emailConfigurado()) return { ok: false, motivo: 'SMTP não configurado' };
  if (!para?.length) return { ok: false, motivo: 'Nenhum e-mail de compras cadastrado' };
  const porta = Number(process.env.SMTP_PORT || 465);
  const transporte = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: porta,
    secure: porta === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  try {
    await transporte.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to: para.join(', '),
      subject: assunto,
      html,
      text: texto,
      attachments: html?.includes(`cid:${CID_LOGO}`)
        ? [{ filename: 'logo.png', content: Buffer.from(LOGO_EMAIL.base64, 'base64'), cid: CID_LOGO, contentDisposition: 'inline' }]
        : [],
    });
    return { ok: true };
  } catch (err) {
    console.error('Falha ao enviar e-mail:', err.message);
    return { ok: false, motivo: err.message };
  }
}

