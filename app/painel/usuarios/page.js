import { PAPEIS, exigirUsuario } from '@/lib/auth';
import { query } from '@/lib/db';
import { dataBR } from '@/lib/formato';
import { alternarUsuario, criarUsuario, editarUsuario } from '../../acoes/admin';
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
          <p className="suave" style={{ marginTop: 6 }}>Cada pessoa dos serviços gerais tem o próprio usuário. Assim todo pedido e toda pesagem ficam com o nome de quem fez.</p>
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
            <input id="u-login" name="login" className="campo" required autoCapitalize="none" pattern="[a-z0-9._\-]{3,30}" placeholder="ex.: maria.silva" />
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

      <div className="tabela-wrap catalogo usuarios">
        <div className="cat-linha cat-cab"><span>Nome</span><span>Usuário</span><span>Perfil</span><span className="dir">Pedidos</span><span className="dir">Pesagens</span><span /></div>
        {usuarios.map((u) => (
          <details key={u.id} className={`edicao${u.ativo ? '' : ' inativo'}`}>
            <summary className="cat-linha">
              <b>
                {u.nome}
                {u.id === eu.id && <span className="selo enviado" style={{ marginLeft: 8 }}>você</span>}
                {!u.ativo && <span className="selo cancelado" style={{ marginLeft: 8 }}>desativado</span>}
              </b>
              <span>{u.login}</span>
              <span>{PAPEIS[u.papel]}</span>
              <span className="dir num">{u.pedidos}</span>
              <span className="dir num">{u.pesagens}</span>
              <span className="botao texto" style={{ justifySelf: 'end' }}>Editar</span>
            </summary>
            <div style={{ padding: '4px 16px 20px' }}>
              <FormAcao acao={editarUsuario.bind(null, u.id)} className="grade-form">
                <div>
                  <label className="rotulo" htmlFor={`n${u.id}`}>Nome</label>
                  <input id={`n${u.id}`} name="nome" className="campo" defaultValue={u.nome} required maxLength={120} />
                </div>
                <div>
                  <label className="rotulo" htmlFor={`l${u.id}`}>Usuário</label>
                  <input id={`l${u.id}`} name="login" className="campo" defaultValue={u.login} required autoCapitalize="none" pattern="[a-z0-9._\-]{3,30}" />
                </div>
                <div>
                  <label className="rotulo" htmlFor={`p${u.id}`}>Perfil</label>
                  <select id={`p${u.id}`} name="papel" className="campo" defaultValue={u.papel}>
                    {Object.entries(PAPEIS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="rotulo" htmlFor={`s${u.id}`}>Nova senha</label>
                  <input id={`s${u.id}`} name="senha" type="password" className="campo" minLength={6} placeholder="Deixe em branco para manter" autoComplete="new-password" />
                </div>
                <BotaoEnviar>Salvar alterações</BotaoEnviar>
              </FormAcao>
              <div className="linha entre" style={{ marginTop: 16 }}>
                <p className="suave pequeno">Cadastrado em {dataBR(u.desde)}. Ao trocar a senha, a pessoa precisa entrar de novo em todos os aparelhos.</p>
                {u.id !== eu.id && (
                  <form action={alternarUsuario.bind(null, u.id, !u.ativo)}>
                    <BotaoEnviar className={u.ativo ? 'botao perigo mini' : 'botao claro mini'}>{u.ativo ? 'Desativar usuário' : 'Reativar usuário'}</BotaoEnviar>
                  </form>
                )}
              </div>
            </div>
          </details>
        ))}
      </div>
    </main>
  );
}
