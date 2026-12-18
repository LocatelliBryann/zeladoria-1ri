import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import { query } from '@/lib/db';
import { FUSO, STATUS_PEDIDO, dataHoraBR } from '@/lib/formato';

export const dynamic = 'force-dynamic';

function saudacao() {
  const h = Number(new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

export default async function InicioZeladora() {
  const usuario = await exigirUsuario('zeladora', 'admin');
  const pedidos = await query(
    `SELECT p.id, p.status, p.criado_em, count(i.id)::int AS itens
     FROM pedidos p JOIN pedido_itens i ON i.pedido_id = p.id
     WHERE p.usuario_id = $1 GROUP BY p.id ORDER BY p.id DESC LIMIT 3`,
    [usuario.id],
  );
  const primeiroNome = usuario.nome.split(' ')[0];

  return (
    <main className="pagina">
      <h1 style={{ marginBottom: 24 }}>{saudacao()}, {primeiroNome}</h1>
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

      {pedidos.length > 0 && (
        <section className="ultimo">
          <h2 style={{ marginBottom: 12 }}>Últimos pedidos</h2>
          <ul className="lista-simples">
            {pedidos.map((p) => (
              <li key={p.id}>
                <span><b>Pedido nº {p.id}</b> <span className="suave">{p.itens} {p.itens === 1 ? 'item' : 'itens'}, {dataHoraBR(p.criado_em)}</span></span>
                <span className={`selo ${p.status}`}>{STATUS_PEDIDO[p.status]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
