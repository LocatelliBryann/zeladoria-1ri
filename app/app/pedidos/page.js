import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import { query } from '@/lib/db';
import { STATUS_PEDIDO, SITUACAO_ITEM, dataBR, dataHoraBR, num } from '@/lib/formato';

export const metadata = { title: 'Meus pedidos' };
export const dynamic = 'force-dynamic';

export default async function MeusPedidos() {
  const usuario = await exigirUsuario('zeladora', 'admin');
  const pedidos = await query(
    'SELECT id, status, observacao, criado_em, recebido_em FROM pedidos WHERE usuario_id = $1 ORDER BY id DESC LIMIT 30',
    [usuario.id],
  );
  const itens = pedidos.length
    ? await query('SELECT pedido_id, nome, unidade, quantidade, situacao, fora_do_catalogo FROM pedido_itens WHERE pedido_id = ANY($1::int[]) ORDER BY id', [pedidos.map((p) => p.id)])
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
        pedidos.map((p) => (
          <section key={p.id} className="secao">
            <div className="linha entre" style={{ marginBottom: 12 }}>
              <div>
                <h2>Pedido nº {p.id}</h2>
                <p className="suave">Enviado em {dataHoraBR(p.criado_em)}{p.recebido_em ? `, recebido em ${dataBR(p.recebido_em)}` : ''}</p>
              </div>
              <span className={`selo ${p.status}`} style={{ fontSize: 16 }}>{STATUS_PEDIDO[p.status]}</span>
            </div>
            <ul className="lista-simples" style={{ border: 0 }}>
              {itens.filter((i) => i.pedido_id === p.id).map((i, idx) => (
                <li key={idx} style={{ padding: '10px 0' }}>
                  <span>{i.nome} <span className="suave num">({num(i.quantidade)} {i.unidade})</span></span>
                  {p.status !== 'enviado' && p.status !== 'cancelado' && <span className={`selo ${i.situacao}`}>{SITUACAO_ITEM[i.situacao]}</span>}
                </li>
              ))}
            </ul>
            {p.observacao && <p className="suave" style={{ marginTop: 8 }}>Recado: {p.observacao}</p>}
          </section>
        ))
      )}
    </main>
  );
}
