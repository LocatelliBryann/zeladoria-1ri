import Link from 'next/link';
import { query } from '@/lib/db';
import { CATEGORIAS, dataBR, hoje, num, reais, unidadeTexto } from '@/lib/formato';
import Imprimir from '../Imprimir';

export const metadata = { title: 'Lista de compras' };
export const dynamic = 'force-dynamic';

export default async function ListaCompras() {
  const linhas = await query(
    `SELECT * FROM (
     SELECT COALESCE(NULLIF(pi.fornecedor,''), it.fornecedor, 'Sem fornecedor definido') AS fornecedor,
            pi.nome, pi.unidade, COALESCE(it.categoria, 'livre') AS categoria,
            sum(pi.quantidade) AS quantidade, it.ultimo_preco,
            array_agg(DISTINCT pi.pedido_id ORDER BY pi.pedido_id) AS pedidos,
            string_agg(NULLIF(pi.observacao,''), '; ') AS observacoes
     FROM pedido_itens pi
     JOIN pedidos p ON p.id = pi.pedido_id
     LEFT JOIN itens it ON it.id = pi.item_id
     WHERE p.status IN ('enviado','em_compra') AND pi.situacao = 'pendente'
     GROUP BY 1, pi.nome, pi.unidade, 4, it.ultimo_preco
     ) t ORDER BY fornecedor = 'Sem fornecedor definido', fornecedor, categoria, nome`,
  );
  const grupos = Object.entries(
    linhas.reduce((acc, l) => ((acc[l.fornecedor] ||= []).push(l), acc), {}),
  );
  const estimado = linhas.reduce((s, l) => s + (l.ultimo_preco ? Number(l.ultimo_preco) * Number(l.quantidade) : 0), 0);

  return (
    <main className="pagina">
      <div className="cabecalho">
        <div>
          <h1>Lista de compras</h1>
          <p className="suave" style={{ marginTop: 6 }}>Itens pendentes dos pedidos novos e em compra, somados e separados por fornecedor. Gerada em {dataBR(hoje())}.</p>
        </div>
        {linhas.length > 0 && <Imprimir />}
      </div>
      {linhas.length === 0 ? (
        <p className="secao">Nada para comprar agora. Os itens aparecem aqui quando chegam pedidos.</p>
      ) : (
        <>
          {grupos.map(([fornecedor, itens]) => (
            <section key={fornecedor} className="secao fornecedor-bloco">
              <h2 style={{ marginBottom: 12 }}>{fornecedor}</h2>
              <table className="tabela cartoes">
                <thead><tr><th>Item</th><th className="dir">Quantidade</th><th className="dir">Último preço</th><th>Pedidos</th></tr></thead>
                <tbody>
                  {itens.map((l, k) => (
                    <tr key={k}>
                      <td className="titulo-cartao">
                        <b>{l.nome}</b> <span className="suave pequeno">{CATEGORIAS[l.categoria] || 'Fora da lista'}</span>
                        {l.observacoes && <span className="suave pequeno" style={{ display: 'block' }}>{l.observacoes}</span>}
                      </td>
                      <td className="dir num" data-rotulo="Quantidade"><b>{num(l.quantidade)}</b> {unidadeTexto(l.quantidade, l.unidade)}</td>
                      <td className="dir num" data-rotulo="Último preço">{reais(l.ultimo_preco) || '—'}</td>
                      <td data-rotulo="Pedidos">{l.pedidos.map((p, j) => <span key={p}>{j > 0 && ', '}<Link href={`/painel/pedidos/${p}`}>nº {p}</Link></span>)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
          {estimado > 0 && <p style={{ marginTop: 16 }}><b>Estimativa pelo último preço: {reais(estimado)}</b> <span className="suave">(só dos itens com preço conhecido)</span></p>}
        </>
      )}
    </main>
  );
}
