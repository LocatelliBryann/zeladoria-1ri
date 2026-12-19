import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import { query } from '@/lib/db';
import { SITUACAO_ITEM, dataBR, dataHoraBR, quantidadeTexto } from '@/lib/formato';
import { cancelarMeuPedido } from '../../acoes/pedidos';
import Etapas from '../../componentes/Etapas';
import { BotaoEnviar } from '../../componentes/Formulario';
import Recebimento from '../../componentes/Recebimento';

export const metadata = { title: 'Meus pedidos' };
export const dynamic = 'force-dynamic';

export default async function MeusPedidos() {
  const usuario = await exigirUsuario('zeladora', 'admin');
  const pedidos = await query(
    `SELECT p.id, p.status, p.observacao, p.criado_em, to_char(p.recebido_em,'YYYY-MM-DD') AS recebido,
            p.recebido_obs, r.nome AS recebeu
     FROM pedidos p LEFT JOIN usuarios r ON r.id = p.recebido_por
     WHERE p.usuario_id = $1 ORDER BY p.id DESC LIMIT 30`,
    [usuario.id],
  );
  const itens = pedidos.length
    ? await query('SELECT pedido_id, nome, unidade, quantidade, situacao FROM pedido_itens WHERE pedido_id = ANY($1::int[]) ORDER BY id', [pedidos.map((p) => p.id)])
    : [];

  return (
    <main className="pagina">
      <Link href="/app" className="voltar">‹ Início</Link>
      <div className="cabecalho">
        <h1>Meus pedidos</h1>
        <Link href="/app/pedido" className="botao">Fazer um pedido</Link>
      </div>
      {pedidos.length === 0 ? (
        <p className="secao">Você ainda não fez nenhum pedido. Quando algo faltar, toque em Fazer um pedido.</p>
      ) : (
        pedidos.map((p) => {
          const mostrarSituacao = ['em_compra', 'comprado', 'recebido'].includes(p.status);
          return (
            <section key={p.id} className="secao pilha" style={{ '--gap': '16px' }}>
              <div>
                <h2>Pedido nº {p.id}</h2>
                <p className="suave">
                  Enviado em {dataHoraBR(p.criado_em)}
                  {p.recebido ? `. Chegou em ${dataBR(p.recebido)}${p.recebeu ? `, recebido por ${p.recebeu}` : ''}.` : ''}
                </p>
              </div>
              <Etapas status={p.status} />
              <ul className="lista-simples" style={{ border: 0 }}>
                {itens.filter((i) => i.pedido_id === p.id).map((i, idx) => (
                  <li key={idx} style={{ padding: '10px 0' }}>
                    <span>
                      {i.nome} <span className="suave num">({quantidadeTexto(i.quantidade, i.unidade)})</span>
                      {mostrarSituacao && i.situacao === 'nao_tem' && (
                        <span className="nao-tinha">Compras não encontrou. Se ainda precisar, peça de novo.</span>
                      )}
                    </span>
                    {mostrarSituacao && <span className={`selo ${i.situacao}`}>{SITUACAO_ITEM[i.situacao]}</span>}
                  </li>
                ))}
              </ul>
              {p.observacao && <p className="suave">Recado: {p.observacao}</p>}
              {p.recebido_obs && <p className="aviso atencao">Faltou na entrega: {p.recebido_obs}</p>}
              {['em_compra', 'comprado'].includes(p.status) && <Recebimento pedidoId={p.id} />}
              {p.status === 'enviado' && (
                <details>
                  <summary className="botao texto" style={{ color: 'var(--bad)' }}>Cancelar este pedido</summary>
                  <form action={cancelarMeuPedido.bind(null, p.id)} className="linha" style={{ marginTop: 8 }}>
                    <span>Compras ainda não começou a comprar. Quer mesmo cancelar?</span>
                    <BotaoEnviar className="botao perigo" pendente="Cancelando…">Sim, cancelar pedido</BotaoEnviar>
                  </form>
                </details>
              )}
            </section>
          );
        })
      )}
    </main>
  );
}
