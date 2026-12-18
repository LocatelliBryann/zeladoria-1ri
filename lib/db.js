import 'server-only';
import { ensureSchema } from './schema';

// Guardado no globalThis porque o Next pode carregar este módulo mais de uma vez
// (renderização e server actions), e todas as cópias precisam usar a mesma conexão.
const G = globalThis;

function cleanUrl(raw) {
  // A integração Supabase/Vercel adiciona parâmetros que o Postgres não reconhece (ex.: supa=...).
  const url = new URL(raw);
  for (const key of [...url.searchParams.keys()]) {
    if (key !== 'sslmode') url.searchParams.delete(key);
  }
  return url.toString();
}

async function createClient() {
  const url = process.env.POSTGRES_URL || process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import('postgres');
    const local = /localhost|127\.0\.0\.1/.test(url);
    const sql = postgres(cleanUrl(url), {
      prepare: false,
      max: Number(process.env.DB_POOL_MAX || 5),
      idle_timeout: 20,
      ssl: local ? false : 'require',
      types: { numeric: { to: 1700, from: [1700], serialize: (x) => String(x), parse: (x) => Number(x) } },
    });
    const wrap = (s) => ({ query: (text, params = []) => s.unsafe(text, params) });
    return { ...wrap(sql), tx: (fn) => sql.begin((t) => fn(wrap(t))) };
  }
  if (process.env.VERCEL) {
    throw new Error('Banco de dados não configurado: conecte o Postgres (POSTGRES_URL) ao projeto na Vercel.');
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite(process.env.PGLITE_DIR || './.pglite');
  const wrap = (d) => ({
    query: async (text, params = []) => {
      const res = await d.query(text, params);
      return res.rows.map((row) => {
        for (const f of res.fields) if (f.dataTypeID === 1700 && row[f.name] != null) row[f.name] = Number(row[f.name]);
        return row;
      });
    },
  });
  return { ...wrap(db), tx: (fn) => db.transaction((t) => fn(wrap(t))) };
}

export async function db() {
  if (!G.__zeladoriaDb) {
    G.__zeladoriaDb = (async () => {
      const client = await createClient();
      await ensureSchema(client);
      return client;
    })().catch((err) => {
      G.__zeladoriaDb = undefined;
      throw err;
    });
  }
  return G.__zeladoriaDb;
}

export async function query(text, params) {
  return (await db()).query(text, params);
}

export async function one(text, params) {
  return (await query(text, params))[0] ?? null;
}

export async function tx(fn) {
  return (await db()).tx(fn);
}
