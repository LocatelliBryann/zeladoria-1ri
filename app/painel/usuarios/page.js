import { PAPEIS, exigirUsuario } from '@/lib/auth';
import { query } from '@/lib/db';
import { dataBR } from '@/lib/formato';
import { alternarUsuario, criarUsuario, redefinirSenha } from '../../acoes/admin';
import { BotaoEnviar, FormAcao } from '../../componentes/Formulario';

export const metadata = { title: 'Usuários' };
export const dynamic = 'force-dynamic';

export default async function Usuarios() {
  const eu = await exigirUsuario('admin');
  const usuarios = await query(
    `SELECT u.id, u.nome, u.login, u.papel, u.ativo, to_char(u.criado_em,'YYYY-MM-DD') AS desde,
            (SELECT count(*)::int FROM pedidos p WHERE p.usuario_id = u.id) AS pedidos,
            (SELECT count(*)::int FROM pesagens s WHERE s.usuario_id = u.id) AS pesagens
     FROM usuarios u ORDER BY u.ativo DESC, u.papel, u.nome`,
  );

  return (
    <main className="pagina">
      <div className="cabecalho">
        <div>
          <h1>Usuários</h1>
          <p className="suave" style={{ marginTop: 6 }}>Cada zeladora tem o próprio usuário. Assim todo pedido e toda pesagem ficam com o nome de quem fez.</p>
        </div>
      </div>

      <section className="secao" style={{ marginBottom: 20 }}>
        <h2 style={{ marginBottom: 16 }}>Novo usuário</h2>
        <FormAcao acao={criarUsuario} className="grade-form" resetar>
          <div>
            <label className="rotulo" htmlFor="u-nome">Nome</label>
            <input id="u-nome" name="nome" className="campo" required maxLength={120} />
          </div>
          <div>
            <label className="rotulo" htmlFor="u-login">Usuário</label>
            <input id="u-login" name="login" className="campo" required autoCapitalize="none" pattern="[a-z0-9._\-]{3,30}" placeholder="ex.: zizelia" />
          </div>
          <div>
            <label className="rotulo" htmlFor="u-papel">Perfil</label>
            <select id="u-papel" name="papel" className="campo" defaultValue="zeladora">
              {Object.entries(PAPEIS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label className="rotulo" htmlFor="u-senha">Senha inicial</label>
            <input id="u-senha" name="senha" type="password" className="campo" required minLength={6} autoComplete="new-password" />
          </div>
          <BotaoEnviar>Cadastrar</BotaoEnviar>
        </FormAcao>
      </section>

      <div className="tabela-wrap">
        <table className="tabela">
          <thead><tr><th>Nome</th><th>Usuário</th><th>Perfil</th><th className="dir">Pedidos</th><th className="dir">Pesagens</th><th>Senha</th><th /></tr></thead>
          <tbody>
            {usuarios.map((u) => (
              <tr key={u.id} className={u.ativo ? undefined : 'riscado'}>
                <td><b>{u.nome}</b><span className="suave pequeno" style={{ display: 'block' }}>desde {dataBR(u.desde)}</span></td>
                <td>{u.login}</td>
                <td>{PAPEIS[u.papel]}</td>
                <td className="dir num">{u.pedidos}</td>
                <td className="dir num">{u.pesagens}</td>
                <td className="motivo">
                  <details>
                    <summary className="botao texto">Trocar senha</summary>
                    <FormAcao acao={redefinirSenha.bind(null, u.id)} className="linha">
                      <input name="senha" type="password" className="campo" required minLength={6} placeholder="Nova senha" style={{ width: 170 }} autoComplete="new-password" aria-label={`Nova senha de ${u.nome}`} />
                      <BotaoEnviar className="botao mini">Salvar</BotaoEnviar>
                    </FormAcao>
                  </details>
                </td>
                <td className="motivo">
                  {u.id !== eu.id && (
                    <form action={alternarUsuario.bind(null, u.id, !u.ativo)}>
                      <BotaoEnviar className={u.ativo ? 'botao perigo mini' : 'botao claro mini'}>{u.ativo ? 'Desativar' : 'Reativar'}</BotaoEnviar>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
