import { redirect } from 'next/navigation';
import { inicio, usuarioAtual } from '@/lib/auth';
import { query } from '@/lib/db';
import { entrar } from '../acoes/auth';
import { BotaoEnviar, FormAcao } from '../componentes/Formulario';
import FaixaColeta from '../componentes/FaixaColeta';

export const metadata = { title: 'Entrar' };

export default async function Login() {
  const usuario = await usuarioAtual();
  if (usuario) redirect(inicio(usuario.papel));
  const [{ n }] = await query('SELECT count(*)::int AS n FROM usuarios');
  if (n === 0) redirect('/setup');

  return (
    <main className="entrada">
      <section className="entrada-marca">
        <img src="/logo.png" alt="Registro de Imóveis do Brasil, 1º Ofício de Joinville" />
        <div>
          <h1>Serviços Gerais do 1º&nbsp;RI</h1>
          <p>Peça materiais de limpeza e da copa e registre a pesagem dos recicláveis, sem papel.</p>
        </div>
        <FaixaColeta />
      </section>
      <section className="entrada-form">
        <FormAcao acao={entrar}>
          <h2>Entrar</h2>
          <div>
            <label className="rotulo" htmlFor="login">Usuário</label>
            <input className="campo" id="login" name="login" autoComplete="username" autoCapitalize="none" required />
          </div>
          <div>
            <label className="rotulo" htmlFor="senha">Senha</label>
            <input className="campo" id="senha" name="senha" type="password" autoComplete="current-password" required />
          </div>
          <BotaoEnviar className="botao grande" pendente="Entrando…" style={{ width: '100%' }}>Entrar</BotaoEnviar>
          <p className="suave pequeno">Esqueceu a senha? Fale com o TI.</p>
        </FormAcao>
      </section>
    </main>
  );
}
