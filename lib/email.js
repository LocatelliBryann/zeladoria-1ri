import 'server-only';
import nodemailer from 'nodemailer';
import { one } from './db';
import { unidadeTexto } from './formato';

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
    });
    return { ok: true };
  } catch (err) {
    console.error('Falha ao enviar e-mail:', err.message);
    return { ok: false, motivo: err.message };
  }
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function htmlPedido({ pedido, itens, solicitante, link }) {
  const linhas = itens
    .map(
      (i) => `<tr>
        <td style="padding:8px 12px;border-bottom:1px solid #e3e7ee">${esc(i.nome)}${i.fora_do_catalogo ? ' <em style="color:#8a5a00">(fora do catálogo)</em>' : ''}${i.observacao ? `<div style="color:#5b6577;font-size:13px">${esc(i.observacao)}</div>` : ''}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e3e7ee;text-align:right;white-space:nowrap"><b>${esc(String(i.quantidade).replace('.', ','))}</b> ${esc(unidadeTexto(i.quantidade, i.unidade))}</td>
      </tr>`,
    )
    .join('');
  return `<div style="font-family:Arial,Helvetica,sans-serif;color:#15284a;max-width:560px">
    <h2 style="margin:0 0 4px">Pedido nº ${pedido.id}</h2>
    <p style="margin:0 0 16px;color:#5b6577">Enviado por ${esc(solicitante)}</p>
    <table style="border-collapse:collapse;width:100%">${linhas}</table>
    ${pedido.observacao ? `<p style="margin:16px 0 0"><b>Observação:</b> ${esc(pedido.observacao)}</p>` : ''}
    <p style="margin:24px 0"><a href="${esc(link)}" style="background:#15284a;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Abrir no painel de compras</a></p>
  </div>`;
}
