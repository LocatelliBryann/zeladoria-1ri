import Link from 'next/link';
import { notFound } from 'next/navigation';
import { query, one } from '@/lib/db';
import { SITUACAO_ITEM, STATUS_PEDIDO, dataBR, dataHoraBR, num, reais, unidadeTexto } from '@/lib/formato';
import { adicionarAoCatalogo, mudarStatus, salvarItensPedido } from '../../../acoes/pedidos';
import { BotaoEnviar } from '../../../componentes/Formulario';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  return { title: `Pedido nº ${(await params).id}` };
}

const PROXIMO = {
  enviado: { status: 'em_compra', rotulo: 'Começar a compra' },
  em_compra: { status: 'comprado', rotulo: 'Marcar como comprado' },
  comprado: { status: 'recebido', rotulo: 'Registrar recebimento' },
};

export default async function PedidoDetalhe({ params }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const pedido = await one(
    `SELECT p.*, to_char(p.recebido_em,'YYYY-MM-DD') AS recebido, u.nome AS solicitante, r.nome AS recebeu
     FROM pedidos p JOIN usuarios u ON u.id = p.usuario_id LEFT JOIN usuarios r ON r.id = p.recebido_por WHERE p.id = $1`,
    [id],
  );
  if (!pedido) notFound();
  const itens = await query(
    `SELECT pi.*, it.ultimo_preco, it.fornecedor AS fornecedor_padrao
     FROM pedido_itens pi LEFT JOIN itens it ON it.id = pi.item_id
     WHERE pi.pedido_id = $1 ORDER BY pi.id`,
    [id],
  );
  const eventos = await query(
    `SELECT e.acao, e.detalhe, e.criado_em, u.nome FROM pedido_eventos e LEFT JOIN usuarios u ON u.id = e.usuario_id
     WHERE e.pedido_id = $1 ORDER BY e.id DESC`,
    [id],
  );
  const total = itens.reduce((s, i) => s + (i.situacao === 'comprado' && i.preco_pago ? Number(i.preco_pago) * Number(i.quantidade) : 0), 0);
  const livres = itens.filter((i) => i.fora_do_catalogo);
  const proximo = PROXIMO[pedido.status];
  const aberto = !['recebido', 'cancelado'].includes(pedido.status);

  return (
    <main className="pagina">
      <Link href="/painel/pedidos" className="voltar">‹ Pedidos</Link>
      <div className="cabecalho">
        <div>
          <h1>Pedido nº {pedido.id} <span className={`selo ${pedido.status}`} style={{ fontSize: 16, verticalAlign: 'middle' }}>{STATUS_PEDIDO[pedido.status]}</span></h1>
          <p className="suave" style={{ marginTop: 6 }}>
            Enviado por {pedido.solicitante} em {dataHoraBR(pedido.criado_em)}
            {pedido.recebido ? `. Recebido em ${dataBR(pedido.recebido)}${pedido.recebeu ? ` por ${pedido.recebeu}` : ''}.` : ''}
          </p>
        </div>
        {proximo && (
          <form action={mudarStatus.bind(null, pedido.id, proximo.status)}>
            <BotaoEnviar className="botao ok">{proximo.rotulo}</BotaoEnviar>
          </form>
        )}
      </div>

      {pedido.observacao && <p className="aviso atencao" style={{ marginBottom: 20 }}>Recado: {pedido.observacao}</p>}
      {pedido.recebido_obs && <p className="aviso erro" style={{ marginBottom: 20 }}>Chegou faltando: {pedido.recebido_obs}</p>}

      <div className="duas-colunas">
        <div>
          {/* A key força o formulário a remontar com os valores salvos depois de cada envio. */}
          <form action={salvarItensPedido.bind(null, pedido.id)} key={new Date(pedido.atualizado_em).getTime()}>
            <div className="tabela-wrap">
              <table className="tabela cartoes">
                <thead>
                  <tr><th>Item</th><th className="dir">Qtd.</th><th>Situação</th><th>Preço un. pago</th><th>Fornecedor</th></tr>
                </thead>
                <tbody>
                  {itens.map((i) => (
                    <tr key={i.id}>
                      <td className="titulo-cartao">
                        <b>{i.nome}</b>
                        {i.fora_do_catalogo && <span className="selo em_compra" style={{ marginLeft: 8 }}>fora da lista</span>}
                        {i.observacao && <span className="suave pequeno" style={{ display: 'block' }}>{i.observacao}</span>}
                        {i.ultimo_preco && <span className="suave pequeno" style={{ display: 'block' }}>Último preço: {reais(i.ultimo_preco)}</span>}
                      </td>
                      <td className="dir num" style={{ whiteSpace: 'nowrap' }} data-rotulo="Quantidade"><b>{num(i.quantidade)}</b> {unidadeTexto(i.quantidade, i.unidade)}</td>
                      <td data-rotulo="Situação">
                        <select name={`situacao_${i.id}`} defaultValue={i.situacao} className="campo" style={{ minWidth: 140 }} disabled={!aberto} aria-label={`Situação de ${i.nome}`}>
                          {Object.entries(SITUACAO_ITEM).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                      </td>
                      <td data-rotulo="Preço un. pago">
                        <input name={`preco_${i.id}`} className="campo num" inputMode="decimal" defaultValue={i.preco_pago != null ? Number(i.preco_pago).toFixed(2).replace('.', ',') : ''} placeholder="R$" style={{ width: 110 }} disabled={!aberto} aria-label={`Preço pago de ${i.nome}`} />
                      </td>
                      <td data-rotulo="Fornecedor">
                        <input name={`fornecedor_${i.id}`} className="campo" defaultValue={i.fornecedor || i.fornecedor_padrao || ''} placeholder="Ex.: Giassi" style={{ width: 150 }} disabled={!aberto} aria-label={`Fornecedor de ${i.nome}`} />
                      </td>
                    </tr>
                  ))}
                </tbody>
                {total > 0 && (
                  <tfoot><tr><td colSpan={3} className="titulo-cartao">Total dos itens comprados</td><td colSpan={2} className="num">{reais(total)}</td></tr></tfoot>
                )}
              </table>
            </div>
            {aberto && (
              <div className="linha" style={{ marginTop: 16 }}>
                <BotaoEnviar>Salvar itens</BotaoEnviar>
                <span className="suave pequeno">O preço pago vira o último preço do item no catálogo.</span>
              </div>
            )}
          </form>

          {livres.length > 0 && (
            <section className="secao" style={{ marginTop: 20 }}>
              <h2 style={{ marginBottom: 8 }}>Itens fora da lista</h2>
              <p className="suave" style={{ marginBottom: 12 }}>Se for um item que vai se repetir, coloque no catálogo para a equipe dos serviços gerais encontrar da próxima vez.</p>
              {livres.map((i) => (
                <form key={i.id} action={adicionarAoCatalogo.bind(null, i.id)} className="linha" style={{ padding: '8px 0' }}>
                  <b style={{ minWidth: 220 }}>{i.nome}</b>
                  <select name="categoria" className="campo" style={{ width: 200 }} aria-label="Categoria">
                    <option value="limpeza">Limpeza</option>
                    <option value="copa">Copa e cozinha</option>
                  </select>
                  <BotaoEnviar className="botao claro mini">Adicionar ao catálogo</BotaoEnviar>
                </form>
              ))}
            </section>
          )}
        </div>

        <aside className="pilha">
          <section className="secao">
            <h2 style={{ marginBottom: 16 }}>Histórico</h2>
            <ol className="linha-tempo">
              {eventos.map((e, k) => (
                <li key={k}>
                  <b>{e.acao}</b>
                  {e.detalhe && <span style={{ display: 'block' }}>{e.detalhe}</span>}
                  <span className="suave pequeno" style={{ display: 'block' }}>{dataHoraBR(e.criado_em)}{e.nome ? `, ${e.nome}` : ''}</span>
                </li>
              ))}
            </ol>
          </section>
          {aberto && (
            <details className="secao">
              <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Cancelar pedido</summary>
              <form action={mudarStatus.bind(null, pedido.id, 'cancelado')} className="pilha" style={{ marginTop: 12, '--gap': '12px' }}>
                <label className="rotulo" htmlFor="motivo">Motivo</label>
                <input id="motivo" name="motivo" className="campo" required maxLength={300} placeholder="Ex.: pedido em duplicidade" />
                <BotaoEnviar className="botao perigo">Cancelar pedido</BotaoEnviar>
              </form>
            </details>
          )}
        </aside>
      </div>
    </main>
  );
}
