// Rota TEMPORÁRIA para apagar os registros de teste antes do início do uso real.
// Protegida pelo CRON_SECRET. Será removida logo depois da limpeza.
import { backupConfigurado, gerarBackup } from '@/lib/backup';
import { query, tx } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function autorizado(req) {
  const s = process.env.CRON_SECRET;
  return s && req.headers.get('authorization') === `Bearer ${s}`;
}

async function resumo() {
  return {
    pedidos: await query(`SELECT p.id, p.criado_em, u.nome AS solicitante, p.status,
        (SELECT count(*)::int FROM pedido_itens i WHERE i.pedido_id = p.id) AS itens,
        (SELECT count(*)::int FROM pedido_itens i WHERE i.pedido_id = p.id AND i.preco_pago IS NOT NULL) AS com_preco
      FROM pedidos p JOIN usuarios u ON u.id = p.usuario_id ORDER BY p.id`),
    pesagens: await query(`SELECT g.id, g.data, g.criado_em, u.nome, g.papel, g.plastico, g.metal, g.vidro, g.cancelada
      FROM pesagens g JOIN usuarios u ON u.id = g.usuario_id ORDER BY g.id`),
    precos_de_pedidos: await query(`SELECT pr.id, pr.item_id, it.nome, pr.data, pr.preco, pr.origem
      FROM precos pr JOIN itens it ON it.id = pr.item_id WHERE pr.origem LIKE 'pedido %' ORDER BY pr.id`),
    itens_criados_depois: await query(`SELECT id, nome, categoria, criado_em FROM itens
      WHERE criado_em > (SELECT min(criado_em) + interval '1 minute' FROM itens) ORDER BY id`),
    usuarios: await query('SELECT id, nome, login, papel, ativo, criado_em FROM usuarios ORDER BY id'),
  };
}

export async function GET(req) {
  if (!autorizado(req)) return Response.json({ erro: 'não autorizado' }, { status: 401 });
  return Response.json(await resumo());
}

// Apaga TODOS os pedidos e pesagens (o sistema ainda não está em uso), os preços que vieram
// desses pedidos e devolve a cada item o último preço da planilha. Faz uma cópia antes.
export async function POST(req) {
  if (!autorizado(req)) return Response.json({ erro: 'não autorizado' }, { status: 401 });
  const corpo = await req.json().catch(() => ({}));
  if (corpo.confirmar !== 'APAGAR-TESTES') return Response.json({ erro: 'confirmação ausente' }, { status: 400 });
  if (!backupConfigurado()) return Response.json({ erro: 'sem Blob para a cópia de segurança' }, { status: 500 });
  const copia = await gerarBackup('antes-da-limpeza');
  const antes = await resumo();
  await tx(async (t) => {
    const afetados = (await t.query("SELECT DISTINCT item_id FROM precos WHERE origem LIKE 'pedido %'")).map((r) => r.item_id);
    await t.query("DELETE FROM precos WHERE origem LIKE 'pedido %'");
    for (const id of afetados) {
      await t.query(`UPDATE itens SET ultimo_preco = (SELECT preco FROM precos WHERE item_id = $1 ORDER BY data DESC, id DESC LIMIT 1)
        WHERE id = $1`, [id]);
    }
    await t.query('TRUNCATE pedido_eventos, pedido_itens, pedidos, pesagens RESTART IDENTITY');
    await t.query('DELETE FROM login_falhas');
  });
  const depois = await resumo();
  return Response.json({
    copia,
    apagados: { pedidos: antes.pedidos.length, pesagens: antes.pesagens.length, precos: antes.precos_de_pedidos.length },
    restantes: { pedidos: depois.pedidos.length, pesagens: depois.pesagens.length, precos_de_pedidos: depois.precos_de_pedidos.length },
  });
}
