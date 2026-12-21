import 'server-only';
import { gzipSync } from 'node:zlib';
import { del, get, list, put } from '@vercel/blob';
import { query } from './db';
import { hoje } from './formato';

// Ordem pensada para a restauração: cada tabela vem depois das que ela referencia.
export const TABELAS = ['usuarios', 'config', 'itens', 'precos', 'pedidos', 'pedido_itens', 'pedido_eventos', 'pesagens'];
const PASTA = 'backups/';
const MANTER = 12;

export function backupConfigurado() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export async function gerarBackup(sufixo = '') {
  const tabelas = {};
  for (const t of TABELAS) tabelas[t] = await query(`SELECT * FROM ${t} ORDER BY 1`);
  const conteudo = gzipSync(JSON.stringify({ app: 'zeladoria-1ri', versao: 1, gerado_em: new Date().toISOString(), tabelas }));
  const nome = `${PASTA}zeladoria-${hoje()}${sufixo ? `-${sufixo}` : ''}.json.gz`;
  await put(nome, conteudo, { access: 'private', contentType: 'application/gzip', addRandomSuffix: false, allowOverwrite: true });

  // Guarda as 12 cópias mais recentes (cerca de três meses de cópias semanais).
  const antigos = (await listarBackups()).slice(MANTER);
  if (antigos.length) await del(antigos.map((b) => b.url));
  return { nome, bytes: conteudo.length };
}

export async function listarBackups() {
  const { blobs } = await list({ prefix: PASTA, limit: 100 });
  return blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
}

export async function ultimoBackup() {
  return (await listarBackups())[0] || null;
}

export async function lerBackup(arquivo) {
  return get(`${PASTA}${arquivo}`, { access: 'private', useCache: false });
}
