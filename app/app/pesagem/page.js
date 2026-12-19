import Link from 'next/link';
import { query } from '@/lib/db';
import { MATERIAIS, dataBR, hoje, horaBR, mesAtual, nomeMes, num } from '@/lib/formato';
import PesagemCliente from './PesagemCliente';

export const metadata = { title: 'Registrar pesagem' };
export const dynamic = 'force-dynamic';

export default async function Pesagem() {
  const mes = mesAtual();
  const registros = await query(
    `SELECT p.id, to_char(p.data,'YYYY-MM-DD') AS data, p.papel, p.plastico, p.metal, p.vidro, p.criado_em, u.nome
     FROM pesagens p JOIN usuarios u ON u.id = p.usuario_id
     WHERE to_char(p.data,'YYYY-MM') = $1::text AND NOT p.cancelada ORDER BY p.data DESC, p.id DESC`,
    [mes],
  );
  const totais = Object.fromEntries(MATERIAIS.map(({ chave }) => [chave, registros.reduce((s, r) => s + Number(r[chave]), 0)]));

  return (
    <main className="pagina">
      <Link href="/app" className="voltar">‹ Início</Link>
      <h1 style={{ marginBottom: 20 }}>Registrar pesagem</h1>
      <PesagemCliente hoje={hoje()} />

      <section style={{ marginTop: 36 }}>
        <h2 style={{ marginBottom: 12 }}>Pesagens de {nomeMes(mes).toLowerCase()}</h2>
        {registros.length === 0 ? (
          <p className="secao">Nenhuma pesagem registrada neste mês ainda.</p>
        ) : (
          <div className="tabela-wrap">
            <table className="tabela cartoes">
              <thead>
                <tr>
                  <th>Data</th>
                  {MATERIAIS.map((m) => <th key={m.chave} className="dir">{m.nome} (kg)</th>)}
                  <th>Registrado por</th>
                </tr>
              </thead>
              <tbody>
                {registros.map((r) => (
                  <tr key={r.id}>
                    <td className="titulo-cartao">{dataBR(r.data)}</td>
                    {MATERIAIS.map((m) => <td key={m.chave} className="dir num" data-rotulo={`${m.nome} (kg)`}>{num(r[m.chave])}</td>)}
                    <td data-rotulo="Registrado por">{r.nome} <span className="suave">às {horaBR(r.criado_em)}</span></td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td className="titulo-cartao">Total do mês</td>
                  {MATERIAIS.map((m) => <td key={m.chave} className="dir num" data-rotulo={`${m.nome} (kg)`}>{num(totais[m.chave])}</td>)}
                  <td className="vazio-cartao" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
