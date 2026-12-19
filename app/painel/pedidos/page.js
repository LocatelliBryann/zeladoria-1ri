import Link from 'next/link';
import { query } from '@/lib/db';
import { STATUS_PEDIDO, dataHoraBR, mesAtual } from '@/lib/formato';

export const metadata = { title: 'Pedidos' };
export const dynamic = 'force-dynamic';

const FILTROS = [
  { chave: 'abertos', nome: 'Em aberto', status: ['enviado', 'em_compra', 'comprado'] },
  { chave: 'enviado', nome: 'Novos', status: ['enviado'] },
  { chave: 'recebido', nome: 'Recebidos', status: ['recebido'] },
  { chave: 'cancelado', nome: 'Cancelados', status: ['cancelado'] },
  { chave: 'todos', nome: 'Todos', status: Object.keys(STATUS_PEDIDO) },
];

export default async function Pedidos({ searchParams }) {
  const { f = 'abertos' } = await searchParams;
  const filtro = FILTROS.find((x) => x.chave === f) || FILTROS[0];
  const pedidos = await query(
    `SELECT p.id, p.status, p.criado_em, p.observacao, u.nome AS solicitante,
            count(i.id)::int AS itens,
            count(*) FILTER (WHERE i.fora_do_catalogo)::int AS livres,
            string_agg(i.nome, ', ' ORDER BY i.id) AS resumo
     FROM pedidos p JOIN usuarios u ON u.id = p.usuario_id JOIN pedido_itens i ON i.pedido_id = p.id
     WHERE p.status = ANY($1::text[])
     GROUP BY p.id, u.nome ORDER BY p.id DESC LIMIT 200`,
    [filtro.status],
  );

  return (
    <main className="pagina">
      <div className="cabecalho">
        <h1>Pedidos</h1>
        <form action="/painel/exportar/pedidos" method="get" className="linha">
          <label className="oculto" htmlFor="mes-exportar">Mês para exportar</label>
          <input id="mes-exportar" type="month" name="mes" defaultValue={mesAtual()} className="campo" style={{ width: 190 }} required />
          <button type="submit" className="botao claro">Baixar Excel do mês</button>
        </form>
      </div>
      <nav className="filtros" aria-label="Filtrar pedidos">
        {FILTROS.map((x) => (
          <Link key={x.chave} href={`/painel/pedidos?f=${x.chave}`} aria-current={x.chave === filtro.chave ? 'true' : undefined}>{x.nome}</Link>
        ))}
      </nav>
      {pedidos.length === 0 ? (
        <p className="secao">Nenhum pedido aqui. Quando alguém dos serviços gerais enviar um pedido, ele aparece nesta lista e chega por e-mail.</p>
      ) : (
        <div className="tabela-wrap">
          <table className="tabela cartoes">
            <thead><tr><th>Nº</th><th>Enviado em</th><th>Por</th><th>Itens</th><th>Status</th></tr></thead>
            <tbody>
              {pedidos.map((p) => (
                <tr key={p.id}>
                  <td data-rotulo="Pedido"><Link href={`/painel/pedidos/${p.id}`}><b>{p.id}</b></Link></td>
                  <td className="num" style={{ whiteSpace: 'nowrap' }} data-rotulo="Enviado em">{dataHoraBR(p.criado_em)}</td>
                  <td data-rotulo="Por">{p.solicitante}</td>
                  <td className="bloco-cartao" data-rotulo="Itens">
                    <Link href={`/painel/pedidos/${p.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                      <b>{p.itens} {p.itens === 1 ? 'item' : 'itens'}</b>
                      {p.livres > 0 && <span className="selo em_compra" style={{ marginLeft: 8 }}>{p.livres} fora da lista</span>}
                      <span className="suave pequeno" style={{ display: 'block', maxWidth: 520, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.resumo}</span>
                    </Link>
                  </td>
                  <td data-rotulo="Status"><span className={`selo ${p.status}`}>{STATUS_PEDIDO[p.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
