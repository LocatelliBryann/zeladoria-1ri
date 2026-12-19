import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import { query } from '@/lib/db';
import { FUSO, dataHoraBR } from '@/lib/formato';
import { sair } from '../acoes/auth';
import Etapas from '../componentes/Etapas';
import Recebimento from '../componentes/Recebimento';

export const dynamic = 'force-dynamic';

function saudacao() {
  const h = Number(new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

export default async function InicioZeladora() {
  const usuario = await exigirUsuario('zeladora', 'admin');
  // Pedidos de qualquer zeladora que podem estar chegando: quem estiver no cartório confirma.
  const aReceber = await query(
    `SELECT p.id, p.status, p.criado_em, u.nome AS solicitante, count(i.id)::int AS itens,
            string_agg(i.nome, ', ' ORDER BY i.id) AS resumo
     FROM pedidos p JOIN usuarios u ON u.id = p.usuario_id JOIN pedido_itens i ON i.pedido_id = p.id
     WHERE p.status IN ('em_compra','comprado') GROUP BY p.id, u.nome ORDER BY p.id`,
  );
  const meus = await query(
    `SELECT p.id, p.status, p.criado_em, count(i.id)::int AS itens
     FROM pedidos p JOIN pedido_itens i ON i.pedido_id = p.id
     WHERE p.usuario_id = $1 GROUP BY p.id ORDER BY p.id DESC LIMIT 3`,
    [usuario.id],
  );
  const primeiroNome = usuario.nome.split(' ')[0];

  return (
    <main className="pagina">
      <h1 style={{ marginBottom: 24 }}>{saudacao()}, {primeiroNome}</h1>

      {aReceber.length > 0 && (
        <section style={{ marginBottom: 28 }}>
          <h2 style={{ marginBottom: 12 }}>A entrega chegou?</h2>
          <div className="pilha">
            {aReceber.map((p) => (
              <article key={p.id} className="secao chegou pilha" style={{ '--gap': '14px' }}>
                <div>
                  <b>Pedido nº {p.id}</b> <span className="suave">de {p.solicitante}, {p.itens} {p.itens === 1 ? 'item' : 'itens'}</span>
                  <p className="suave pequeno" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.resumo}</p>
                </div>
                <Etapas status={p.status} />
                <Recebimento pedidoId={p.id} />
              </article>
            ))}
          </div>
        </section>
      )}

      <div className="acoes">
        <Link href="/app/pedido" className="acao pedir">
          <svg className="icone" viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 10h6l6 26h22l6-18H17" /><circle cx="23" cy="44" r="3" /><circle cx="40" cy="44" r="3" />
          </svg>
          <h2>Pedir materiais</h2>
          <p>Escolha o que está faltando e mande direto para compras.</p>
        </Link>
        <Link href="/app/pesagem" className="acao pesar">
          <div className="barras" aria-hidden="true">
            <span style={{ background: 'var(--papel)' }} /><span style={{ background: 'var(--plastico)' }} />
            <span style={{ background: 'var(--metal)' }} /><span style={{ background: 'var(--vidro)' }} />
          </div>
          <h2>Registrar pesagem</h2>
          <p>Papel, plástico, metal e vidro, com sua assinatura.</p>
        </Link>
        <Link href="/app/pedidos" className="acao">
          <h2>Meus pedidos</h2>
          <p>Veja se o que você pediu já foi comprado.</p>
        </Link>
      </div>

      {meus.length > 0 && (
        <section className="ultimo">
          <h2 style={{ marginBottom: 12 }}>Seus últimos pedidos</h2>
          <ul className="lista-simples">
            {meus.map((p) => (
              <li key={p.id} style={{ flexWrap: 'wrap' }}>
                <span><b>Pedido nº {p.id}</b> <span className="suave">{p.itens} {p.itens === 1 ? 'item' : 'itens'}, {dataHoraBR(p.criado_em)}</span></span>
                <div style={{ flex: '1 1 380px', maxWidth: 480 }}><Etapas status={p.status} /></div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {usuario.papel === 'zeladora' && (
        <form action={sair} className="sair-discreto">
          <button type="submit" className="botao texto suave">Não é {primeiroNome}? Trocar de usuário</button>
        </form>
      )}
    </main>
  );
}
