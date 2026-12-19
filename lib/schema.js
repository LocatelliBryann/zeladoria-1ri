import catalogo from '@/data/catalogo.json';

const DDL = `
CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  login TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  papel TEXT NOT NULL CHECK (papel IN ('zeladora','compras','admin')),
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS sessao_versao INT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS login_falhas (
  login TEXT PRIMARY KEY,
  tentativas INT NOT NULL DEFAULT 0,
  bloqueado_ate TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS itens (
  id SERIAL PRIMARY KEY,
  categoria TEXT NOT NULL CHECK (categoria IN ('limpeza','copa')),
  nome TEXT NOT NULL,
  unidade TEXT NOT NULL DEFAULT 'un',
  fornecedor TEXT,
  ultimo_preco NUMERIC(10,2),
  ordem INT NOT NULL DEFAULT 0,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS precos (
  id SERIAL PRIMARY KEY,
  item_id INT NOT NULL REFERENCES itens(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  preco NUMERIC(10,2) NOT NULL,
  origem TEXT NOT NULL DEFAULT 'compra'
);
CREATE INDEX IF NOT EXISTS precos_item_idx ON precos(item_id, data);

CREATE TABLE IF NOT EXISTS pedidos (
  id SERIAL PRIMARY KEY,
  usuario_id INT NOT NULL REFERENCES usuarios(id),
  status TEXT NOT NULL DEFAULT 'enviado' CHECK (status IN ('enviado','em_compra','comprado','recebido','cancelado')),
  observacao TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  recebido_em DATE
);

ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS recebido_por INT REFERENCES usuarios(id);
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS recebido_obs TEXT;

CREATE TABLE IF NOT EXISTS pedido_itens (
  id SERIAL PRIMARY KEY,
  pedido_id INT NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  item_id INT REFERENCES itens(id),
  nome TEXT NOT NULL,
  unidade TEXT NOT NULL,
  quantidade NUMERIC(10,2) NOT NULL CHECK (quantidade > 0),
  observacao TEXT,
  fora_do_catalogo BOOLEAN NOT NULL DEFAULT FALSE,
  situacao TEXT NOT NULL DEFAULT 'pendente' CHECK (situacao IN ('pendente','comprado','nao_tem')),
  preco_pago NUMERIC(10,2),
  fornecedor TEXT
);
CREATE INDEX IF NOT EXISTS pedido_itens_pedido_idx ON pedido_itens(pedido_id);

CREATE TABLE IF NOT EXISTS pedido_eventos (
  id SERIAL PRIMARY KEY,
  pedido_id INT NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  usuario_id INT REFERENCES usuarios(id),
  acao TEXT NOT NULL,
  detalhe TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pesagens (
  id SERIAL PRIMARY KEY,
  usuario_id INT NOT NULL REFERENCES usuarios(id),
  data DATE NOT NULL,
  papel NUMERIC(8,2) NOT NULL DEFAULT 0,
  plastico NUMERIC(8,2) NOT NULL DEFAULT 0,
  metal NUMERIC(8,2) NOT NULL DEFAULT 0,
  vidro NUMERIC(8,2) NOT NULL DEFAULT 0,
  observacao TEXT,
  assinatura TEXT NOT NULL,
  hash TEXT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  cancelada BOOLEAN NOT NULL DEFAULT FALSE,
  cancelada_por INT REFERENCES usuarios(id),
  cancelada_motivo TEXT,
  cancelada_em TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS pesagens_data_idx ON pesagens(data);

CREATE TABLE IF NOT EXISTS config (
  chave TEXT PRIMARY KEY,
  valor TEXT
);
`;

const CONFIG_PADRAO = {
  emails_compras: '',
  form_codigo: 'F-ADM-014',
  form_data: '23/01/2013',
  form_revisao: '01',
  form_revisado_em: '04/09/2019',
};

async function seedCatalogo(client) {
  for (const [i, it] of catalogo.entries()) {
    const [row] = await client.query(
      `INSERT INTO itens (categoria, nome, unidade, fornecedor, ultimo_preco, ordem)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [it.categoria, it.nome, it.unidade, it.fornecedor, it.ultimo_preco, i],
    );
    for (const h of it.historico) {
      await client.query(
        `INSERT INTO precos (item_id, data, preco, origem) VALUES ($1,$2,$3,'planilha')`,
        [row.id, `${h.mes}-01`, h.preco],
      );
    }
  }
}

export async function ensureSchema(client) {
  await client.tx(async (t) => {
    // O lock evita corrida quando duas instâncias sobem ao mesmo tempo.
    await t.query('SELECT pg_advisory_xact_lock(20261218)');
    for (const stmt of DDL.split(';').map((s) => s.trim()).filter(Boolean)) {
      await t.query(stmt);
    }
    for (const [chave, valor] of Object.entries(CONFIG_PADRAO)) {
      await t.query('INSERT INTO config (chave, valor) VALUES ($1,$2) ON CONFLICT (chave) DO NOTHING', [chave, valor]);
    }
    const [{ n }] = await t.query('SELECT count(*)::int AS n FROM itens');
    if (n === 0) await seedCatalogo(t);
  });
}
