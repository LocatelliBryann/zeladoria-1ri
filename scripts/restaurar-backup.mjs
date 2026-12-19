// Restaura uma cópia de segurança (.json.gz baixada em Configurações) num banco Postgres VAZIO.
// Uso: POSTGRES_URL="postgres://..." node scripts/restaurar-backup.mjs zeladoria-2026-12-20.json.gz
// Antes, abra o app uma vez apontando para esse banco: ele cria as tabelas vazias.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import postgres from 'postgres';

const [arquivo] = process.argv.slice(2);
const url = process.env.POSTGRES_URL || process.env.DATABASE_URL;
if (!arquivo || !url) {
  console.error('Uso: POSTGRES_URL=... node scripts/restaurar-backup.mjs <arquivo.json.gz>');
  process.exit(1);
}

const backup = JSON.parse(gunzipSync(readFileSync(arquivo)).toString('utf8'));
if (backup.app !== 'zeladoria-1ri') throw new Error('Este arquivo não é uma cópia do sistema da zeladoria.');
const ORDEM = ['usuarios', 'config', 'itens', 'precos', 'pedidos', 'pedido_itens', 'pedido_eventos', 'pesagens'];
// Mesma limpeza do app: a URL da integração Supabase traz parâmetros que o Postgres não aceita.
const limpa = new URL(url);
for (const k of [...limpa.searchParams.keys()]) if (k !== 'sslmode') limpa.searchParams.delete(k);
const local = /localhost|127\.0\.0\.1/.test(url);
const sql = postgres(limpa.toString(), { prepare: false, max: 1, ssl: local ? false : 'require' });

await sql.begin(async (t) => {
  const [{ n }] = await t`SELECT (SELECT count(*) FROM pedidos) + (SELECT count(*) FROM pesagens) AS n`;
  if (Number(n) > 0) throw new Error('O banco de destino já tem pedidos ou pesagens. Use um banco vazio.');
  await t.unsafe(`TRUNCATE ${[...ORDEM].reverse().join(', ')} RESTART IDENTITY CASCADE`);
  for (const tabela of ORDEM) {
    const linhas = backup.tabelas[tabela] || [];
    for (const linha of linhas) await t`INSERT INTO ${t(tabela)} ${t(linha)}`;
    if (tabela !== 'config' && linhas.length) {
      await t.unsafe(`SELECT setval(pg_get_serial_sequence('${tabela}','id'), (SELECT max(id) FROM ${tabela}))`);
    }
    console.log(`${tabela}: ${linhas.length} linhas`);
  }
});
await sql.end();
console.log(`Cópia de ${backup.gerado_em} restaurada.`);
