import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import { query } from '@/lib/db';
import { MATERIAIS, dataBR, dataHoraBR, horaBR, mesAtual, nomeMes, num } from '@/lib/formato';
import { cancelarPesagem } from '../../acoes/pesagens';
import { BotaoEnviar } from '../../componentes/Formulario';

export const metadata = { title: 'Pesagens' };
export const dynamic = 'force-dynamic';

const COR = { papel: 'var(--papel)', plastico: 'var(--plastico)', metal: 'var(--metal)', vidro: 'var(--vidro)' };

function mesesAte(mes, n) {
  const [a, m] = mes.split('-').map(Number);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(a, m - 1 - (n - 1 - i), 1));
    return d.toISOString().slice(0, 7);
  });
}

export default async function Pesagens({ searchParams }) {
  const usuario = await exigirUsuario('compras', 'admin');
  const sp = await searchParams;
  const mes = /^\d{4}-\d{2}$/.test(sp.mes || '') ? sp.mes : mesAtual();
  const registros = await query(
    `SELECT p.*, to_char(p.data,'YYYY-MM-DD') AS dia, u.nome, c.nome AS cancelou
     FROM pesagens p JOIN usuarios u ON u.id = p.usuario_id LEFT JOIN usuarios c ON c.id = p.cancelada_por
     WHERE to_char(p.data,'YYYY-MM') = $1::text ORDER BY p.data, p.id`,
    [mes],
  );
  const validos = registros.filter((r) => !r.cancelada);
  const totais = Object.fromEntries(MATERIAIS.map(({ chave }) => [chave, validos.reduce((s, r) => s + Number(r[chave]), 0)]));

  const meses = mesesAte(mes, 12);
  const historico = await query(
    `SELECT to_char(data,'YYYY-MM') AS mes, sum(papel) AS papel, sum(plastico) AS plastico, sum(metal) AS metal, sum(vidro) AS vidro
     FROM pesagens WHERE NOT cancelada AND to_char(data,'YYYY-MM') BETWEEN $1::text AND $2::text GROUP BY 1`,
    [meses[0], meses[11]],
  );
  const porMes = new Map(historico.map((h) => [h.mes, h]));
  const totalMes = (h) => (h ? MATERIAIS.reduce((s, { chave }) => s + Number(h[chave]), 0) : 0);
  const maximo = Math.max(1, ...meses.map((m) => totalMes(porMes.get(m))));

  return (
    <main className="pagina">
      <div className="cabecalho">
        <div>
          <h1>Pesagem de recicláveis</h1>
          <p className="suave" style={{ marginTop: 6 }}>{nomeMes(mes)}</p>
        </div>
        <div className="linha">
          <form className="linha">
            <label className="oculto" htmlFor="mes">Mês</label>
            <input id="mes" type="month" name="mes" defaultValue={mes} className="campo" style={{ width: 190 }} />
            <button className="botao claro" type="submit">Ver mês</button>
          </form>
          <a className="botao claro" href={`/painel/exportar/pesagens?mes=${mes}`}>Baixar Excel</a>
          <Link className="botao" href={`/painel/pesagens/relatorio?mes=${mes}`}>Abrir formulário do mês</Link>
        </div>
      </div>

      <section className="secao" style={{ marginBottom: 20 }}>
        <div className="linha entre" style={{ marginBottom: 16 }}>
          <h2>Últimos 12 meses (kg)</h2>
          <div className="linha pequeno">
            {MATERIAIS.map((m) => <span key={m.chave}><span className="bolinha" style={{ background: COR[m.chave] }} />{m.nome}</span>)}
          </div>
        </div>
        <div className="barras-mes" role="img" aria-label="Quilos de recicláveis por mês">
          {meses.map((m) => {
            const h = porMes.get(m);
            const t = totalMes(h);
            return (
              <Link key={m} href={`/painel/pesagens?mes=${m}`} className="col" style={{ textDecoration: 'none' }} title={`${nomeMes(m)}: ${num(t)} kg`}>
                <span className="tot num">{t ? num(t) : ''}</span>
                <span style={{ display: 'flex', flexDirection: 'column-reverse', height: `${(t / maximo) * 100}%`, minHeight: t ? 3 : 0, borderRadius: 6, overflow: 'hidden', outline: m === mes ? '3px solid var(--gold)' : 'none' }}>
                  {MATERIAIS.map(({ chave }) => (
                    <span key={chave} className="seg" style={{ background: COR[chave], height: t ? `${(Number(h[chave]) / t) * 100}%` : 0 }} />
                  ))}
                </span>
                <span className="rot">{nomeMes(m).slice(0, 3)}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {registros.length === 0 ? (
        <p className="secao">Nenhuma pesagem registrada em {nomeMes(mes).toLowerCase()}.</p>
      ) : (
        <div className="tabela-wrap">
          <table className="tabela cartoes">
            <thead>
              <tr>
                <th>Data</th>
                {MATERIAIS.map((m) => <th key={m.chave} className="dir">{m.nome}</th>)}
                <th>Registrado por</th>
                <th>Assinatura</th>
                {usuario.papel === 'admin' && <th />}
              </tr>
            </thead>
            <tbody>
              {registros.map((r) => (
                <tr key={r.id} className={r.cancelada ? 'riscado' : undefined}>
                  <td className="titulo-cartao">{dataBR(r.dia)}</td>
                  {MATERIAIS.map((m) => <td key={m.chave} className="dir num" data-rotulo={`${m.nome} (kg)`}>{num(r[m.chave])}</td>)}
                  <td data-rotulo="Registrado por">
                    {r.nome} <span className="suave">às {horaBR(r.criado_em)}</span>
                    {r.observacao && <span className="suave pequeno" style={{ display: 'block' }}>{r.observacao}</span>}
                  </td>
                  <td className={r.cancelada ? 'motivo' : undefined} data-rotulo={r.cancelada ? 'Anulada' : 'Assinatura'}>
                    {r.cancelada
                      ? <span className="pequeno">Anulada por {r.cancelou} em {dataHoraBR(r.cancelada_em)}: {r.cancelada_motivo}</span>
                      : <img className="assinatura-mini" src={r.assinatura} alt={`Assinatura de ${r.nome}`} />}
                  </td>
                  {usuario.papel === 'admin' && (
                    <td className={r.cancelada ? 'vazio-cartao' : undefined}>
                      {!r.cancelada && (
                        <details>
                          <summary className="botao texto">Anular</summary>
                          <form action={cancelarPesagem.bind(null, r.id)} className="linha" style={{ marginTop: 8 }}>
                            <input name="motivo" className="campo" required placeholder="Motivo da anulação" style={{ width: 220 }} />
                            <BotaoEnviar className="botao perigo mini">Confirmar</BotaoEnviar>
                          </form>
                        </details>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="titulo-cartao">Total (kg)</td>
                {MATERIAIS.map((m) => <td key={m.chave} className="dir num" data-rotulo={`${m.nome} (kg)`}>{num(totais[m.chave])}</td>)}
                <td colSpan={usuario.papel === 'admin' ? 3 : 2} data-rotulo="No mês">{num(Object.values(totais).reduce((a, b) => a + b, 0))} kg no mês</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      <p className="suave pequeno" style={{ marginTop: 12 }}>Registros assinados não podem ser editados. Um erro é corrigido anulando o registro, com motivo, e registrando de novo.</p>
    </main>
  );
}
