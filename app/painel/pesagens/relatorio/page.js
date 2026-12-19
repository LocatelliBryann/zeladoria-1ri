import Link from 'next/link';
import { query } from '@/lib/db';
import { MATERIAIS, dataBR, dataHoraBR, horaBR, mesAtual, nomeMes, num } from '@/lib/formato';
import Imprimir from '../../Imprimir';

export const metadata = { title: 'Formulário de recicláveis' };
export const dynamic = 'force-dynamic';

export default async function Relatorio({ searchParams }) {
  const sp = await searchParams;
  const mes = /^\d{4}-\d{2}$/.test(sp.mes || '') ? sp.mes : mesAtual();
  const cfg = Object.fromEntries((await query('SELECT chave, valor FROM config')).map((c) => [c.chave, c.valor]));
  const registros = await query(
    `SELECT p.*, to_char(p.data,'YYYY-MM-DD') AS dia, u.nome
     FROM pesagens p JOIN usuarios u ON u.id = p.usuario_id
     WHERE to_char(p.data,'YYYY-MM') = $1::text AND NOT p.cancelada ORDER BY p.data, p.id`,
    [mes],
  );
  const totais = Object.fromEntries(MATERIAIS.map(({ chave }) => [chave, registros.reduce((s, r) => s + Number(r[chave]), 0)]));
  const anuladas = (await query(`SELECT count(*)::int AS n FROM pesagens WHERE to_char(data,'YYYY-MM') = $1::text AND cancelada`, [mes]))[0].n;

  return (
    <main className="pagina">
      <div className="cabecalho so-tela">
        <div>
          <Link href={`/painel/pesagens?mes=${mes}`} className="voltar">‹ Pesagens</Link>
          <h1>Formulário de {nomeMes(mes).toLowerCase()}</h1>
        </div>
        <Imprimir />
      </div>

      <article className="relatorio">
        <table className="cab">
          <tbody>
            <tr>
              <td rowSpan={2} style={{ width: '28%' }}><img src="/logo-escuro.png" alt="Registro de Imóveis do Brasil, 1º Ofício de Joinville" /></td>
              <td style={{ fontSize: 14 }}>FORMULÁRIO</td>
              <td rowSpan={2} style={{ width: '24%', fontWeight: 400, textAlign: 'left', fontSize: 11 }}>
                {cfg.form_codigo}<br />Data: {cfg.form_data}<br />Revisão: {cfg.form_revisao}<br />Página 1 de 1
              </td>
            </tr>
            <tr><td style={{ fontSize: 15 }}>CONTROLE DOS MATERIAIS RECICLÁVEIS</td></tr>
          </tbody>
        </table>

        <p style={{ margin: '14px 0 8px', fontWeight: 700, fontSize: 14 }}>{nomeMes(mes)}</p>

        <table className="grade">
          <thead>
            <tr><th style={{ width: '14%' }}>DATA</th><th>PAPEL</th><th>PLÁSTICO</th><th>METAL</th><th>VIDRO</th><th style={{ width: '30%' }}>ASS:</th></tr>
          </thead>
          <tbody>
            {registros.map((r) => (
              <tr key={r.id}>
                <td>{dataBR(r.dia)}</td>
                {MATERIAIS.map((m) => <td key={m.chave}>{Number(r[m.chave]) ? `${num(r[m.chave])} kg` : '–'}</td>)}
                <td className="ass">
                  <img src={r.assinatura} alt={`Assinatura de ${r.nome}`} />
                  <small>{r.nome}, {dataHoraBR(r.criado_em)}</small>
                </td>
              </tr>
            ))}
            {registros.length === 0 && <tr><td colSpan={6}>Nenhuma pesagem registrada neste mês.</td></tr>}
          </tbody>
          <tfoot>
            <tr>
              <th>TOTAL</th>
              {MATERIAIS.map((m) => <th key={m.chave}>{num(totais[m.chave])} kg</th>)}
              <th>{num(Object.values(totais).reduce((a, b) => a + b, 0))} kg</th>
            </tr>
          </tfoot>
        </table>

        <div className="rodape">
          <p>Revisado em: {cfg.form_revisado_em}</p>
          <p style={{ marginTop: 6 }}>
            Registro eletrônico. Cada linha foi assinada no tablet dos serviços gerais pela pessoa indicada, que estava identificada por usuário e senha.
            O sistema guarda a data e a hora do registro e um código de integridade (SHA-256) de cada linha; registros assinados não podem ser editados.
            {anuladas > 0 && ` ${anuladas} ${anuladas === 1 ? 'registro anulado não aparece' : 'registros anulados não aparecem'} nesta folha e ${anuladas === 1 ? 'continua' : 'continuam'} no histórico do sistema.`}
          </p>
          {registros.length > 0 && (
            <p style={{ marginTop: 6, wordBreak: 'break-all' }}>
              Integridade: {registros.map((r) => `${dataBR(r.dia)} ${horaBR(r.criado_em)} ${r.hash.slice(0, 12)}`).join(' | ')}
            </p>
          )}
        </div>
      </article>
    </main>
  );
}
