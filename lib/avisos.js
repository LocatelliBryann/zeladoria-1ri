import 'server-only';
import { headers } from 'next/headers';
import { one } from './db';
import { destinatariosCompras, enviarEmail } from './email';

export async function urlBase() {
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host');
  const proto = h.get('x-forwarded-proto') || 'https';
  return `${proto}://${host}`;
}

export function webhookValido(url) {
  try {
    const u = new URL(url);
    return ['https:', 'http:'].includes(u.protocol) && u.pathname.includes('/hooks/');
  } catch {
    return false;
  }
}

export async function webhookRocket() {
  if (process.env.ROCKETCHAT_WEBHOOK_URL) return process.env.ROCKETCHAT_WEBHOOK_URL;
  const row = await one("SELECT valor FROM config WHERE chave = 'rocket_webhook'");
  return row?.valor || '';
}

// Webhook de entrada do Rocket.Chat: a mensagem sai pelo usuário robô configurado na integração.
export async function enviarRocket(texto, url) {
  const destino = url ?? (await webhookRocket());
  if (!destino) return { ok: false, motivo: 'Rocket.Chat não configurado' };
  if (!webhookValido(destino)) return { ok: false, motivo: 'URL do webhook inválida' };
  try {
    const r = await fetch(destino, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: texto }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return { ok: false, motivo: `Rocket.Chat respondeu ${r.status}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, motivo: err.name === 'TimeoutError' ? 'Rocket.Chat não respondeu (fora do ar ou só acessível na rede interna?)' : err.message };
  }
}

// Avisa o setor de compras por todos os canais configurados e diz quais funcionaram.
export async function avisarCompras({ assunto, html, texto, rocket }) {
  const [email, chat] = await Promise.all([
    enviarEmail({ para: await destinatariosCompras(), assunto, html: html || `<p>${texto}</p>`, texto }),
    enviarRocket(rocket || texto),
  ]);
  return { email, chat };
}
