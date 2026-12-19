import { backupConfigurado, gerarBackup, ultimoBackup } from '@/lib/backup';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;

// Roda uma vez por dia (vercel.json). A consulta mantém o banco da Supabase ativo,
// e uma vez por semana sai uma cópia de segurança para o Blob privado.
export async function GET(req) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || req.headers.get('authorization') !== `Bearer ${segredo}`) {
    return Response.json({ erro: 'não autorizado' }, { status: 401 });
  }
  const [{ agora }] = await query('SELECT now() AS agora');
  const resultado = { banco: 'ok', agora };
  if (backupConfigurado()) {
    const ultimo = await ultimoBackup();
    if (!ultimo || Date.now() - new Date(ultimo.uploadedAt).getTime() > SETE_DIAS - 3600_000) {
      resultado.backup = await gerarBackup();
    } else {
      resultado.backup = `em dia (${ultimo.pathname})`;
    }
  } else {
    resultado.backup = 'Blob não configurado';
  }
  return Response.json(resultado);
}
